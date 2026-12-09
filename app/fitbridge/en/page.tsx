import type { Metadata } from "next";
import FitBridgeLanding from "../FitBridgeLanding";
import { EN } from "../content";

export const metadata: Metadata = {
  title: { absolute: "FitBridge: bidding practice with your partner" },
  description:
    "Practice bridge bidding with your partner whenever you like, build your bidding system together and ask the community about tricky hands. You don't need to be online at the same time. Android, iPhone and web.",
  alternates: {
    canonical: "/fitbridge/en",
    languages: { tr: "/fitbridge", en: "/fitbridge/en", "x-default": "/fitbridge" },
  },
  openGraph: {
    title: "FitBridge: bidding practice with your partner",
    description: "Practice bidding with your partner and build your bidding system together.",
    url: "/fitbridge/en",
    locale: "en_US",
    images: [{ url: "/fitbridge/tile.png", alt: "FitBridge logo" }],
  },
};

export default function FitBridgePageEn() {
  return <FitBridgeLanding c={EN} />;
}
