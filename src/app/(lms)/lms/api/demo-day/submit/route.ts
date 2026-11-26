import { submitDemoDay } from "@/apis/demo-day";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (
    typeof body?.project_id !== "string" ||
    typeof body?.video_url !== "string" ||
    typeof body?.ppt_url !== "string" ||
    typeof body?.outcome_url !== "string" ||
    typeof body?.green_data_only !== "boolean" ||
    (body?.outcome_file_url !== null &&
      typeof body?.outcome_file_url !== "string")
  ) {
    return NextResponse.json({ message: "Invalid submission" }, { status: 400 });
  }
  const result = await submitDemoDay({
    project_id: body.project_id,
    video_url: body.video_url,
    ppt_url: body.ppt_url,
    outcome_url: body.outcome_url,
    outcome_file_url: body.outcome_file_url,
    green_data_only: body.green_data_only,
  });
  if (!result.success) {
    return NextResponse.json(
      { message: result.message },
      { status: result.code || 502 },
    );
  }
  return NextResponse.json(result.data);
}
