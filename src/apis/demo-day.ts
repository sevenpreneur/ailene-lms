import "server-only";

import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import type { DEMO_DAY_RUBRIC } from "@/lib/demo-day";
import { callApi } from "./api";

// Contract: ../ailene-lms-apis/docs/api/demo-day.md
export type DemoDaySubmission = {
  id: number;
  video_url: string;
  ppt_url: string;
  outcome_url: string;
  outcome_file_url: string | null;
  submitted_at: string;
  updated_at: string;
};

export type DemoDayState = {
  submission: DemoDaySubmission | null;
  deadline_at: string;
};

export type DemoDayInput = {
  project_id: string;
  video_url: string;
  ppt_url: string;
  outcome_url: string;
  outcome_file_url: string | null;
  green_data_only: boolean;
};

export type DemoDayEvaluationInput = Record<(typeof DEMO_DAY_RUBRIC)[number]["key"], number> & {
  finalist_id: number;
  notes: string;
};

export type DemoDayEvaluation = DemoDayEvaluationInput & {
  score: number;
  contribution: number;
  updated_at: string;
};

export type DemoDayEvaluationSheet = {
  judge: { name: string; weight: number };
  evaluations: DemoDayEvaluation[];
};

async function sessionToken(): Promise<string | null> {
  return (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? null;
}

async function evaluationCall<T>(path: string, body?: DemoDayEvaluationInput) {
  const token = await sessionToken();
  if (!token) return { success: false, code: 401, status: "UNAUTHORIZED", message: "Not authenticated", data: undefined };
  return callApi<T>(path, { token, body, backend: "lms" });
}

export function getDemoDayEvaluationSheet() {
  return evaluationCall<DemoDayEvaluationSheet>("/api/v2/demo-day/evaluations");
}

export function saveDemoDayEvaluation(input: DemoDayEvaluationInput) {
  return evaluationCall<DemoDayEvaluation>("/api/v2/demo-day/evaluations/save", input);
}

export async function getDemoDayState(
  projectId: string,
): Promise<DemoDayState | null> {
  const token = await sessionToken();
  if (!token) return null;
  const result = await callApi<DemoDayState>("/api/v2/demo-day/submission", {
    method: "POST",
    body: { project_id: projectId },
    token,
    backend: "lms",
  });
  return result.success && result.data ? result.data : null;
}

export async function submitDemoDay(
  input: DemoDayInput,
): Promise<
  | { success: true; data: DemoDaySubmission }
  | { success: false; code: number; message: string }
> {
  const token = await sessionToken();
  if (!token) return { success: false, code: 401, message: "Not authenticated" };
  const result = await callApi<DemoDaySubmission>("/api/v2/demo-day/submit", {
    method: "POST",
    body: input,
    token,
    backend: "lms",
  });
  if (!result.success || !result.data) {
    return {
      success: false,
      code: result.code,
      message: result.message,
    };
  }
  return { success: true, data: result.data };
}
