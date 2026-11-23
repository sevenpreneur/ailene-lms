import AppPageState from "@/components/states/AppPageState";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Latihan AI",
};

// Hidden until this feature moves off the Cloud Run v1 API.
export default function StudentPracticePage() {
  return <AppPageState variant="DEVELOPMENT" />;
}
