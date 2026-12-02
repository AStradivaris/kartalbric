"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Canlı sonuç sayfası: sıralamayı 20 saniyede bir yeniler (sayfa yeniden yüklenmeden).
export default function LiveRefresh({ seconds = 20 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const h = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(h);
  }, [router, seconds]);
  return null;
}
