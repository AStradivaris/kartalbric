import { getSupabase } from "./supabase";

export type Announcement = {
  id: string;
  title: string;
  body: string;
  image_url: string | null;
  address: string | null;
  event_id: string | null;
  registration_events: { is_open: boolean; capacity: number | null; main_slots: number | null } | null;
  reg_count?: number;
  published_at: string;
  sort_order: number;
};

export type EventItem = {
  id: string;
  title: string;
  event_date: string | null;
  is_open: boolean;
  capacity: number | null;
  main_slots: number | null; // asil kontenjan; sonrası yedek
};

export type Registration = {
  id: string;
  p1_name: string;
  p2_name: string;
  created_at: string;
};

export type ResultRow = { rank: number; pair: string; score: number | null };

export type Tournament = {
  id: string;
  title: string;
  played_on: string;
  result_rows: ResultRow[];
};

export type Photo = {
  id: string;
  url: string;
  caption: string | null;
  album_id?: string | null;
  sort_order?: number;
};

export type Album = {
  id: string;
  title: string;
  album_date: string | null;
  sort_order: number;
  photos: Photo[];
};

export type Gallery = { albums: Album[]; loose: Photo[] };

export type Settings = {
  address?: string;
  phone?: string;
  email?: string;
  results_url?: string;
  ranking_current_url?: string;
  ranking_season_url?: string;
  ticker_text?: string;
  ticker_url?: string;
};

export async function getAnnouncements(limit = 6): Promise<Announcement[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from("announcements")
    .select("id,title,body,image_url,address,event_id,published_at,registration_events(is_open,capacity,main_slots)")
    .eq("published", true)
    .order("sort_order", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(limit);
  const list = (data as unknown as Announcement[]) ?? [];

  // Kontenjanlı kayıtların doluluk sayısı.
  const ids = [...new Set(list.filter((a) => a.registration_events?.capacity).map((a) => a.event_id!))];
  if (ids.length) {
    const { data: rg } = await sb.from("registrations").select("event_id").in("event_id", ids);
    const counts = new Map<string, number>();
    for (const r of (rg as { event_id: string }[]) ?? []) counts.set(r.event_id, (counts.get(r.event_id) ?? 0) + 1);
    for (const a of list) if (a.event_id) a.reg_count = counts.get(a.event_id) ?? 0;
  }
  return list;
}

export async function getLatestTournament(): Promise<Tournament | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb
    .from("tournaments")
    .select("id,title,played_on,result_rows(rank,pair,score)")
    .order("played_on", { ascending: false })
    .limit(1);
  const t = (data as Tournament[] | null)?.[0];
  if (!t) return null;
  return { ...t, result_rows: [...t.result_rows].sort((a, b) => a.rank - b.rank) };
}

// Albümler (en üstteki ilk) ve içlerindeki fotoğraflar (yükleme/sıra düzeniyle);
// albüme bağlı olmayan eski fotoğraflar "loose" olarak döner.
export async function getGallery(): Promise<Gallery> {
  const sb = getSupabase();
  if (!sb) return { albums: [], loose: [] };
  const [{ data: albums }, { data: loose }] = await Promise.all([
    sb
      .from("gallery_albums")
      .select("id,title,album_date,sort_order,photos(id,url,caption,sort_order,created_at)")
      .order("sort_order", { ascending: false })
      .order("created_at", { ascending: false }),
    sb
      .from("photos")
      .select("id,url,caption")
      .is("album_id", null)
      .order("created_at", { ascending: false })
      .limit(24),
  ]);
  const sorted = ((albums as unknown as (Album & { photos: (Photo & { created_at: string })[] })[]) ?? []).map(
    (a) => ({
      ...a,
      photos: [...(a.photos ?? [])].sort(
        (x, y) => (x.sort_order ?? 0) - (y.sort_order ?? 0) || x.created_at.localeCompare(y.created_at)
      ),
    })
  );
  return { albums: sorted.filter((a) => a.photos.length > 0), loose: (loose as Photo[]) ?? [] };
}

export async function getSettings(): Promise<Settings> {
  const sb = getSupabase();
  if (!sb) return {};
  const { data } = await sb.from("site_settings").select("key,value");
  const out: Record<string, string> = {};
  for (const row of (data as { key: string; value: string }[]) ?? []) {
    out[row.key] = row.value;
  }
  return out as Settings;
}

export async function getEvent(id: string): Promise<EventItem | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb
    .from("registration_events")
    .select("id,title,event_date,is_open,capacity,main_slots")
    .eq("id", id)
    .maybeSingle();
  return (data as EventItem | null) ?? null;
}

export async function getRegistrations(eventId: string): Promise<Registration[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from("registrations")
    .select("id,p1_name,p2_name,created_at")
    .eq("event_id", eventId)
    .order("created_at", { ascending: true });
  return (data as Registration[]) ?? [];
}

// Adresi Google Haritalar'da arama olarak açan bağlantı.
export function mapsUrl(address: string): string {
  const q = address.replace(/\s*\n\s*/g, ", ").trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// ---- Turnuva sonuç sayfaları (/sonuclar) ----

export type TournamentListItem = {
  id: string;
  title: string;
  played_on: string;
  live?: boolean; // yönetim panelinden yayınlanan geçici sonuç (resmî sonuç yüklenince false)
  live_updated_at?: string | null;
  live_finished?: boolean | null; // yayın durduruldu (data.live.finished)
};

/** Oyun sürüyor sayılır: canlı kayıt, yayın durdurulmamış ve son 15 dakikada güncellenmiş. */
export function isLiveNow(t: Pick<TournamentListItem, "live" | "live_updated_at" | "live_finished">): boolean {
  if (!t.live || !t.live_updated_at || t.live_finished === true) return false;
  return Date.now() - new Date(t.live_updated_at).getTime() < 15 * 60 * 1000;
}

export async function getTournamentsBetween(from: string, to: string): Promise<TournamentListItem[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from("tournaments")
    .select("id,title,played_on,live,live_updated_at,live_finished:data->live->finished")
    .not("data", "is", null)
    .gte("played_on", from)
    .lte("played_on", to)
    .order("played_on", { ascending: true })
    .order("created_at", { ascending: true });
  return (data as TournamentListItem[]) ?? [];
}

export async function getLatestTournamentDate(): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb
    .from("tournaments")
    .select("played_on")
    .not("data", "is", null)
    .order("played_on", { ascending: false })
    .limit(1);
  return (data as { played_on: string }[] | null)?.[0]?.played_on ?? null;
}

export async function getTournamentDetail(
  id: string
): Promise<(TournamentListItem & { data: import("./bridge-results").TournamentData }) | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb
    .from("tournaments")
    .select("id,title,played_on,live,live_updated_at,data")
    .eq("id", id)
    .not("data", "is", null)
    .maybeSingle();
  return (data as (TournamentListItem & { data: import("./bridge-results").TournamentData }) | null) ?? null;
}

/** Sitede yayınlanmış tüm Lehman turnuvaları (oyuncu istatistikleri için) */
export async function getLehmanTournaments(): Promise<import("./lehman-stats").LehmanTournament[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from("tournaments")
    .select("id,title,played_on,data")
    .eq("data->>kind", "lehman")
    .eq("live", false) // canlı (geçici) Lehman sonuçları istatistiklere girmez
    .order("played_on", { ascending: true })
    .order("created_at", { ascending: true });
  // Lehman puanları kulübün kendi formülüyle yeniden hesaplanır (lib/lehman-stats.ts)
  const { applyClubLehman } = await import("./lehman-stats");
  return applyClubLehman((data as import("./lehman-stats").LehmanTournament[]) ?? []);
}
