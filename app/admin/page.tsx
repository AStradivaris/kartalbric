"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { resolveAdminLogin } from "@/lib/admin-users";
import { formatDate, type Announcement, type Photo } from "@/lib/data";
import Occupancy from "../Occupancy";
import { buildTournament, formatName, type TournamentData } from "@/lib/bridge-results";
import {
  DEFAULT_RANKING_CURRENT_URL,
  DEFAULT_RANKING_SEASON_URL,
  DEFAULT_TICKER_TEXT,
  DEFAULT_TICKER_URL,
} from "@/lib/site";

type Tab = "duyurular" | "kayitlar" | "sonuclar" | "galeri" | "iletisim";

const TABS: { id: Tab; label: string }[] = [
  { id: "duyurular", label: "Duyurular" },
  { id: "kayitlar", label: "Kayıtlar" },
  { id: "sonuclar", label: "Sonuç ve sıralama" },
  { id: "galeri", label: "Galeri" },
  { id: "iletisim", label: "İletişim" },
];

export default function AdminPage() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>("duyurular");

  useEffect(() => {
    const sb = getBrowserSupabase();
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (session === undefined) {
    return (
      <main className="admin">
        <p>Yükleniyor...</p>
      </main>
    );
  }

  if (!session) return <Login />;

  return (
    <main className="admin">
      <div className="admin-top">
        <h1>Kartal Briç Yönetim</h1>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <a href="/">Siteyi gör</a>
          <a href="/admin/sifre">Şifre değiştir</a>
          <button className="btn-del" onClick={() => getBrowserSupabase().auth.signOut()}>
            Çıkış
          </button>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={`tab${tab === t.id ? " active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "duyurular" && (
        <>
          <TickerSetting />
          <Announcements />
        </>
      )}
      {tab === "kayitlar" && <Registrations />}
      {tab === "sonuclar" && <ResultsAndRankings />}
      {tab === "galeri" && <Gallery />}
      {tab === "iletisim" && <ContactSettings />}
    </main>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await getBrowserSupabase().auth.signInWithPassword({
      email: resolveAdminLogin(email),
      password,
    });
    if (error) setError("Kullanıcı adı veya şifre hatalı.");
    setBusy(false);
  }

  return (
    <main className="admin" style={{ maxWidth: 420 }}>
      <h1 style={{ marginBottom: 20 }}>Yönetici girişi</h1>
      <form className="panel" onSubmit={submit}>
        <div className="field">
          <label htmlFor="email">Kullanıcı adı</label>
          <input
            id="email"
            type="text"
            autoComplete="username"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="password">Şifre</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button className="btn-admin" disabled={busy}>Giriş yap</button>
        {error && <p className="msg err">{error}</p>}
        <p className="hint" style={{ marginTop: 16 }}>
          <a href="/admin/sifre">Şifremi unuttum</a>
        </p>
      </form>
    </main>
  );
}

function Announcements() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [address, setAddress] = useState("");
  const [eventId, setEventId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [removeImage, setRemoveImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);

  const load = useCallback(async () => {
    const sb = getBrowserSupabase();
    const { data } = await sb
      .from("announcements")
      .select("id,title,body,image_url,address,event_id,published_at,sort_order")
      .order("sort_order", { ascending: false })
      .order("published_at", { ascending: false });
    setItems((data as unknown as Announcement[]) ?? []);
    const { data: ev } = await sb
      .from("registration_events")
      .select("id,title,event_date,is_open")
      .order("created_at", { ascending: false });
    setEvents((ev as EventItem[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function reset() {
    setEditing(null);
    setTitle("");
    setBody("");
    setAddress("");
    setEventId("");
    setFile(null);
    setFileKey((k) => k + 1);
    setRemoveImage(false);
  }

  function startEdit(a: Announcement) {
    setEditing(a);
    setTitle(a.title);
    setBody(a.body);
    setAddress(a.address ?? "");
    setEventId(a.event_id ?? "");
    setFile(null);
    setFileKey((k) => k + 1);
    setRemoveImage(false);
    setErr(false);
    setMsg("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setErr(false);
    setMsg("");
    const sb = getBrowserSupabase();
    const wasEditing = !!editing;

    let image_url: string | null = editing?.image_url ?? null;
    const oldPath = editing?.image_url?.split("/gallery/")[1];

    if (file) {
      const blob = await shrink(file);
      const path = `announcements/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error: upError } = await sb.storage
        .from("gallery")
        .upload(path, blob, { contentType: blob.type || "image/jpeg" });
      if (upError) {
        setErr(true);
        setMsg(upError.message);
        setBusy(false);
        return;
      }
      image_url = sb.storage.from("gallery").getPublicUrl(path).data.publicUrl;
    } else if (removeImage) {
      image_url = null;
    }

    const payload = {
      title: title.trim(),
      body: body.trim(),
      image_url,
      event_id: eventId || null,
      address: address.trim() || null,
    };

    // Yeni duyuru listenin en üstüne eklenir.
    const topOrder = items.reduce((m, a) => Math.max(m, a.sort_order ?? 0), 0) + 1;

    const { error } = editing
      ? await sb.from("announcements").update(payload).eq("id", editing.id)
      : await sb.from("announcements").insert({ ...payload, sort_order: topOrder });

    if (error) {
      setErr(true);
      setMsg(error.message);
      setBusy(false);
      return;
    }

    // Fotoğraf değiştirildiyse ya da kaldırıldıysa eskisini depodan sil.
    if (wasEditing && oldPath && (file || removeImage)) {
      await sb.storage.from("gallery").remove([oldPath]);
    }

    reset();
    setMsg(
      wasEditing
        ? "Duyuru güncellendi. Sitede en geç 1 dakika içinde görünür."
        : "Duyuru eklendi. Sitede en geç 1 dakika içinde görünür."
    );
    setBusy(false);
    load();
  }

  const [moving, setMoving] = useState(false);

  // Seçilen duyuruyu bir üste/alta taşır; tüm listeye yukarıdan aşağı azalan sıra numarası verir.
  async function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    const renumbered = next.map((a, i) => ({ ...a, sort_order: next.length - i }));
    const changed = renumbered.filter((a, i) => a.sort_order !== next[i].sort_order || a.id !== items[i].id);

    setItems(renumbered);
    setMoving(true);
    const sb = getBrowserSupabase();
    const results = await Promise.all(
      changed.map((a) => sb.from("announcements").update({ sort_order: a.sort_order }).eq("id", a.id))
    );
    setMoving(false);
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      setErr(true);
      setMsg(failed.error.message);
      load();
    }
  }

  async function remove(a: Announcement) {
    if (!confirm("Bu duyuru silinsin mi?")) return;
    const sb = getBrowserSupabase();
    const path = a.image_url?.split("/gallery/")[1];
    if (path) await sb.storage.from("gallery").remove([path]);
    await sb.from("announcements").delete().eq("id", a.id);
    if (editing?.id === a.id) reset();
    load();
  }

  return (
    <>
      <form className="panel" onSubmit={save}>
        <h2>{editing ? "Duyuruyu düzenle" : "Yeni duyuru"}</h2>
        <div className="field">
          <label htmlFor="a-title">Başlık</label>
          <input id="a-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="a-body">Metin</label>
          <textarea id="a-body" value={body} onChange={(e) => setBody(e.target.value)} />
        </div>

        {editing?.image_url && !file && (
          <div className="field">
            <label>Şimdiki fotoğraf</label>
            <img
              src={editing.image_url}
              alt=""
              style={{ width: 160, borderRadius: 12, opacity: removeImage ? 0.35 : 1 }}
            />
            <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={removeImage}
                onChange={(e) => setRemoveImage(e.target.checked)}
                style={{ width: 20, height: 20 }}
              />
              Fotoğrafı kaldır
            </label>
          </div>
        )}
        <div className="field">
          <label htmlFor="a-image">
            {editing?.image_url ? "Yeni fotoğraf (seçerseniz eskisinin yerine geçer)" : "Fotoğraf (isteğe bağlı)"}
          </label>
          <input
            key={fileKey}
            id="a-image"
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>

        <div className="field">
          <label htmlFor="a-location">Adres (isteğe bağlı)</label>
          <input
            id="a-location"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Örn. Kartal Briç Spor Kulübü, Kartal, İstanbul"
          />
        </div>
        <p className="hint">
          Adres yazarsanız duyuruda &quot;Adres&quot; düğmesi çıkar ve Google Haritalar&apos;da açılır.
          Mekân adı ve ilçeyi birlikte yazmak doğru yeri bulmayı kolaylaştırır.
        </p>

        <div className="field">
          <label htmlFor="a-event">Kayıt bağlantısı (isteğe bağlı)</label>
          <select id="a-event" value={eventId} onChange={(e) => setEventId(e.target.value)}>
            <option value="">Yok</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.title}</option>
            ))}
          </select>
        </div>
        <p className="hint">
          Bir kayıt seçerseniz duyuruda &quot;Kayıt ol&quot; ve &quot;Kayıt olanlar&quot; düğmeleri çıkar.
          Kayıt oluşturmak için Kayıtlar sekmesini kullanın.
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <button className="btn-admin" disabled={busy}>
            {busy ? "Kaydediliyor..." : editing ? "Değişiklikleri kaydet" : "Yayınla"}
          </button>
          {editing && (
            <button type="button" className="tab" onClick={reset} disabled={busy}>
              Vazgeç
            </button>
          )}
        </div>
        {msg && <p className={`msg${err ? " err" : ""}`}>{msg}</p>}
      </form>

      <div className="panel">
        <h2>Yayındaki duyurular</h2>
        {items.length > 1 && (
          <p className="hint" style={{ margin: "-8px 0 16px" }}>
            Oklarla sırayı değiştirin. Sitede bu listedeki sırayla, en üstteki ilk görünür.
          </p>
        )}
        {items.length === 0 ? (
          <p>Henüz duyuru yok.</p>
        ) : (
          <ul className="list">
            {items.map((a, i) => (
              <li key={a.id}>
                <div className="order-btns">
                  <button
                    className="btn-arrow"
                    aria-label={`${a.title}: yukarı taşı`}
                    disabled={i === 0 || moving}
                    onClick={() => move(i, -1)}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
                  </button>
                  <button
                    className="btn-arrow"
                    aria-label={`${a.title}: aşağı taşı`}
                    disabled={i === items.length - 1 || moving}
                    onClick={() => move(i, 1)}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                  </button>
                </div>
                {a.image_url && (
                  <img
                    src={a.image_url}
                    alt=""
                    style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 10, flexShrink: 0 }}
                  />
                )}
                <div className="meta" style={{ flex: 1 }}>
                  <strong>{a.title}</strong>
                  <span>{formatDate(a.published_at)}</span>
                </div>
                <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                  <button className="btn-edit" onClick={() => startEdit(a)}>Düzenle</button>
                  <button className="btn-del" onClick={() => remove(a)}>Sil</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

type EventItem = { id: string; title: string; event_date: string | null; is_open: boolean; capacity: number | null; main_slots: number | null };
type Reg = { id: string; event_id: string; p1_name: string; p2_name: string };

const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

function Registrations() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [regs, setRegs] = useState<Reg[]>([]);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [cap, setCap] = useState("160");
  const [openId, setOpenId] = useState<string | null>(null);
  // Düzenlenen kayıt ve formdaki isimler
  const [editId, setEditId] = useState<string | null>(null);
  const [e1, setE1] = useState("");
  const [e2, setE2] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);

  const load = useCallback(async () => {
    const sb = getBrowserSupabase();
    const [{ data: ev }, { data: rg }] = await Promise.all([
      sb.from("registration_events").select("id,title,event_date,is_open,capacity,main_slots").order("created_at", { ascending: false }),
      sb.from("registrations").select("id,event_id,p1_name,p2_name").order("created_at", { ascending: true }),
    ]);
    setEvents((ev as EventItem[]) ?? []);
    setRegs((rg as Reg[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addEvent(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await getBrowserSupabase()
      .from("registration_events")
      .insert({ title: title.trim(), event_date: date || null, capacity: cap ? Number(cap) : null });
    setErr(!!error);
    if (error) return setMsg(error.message);
    setTitle("");
    setDate("");
    setMsg("Kayıt oluşturuldu. Duyuru eklerken bu kaydı seçebilirsiniz.");
    load();
  }

  async function changeCapacity(ev: EventItem) {
    const v = prompt("Kontenjan (çift sayısı). Sınırsız için boş bırakın.", ev.capacity ? String(ev.capacity) : "");
    if (v === null) return;
    const n = v.trim() === "" ? null : Number(v);
    if (n !== null && (!Number.isInteger(n) || n <= 0)) {
      setErr(true);
      return setMsg("Kontenjan pozitif bir tam sayı olmalı.");
    }
    const { error } = await getBrowserSupabase().from("registration_events").update({ capacity: n }).eq("id", ev.id);
    setErr(!!error);
    setMsg(error ? error.message : "Kontenjan güncellendi.");
    load();
  }

  async function changeMain(ev: EventItem) {
    const v = prompt(
      "Asil kontenjan (çift sayısı). Bundan sonraki kayıtlar yedek listede görünür. Yedek yoksa boş bırakın.",
      ev.main_slots ? String(ev.main_slots) : ""
    );
    if (v === null) return;
    const n = v.trim() === "" ? null : Number(v);
    if (n !== null && (!Number.isInteger(n) || n <= 0)) {
      setErr(true);
      return setMsg("Asil kontenjan pozitif bir tam sayı olmalı.");
    }
    const { error } = await getBrowserSupabase().from("registration_events").update({ main_slots: n }).eq("id", ev.id);
    setErr(!!error);
    setMsg(error ? error.message : "Asil kontenjan güncellendi.");
    load();
  }

  async function toggleOpen(ev: EventItem) {
    await getBrowserSupabase().from("registration_events").update({ is_open: !ev.is_open }).eq("id", ev.id);
    load();
  }

  async function removeEvent(ev: EventItem) {
    if (!confirm(`"${ev.title}" ve tüm kayıtları silinsin mi?`)) return;
    await getBrowserSupabase().from("registration_events").delete().eq("id", ev.id);
    load();
  }

  function startEdit(r: Reg) {
    setEditId(r.id);
    setE1(r.p1_name);
    setE2(r.p2_name);
    setMsg("");
  }

  async function saveEdit(r: Reg) {
    const clean = (x: string) => x.trim().replace(/\s+/g, " ");
    const a = clean(e1);
    const b = clean(e2);
    setErr(true);
    if (a.length < 3 || b.length < 3) return setMsg("İsimler en az 3 harf olmalı.");
    if (a.toLowerCase() === b.toLowerCase()) return setMsg("İki oyuncu aynı kişi olamaz.");
    setSaving(true);
    // Sadece isimler değişir; kayıt sırası (kayıt zamanı) aynı kalır.
    const { error } = await getBrowserSupabase().from("registrations").update({ p1_name: a, p2_name: b }).eq("id", r.id);
    setSaving(false);
    if (error) {
      return setMsg(error.code === "23505" ? "Bu çift bu turnuvada zaten kayıtlı." : `Kaydedilemedi: ${error.message}`);
    }
    setErr(false);
    setMsg(`Kayıt güncellendi: ${a} / ${b}`);
    setEditId(null);
    load();
  }

  async function removeReg(r: Reg) {
    if (!confirm(`${r.p1_name} / ${r.p2_name} kaydı silinsin mi?`)) return;
    await getBrowserSupabase().from("registrations").delete().eq("id", r.id);
    load();
  }

  async function copyLink(ev: EventItem) {
    const link = `${window.location.origin}/kayit/${ev.id}`;
    try {
      await navigator.clipboard.writeText(link);
      setErr(false);
      setMsg("Kayıt bağlantısı kopyalandı.");
    } catch {
      setErr(false);
      setMsg(link);
    }
  }

  return (
    <>
      <form className="panel" onSubmit={addEvent}>
        <h2>Yeni kayıt oluştur</h2>
        <div className="field">
          <label htmlFor="e-title">Turnuva adı</label>
          <input id="e-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="e-date">Turnuva tarihi (isteğe bağlı)</label>
          <input id="e-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="e-cap">Kontenjan, çift sayısı (boş = sınırsız)</label>
          <input id="e-cap" type="number" min={1} step={1} value={cap} onChange={(e) => setCap(e.target.value)} />
        </div>
        <button className="btn-admin">Oluştur</button>
        {msg && <p className={`msg${err ? " err" : ""}`}>{msg}</p>}
      </form>

      {events.length === 0 ? (
        <div className="panel"><p>Henüz kayıt oluşturulmadı.</p></div>
      ) : (
        events.map((ev) => {
          const list = regs.filter((r) => r.event_id === ev.id);
          const counts = new Map<string, number>();
          for (const r of list) {
            for (const n of [norm(r.p1_name), norm(r.p2_name)]) counts.set(n, (counts.get(n) ?? 0) + 1);
          }
          return (
            <div className="panel" key={ev.id}>
              <h2>{ev.title}</h2>
              <p className="hint" style={{ margin: "-8px 0 16px" }}>
                {ev.event_date ? `${formatDate(ev.event_date)} · ` : ""}
                {list.length}{ev.capacity ? ` / ${ev.capacity}` : ""} çift
                {ev.main_slots ? ` (asil ${ev.main_slots}, yedek ${Math.max(0, list.length - ev.main_slots)})` : ""}
                {" · "}kayıt {ev.is_open ? "açık" : "kapalı"}
              </p>
              {ev.capacity && <Occupancy used={list.length} capacity={ev.capacity} mainSlots={ev.main_slots} />}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                <button className="tab" onClick={() => setOpenId(openId === ev.id ? null : ev.id)}>
                  {openId === ev.id ? "Listeyi gizle" : "Kayıtları gör"}
                </button>
                <button className="tab" onClick={() => copyLink(ev)}>Bağlantıyı kopyala</button>
                <button className="tab" onClick={() => changeCapacity(ev)}>Kontenjan</button>
                <button className="tab" onClick={() => changeMain(ev)}>Asil / yedek</button>
                <button className="tab" onClick={() => toggleOpen(ev)}>
                  {ev.is_open ? "Kaydı kapat" : "Kaydı aç"}
                </button>
                <button className="btn-del" onClick={() => removeEvent(ev)}>Sil</button>
              </div>
              {openId === ev.id &&
                (list.length === 0 ? (
                  <p>Henüz kayıt yok.</p>
                ) : (
                  <ul className="list">
                    {list.map((r, i) => {
                      const dup = (counts.get(norm(r.p1_name)) ?? 0) > 1 || (counts.get(norm(r.p2_name)) ?? 0) > 1;
                      return (
                        <li
                          key={r.id}
                          style={ev.main_slots && i === ev.main_slots ? { borderTop: "4px solid #1d1a24", paddingTop: 12 } : undefined}
                        >
                          {editId === r.id ? (
                            <form
                              className="reg-edit"
                              onSubmit={(e) => {
                                e.preventDefault();
                                saveEdit(r);
                              }}
                            >
                              <span className="reg-edit-no">{i + 1}.</span>
                              <input value={e1} onChange={(e) => setE1(e.target.value)} maxLength={80} aria-label="1. oyuncu" autoFocus />
                              <input value={e2} onChange={(e) => setE2(e.target.value)} maxLength={80} aria-label="2. oyuncu" />
                              <div className="reg-edit-actions">
                                <button className="btn-admin" disabled={saving}>{saving ? "Kaydediliyor..." : "Kaydet"}</button>
                                <button type="button" className="tab" onClick={() => setEditId(null)}>Vazgeç</button>
                              </div>
                              {msg && err && <p className="msg err" style={{ flexBasis: "100%", margin: 0 }}>{msg}</p>}
                            </form>
                          ) : (
                            <>
                              <div className="meta" style={{ flex: 1 }}>
                                <strong>
                                  {i + 1}. {r.p1_name} / {r.p2_name}
                                </strong>
                                {ev.main_slots && i >= ev.main_slots && <span className="badge">Yedek {i - ev.main_slots + 1}</span>}
                                {dup && <span className="badge">Tekrar eden isim, kontrol edin</span>}
                              </div>
                              <button className="tab" onClick={() => startEdit(r)}>Düzenle</button>
                              <button className="btn-del" onClick={() => removeReg(r)}>Sil</button>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ))}
            </div>
          );
        })
      )}
    </>
  );
}

type LinkSettingProps = {
  settingKey: string;
  title: string;
  label: string;
  hint: string;
  savedText: string;
  clearedText: string;
  defaultUrl?: string;
};

// Bir site ayarındaki bağlantıyı (site_settings tablosunda) düzenler.
// Kayıt hiç yoksa defaultUrl gösterilir; boş kaydedilirse sitede ilgili düğme gizlenir.
function LinkSetting({ settingKey, title, label, hint, savedText, clearedText, defaultUrl }: LinkSettingProps) {
  const [url, setUrl] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);

  useEffect(() => {
    getBrowserSupabase()
      .from("site_settings")
      .select("value")
      .eq("key", settingKey)
      .maybeSingle()
      .then(({ data }) => {
        const row = data as { value: string } | null;
        setUrl(row ? row.value : defaultUrl ?? "");
      });
  }, [settingKey, defaultUrl]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    let value = url.trim();
    if (value && !/^https?:\/\//i.test(value)) value = `https://${value}`;
    const { error } = await getBrowserSupabase()
      .from("site_settings")
      .upsert({ key: settingKey, value });
    setErr(!!error);
    setUrl(value);
    setMsg(error ? error.message : value ? savedText : clearedText);
  }

  const id = `link-${settingKey}`;
  return (
    <form className="panel" onSubmit={save}>
      <h2>{title}</h2>
      <div className="field">
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          type="url"
          inputMode="url"
          placeholder="https://..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      </div>
      <p className="hint">{hint}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
        <button className="btn-admin">Kaydet</button>
        {url && /^https?:\/\//i.test(url) && (
          <a href={url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 14, fontWeight: 700, color: "var(--purple)" }}>
            Bağlantıyı dene
          </a>
        )}
      </div>
      {msg && <p className={`msg${err ? " err" : ""}`}>{msg}</p>}
    </form>
  );
}

function ResultsAndRankings() {
  return (
    <>
      <TournamentUpload />
      <LivePanel />
      <PlayerList />
      <LinkSetting
        settingKey="results_url"
        title="Dış sonuç sayfası (isteğe bağlı)"
        label="Başka sitedeki sonuç adresi"
        hint={"Sitedeki \"Sonuçlar\" düğmeleri artık kulübün kendi sonuç sayfasına (/sonuclar) gider. Buraya bir adres girerseniz o sayfanın altında \"Diğer sonuçlar\" bağlantısı olarak görünür."}
        savedText="Kaydedildi."
        clearedText="Bağlantı kaldırıldı."
      />
      <LinkSetting
        settingKey="ranking_current_url"
        title="Kulüp güncel sıralaması"
        label="Federasyon güncel sıralama adresi"
        hint={"Ana sayfadaki \"Kulüp sıralaması\" bölümünde \"Güncel sıralama\" düğmesi bu adrese gider. Boş bırakırsanız düğme görünmez."}
        savedText="Kaydedildi."
        clearedText="Bağlantı kaldırıldı, düğme sitede gizlenir."
        defaultUrl={DEFAULT_RANKING_CURRENT_URL}
      />
      <LinkSetting
        settingKey="ranking_season_url"
        title="Kulüp sezon sıralaması"
        label="Federasyon sezon sıralaması adresi"
        hint={"\"Sezon sıralaması\" düğmesi bu adrese gider. Yeni sezon başlayınca federasyon sayfasından yeni yılın adresini kopyalayıp buraya yapıştırın."}
        savedText="Kaydedildi."
        clearedText="Bağlantı kaldırıldı, düğme sitede gizlenir."
        defaultUrl={DEFAULT_RANKING_SEASON_URL}
      />
    </>
  );
}

type AdminTournament = { id: string; title: string; played_on: string };

const PAGE_SIZE = 4;

// Skor programının .txt / Lehman .xml çıktısı + .dup dosyasından turnuva sonuç sayfası oluşturur.
function TournamentUpload() {
  // Yayındaki sonuçlar: en yeni 4'ü, altında sayfa numaraları
  const [items, setItems] = useState<AdminTournament[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  // Yükleme formu
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [data, setData] = useState<TournamentData | null>(null);
  const [txtName, setTxtName] = useState("");
  const [dupName, setDupName] = useState("");
  const [txt, setTxt] = useState<string | null>(null);
  const [dup, setDup] = useState<Uint8Array | null>(null);
  const [inputKey, setInputKey] = useState(0); // artınca dosya seçicileri sıfırlanır
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const load = useCallback(async (p: number) => {
    const from = p * PAGE_SIZE;
    const { data, count } = await getBrowserSupabase()
      .from("tournaments")
      .select("id,title,played_on", { count: "exact" })
      .not("data", "is", null)
      .order("played_on", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
    setItems((data as AdminTournament[]) ?? []);
    setTotal(count ?? 0);
  }, []);
  useEffect(() => {
    load(page);
  }, [load, page]);

  // Her dosya seçiminde iki dosyayı yeniden okuyup önizleme üretir.
  useEffect(() => {
    if (!txt) {
      setData(null);
      return;
    }
    try {
      setData(buildTournament(txt, dup));
      setMsg("");
      setErr(false);
    } catch (e) {
      setData(null);
      setErr(true);
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }, [txt, dup]);

  // Dosya adından tarih ve parti numarası: "24-11-2026-2.xml" ya da "2026-11-24"
  function guessFromName(name: string) {
    const dmy = /(\d{1,2})\D{1,2}(\d{1,2})\D{1,2}(20\d\d)(?:-(\d+))?/.exec(name);
    const ymd = /(20\d\d)[-_.]?(\d\d)[-_.]?(\d\d)/.exec(name);
    if (dmy) {
      setDate((d) => d || `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`);
      if (dmy[4]) setTitle((t) => t || `Lehman ${Number(dmy[4])}`);
    } else if (ymd) {
      setDate((d) => d || `${ymd[1]}-${ymd[2]}-${ymd[3]}`);
    }
  }

  async function pickTxt(f: File | undefined) {
    if (!f) return;
    setTxtName(f.name);
    const buf = new Uint8Array(await f.arrayBuffer());
    // Dosya UTF-8 değilse Türkçe Windows kodlamasıyla oku.
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(buf);
    } catch {
      text = new TextDecoder("windows-1254").decode(buf);
    }
    // Lehman XML'inde tarih dosyanın içinde yazar; varsa onu kullan
    const xmlDate = /<date>(\d{4}-\d{2}-\d{2})<\/date>/.exec(text);
    if (xmlDate) setDate((d) => d || xmlDate[1]);
    guessFromName(f.name);
    setTxt(text);
  }

  async function pickDup(f: File | undefined) {
    if (!f) return;
    setDupName(f.name);
    guessFromName(f.name);
    setDup(new Uint8Array(await f.arrayBuffer()));
  }

  function resetForm() {
    setTitle("");
    setDate("");
    setTxt(null);
    setDup(null);
    setTxtName("");
    setDupName("");
    setInputKey((k) => k + 1);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !date || !title.trim()) return;
    setBusy(true);
    const sb = getBrowserSupabase();
    // Aynı gün kulüpteki sunucunun yayınladığı canlı (geçici) sonuç varsa resmî sonuç onun yerine geçer;
    // böylece sonuç sayfasının adresi değişmez ve "Canlı" işareti kalkar.
    const { data: liveRows } = await sb
      .from("tournaments")
      .select("id,title")
      .eq("played_on", date)
      .eq("live", true);
    const lives = (liveRows as { id: string; title: string }[] | null) ?? [];
    const target =
      lives.length === 1
        ? lives[0]
        : lives.find((l) => l.title.trim().toLocaleLowerCase("tr-TR") === title.trim().toLocaleLowerCase("tr-TR"));
    let error: { message: string } | null;
    if (target && confirm(`Bu tarihte "${target.title}" için canlı (geçici) sonuç var. Resmî sonuç onun yerine geçsin mi?\n\n"İptal" derseniz ayrı bir sonuç olarak eklenir.`)) {
      ({ error } = await sb
        .from("tournaments")
        .update({ title: title.trim(), played_on: date, data, live: false })
        .eq("id", target.id));
    } else {
      ({ error } = await sb.from("tournaments").insert({ title: title.trim(), played_on: date, data }));
    }
    setBusy(false);
    if (error) {
      setErr(true);
      setMsg(error.message);
      return;
    }
    const published = `${title.trim()} (${formatDate(date)})`;
    resetForm();
    setErr(false);
    setMsg(`${published} yayınlandı. Sonuç sayfası en geç 1 dakika içinde sitede görünür.`);
    if (page === 0) load(0);
    else setPage(0);
  }

  async function remove(t: AdminTournament) {
    if (!confirm(`"${t.title}" (${formatDate(t.played_on)}) sonuçları silinsin mi?`)) return;
    const { error, count } = await getBrowserSupabase().from("tournaments").delete({ count: "exact" }).eq("id", t.id);
    if (error || count === 0) {
      setErr(true);
      setMsg(error ? `Silinemedi: ${error.message}` : "Silinemedi: kayıt bulunamadı ya da silme yetkisi yok (oturumu kapatıp yeniden girin).");
      return;
    }
    setErr(false);
    setMsg(`"${t.title}" silindi.`);
    // Sayfadaki son kayıt silindiyse bir önceki sayfaya dön
    if (items.length === 1 && page > 0) setPage(page - 1);
    else load(page);
  }

  const ns = data?.pairs.find((p) => p.dir === "NS" && p.rank === 1);
  const ew = data?.pairs.find((p) => p.dir === "EW" && p.rank === 1);
  const withHands = data?.boards.filter((b) => b.hands).length ?? 0;

  // Sayfa numaraları: ilk, son ve bulunulan sayfanın çevresi
  const pageNumbers: (number | "…")[] = [];
  for (let i = 0; i < pages; i++) {
    if (i === 0 || i === pages - 1 || Math.abs(i - page) <= 1) pageNumbers.push(i);
    else if (pageNumbers[pageNumbers.length - 1] !== "…") pageNumbers.push("…");
  }

  return (
    <>
      <form className="panel" onSubmit={save}>
        <h2>Turnuva sonucu yükle</h2>
        <p className="hint" style={{ margin: "0 0 16px" }}>
          Skor programının sonuç dosyasını (.txt; Lehman turnuvasında .xml) ve dağıtım dosyasını (.dup) seçin. Sonuçlar
          kartalbric.com/sonuclar takviminde, seçtiğiniz tarihte görünür.
        </p>
        <div className="field">
          <label htmlFor="t-txt">Sonuç dosyası (.txt ya da Lehman .xml)</label>
          <input
            key={`txt-${inputKey}`}
            id="t-txt"
            type="file"
            accept=".txt,.xml,text/plain,text/xml,application/xml"
            onChange={(e) => pickTxt(e.target.files?.[0])}
          />
          {txtName && <span className="hint" style={{ margin: 0 }}>{txtName}</span>}
        </div>
        <div className="field">
          <label htmlFor="t-dup">El dosyası (.dup, isteğe bağlı)</label>
          <input key={`dup-${inputKey}`} id="t-dup" type="file" accept=".dup" onChange={(e) => pickDup(e.target.files?.[0])} />
          {dupName && <span className="hint" style={{ margin: 0 }}>{dupName}</span>}
        </div>
        <div className="field">
          <label htmlFor="t-title">Turnuva adı</label>
          <input
            id="t-title"
            placeholder="ör. Lehman 1 ya da Pazar Simultane"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="t-date">Oynandığı tarih</label>
          <input id="t-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>

        {data && (
          <div className="panel" style={{ background: "var(--tint)", marginBottom: 16 }}>
            <strong>Önizleme</strong>
            <p className="hint" style={{ margin: "6px 0 0" }}>
              {data.pairs.length} çift · {data.boards.length} board ·{" "}
              {withHands > 0 ? `${withHands} board'un eli var` : "eller yok (.dup seçilmedi)"}
              <br />
              {data.kind === "lehman" && `Lehman turnuvası · ${data.players?.length ?? 0} oyuncu`}
              {data.kind === "lehman" && <br />}
              {ns && `K-G 1.: ${ns.names.join(" - ")} (${data.kind === "lehman" ? `${ns.imp} IMP` : `%${ns.pct.toFixed(2)}`})`}
              <br />
              {ew && `D-B 1.: ${ew.names.join(" - ")} (${data.kind === "lehman" ? `${ew.imp} IMP` : `%${ew.pct.toFixed(2)}`})`}
            </p>
          </div>
        )}

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn-admin" disabled={busy || !data || !date || !title.trim()}>
            {busy ? "Yayınlanıyor..." : "Yayınla"}
          </button>
          {(txtName || dupName || title || date) && (
            <button type="button" className="btn-edit" onClick={resetForm} disabled={busy}>
              Temizle
            </button>
          )}
        </div>
        {msg && <p className={`msg${err ? " err" : ""}`}>{msg}</p>}
      </form>

      {total > 0 && (
        <div className="panel">
          <h2>
            Yayındaki sonuçlar <span className="hint" style={{ fontWeight: 400 }}>({total})</span>
          </h2>
          <ul className="list">
            {items.map((t) => (
              <li key={t.id}>
                <div className="meta" style={{ flex: 1 }}>
                  <strong>{t.title}</strong>
                  <span>{formatDate(t.played_on)}</span>
                </div>
                <a
                  className="btn-edit"
                  style={{ display: "inline-flex", alignItems: "center" }}
                  href={`/sonuclar/${t.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Gör
                </a>
                <button className="btn-del" onClick={() => remove(t)}>
                  Sil
                </button>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav className="pager" aria-label="Sayfalar">
              <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Önceki sayfa">
                ‹
              </button>
              {pageNumbers.map((n, i) =>
                n === "…" ? (
                  <span key={`gap-${i}`} className="gap">…</span>
                ) : (
                  <button type="button" key={n} className={n === page ? "on" : undefined} onClick={() => setPage(n)}>
                    {n + 1}
                  </button>
                )
              )}
              <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label="Sonraki sayfa">
                ›
              </button>
            </nav>
          )}
        </div>
      )}
    </>
  );
}

// ---- Canlı sonuç ----

// Yayın ayarı tarayıcıda (IndexedDB) saklanır: sayfa yenilense de aynı dosyayla devam edilebilir.
type LiveJob = { handle: FileSystemFileHandle; title: string; date: string };
type LiveStatus = {
  lastSuccess?: Date;
  lastError?: string;
  results?: number;
  pairs?: number;
  warnings?: string[];
  fileTime?: Date;
  progress?: string;
};

// Dosya 10 saniyede bir kontrol edilir; yalnızca değiştiyse (yeni skor) sıralama yeniden gönderilir.
// Yeni skor gelmese de 5 dakikada bir gönderilir, yoksa sitede "Canlı" rozeti 15 dakika sonra "Geçici"ye döner.
const LIVE_CHECK_MS = 10 * 1000;
const LIVE_HEARTBEAT_MS = 5 * 60 * 1000;

function idb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("kartalbric-admin", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("kv");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("kv", mode);
      const req = fn(tx.objectStore("kv"));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => reject(req.error);
    };
  });
}
const loadJob = () => idb<LiveJob | undefined>("readonly", (s) => s.get("live")).catch(() => undefined);
const saveJob = (job: LiveJob) => idb("readwrite", (s) => s.put(job, "live"));
const clearJob = () => idb("readwrite", (s) => s.delete("live")).catch(() => undefined);

function istanbulDate(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" });
}

// Oyun sırasında geçici sıralamayı yayınlar. Bu sayfa kulüpteki bilgisayarda (Chrome/Edge) açık kalmalı:
// tarayıcı, skor programının .bws dosyası her değiştiğinde (yeni skor) yeniden okur, sıralamayı hesaplar ve siteye yazar.
// Board sonuçları gönderilmez. Oyun bitince her zamanki gibi skor programının sonucu yüklenir; o, canlı kaydın yerine geçer.
function LivePanel() {
  const supported = typeof window !== "undefined" && "showOpenFilePicker" in window;
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(istanbulDate());
  const [handle, setHandle] = useState<FileSystemFileHandle | null>(null);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState<LiveJob | null>(null); // yarıda kalmış yayın (sayfa yenilendi)
  const [status, setStatus] = useState<LiveStatus>({});
  const [msg, setMsg] = useState("");
  const jobRef = useRef<LiveJob | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wakeRef = useRef<{ release: () => Promise<void> } | null>(null);
  const busyRef = useRef(false);
  const keyRef = useRef<string | null>(null); // yayınlanan turnuvanın anahtarı (durdurunca silmek için)
  // Son başarılı gönderimde dosyanın değişme zamanı/boyutu: dosya aynıysa yeniden göndermeye gerek yok.
  const sentRef = useRef<{ modified: number; size: number; at: number } | null>(null);

  useEffect(() => {
    loadJob().then((j) => j && setPaused(j));
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      wakeRef.current?.release().catch(() => {});
    };
  }, []);

  // Ekran açık kalsın (bilgisayar uyursa yayın durur). Sekme tekrar görünür olunca yeniden istenir.
  const keepAwake = useCallback(async () => {
    try {
      const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
      if (wl) wakeRef.current = await wl.request("screen");
    } catch {
      /* izin verilmezse sorun değil */
    }
  }, []);
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible" && jobRef.current) keepAwake();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [keepAwake]);

  // Dosyayı okuyup her bölüm için sıralamayı yazar. force=false iken dosya son gönderimden beri
  // değişmediyse (ve 5 dakika dolmadıysa) hiçbir şey yapmaz.
  const publish = useCallback(async (finished: boolean, force = true) => {
    const job = jobRef.current;
    if (!job || busyRef.current) return;
    busyRef.current = true;
    try {
      const file = await job.handle.getFile();
      const sent = sentRef.current;
      if (!force && !finished && sent && sent.modified === file.lastModified && sent.size === file.size
          && Date.now() - sent.at < LIVE_HEARTBEAT_MS) {
        return;
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const [{ readBws }, { computeFieldRanking }] = await Promise.all([import("@/lib/bws-file"), import("@/lib/live-ranking")]);
      const bws = readBws(bytes);
      if (!bws.sections.length) throw new Error("Dosyada bölüm yok. Doğru .bws dosyasını seçtiğinizden emin olun.");
      // Birden çok grup (A, B, C ...) tek alan olarak hesaplanır ve tek turnuva olarak yayınlanır:
      // board'lar tüm gruplarda karşılaştırılır, Magic Contest'in yaptığı gibi.
      const r = computeFieldRanking(bws.sections);
      const p = r.progress;
      const liveKey = `${bws.sessionGuid || file.name}:${r.sections.join("")}`;
      keyRef.current = liveKey;
      const { error } = await getBrowserSupabase().rpc("publish_live", {
        p_live_key: liveKey,
        p_title: job.title,
        p_played_on: job.date,
        p_data: { singleWinner: r.singleWinner, finished, results: r.results, pairs: r.pairs, ...p },
      });
      if (error) throw new Error(error.message);
      sentRef.current = { modified: file.lastModified, size: file.size, at: Date.now() };
      setStatus({
        lastSuccess: new Date(), results: r.results, pairs: r.pairs.length, warnings: r.warnings, fileTime: new Date(file.lastModified),
        progress: `${r.sections.length > 1 ? `${r.sections.length} grup · ` : ""}raunt ${p.round}/${p.rounds} · ${p.boardsScored}/${p.boardsTotal} board`,
      });
    } catch (e) {
      // Skor programı tam o anda dosyaya yazıyorsa okuma başarısız olabilir; bir sonraki turda tekrar denenir.
      const text = e instanceof Error ? e.message : String(e);
      setStatus((s) => ({ ...s, lastError: `${new Date().toLocaleTimeString("tr-TR")}: ${text}` }));
    } finally {
      busyRef.current = false;
    }
  }, []);

  const begin = useCallback(async (job: LiveJob) => {
    jobRef.current = job;
    await saveJob(job);
    setRunning(true);
    setPaused(null);
    setStatus({});
    sentRef.current = null;
    await keepAwake();
    await publish(false);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => publish(false, false), LIVE_CHECK_MS);
  }, [keepAwake, publish]);

  async function pickFile() {
    try {
      const [h] = await (window as unknown as { showOpenFilePicker: (o: object) => Promise<FileSystemFileHandle[]> }).showOpenFilePicker({
        types: [{ description: "Bridgemate dosyası", accept: { "application/octet-stream": [".bws"] } }],
        multiple: false,
      });
      setHandle(h);
      setMsg("");
    } catch {
      /* vazgeçildi */
    }
  }

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (!handle || !title.trim() || !date) return;
    await begin({ handle, title: title.trim(), date });
  }

  async function resume() {
    if (!paused) return;
    const h = paused.handle as FileSystemFileHandle & { requestPermission?: (o: { mode: "read" }) => Promise<PermissionState> };
    const perm = h.requestPermission ? await h.requestPermission({ mode: "read" }) : "granted";
    if (perm !== "granted") {
      setMsg("Dosyayı okuma izni verilmedi. Yayına devam etmek için izin verin ya da dosyayı yeniden seçin.");
      return;
    }
    setTitle(paused.title);
    setDate(paused.date);
    setHandle(paused.handle);
    await begin(paused);
  }

  async function stop() {
    if (!confirm("Canlı yayın durdurulsun mu? Geçici sıralama siteden kaldırılır; oyun bitince resmî sonucu her zamanki gibi yükleyin.")) return;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    setMsg("");
    // Geçici sonuç siteden silinir (resmî sonuç yüklenmişse ona dokunulmaz).
    if (keyRef.current) {
      const { error } = await getBrowserSupabase().rpc("stop_live", { p_live_key: keyRef.current });
      if (error) {
        setMsg(`Yayın durdu ama geçici sonuç siteden kaldırılamadı: ${error.message}`);
      }
    }
    jobRef.current = null;
    await clearJob();
    await wakeRef.current?.release().catch(() => {});
    wakeRef.current = null;
    setRunning(false);
    setMsg((m) => m || "Yayın durduruldu; geçici sonuç siteden kaldırıldı.");
  }

  async function discardPaused() {
    await clearJob();
    setPaused(null);
  }

  const t = (d?: Date) => (d ? d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : "");

  return (
    <div className="panel">
      <h2>Canlı sonuç</h2>
      <p className="hint" style={{ margin: "0 0 16px" }}>
        Turnuva sırasında geçici sıralamayı sitede yayınlar; takvimde turnuvanın yanında &quot;Canlı&quot; yazar.
        Bu sayfayı <strong>kulüpteki bilgisayarda</strong> (Chrome ya da Edge) açın, skor programının .bws dosyasını seçin
        ve turnuva bitene kadar açık bırakın. Her yeni skordan sonra sıralama birkaç saniye içinde güncellenir; board sonuçları oyun bitene kadar
        yayınlanmaz. Oyun bitince yayını durdurun (geçici sıralama siteden kalkar) ve her zamanki gibi sonuç dosyasını
        yükleyin.
      </p>

      {!supported && (
        <p className="msg err">Bu tarayıcı dosyayı sürekli okuyamıyor. Canlı yayın için Chrome ya da Edge kullanın.</p>
      )}

      {supported && paused && !running && (
        <div className="panel" style={{ background: "var(--tint)", marginBottom: 16 }}>
          <strong>Yarıda kalmış yayın: {paused.title}</strong>
          <p className="hint" style={{ margin: "6px 0 12px" }}>
            Dosya: {paused.handle.name}. Sayfa yenilendiği için yayın durdu.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn-admin" onClick={resume}>Yayına devam et</button>
            <button className="btn-edit" onClick={discardPaused}>Vazgeç</button>
          </div>
        </div>
      )}

      {supported && !running && (
        <form onSubmit={start}>
          <div className="field">
            <label htmlFor="lv-title">Turnuva adı</label>
            <input id="lv-title" placeholder="ör. Pazar Simultane" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={80} />
          </div>
          <div className="field">
            <label htmlFor="lv-date">Tarih</label>
            <input id="lv-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div className="field">
            <label>Skor dosyası (.bws)</label>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <button type="button" className="btn-edit" onClick={pickFile}>Dosya seç</button>
              <span className="hint" style={{ margin: 0 }}>{handle ? handle.name : "Seçilmedi"}</span>
            </div>
          </div>
          <button className="btn-admin" disabled={!handle || !title.trim() || !date}>Yayını başlat</button>
        </form>
      )}

      {running && (
        <div>
          <p style={{ margin: "0 0 8px" }}>
            <span className="live-dot" /> <strong>Yayında:</strong> {jobRef.current?.title} ({jobRef.current?.handle.name})
          </p>
          <p className="hint" style={{ margin: "0 0 12px" }}>
            {status.lastSuccess
              ? `Son gönderim ${t(status.lastSuccess)} · ${status.results} sonuç · ${status.pairs} çift · ${status.progress} · dosya ${t(status.fileTime)}'de değişti`
              : "İlk gönderim yapılıyor..."}
          </p>
          {status.lastError && (
            <p className="msg err" style={{ margin: "0 0 12px" }}>
              Son deneme başarısız ({status.lastError}). Bir sonraki turda tekrar denenecek.
            </p>
          )}
          {!!status.warnings?.length && (
            <details style={{ marginBottom: 12 }}>
              <summary className="hint" style={{ margin: 0 }}>{status.warnings.length} uyarı</summary>
              <ul className="hint">{status.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
            </details>
          )}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn-edit" onClick={() => publish(false)}>Şimdi güncelle</button>
            <button className="btn-del" onClick={stop}>Yayını durdur</button>
          </div>
          <p className="hint" style={{ margin: "12px 0 0" }}>
            Bu sekmeyi kapatmayın ve bilgisayarı uyku moduna almayın. Kapanırsa sayfayı açıp &quot;Yayına devam et&quot;e basın.
          </p>
        </div>
      )}
      {msg && <p className="msg">{msg}</p>}
    </div>
  );
}

type PlayerRow = { number: string; name: string; source: string };

// Numara: yalnızca rakam. 5 haneliyse plaka kodunun baştaki sıfırı eklenir (federasyon 063085'i 63085 gösterir).
function normalizeNumber(raw: string): string {
  const n = raw.replace(/\D/g, "");
  return n.length === 5 ? n.padStart(6, "0") : n;
}

// Basit CSV okuyucu: virgül ya da noktalı virgül, tırnaklı alanlar. İlk satır başlık.
function parseCsv(text: string): string[][] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const sep = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  return lines.map((line) => {
    const out: string[] = [];
    let cur = "";
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') q = false;
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === sep) { out.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  });
}

// CSV satırlarını oyuncuya çevirir. Başlıkta "numara" ve ("ad" + "soyad") ya da "isim"/"ad soyad" olmalı.
function playersFromCsv(text: string): PlayerRow[] {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error("Dosyada oyuncu bulunamadı.");
  const head = rows[0].map((h) => h.toLocaleLowerCase("tr-TR").trim());
  const col = (...names: string[]) => head.findIndex((h) => names.includes(h));
  const iNo = col("numara", "no", "federasyon no", "id");
  const iAd = col("ad", "adı");
  const iSoyad = col("soyad", "soyadı");
  const iIsim = col("isim", "ad soyad", "adı soyadı", "name");
  if (iNo < 0 || (iIsim < 0 && (iAd < 0 || iSoyad < 0))) {
    throw new Error('Başlık satırında "numara" ile "ad" ve "soyad" (ya da "isim") sütunları olmalı.');
  }
  const out = new Map<string, PlayerRow>();
  for (const r of rows.slice(1)) {
    const number = normalizeNumber(r[iNo] ?? "");
    const raw = iIsim >= 0 ? r[iIsim] ?? "" : `${r[iAd] ?? ""} ${r[iSoyad] ?? ""}`;
    const name = formatName(raw);
    if (number && name) out.set(number, { number, name, source: "federasyon" });
  }
  return [...out.values()];
}

// Canlı sıralamada isimler için oyuncu listesi (federasyon numarası -> ad soyad). Yalnızca yöneticiler görür.
function PlayerList() {
  const [count, setCount] = useState<number | null>(null);
  const [pending, setPending] = useState<PlayerRow[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [inputKey, setInputKey] = useState(0);
  const [no, setNo] = useState("");
  const [name, setName] = useState("");
  const [q, setQ] = useState("");
  const [found, setFound] = useState<PlayerRow[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadCount = useCallback(async () => {
    const { count } = await getBrowserSupabase().from("players").select("number", { count: "exact", head: true });
    setCount(count ?? 0);
  }, []);
  useEffect(() => {
    loadCount();
  }, [loadCount]);

  const report = (text: string, isErr = false) => {
    setMsg(text);
    setErr(isErr);
  };

  async function pickCsv(f: File | undefined) {
    if (!f) return;
    setFileName(f.name);
    const buf = new Uint8Array(await f.arrayBuffer());
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(buf);
    } catch {
      text = new TextDecoder("windows-1254").decode(buf);
    }
    try {
      const list = playersFromCsv(text);
      setPending(list);
      report(`${list.length} oyuncu okundu. Yüklemek için "Listeyi yükle"ye basın.`);
    } catch (e) {
      setPending(null);
      report(e instanceof Error ? e.message : String(e), true);
    }
  }

  async function uploadCsv() {
    if (!pending?.length) return;
    setBusy(true);
    const sb = getBrowserSupabase();
    const now = new Date().toISOString();
    for (let i = 0; i < pending.length; i += 500) {
      const chunk = pending.slice(i, i + 500).map((p) => ({ ...p, updated_at: now }));
      const { error } = await sb.from("players").upsert(chunk, { onConflict: "number" });
      if (error) {
        setBusy(false);
        report(error.message, true);
        return;
      }
    }
    setBusy(false);
    report(`${pending.length} oyuncu yüklendi (var olanlar güncellendi).`);
    setPending(null);
    setFileName("");
    setInputKey((k) => k + 1);
    loadCount();
  }

  async function addOne(e: React.FormEvent) {
    e.preventDefault();
    const number = normalizeNumber(no);
    const full = formatName(name);
    if (!number || !full) return;
    setBusy(true);
    const { error } = await getBrowserSupabase()
      .from("players")
      .upsert({ number, name: full, source: "manuel", updated_at: new Date().toISOString() }, { onConflict: "number" });
    setBusy(false);
    if (error) return report(error.message, true);
    report(`${number} - ${full} kaydedildi. Canlı sıralamada birkaç dakika içinde görünür.`);
    setNo("");
    setName("");
    loadCount();
  }

  async function search(e?: React.FormEvent) {
    e?.preventDefault();
    const t = q.trim();
    if (!t) return setFound([]);
    const sb = getBrowserSupabase().from("players").select("number,name,source").limit(20);
    const { data } = /^\d+$/.test(t)
      ? await sb.like("number", `${t}%`).order("number")
      : await sb.ilike("name", `%${t.replace(/[%_]/g, "")}%`).order("name");
    setFound((data as PlayerRow[]) ?? []);
  }

  async function remove(p: PlayerRow) {
    if (!confirm(`${p.number} - ${p.name} listeden silinsin mi?`)) return;
    await getBrowserSupabase().from("players").delete().eq("number", p.number);
    setFound((f) => f.filter((x) => x.number !== p.number));
    loadCount();
  }

  return (
    <div className="panel">
      <h2>
        Oyuncu listesi{" "}
        {count !== null && <span className="hint" style={{ fontWeight: 400 }}>({count})</span>}
      </h2>
      <p className="hint" style={{ margin: "0 0 16px" }}>
        Canlı sıralamada oyuncuların adı bu listeden gelir (oyuncular Bridgemate&apos;e ya da telefona federasyon
        numarasını girer). Listede olmayan numara sıralamada &quot;Oyuncu 123456&quot; olarak görünür. Liste sitede
        herkese açık değildir.
      </p>

      <div className="field">
        <label htmlFor="pl-csv">Liste dosyası (.csv: numara, ad, soyad)</label>
        <input key={`csv-${inputKey}`} id="pl-csv" type="file" accept=".csv,text/csv" onChange={(e) => pickCsv(e.target.files?.[0])} />
        {fileName && <span className="hint" style={{ margin: 0 }}>{fileName}</span>}
      </div>
      <button className="btn-admin" onClick={uploadCsv} disabled={busy || !pending?.length}>
        {busy && pending ? "Yükleniyor..." : "Listeyi yükle"}
      </button>

      <form onSubmit={addOne} style={{ marginTop: 24 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Oyuncu ekle / düzelt</h3>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <div className="field" style={{ flex: "0 1 160px" }}>
            <label htmlFor="pl-no">Federasyon numarası</label>
            <input id="pl-no" inputMode="numeric" placeholder="063085" value={no} onChange={(e) => setNo(e.target.value)} required />
          </div>
          <div className="field" style={{ flex: "1 1 220px" }}>
            <label htmlFor="pl-name">Ad soyad</label>
            <input id="pl-name" placeholder="Murat Güngör" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
        </div>
        <button className="btn-admin" disabled={busy || !no.trim() || !name.trim()}>Kaydet</button>
      </form>

      <form onSubmit={search} style={{ marginTop: 24 }}>
        <div className="field">
          <label htmlFor="pl-q">Listede ara (numara ya da isim)</label>
          <input id="pl-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ör. 411219 ya da Güngör" />
        </div>
        <button className="btn-edit">Ara</button>
      </form>
      {found.length > 0 && (
        <ul className="list" style={{ marginTop: 16 }}>
          {found.map((p) => (
            <li key={p.number}>
              <div className="meta" style={{ flex: 1 }}>
                <strong>{p.name}</strong>
                <span>
                  {p.number} · {p.source === "manuel" ? "elle eklendi" : "federasyon listesi"}
                </span>
              </div>
              <button className="btn-edit" onClick={() => { setNo(p.number); setName(p.name); }}>Düzelt</button>
              <button className="btn-del" onClick={() => remove(p)}>Sil</button>
            </li>
          ))}
        </ul>
      )}
      {msg && <p className={`msg${err ? " err" : ""}`}>{msg}</p>}
    </div>
  );
}

// Telefon fotoğraflarını yüklemeden önce küçültür (en uzun kenar 1600 px).
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
}

type AdminAlbum = { id: string; title: string; album_date: string | null; sort_order: number };
type AdminPhoto = {
  id: string;
  url: string;
  caption: string | null;
  album_id: string | null;
  sort_order: number;
  created_at: string;
};

const storagePath = (url: string) => url.split("/gallery/")[1];

async function uploadToGallery(file: File): Promise<string> {
  const sb = getBrowserSupabase();
  const blob = await shrink(file);
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await sb.storage
    .from("gallery")
    .upload(path, blob, { contentType: blob.type || "image/jpeg" });
  if (error) throw new Error(error.message);
  return sb.storage.from("gallery").getPublicUrl(path).data.publicUrl;
}

function Gallery() {
  const [albums, setAlbums] = useState<AdminAlbum[]>([]);
  const [photos, setPhotos] = useState<AdminPhoto[]>([]);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const sb = getBrowserSupabase();
    const [{ data: al, error: alErr }, { data: ph }] = await Promise.all([
      sb
        .from("gallery_albums")
        .select("id,title,album_date,sort_order")
        .order("sort_order", { ascending: false })
        .order("created_at", { ascending: false }),
      sb
        .from("photos")
        .select("id,url,caption,album_id,sort_order,created_at")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);
    if (alErr) {
      setErr(true);
      setMsg("Albüm tablosu bulunamadı. Supabase'de galeri SQL'ini çalıştırdınız mı?");
    }
    setAlbums((al as AdminAlbum[]) ?? []);
    setPhotos((ph as AdminPhoto[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function report(e: unknown) {
    setErr(true);
    setMsg(e instanceof Error ? e.message : String(e));
  }

  async function createAlbum(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const top = albums.reduce((m, a) => Math.max(m, a.sort_order ?? 0), 0) + 1;
    const { error } = await getBrowserSupabase()
      .from("gallery_albums")
      .insert({ title: title.trim(), album_date: date || null, sort_order: top });
    if (error) return report(error.message);
    setTitle("");
    setDate("");
    setErr(false);
    setMsg("Albüm oluşturuldu. Aşağıdan fotoğraf ekleyebilirsiniz.");
    load();
  }

  async function moveAlbum(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= albums.length) return;
    const next = [...albums];
    [next[index], next[target]] = [next[target], next[index]];
    const renumbered = next.map((a, i) => ({ ...a, sort_order: next.length - i }));
    setAlbums(renumbered);
    setBusy(true);
    const sb = getBrowserSupabase();
    const results = await Promise.all(
      renumbered.map((a) => sb.from("gallery_albums").update({ sort_order: a.sort_order }).eq("id", a.id))
    );
    setBusy(false);
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      report(failed.error.message);
      load();
    }
  }

  async function deleteAlbum(album: AdminAlbum) {
    const inside = photos.filter((p) => p.album_id === album.id);
    if (!confirm(`"${album.title}" albümü ve içindeki ${inside.length} fotoğraf silinsin mi?`)) return;
    const sb = getBrowserSupabase();
    const paths = inside.map((p) => storagePath(p.url)).filter(Boolean) as string[];
    if (paths.length) await sb.storage.from("gallery").remove(paths);
    const { error } = await sb.from("gallery_albums").delete().eq("id", album.id);
    if (error) return report(error.message);
    load();
  }

  const loose = photos.filter((p) => !p.album_id);

  return (
    <>
      <form className="panel" onSubmit={createAlbum}>
        <h2>Yeni albüm</h2>
        <div className="field">
          <label htmlFor="al-title">Albüm başlığı</label>
          <input
            id="al-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn. Sezon Açılış Turnuvası"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="al-date">Tarih (isteğe bağlı)</label>
          <input id="al-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <button className="btn-admin">Albüm oluştur</button>
        {msg && <p className={`msg${err ? " err" : ""}`}>{msg}</p>}
      </form>

      {albums.length === 0 && (
        <div className="panel">
          <p>Henüz albüm yok. Önce yukarıdan bir albüm oluşturun.</p>
        </div>
      )}

      {albums.map((album, i) => (
        <AlbumPanel
          key={album.id}
          album={album}
          photos={photos.filter((p) => p.album_id === album.id)}
          canUp={i > 0 && !busy}
          canDown={i < albums.length - 1 && !busy}
          onUp={() => moveAlbum(i, -1)}
          onDown={() => moveAlbum(i, 1)}
          onDelete={() => deleteAlbum(album)}
          onChanged={load}
          onError={report}
        />
      ))}

      {loose.length > 0 && (
        <div className="panel">
          <h2>Albümsüz fotoğraflar</h2>
          <p className="hint" style={{ margin: "-8px 0 16px" }}>
            Bunlar albümler eklenmeden önce yüklenen fotoğraflar. Sitede &quot;Diğer fotoğraflar&quot; başlığı
            altında görünürler. İsterseniz bir albüme taşıyın.
          </p>
          <div className="thumbs">
            {loose.map((p) => (
              <PhotoTile
                key={p.id}
                photo={p}
                albums={albums}
                onChanged={load}
                onError={report}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function AlbumPanel({
  album,
  photos,
  canUp,
  canDown,
  onUp,
  onDown,
  onDelete,
  onChanged,
  onError,
}: {
  album: AdminAlbum;
  photos: AdminPhoto[];
  canUp: boolean;
  canDown: boolean;
  onUp: () => void;
  onDown: () => void;
  onDelete: () => void;
  onChanged: () => void;
  onError: (e: unknown) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(album.title);
  const [date, setDate] = useState(album.album_date ?? "");
  const [caption, setCaption] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [fileKey, setFileKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [moving, setMoving] = useState(false);

  async function saveInfo(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await getBrowserSupabase()
      .from("gallery_albums")
      .update({ title: title.trim(), album_date: date || null })
      .eq("id", album.id);
    if (error) return onError(error.message);
    setEditing(false);
    onChanged();
  }

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (files.length === 0) return;
    setUploading(true);
    const sb = getBrowserSupabase();
    let order = photos.reduce((m, p) => Math.max(m, p.sort_order ?? 0), 0);
    try {
      for (const file of files) {
        const url = await uploadToGallery(file);
        order += 1;
        const { error } = await sb.from("photos").insert({
          url,
          caption: caption.trim() || null,
          album_id: album.id,
          sort_order: order,
        });
        if (error) throw new Error(error.message);
      }
      setCaption("");
      setFiles([]);
      setFileKey((k) => k + 1);
    } catch (err) {
      onError(err);
    }
    setUploading(false);
    onChanged();
  }

  async function movePhoto(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    [next[index], next[target]] = [next[target], next[index]];
    setMoving(true);
    const sb = getBrowserSupabase();
    const results = await Promise.all(
      next.map((p, i) => sb.from("photos").update({ sort_order: i + 1 }).eq("id", p.id))
    );
    setMoving(false);
    const failed = results.find((r) => r.error);
    if (failed?.error) onError(failed.error.message);
    onChanged();
  }

  return (
    <div className="panel">
      <div className="album-admin-head">
        <div className="order-btns">
          <button className="btn-arrow" aria-label={`${album.title}: yukarı taşı`} disabled={!canUp} onClick={onUp}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
          </button>
          <button className="btn-arrow" aria-label={`${album.title}: aşağı taşı`} disabled={!canDown} onClick={onDown}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>
        </div>
        <div className="meta" style={{ flex: 1, minWidth: 0 }}>
          <h2 style={{ margin: 0 }}>{album.title}</h2>
          <span className="hint" style={{ margin: 0 }}>
            {album.album_date ? `${formatDate(album.album_date)} · ` : ""}
            {photos.length} fotoğraf
            {photos.length === 0 ? " · fotoğraf eklenene kadar sitede görünmez" : ""}
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          <button className="btn-edit" onClick={() => setEditing((v) => !v)}>
            {editing ? "Vazgeç" : "Düzenle"}
          </button>
          <button className="btn-del" onClick={onDelete}>Sil</button>
        </div>
      </div>

      {editing && (
        <form onSubmit={saveInfo} style={{ marginTop: 16 }}>
          <div className="field">
            <label htmlFor={`t-${album.id}`}>Albüm başlığı</label>
            <input id={`t-${album.id}`} value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor={`d-${album.id}`}>Tarih (isteğe bağlı)</label>
            <input id={`d-${album.id}`} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <button className="btn-admin">Kaydet</button>
        </form>
      )}

      <form onSubmit={upload} className="album-upload">
        <div className="field">
          <label htmlFor={`c-${album.id}`}>Fotoğraf açıklaması</label>
          <input
            id={`c-${album.id}`}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Örn. Genel 1."
          />
        </div>
        <div className="field">
          <label htmlFor={`f-${album.id}`}>Fotoğraf</label>
          <input
            key={fileKey}
            id={`f-${album.id}`}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
        </div>
        <p className="hint">
          Her fotoğrafı açıklamasıyla tek tek ekleyin (Genel 1., Mix 1., Kadın 1. gibi). Birden fazla seçerseniz
          hepsine aynı açıklama yazılır, sonra aşağıdan tek tek değiştirebilirsiniz.
        </p>
        <button className="btn-admin" disabled={uploading || files.length === 0}>
          {uploading ? "Yükleniyor..." : "Fotoğrafı ekle"}
        </button>
      </form>

      {photos.length > 0 && (
        <div className="thumbs" style={{ marginTop: 20 }}>
          {photos.map((p, i) => (
            <PhotoTile
              key={p.id}
              photo={p}
              onChanged={onChanged}
              onError={onError}
              onLeft={i > 0 && !moving ? () => movePhoto(i, -1) : undefined}
              onRight={i < photos.length - 1 && !moving ? () => movePhoto(i, 1) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function PhotoTile({
  photo,
  albums,
  onChanged,
  onError,
  onLeft,
  onRight,
}: {
  photo: AdminPhoto;
  albums?: AdminAlbum[];
  onChanged: () => void;
  onError: (e: unknown) => void;
  onLeft?: () => void;
  onRight?: () => void;
}) {
  const [caption, setCaption] = useState(photo.caption ?? "");
  const [saved, setSaved] = useState(false);
  const dirty = caption.trim() !== (photo.caption ?? "");

  useEffect(() => {
    setCaption(photo.caption ?? "");
  }, [photo.caption]);

  async function saveCaption() {
    if (!dirty) return;
    const { error } = await getBrowserSupabase()
      .from("photos")
      .update({ caption: caption.trim() || null })
      .eq("id", photo.id);
    if (error) return onError(error.message);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
    onChanged();
  }

  async function moveTo(albumId: string) {
    if (!albumId) return;
    const { error } = await getBrowserSupabase().from("photos").update({ album_id: albumId }).eq("id", photo.id);
    if (error) return onError(error.message);
    onChanged();
  }

  async function remove() {
    if (!confirm("Bu fotoğraf silinsin mi?")) return;
    const sb = getBrowserSupabase();
    const path = storagePath(photo.url);
    if (path) await sb.storage.from("gallery").remove([path]);
    const { error } = await sb.from("photos").delete().eq("id", photo.id);
    if (error) return onError(error.message);
    onChanged();
  }

  const showArrows = onLeft !== undefined || onRight !== undefined || albums === undefined;

  return (
    <div className="thumb">
      <img src={photo.url} alt={photo.caption ?? "Galeri fotoğrafı"} />
      <label className="sr-only" htmlFor={`cap-${photo.id}`}>Açıklama</label>
      <input
        id={`cap-${photo.id}`}
        className="cap-input"
        value={caption}
        placeholder="Açıklama yok"
        onChange={(e) => setCaption(e.target.value)}
        onBlur={saveCaption}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
        }}
      />
      {saved && <span className="saved">Kaydedildi</span>}
      {albums && albums.length > 0 && (
        <select
          className="cap-input"
          aria-label="Albüme taşı"
          value=""
          onChange={(e) => moveTo(e.target.value)}
        >
          <option value="">Albüme taşı...</option>
          {albums.map((a) => (
            <option key={a.id} value={a.id}>{a.title}</option>
          ))}
        </select>
      )}
      <div className="thumb-actions">
        {showArrows && albums === undefined && (
          <>
            <button className="btn-arrow" aria-label="Sola taşı" disabled={!onLeft} onClick={onLeft}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
            </button>
            <button className="btn-arrow" aria-label="Sağa taşı" disabled={!onRight} onClick={onRight}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          </>
        )}
        <button className="btn-del" style={{ marginLeft: "auto" }} onClick={remove}>Sil</button>
      </div>
    </div>
  );
}

// Ana sayfadaki kayan yazı: metin + tıklanınca gidilecek bağlantı. Metin boşsa şerit gizlenir.
function TickerSetting() {
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);

  useEffect(() => {
    const sb = getBrowserSupabase();
    sb.from("site_settings")
      .select("key,value")
      .in("key", ["ticker_text", "ticker_url"])
      .then(({ data }) => {
        const rows = (data as { key: string; value: string }[]) ?? [];
        const get = (k: string) => rows.find((r) => r.key === k);
        setText(get("ticker_text")?.value ?? DEFAULT_TICKER_TEXT);
        setUrl(get("ticker_url")?.value ?? DEFAULT_TICKER_URL);
      });
    sb.from("registration_events")
      .select("id,title,event_date,is_open")
      .order("created_at", { ascending: false })
      .then(({ data }) => setEvents((data as EventItem[]) ?? []));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    let link = url.trim();
    // Sitenin kendi adresi verilirse kısa yol olarak sakla.
    link = link.replace(/^https?:\/\/(www\.)?kartalbric\.com/i, "");
    if (link && !link.startsWith("/") && !link.startsWith("#") && !/^https?:\/\//i.test(link)) {
      link = `https://${link}`;
    }
    const { error } = await getBrowserSupabase()
      .from("site_settings")
      .upsert([
        { key: "ticker_text", value: text.trim() },
        { key: "ticker_url", value: link },
      ]);
    setErr(!!error);
    setUrl(link);
    setMsg(
      error
        ? error.message
        : text.trim()
          ? "Kaydedildi. Kayan yazı sitede en geç 1 dakika içinde güncellenir."
          : "Kayan yazı kapatıldı, sitede görünmez."
    );
  }

  return (
    <form className="panel" onSubmit={save}>
      <h2>Kayan yazı</h2>
      <div className="field">
        <label htmlFor="tk-text">Metin</label>
        <input id="tk-text" value={text} onChange={(e) => setText(e.target.value)} maxLength={200} />
      </div>
      <div className="field">
        <label htmlFor="tk-url">Tıklanınca gidilecek adres</label>
        <input id="tk-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="/kayit/... veya https://..." />
      </div>
      {events.length > 0 && (
        <div className="field">
          <label htmlFor="tk-event">Ya da bir kayıt sayfası seçin</label>
          <select
            id="tk-event"
            value=""
            onChange={(e) => e.target.value && setUrl(`/kayit/${e.target.value}`)}
          >
            <option value="">Seçin...</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.title}</option>
            ))}
          </select>
        </div>
      )}
      <p className="hint">
        Logonun altında kayar. Kapatmak için metni silip kaydedin. Bağlantı bir kayıt sayfasıysa yazının
        sonunda &quot;Kayıt ol&quot; düğmesi görünür.
      </p>
      <button className="btn-admin">Kaydet</button>
      {msg && <p className={`msg${err ? " err" : ""}`}>{msg}</p>}
    </form>
  );
}

function ContactSettings() {
  const [values, setValues] = useState({ address: "", phone: "", email: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);

  useEffect(() => {
    getBrowserSupabase()
      .from("site_settings")
      .select("key,value")
      .then(({ data }) => {
        const next = { address: "", phone: "", email: "" };
        for (const row of (data as { key: string; value: string }[]) ?? []) {
          if (row.key in next) next[row.key as keyof typeof next] = row.value;
        }
        setValues(next);
      });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await getBrowserSupabase()
      .from("site_settings")
      .upsert(Object.entries(values).map(([key, value]) => ({ key, value: value.trim() })));
    setErr(!!error);
    setMsg(error ? error.message : "Kaydedildi. Sitede en geç 1 dakika içinde görünür.");
  }

  return (
    <form className="panel" onSubmit={save}>
      <h2>İletişim bilgileri</h2>
      <div className="field">
        <label htmlFor="c-address">Adres</label>
        <textarea id="c-address" value={values.address} onChange={(e) => setValues({ ...values, address: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="c-phone">Telefon</label>
        <input id="c-phone" type="tel" value={values.phone} onChange={(e) => setValues({ ...values, phone: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="c-email">E-posta</label>
        <input id="c-email" type="email" value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} />
      </div>
      <button className="btn-admin">Kaydet</button>
      {msg && <p className={`msg${err ? " err" : ""}`}>{msg}</p>}
    </form>
  );
}
