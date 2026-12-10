import DemoDayRevealAILN from "@/components/elements/DemoDayRevealAILN";
import { demoDayFinalists } from "@/lib/demo-day-finalists";

export default function DemoDayAnnouncementAILN() {
  return <DemoDayRevealAILN finalists={demoDayFinalists} />;
}
