import { getDemoDayState } from "@/apis/demo-day";
import DemoDayStudentAILN from "@/components/pages/DemoDayStudentAILN";
import { Metadata } from "next";

export const metadata: Metadata = { title: "Demo Day" };

export default async function StudentDemoDayPage({
  params,
}: {
  params: Promise<{ project_id: string }>;
}) {
  const { project_id } = await params;
  const state = await getDemoDayState(project_id);
  return (
    <DemoDayStudentAILN
      projectId={project_id}
      initialState={state}
    />
  );
}
