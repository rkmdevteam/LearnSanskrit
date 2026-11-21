"use client";

import { useState } from "react";
import { asset } from "@/lib/paths";

type Props = {
  kind: "image" | "audio";
  value: string | null;
  onChange: (path: string | null) => void;
  label: string;
};

export const ACCEPT = {
  image: "image/jpeg,image/png,image/webp",
  audio: "audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/wav",
};

export async function uploadFile(file: File, kind: "image" | "audio"): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  body.append("kind", kind);
  const res = await fetch(asset("/api/admin/upload"), { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Upload failed");
  return data.path;
}

export default function FileUpload({ kind, value, onChange, label }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      onChange(await uploadFile(file, kind));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium">{label}</span>
      {value && kind === "image" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={asset(value)}
          alt=""
          className="h-28 w-36 rounded-lg bg-[#f3e8d6] object-cover"
        />
      )}
      <div className="flex items-center gap-3 text-sm">
        <label className="cursor-pointer rounded-lg border border-[#ddd] bg-white px-3 py-1.5 hover:bg-[#fafafa]">
          {busy ? "Uploading…" : value ? "Replace" : "Choose file"}
          <input
            type="file"
            accept={ACCEPT[kind]}
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload(file);
              e.target.value = "";
            }}
          />
        </label>
        {value && kind === "audio" && (
          <button type="button" className="text-red-600" onClick={() => onChange(null)}>
            Remove
          </button>
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
