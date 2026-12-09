import type { Metadata } from "next";
import FitBridgeLanding from "./FitBridgeLanding";
import { TR } from "./content";

export const metadata: Metadata = {
  title: "FitBridge: ortağınla deklere pratiği",
  description:
    "FitBridge ile ortağınla istediğin zaman deklere pratiği yap, deklere sisteminizi birlikte yaz, takıldığın eli topluluğa sor. Aynı anda çevrimiçi olmanız gerekmez. Android, iPhone ve web.",
  alternates: {
    canonical: "/fitbridge",
    languages: { tr: "/fitbridge", en: "/fitbridge/en", "x-default": "/fitbridge" },
  },
  openGraph: {
    title: "FitBridge: ortağınla deklere pratiği",
    description: "Ortağınla deklere pratiği yap, deklere sisteminizi birlikte yaz.",
    url: "/fitbridge",
    locale: "tr_TR",
    images: [{ url: "/fitbridge/tile.png", alt: "FitBridge logosu" }],
  },
};

export default function FitBridgePage() {
  return <FitBridgeLanding c={TR} />;
}
