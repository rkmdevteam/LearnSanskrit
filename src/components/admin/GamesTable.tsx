"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { asset } from "@/lib/paths";
import type { GameSummary } from "@/lib/games";

async function request(url: string, init: RequestInit) {
  const res = await fetch(asset(url), {
    ...init,
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Request failed");
  }
}

function SectionCell({ game, onSave }: { game: GameSummary; onSave: (v: string) => void }) {
  const [value, setValue] = useState(game.section);
  const commit = () => {
    const v = value.trim();
    if (!v) setValue(game.section);
    else if (v !== game.section) onSave(v);
  };
  return (
    <input
      value={value}
      list="sections"
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      className="w-44 rounded border border-transparent bg-transparent px-2 py-1 hover:border-[#ddd] focus:border-[#e58b43] focus:bg-white"
      aria-label={`Section for ${game.title}`}
    />
  );
}

export default function GamesTable({
  games,
  sections,
}: {
  games: GameSummary[];
  sections: string[];
}) {
  const router = useRouter();
  const [filter, setFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const rows = useMemo(
    () => (filter ? games.filter((s) => s.section === filter) : games),
    [games, filter],
  );

  async function run(id: number, fn: () => Promise<void>) {
    setBusyId(id);
    setError(null);
    try {
      await fn();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusyId(null);
    }
  }

  const patch = (id: number, body: object) =>
    run(id, () => request(`/api/admin/games/${id}`, { method: "PATCH", body: JSON.stringify(body) }));

  const remove = (g: GameSummary) => {
    if (!confirm(`Delete "${g.title}"? This cannot be undone.`)) return;
    run(g.id, () => request(`/api/admin/games/${g.id}`, { method: "DELETE" }));
  };

  return (
    <div className="space-y-3">
      <datalist id="sections">
        {sections.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>

      <div className="flex items-center gap-2 text-sm">
        <label htmlFor="filter">Section</label>
        <select
          id="filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded border border-[#ddd] bg-white px-2 py-1"
        >
          <option value="">All ({games.length})</option>
          {sections.map((s) => (
            <option key={s} value={s}>
              {s} ({games.filter((x) => x.section === s).length})
            </option>
          ))}
        </select>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="overflow-x-auto rounded-xl border border-[#eee5d6] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#eee5d6] bg-[#fcf7ee] text-[#666]">
            <tr>
              <th className="px-3 py-2">Game</th>
              <th className="px-3 py-2">Section</th>
              <th className="px-3 py-2">Cards</th>
              <th className="px-3 py-2">Visible</th>
              <th className="px-3 py-2">Updated</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.map((g) => (
              <tr
                key={g.id}
                className={`border-b border-[#f3ede2] last:border-0 ${busyId === g.id ? "opacity-50" : ""}`}
              >
                <td className="px-3 py-2">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={asset(g.cover)}
                      alt=""
                      className="h-10 w-12 rounded object-cover"
                    />
                    <div>
                      <div className="font-semibold" lang="sa">
                        {g.title}
                      </div>
                      <div className="max-w-xs truncate text-xs text-[#888]">{g.description}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2">
                  <SectionCell
                    key={g.section}
                    game={g}
                    onSave={(section) => patch(g.id, { section })}
                  />
                </td>
                <td className="px-3 py-2">{g.cardCount}</td>
                <td className="px-3 py-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={g.visible}
                    aria-label={`Visible: ${g.title}`}
                    disabled={busyId === g.id}
                    onClick={() => patch(g.id, { visible: !g.visible })}
                    className={`relative h-6 w-11 rounded-full transition ${g.visible ? "bg-green-500" : "bg-gray-300"}`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${g.visible ? "left-[22px]" : "left-0.5"}`}
                    />
                  </button>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-[#888]">
                  {g.updatedAt.slice(0, 16)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  <Link href={`/games/${g.slug}`} className="mr-3 text-[#555] hover:underline" target="_blank">
                    View
                  </Link>
                  <Link href={`/admin/games/${g.id}`} className="mr-3 text-[#e58b43] hover:underline">
                    Edit
                  </Link>
                  <button type="button" onClick={() => remove(g)} className="text-red-600 hover:underline">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-[#888]">
                  No games yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
