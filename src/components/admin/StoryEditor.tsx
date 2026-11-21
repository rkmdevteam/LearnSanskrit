"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import FileUpload from "@/components/admin/FileUpload";
import { asset } from "@/lib/paths";
import type { Story, StoryInput, StoryPage } from "@/lib/stories";
import { useSegmentPlayer } from "@/lib/useSegmentPlayer";

type EditablePage = Omit<StoryPage, "image"> & { key: number; image: string | null };

let nextKey = 1;
const blankPage = (): EditablePage => ({
  key: nextKey++,
  image: null,
  sanskrit: "",
  translation: "",
  audioStart: null,
  audioEnd: null,
});

const round = (n: number) => Math.round(n * 10) / 10;
const input = "w-full rounded-lg border border-[#ddd] bg-white px-3 py-2";

export default function StoryEditor({ story, sections }: { story?: Story; sections: string[] }) {
  const router = useRouter();
  const audioRef = useRef<HTMLAudioElement>(null);
  const { play, stop, playingKey } = useSegmentPlayer(audioRef);

  const [section, setSection] = useState(story?.section ?? "");
  const [title, setTitle] = useState(story?.title ?? "");
  const [slug, setSlug] = useState(story?.slug ?? "");
  const [description, setDescription] = useState(story?.description ?? "");
  const [cover, setCover] = useState<string | null>(story?.cover ?? null);
  const [audio, setAudio] = useState<string | null>(story?.audio ?? null);
  const [visible, setVisible] = useState(story?.visible ?? false);
  const [pages, setPages] = useState<EditablePage[]>(
    story?.pages.map((p) => ({ ...p, key: nextKey++ })) ?? [blankPage()],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updatePage = (key: number, patch: Partial<EditablePage>) =>
    setPages((ps) => ps.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  const move = (index: number, delta: number) =>
    setPages((ps) => {
      const next = [...ps];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item);
      return next;
    });

  const mark = (key: number, field: "audioStart" | "audioEnd") => {
    const t = audioRef.current?.currentTime;
    if (t !== undefined) updatePage(key, { [field]: round(t) });
  };

  const parseTime = (v: string) => (v === "" ? null : Number(v));

  async function save() {
    setSaving(true);
    setError(null);
    stop();
    const body: StoryInput = {
      slug: slug.trim(),
      section,
      title,
      description,
      cover: cover ?? "",
      audio,
      visible,
      pages: pages.map((p) => ({
        image: p.image ?? "",
        sanskrit: p.sanskrit,
        translation: p.translation,
        audioStart: audio ? p.audioStart : null,
        audioEnd: audio ? p.audioEnd : null,
      })),
    };
    try {
      const res = await fetch(asset(story ? `/api/admin/stories/${story.id}` : "/api/admin/stories"), {
        method: story ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      router.push("/admin");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 pb-24">
      <datalist id="sections">
        {sections.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>

      <section className="grid gap-4 rounded-xl border border-[#eee5d6] bg-white p-5 md:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium">Section *</span>
          <input
            value={section}
            onChange={(e) => setSection(e.target.value)}
            list="sections"
            placeholder="e.g. परिवारः (Family)"
            className={input}
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Title *</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            lang="sa"
            placeholder="e.g. मम परिवारः"
            className={input}
          />
        </label>
        <label className="block md:col-span-2">
          <span className="text-sm font-medium">Short description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className={input}
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">URL name</span>
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            placeholder="e.g. my-family (auto if empty)"
            className={input}
          />
          <span className="text-xs text-[#888]">Story link: /sanskrit/stories/{slug || "…"}</span>
        </label>
        <label className="flex items-center gap-2 self-center">
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          <span className="text-sm font-medium">Visible on the website</span>
        </label>
        <FileUpload kind="image" label="Cover image *" value={cover} onChange={setCover} />
        <div className="space-y-2">
          <FileUpload kind="audio" label="Story audio (one file for the whole story)" value={audio} onChange={setAudio} />
          {audio && (
            <>
              <audio ref={audioRef} src={asset(audio)} controls preload="metadata" className="w-full" />
              <p className="text-xs text-[#888]">
                Play the audio and use “Mark start” / “Mark end” on each page to cut its part.
              </p>
            </>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Pages ({pages.length})</h2>
        {pages.map((p, i) => (
          <div key={p.key} className="grid gap-4 rounded-xl border border-[#eee5d6] bg-white p-5 md:grid-cols-[180px_1fr]">
            <div className="space-y-2">
              <div className="text-sm font-semibold">Page {i + 1}</div>
              <FileUpload kind="image" label="Image *" value={p.image} onChange={(image) => updatePage(p.key, { image })} />
            </div>
            <div className="space-y-3">
              <label className="block">
                <span className="text-sm font-medium">Sanskrit text *</span>
                <textarea
                  value={p.sanskrit}
                  onChange={(e) => updatePage(p.key, { sanskrit: e.target.value })}
                  rows={2}
                  lang="sa"
                  className={`${input} text-lg`}
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium">Translation</span>
                <textarea
                  value={p.translation}
                  onChange={(e) => updatePage(p.key, { translation: e.target.value })}
                  rows={2}
                  className={input}
                />
              </label>
              {audio && (
                <div className="flex flex-wrap items-end gap-2 text-sm">
                  {(["audioStart", "audioEnd"] as const).map((field) => (
                    <div key={field} className="flex items-end gap-1">
                      <label>
                        <span className="block text-xs text-[#666]">
                          {field === "audioStart" ? "Start (sec)" : "End (sec)"}
                        </span>
                        <input
                          type="number"
                          min={0}
                          step={0.1}
                          value={p[field] ?? ""}
                          onChange={(e) => updatePage(p.key, { [field]: parseTime(e.target.value) })}
                          className="w-24 rounded border border-[#ddd] px-2 py-1"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => mark(p.key, field)}
                        className="rounded border border-[#ddd] px-2 py-1 hover:bg-[#fafafa]"
                      >
                        Mark {field === "audioStart" ? "start" : "end"}
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    disabled={p.audioStart === null || p.audioEnd === null}
                    onClick={() =>
                      playingKey === p.key ? stop() : play(p.audioStart!, p.audioEnd!, p.key)
                    }
                    className="rounded bg-[#fcf1e5] px-3 py-1 text-[#b8601d] disabled:opacity-40"
                  >
                    {playingKey === p.key ? "■ Stop" : "▶ Play page audio"}
                  </button>
                </div>
              )}
              <div className="flex gap-3 text-sm">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="disabled:opacity-30">
                  ↑ Move up
                </button>
                <button
                  type="button"
                  disabled={i === pages.length - 1}
                  onClick={() => move(i, 1)}
                  className="disabled:opacity-30"
                >
                  ↓ Move down
                </button>
                <button
                  type="button"
                  disabled={pages.length === 1}
                  onClick={() => setPages((ps) => ps.filter((x) => x.key !== p.key))}
                  className="text-red-600 disabled:opacity-30"
                >
                  Remove page
                </button>
              </div>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setPages((ps) => [...ps, blankPage()])}
          className="rounded-lg border border-dashed border-[#e58b43] px-4 py-2 text-sm text-[#b8601d]"
        >
          + Add page
        </button>
      </section>

      <div className="fixed inset-x-0 bottom-0 border-t border-[#eee5d6] bg-white/95 py-3">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-5">
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-lg bg-[#e58b43] px-5 py-2 font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save story"}
          </button>
          <button type="button" onClick={() => router.push("/admin")} className="text-sm text-[#555]">
            Cancel
          </button>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
