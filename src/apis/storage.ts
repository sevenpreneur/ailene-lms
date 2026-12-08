import "server-only";

import { cookies } from "next/headers";
import { callApi } from "./api";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import LogError from "@/lib/log-error";
import type { UploadFolder } from "@/lib/storage-upload";

// Contract: ../ailene-lms-apis/docs/api/storage.md

export type UploadUrl = {
  upload_url: string;
  public_url: string;
  content_type: string;
  headers: Record<string, string>;
  expires_at: string;
};

export type UploadUrlResult =
  | { success: true; data: UploadUrl }
  | { success: false; code: number; message: string };

export async function createUploadUrl(input: {
  folder: UploadFolder;
  file_name: string;
  size_bytes: number;
}): Promise<UploadUrlResult> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return { success: false, code: 401, message: "Sesi kamu sudah berakhir." };
  }

  const result = await callApi<UploadUrl>("/api/v2/storage/upload-url", {
    method: "POST",
    body: input,
    token,
    backend: "lms",
  });
  if (!result.success || !result.data) {
    await LogError("createUploadUrl", result.code, result.status, result.message);
    return { success: false, code: result.code, message: result.message };
  }
  return { success: true, data: result.data };
}
