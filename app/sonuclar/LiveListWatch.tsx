"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "@/lib/supabase-browser";

// Sonuç takvimi: tarayıcı 15 saniyede bir canlı turnuvaların listesine bakar. Liste değiştiyse (yayın başladı,
// durdurulup silindi ya da resmî sonuç geldi) takvim sayfa yeniden yüklenmeden yenilenir. Takvim sayfası
// önbelleksiz olduğu için yenileme güncel listeyi getirir. (Sayfadaki öğelere elle dokunulmaz: React'in
// yönettiği öğeyi silmek yenilemede "client-side exception" hatasına yol açıyordu.)
export default function LiveListWatch({ liveIds, from, to, seconds = 15 }: { liveIds: string[]; from: string; to: string; seconds?: number }) {
  const router = useRouter();
  const key = [...liveIds].sort().join(",");

  useEffect(() => {
    let stopped = false;
    const check = async () => {
      if (stopped || document.visibilityState !== "visible") return;
      const { data, error } = await getBrowserSupabase().from("tournaments").select("id")
        .eq("live", true)
        .gte("played_on", from) // yalnızca takvimde gösterilen ay
        .lte("played_on", to);
      if (stopped || error || !data) return;
      const now = (data as { id: string }[]).map((r) => r.id).sort().join(",");
      if (now !== key) router.refresh();
    };
    const h = setInterval(check, seconds * 1000);
    return () => {
      stopped = true;
      clearInterval(h);
    };
  }, [key, from, to, seconds, router]);

  return null;
}
