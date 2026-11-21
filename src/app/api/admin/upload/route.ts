import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { saveUpload, type UploadKind } from "@/lib/uploads";

export async function POST(req: Request) {
  getDb();
  const form = await req.formData();
  const file = form.get("file");
  const kind = form.get("kind");
  if (!(file instanceof File) || (kind !== "image" && kind !== "audio")) {
    return NextResponse.json({ error: "Send a file and kind" }, { status: 400 });
  }
  const result = await saveUpload(file, kind as UploadKind);
  return NextResponse.json(result, { status: "error" in result ? 400 : 200 });
}
