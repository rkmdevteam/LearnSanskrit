"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import BulkImageUpload from "@/components/admin/BulkImageUpload";
import FileUpload from "@/components/admin/FileUpload";
import { asset } from "@/lib/paths";
import type { Game, GameCard, GameInput } from "@/lib/games";

type EditableCard = GameCard & { key: number };

let nextKey = 1;
const blankCard = (): EditableCard => ({ key: nextKey++, image: "", text: "" });

const isBlank = (c: EditableCard) => !c.image && !c.text.trim();
const input = "w-full rounded-lg border border-[#ddd] bg-white px-3 py-2";

export default function GameEditor({ game, sections }: { game?: Game; sections: string[] }) {
  const router = useRouter();

  const [section, setSection] = useState(game?.section ?? "");
  const [title, setTitle] = useState(game?.title ?? "");
  const [slug, setSlug] = useState(game?.slug ?? "");
  const [description, setDescription] = useState(game?.description ?? "");
  const [level, setLevel] = useState(game?.level ?? 1);
  const [cover, setCover] = useState<string | null>(game?.cover ?? null);
  const [visible, setVisible] = useState(game?.visible ?? false);
  const [cards, setCards] = useState<EditableCard[]>(
    game?.cards.map((c) => ({ ...c, key: nextKey++ })) ?? [blankCard()],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateCard = (key: number, patch: Partial<EditableCard>) =>
    setCards((cs) => cs.map((c) => (c.key === key ? { ...c, ...patch } : c)));

  const moveTo = (from: number, to: number) =>
    setCards((cs) => {
      const next = [...cs];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  const move = (index: number, delta: number) => moveTo(index, index + delta);

  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const endDrag = () => {
    setDragFrom(null);
    setDragOver(null);
  };

  const addImageCards = (images: string[]) => {
    if (!images.length) return;
    setCards((cs) => {
      const next = [...cs];
      let img = 0;
      for (let i = 0; i < next.length && img < images.length; i++) {
        if (!next[i].image) next[i] = { ...next[i], image: images[img++] };
      }
      const kept = next.filter((c) => !isBlank(c));
      for (; img < images.length; img++) {
        kept.push({ ...blankCard(), image: images[img] });
      }
      return kept;
    });
    setCover((c) => c ?? images[0]);
  };

  async function save() {
    setSaving(true);
    setError(null);
    const body: GameInput = {
      slug: slug.trim(),
      section,
      title,
      description,
      cover: cover ?? "",
      level,
      visible,
      cards: cards.map((c) => ({ image: c.image, text: c.text })),
    };
    try {
      const res = await fetch(asset(game ? `/api/admin/games/${game.id}` : "/api/admin/games"), {
        method: game ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      router.push("/admin/games");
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
        <div className="flex gap-3">
          <label className="block flex-1">
            <span className="text-sm font-medium">Section *</span>
            <input
              value={section}
              onChange={(e) => setSection(e.target.value)}
              list="sections"
              placeholder="e.g. खेलाः (Games)"
              className={input}
            />
          </label>
          <label className="block w-20">
            <span className="text-sm font-medium">Level</span>
            <input
              type="number"
              min={1}
              max={5}
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
              className={input}
            />
          </label>
        </div>
        <label className="block">
          <span className="text-sm font-medium">Title *</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            lang="sa"
            placeholder="e.g. शब्दखेलः"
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
            placeholder="e.g. word-game (auto if empty)"
            className={input}
          />
          <span className="text-xs text-[#888]">Game link: /sanskrit/games/{slug || "…"}</span>
        </label>
        <label className="flex items-center gap-2 self-center">
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          <span className="text-sm font-medium">Visible on the website</span>
        </label>
        <FileUpload kind="image" label="Cover image *" value={cover} onChange={setCover} />
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Cards ({cards.length})</h2>
          {cards.length > 1 && (
            <span className="text-xs text-[#888]">Drag ⠿ or use Move up / Move down to reorder.</span>
          )}
        </div>
        <BulkImageUpload onUploaded={addImageCards} />
        {cards.map((c, i) => (
          <div
            key={c.key}
            data-card
            onDragOver={(e) => {
              if (dragFrom === null) return;
              e.preventDefault();
              setDragOver(i);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragFrom !== null && dragFrom !== i) moveTo(dragFrom, i);
              endDrag();
            }}
            className={`grid gap-4 rounded-xl border bg-white p-5 md:grid-cols-[180px_1fr] ${
              dragOver === i && dragFrom !== i ? "border-[#e58b43] ring-2 ring-[#e58b43]/40" : "border-[#eee5d6]"
            } ${dragFrom === i ? "opacity-50" : ""}`}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span
                  draggable
                  onDragStart={(e) => {
                    setDragFrom(i);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(i));
                    const card = e.currentTarget.closest("[data-card]");
                    if (card) e.dataTransfer.setDragImage(card, 20, 20);
                  }}
                  onDragEnd={endDrag}
                  title="Drag to reorder"
                  aria-label={`Drag card ${i + 1} to reorder`}
                  className="cursor-grab select-none rounded px-1 text-lg leading-none text-[#999] hover:bg-[#f5efe6] active:cursor-grabbing"
                >
                  ⠿
                </span>
                <span className="text-sm font-semibold">Card {i + 1}</span>
              </div>
              <FileUpload kind="image" label="Image *" value={c.image || null} onChange={(image) => updateCard(c.key, { image: image ?? "" })} />
            </div>
            <div className="space-y-3">
              <label className="block">
                <span className="text-sm font-medium">Sanskrit text *</span>
                <input
                  value={c.text}
                  onChange={(e) => updateCard(c.key, { text: e.target.value })}
                  lang="sa"
                  placeholder="e.g. काकः"
                  className={`${input} text-lg`}
                />
              </label>
              <div className="flex gap-3 text-sm">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="disabled:opacity-30">
                  ↑ Move up
                </button>
                <button
                  type="button"
                  disabled={i === cards.length - 1}
                  onClick={() => move(i, 1)}
                  className="disabled:opacity-30"
                >
                  ↓ Move down
                </button>
                <button
                  type="button"
                  disabled={cards.length === 1}
                  onClick={() => setCards((cs) => cs.filter((x) => x.key !== c.key))}
                  className="text-red-600 disabled:opacity-30"
                >
                  Remove card
                </button>
              </div>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setCards((cs) => [...cs, blankCard()])}
          className="rounded-lg border border-dashed border-[#e58b43] px-4 py-2 text-sm text-[#b8601d]"
        >
          + Add card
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
            {saving ? "Saving…" : "Save game"}
          </button>
          <button type="button" onClick={() => router.push("/admin/games")} className="text-sm text-[#555]">
            Cancel
          </button>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
