"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { asset } from "@/lib/paths";
import type { StorySummary } from "@/lib/stories";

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

function SectionCell({ story, onSave }: { story: StorySummary; onSave: (v: string) => void }) {
  const [value, setValue] = useState(story.section);
  const commit = () => {
    const v = value.trim();
    if (!v) setValue(story.section);
    else if (v !== story.section) onSave(v);
  };
  return (
    <input
      value={value}
      list="sections"
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      className="w-44 rounded border border-transparent bg-transparent px-2 py-1 hover:border-[#ddd] focus:border-[#e58b43] focus:bg-white"
      aria-label={`Section for ${story.title}`}
    />
  );
}

export default function StoriesTable({
  stories,
  sections,
}: {
  stories: StorySummary[];
  sections: string[];
}) {
  const router = useRouter();
  const [filter, setFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const rows = useMemo(
    () => (filter ? stories.filter((s) => s.section === filter) : stories),
    [stories, filter],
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
    run(id, () => request(`/api/admin/stories/${id}`, { method: "PATCH", body: JSON.stringify(body) }));

  const remove = (s: StorySummary) => {
    if (!confirm(`Delete "${s.title}"? This cannot be undone.`)) return;
    run(s.id, () => request(`/api/admin/stories/${s.id}`, { method: "DELETE" }));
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
          <option value="">All ({stories.length})</option>
          {sections.map((s) => (
            <option key={s} value={s}>
              {s} ({stories.filter((x) => x.section === s).length})
            </option>
          ))}
        </select>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="overflow-x-auto rounded-xl border border-[#eee5d6] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#eee5d6] bg-[#fcf7ee] text-[#666]">
            <tr>
              <th className="px-3 py-2">Story</th>
              <th className="px-3 py-2">Section</th>
              <th className="px-3 py-2">Pages</th>
              <th className="px-3 py-2">Audio</th>
              <th className="px-3 py-2">Visible</th>
              <th className="px-3 py-2">Updated</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr
                key={s.id}
                className={`border-b border-[#f3ede2] last:border-0 ${busyId === s.id ? "opacity-50" : ""}`}
              >
                <td className="px-3 py-2">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={asset(s.cover)}
                      alt=""
                      className="h-10 w-12 rounded object-cover"
                    />
                    <div>
                      <div className="flex items-center gap-2 font-semibold" lang="sa">
                        {s.title}
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            s.language === "en"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-green-100 text-green-700"
                          }`}
                        >
                          {s.language === "en" ? "EN" : "SA"}
                        </span>
                      </div>
                      <div className="max-w-xs truncate text-xs text-[#888]">{s.description}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2">
                  <SectionCell
                    key={s.section}
                    story={s}
                    onSave={(section) => patch(s.id, { section })}
                  />
                </td>
                <td className="px-3 py-2">{s.pageCount}</td>
                <td className="px-3 py-2">{s.audio ? "Yes" : "—"}</td>
                <td className="px-3 py-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={s.visible}
                    aria-label={`Visible: ${s.title}`}
                    disabled={busyId === s.id}
                    onClick={() => patch(s.id, { visible: !s.visible })}
                    className={`relative h-6 w-11 rounded-full transition ${s.visible ? "bg-green-500" : "bg-gray-300"}`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${s.visible ? "left-[22px]" : "left-0.5"}`}
                    />
                  </button>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-[#888]">
                  {s.updatedAt.slice(0, 16)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  <Link href={`/stories/${s.slug}`} className="mr-3 text-[#555] hover:underline" target="_blank">
                    View
                  </Link>
                  <Link href={`/admin/stories/${s.id}`} className="mr-3 text-[#e58b43] hover:underline">
                    Edit
                  </Link>
                  <button type="button" onClick={() => remove(s)} className="text-red-600 hover:underline">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-[#888]">
                  No stories yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
