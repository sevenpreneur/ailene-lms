import DemoDayAnnouncementAILN from "@/components/pages/DemoDayAnnouncementAILN";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Finalis Demo Day",
  description: "Pengumuman delapan finalis Demo Day Ailene.",
  alternates: { canonical: "/demo-day" },
  robots: { index: false, follow: true },
  openGraph: {
    title: "Finalis Demo Day",
    description: "Pengumuman delapan finalis Demo Day Ailene.",
    url: "/demo-day",
    images: ["/demo-day-stage.webp"],
  },
};

export default function DemoDayAnnouncementPage() {
  return <DemoDayAnnouncementAILN />;
}
