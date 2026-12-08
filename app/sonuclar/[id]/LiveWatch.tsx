"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "@/lib/supabase-browser";

// Canlı (geçici) sonuç sayfası: tarayıcı 10 saniyede bir veritabanına doğrudan bakar (sayfa önbelleğinden bağımsız).
//  - Yeni skor geldiyse (live_updated_at değişti) sıralama sayfa yeniden yüklenmeden yenilenir.
//  - Yayın durdurulup geçici sonuç silindiyse sayfa hemen "Canlı yayın sona erdi" ekranına döner.
//  - Resmî sonuç yüklendiyse (live = false) sayfa resmî sonuçla yeniden açılır.
export default function LiveWatch({ id, updatedAt, seconds = 10 }: { id: string; updatedAt: string; seconds?: number }) {
  const router = useRouter();
  const [ended, setEnded] = useState(false);
  const last = useRef(updatedAt);

  useEffect(() => {
    let stopped = false;
    const check = async () => {
      if (stopped || document.visibilityState !== "visible") return;
      const { data, error } = await getBrowserSupabase()
        .from("tournaments")
        .select("live,live_updated_at")
        .eq("id", id)
        .maybeSingle();
      if (stopped || error) return; // bağlantı yoksa bir sonraki turda tekrar
      if (!data) {
        setEnded(true);
        stopped = true;
        return;
      }
      if (data.live === false) {
        stopped = true;
        window.location.reload(); // resmî sonuç geldi
        return;
      }
      if (data.live_updated_at && data.live_updated_at !== last.current) {
        last.current = data.live_updated_at;
        router.refresh();
      }
    };
    const h = setInterval(check, seconds * 1000);
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearInterval(h);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [id, seconds, router]);

  if (!ended) return null;
  return (
    <div className="live-ended" role="alertdialog" aria-live="assertive">
      <div className="live-ended-box">
        <h2>Canlı yayın sona erdi</h2>
        <p>Geçici sıralama kaldırıldı. Resmî sonuçlar oyun bitince yayınlanacak.</p>
        <a href="/sonuclar" className="live-ended-btn">Sonuç takvimine dön</a>
      </div>
    </div>
  );
}
