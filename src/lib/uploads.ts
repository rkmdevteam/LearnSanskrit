import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { UPLOADS_DIR } from "@/lib/db";

const MB = 1024 * 1024;

const KINDS = {
  image: {
    maxBytes: 5 * MB,
    types: {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    } as Record<string, string>,
  },
  audio: {
    maxBytes: 10 * MB,
    types: {
      "audio/mpeg": "mp3",
      "audio/mp3": "mp3",
      "audio/mp4": "m4a",
      "audio/x-m4a": "m4a",
      "audio/aac": "aac",
      "audio/ogg": "ogg",
      "audio/wav": "wav",
      "audio/x-wav": "wav",
      "audio/wave": "wav",
    } as Record<string, string>,
  },
};

export type UploadKind = keyof typeof KINDS;

export const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  wav: "audio/wav",
};

export async function saveUpload(
  file: File,
  kind: UploadKind,
): Promise<{ path: string } | { error: string }> {
  const rules = KINDS[kind];
  const ext = rules.types[file.type];
  if (!ext) return { error: `Unsupported ${kind} type: ${file.type || "unknown"}` };
  if (file.size > rules.maxBytes) {
    return { error: `File is larger than ${rules.maxBytes / MB} MB` };
  }
  const name = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(
    path.join(UPLOADS_DIR, name),
    Buffer.from(await file.arrayBuffer()),
  );
  return { path: `/media/${name}` };
}

export function uploadPath(name: string): string | null {
  if (!/^[0-9a-f-]{36}\.[a-z0-9]{2,4}$/.test(name)) return null;
  return path.join(UPLOADS_DIR, name);
}
