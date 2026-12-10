import { saveDemoDayEvaluation } from "@/apis/demo-day";
import { DEMO_DAY_EVALUATION_NOTE_LIMIT, DEMO_DAY_RATING_MAX } from "@/lib/demo-day";
import { demoDayFinalists } from "@/lib/demo-day-finalists";
import { NextResponse } from "next/server";
import { z } from "zod";

const rating = z.number().int().min(1).max(DEMO_DAY_RATING_MAX);
const inputSchema = z.object({
  finalist_id: z.number().int().refine((id) => demoDayFinalists.some((finalist) => finalist.id === id)),
  impact: rating,
  working_solution: rating,
  problem_clarity: rating,
  replicability: rating,
  notes: z.string().max(DEMO_DAY_EVALUATION_NOTE_LIMIT).default(""),
});

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return NextResponse.json({ message: "Gunakan format JSON." }, { status: 415 });
  }
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Nilai belum lengkap atau tidak valid." }, { status: 400 });

  const result = await saveDemoDayEvaluation(parsed.data);
  if (!result.success || !result.data) {
    const status = result.code === 400 || result.code === 401 || result.code === 403 ? result.code : 502;
    return NextResponse.json({ message: result.message }, { status });
  }
  return NextResponse.json(result.data, { headers: { "Cache-Control": "private, no-store" } });
}
