"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "@/lib/supabase-browser";

// Sonuç takvimi: takvimde canlı bir turnuva varken tarayıcı 15 saniyede bir veritabanına bakar.
// Yayını durdurulup silinen turnuva takvimden hemen kalkar (sayfa önbelleği beklenmez);
// yeni bir canlı yayın başlarsa ya da resmî sonuç gelirse takvim yenilenir.
export default function LiveListWatch({ liveIds, seconds = 15 }: { liveIds: string[]; seconds?: number }) {
  const router = useRouter();
  const key = liveIds.join(",");

  useEffect(() => {
    const shown = new Set(key ? key.split(",") : []);
    let stopped = false;
    const check = async () => {
      if (stopped || document.visibilityState !== "visible") return;
      const { data, error } = await getBrowserSupabase().from("tournaments").select("id").eq("live", true);
      if (stopped || error || !data) return;
      const now = new Set((data as { id: string }[]).map((r) => r.id));
      let changed = false;
      for (const id of shown) {
        if (!now.has(id)) {
          // Silindi ya da resmî sonuç geldi: canlı kaydı takvimden kaldır.
          document.querySelectorAll(`[data-live-id="${id}"]`).forEach((el) => el.remove());
          shown.delete(id);
          changed = true;
        }
      }
      for (const id of now) if (!shown.has(id)) { shown.add(id); changed = true; }
      if (changed) router.refresh();
    };
    const h = setInterval(check, seconds * 1000);
    return () => {
      stopped = true;
      clearInterval(h);
    };
  }, [key, seconds, router]);

  return null;
}
