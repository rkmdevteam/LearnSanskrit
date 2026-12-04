"use client";

import { useState } from "react";

export default function TextFileUpload({
  onParsed,
}: {
  onParsed: (blocks: string[]) => void;
}) {
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handle(list: FileList | null) {
    const file = Array.from(list ?? []).find(
      (f) => /\.txt$/i.test(f.name) || f.type.startsWith("text/"),
    );
    if (!file) return;
    const text = await file.text();
    const blocks = text
      .split(/\r?\n[ \t]*\r?\n/)
      .map((b) => b.trim())
      .filter(Boolean);
    if (!blocks.length) {
      setError("No text found — separate each page's text with a blank line.");
      return;
    }
    setError(null);
    onParsed(blocks);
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
      <label className="inline-block cursor-pointer rounded-lg border border-[#e58b43] px-4 py-2 font-semibold text-[#b8601d]">
        Add Sanskrit text from file
        <input
          type="file"
          accept=".txt,text/plain"
          className="hidden"
          onChange={(e) => {
            handle(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      <p className="mt-2 text-[#888]">
        Upload a .txt where each page&apos;s Sanskrit text is separated by a blank
        line. Blocks fill pages in order (1, 2, …) — then drag ⇅ between pages
        to fix any mismatch.
      </p>
      {error && <p className="mt-2 text-red-600">{error}</p>}
    </div>
  );
}
