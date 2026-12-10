import DemoDayDrawAILN from "@/components/pages/DemoDayDrawAILN";
import { demoDayFinalists } from "@/lib/demo-day-finalists";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Undian Urutan Tampil Demo Day",
  description: "Undian nomor urutan tampil untuk delapan finalis Demo Day Ailene.",
  alternates: { canonical: "/demo-day/undian" },
  robots: { index: false, follow: true },
};

export default function DemoDayDrawPage() {
  return <DemoDayDrawAILN finalists={demoDayFinalists} />;
}
