import { createUploadUrl } from "@/apis/storage";
import { isUploadFolder } from "@/lib/storage-upload";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (
    !isUploadFolder(body?.folder) ||
    typeof body?.file_name !== "string" ||
    !Number.isInteger(body?.size_bytes)
  ) {
    return NextResponse.json(
      { message: "folder, file_name and size_bytes are required" },
      { status: 400 },
    );
  }

  const result = await createUploadUrl({
    folder: body.folder,
    file_name: body.file_name,
    size_bytes: body.size_bytes,
  });
  if (!result.success) {
    return NextResponse.json(
      { message: result.message },
      { status: result.code || 502 },
    );
  }
  return NextResponse.json(result.data, {
    headers: { "Cache-Control": "no-store" },
  });
}
