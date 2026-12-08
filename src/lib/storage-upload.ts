// Folders the backend presigns uploads for; rules live in ailene-lms-apis docs/api/storage.md.
export const UPLOAD_FOLDERS = [
  "chapter-tasks",
  "guided-examples",
  "use-case-outcomes",
  "workflow-maps",
  "demo-day/presentations",
  "demo-day/outcomes",
] as const;

export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export function isUploadFolder(value: unknown): value is UploadFolder {
  return UPLOAD_FOLDERS.includes(value as UploadFolder);
}

// Throws on failure so callers can show their own toast; returns the public CDN URL.
export async function uploadPublicFile(
  file: File,
  folder: UploadFolder,
): Promise<string> {
  const presign = await fetch("/api/storage/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      folder,
      file_name: file.name,
      size_bytes: file.size,
    }),
  });
  const body = await presign.json().catch(() => null);
  if (!presign.ok || typeof body?.upload_url !== "string") {
    throw new Error(body?.message ?? `Upload URL request failed (${presign.status})`);
  }

  const upload = await fetch(body.upload_url, {
    method: "PUT",
    headers: body.headers,
    body: file,
  });
  if (!upload.ok) {
    throw new Error(`Upload failed with status ${upload.status}`);
  }
  return body.public_url as string;
}
