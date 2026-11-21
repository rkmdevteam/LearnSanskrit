import fs from "node:fs";
import { Readable } from "node:stream";
import { getDb } from "@/lib/db";
import { MIME_BY_EXT, uploadPath } from "@/lib/uploads";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: { path: string[] } },
) {
  getDb();
  const name = params.path.join("/");
  const file = uploadPath(name);
  if (!file || !fs.existsSync(file)) {
    return new Response("Not found", { status: 404 });
  }
  const size = fs.statSync(file).size;
  const headers: Record<string, string> = {
    "Content-Type": MIME_BY_EXT[name.split(".").pop()!] ?? "application/octet-stream",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
  };

  const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (range) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    }
    const stream = fs.createReadStream(file, { start, end });
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      status: 206,
      headers: {
        ...headers,
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Content-Length": String(end - start + 1),
      },
    });
  }

  const stream = fs.createReadStream(file);
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    headers: { ...headers, "Content-Length": String(size) },
  });
}
