"use client";

import { useState } from "react";
import { ACCEPT, uploadFile } from "@/components/admin/FileUpload";

const byName = (a: File, b: File) =>
  a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });

export default function BulkImageUpload({ onUploaded }: { onUploaded: (paths: string[]) => void }) {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const [over, setOver] = useState(false);

  async function handle(list: FileList | null) {
    const files = Array.from(list ?? [])
      .filter((f) => f.type.startsWith("image/"))
      .sort(byName);
    if (!files.length || progress) return;
    setFailed([]);
    setProgress({ done: 0, total: files.length });
    const paths: (string | null)[] = new Array(files.length).fill(null);
    const errors: string[] = [];
    let next = 0;
    let done = 0;
    const worker = async () => {
      while (next < files.length) {
        const i = next++;
        try {
          paths[i] = await uploadFile(files[i], "image");
        } catch (e) {
          errors.push(`${files[i].name}: ${e instanceof Error ? e.message : "Upload failed"}`);
        }
        setProgress({ done: ++done, total: files.length });
      }
    };
    await Promise.all(Array.from({ length: Math.min(3, files.length) }, worker));
    onUploaded(paths.filter((p): p is string => p !== null));
    setFailed(errors);
    setProgress(null);
  }

  return (
    <div
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setOver(false);
        handle(e.dataTransfer.files);
      }}
      className={`rounded-xl border-2 border-dashed p-5 text-center text-sm ${
        over ? "border-[#e58b43] bg-[#fcf1e5]" : "border-[#e7d9c3] bg-white"
      }`}
    >
      {progress ? (
        <p>
          Uploading images… {progress.done} / {progress.total}
        </p>
      ) : (
        <>
          <label className="inline-block cursor-pointer rounded-lg bg-[#e58b43] px-4 py-2 font-semibold text-white">
            Add pages from images
            <input
              type="file"
              accept={ACCEPT.image}
              multiple
              className="hidden"
              onChange={(e) => {
                handle(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          <p className="mt-2 text-[#888]">
            Select or drop several images: one page is created per image, in file-name order (1, 2, … 10).
          </p>
        </>
      )}
      {failed.length > 0 && (
        <ul className="mt-2 text-left text-red-600">
          {failed.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
