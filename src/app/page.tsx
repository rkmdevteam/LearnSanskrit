import Link from "next/link";
import { asset } from "@/lib/paths";
import { listStories, type StorySummary } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default function Home() {
  const bySection = new Map<string, StorySummary[]>();
  for (const story of listStories({ visibleOnly: true })) {
    bySection.set(story.section, [...(bySection.get(story.section) ?? []), story]);
  }

  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <h1 className="text-3xl font-bold" lang="sa">
        संस्कृतम् पठामः
      </h1>
      <p className="mt-1 text-[#777]">Learn Sanskrit through read-along stories</p>

      {Array.from(bySection).map(([section, stories]) => (
        <section key={section} className="mt-10">
          <h2 className="mb-4 text-xl font-semibold text-[#b8601d]">{section}</h2>
          <ul className="grid gap-6 sm:grid-cols-2">
            {stories.map((story) => (
              <li key={story.id}>
                <Link
                  href={`/stories/${story.slug}`}
                  className="block overflow-hidden rounded-[20px] border border-[#eee5d6] bg-white transition hover:shadow-md"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset(story.cover)}
                    alt={story.title}
                    className="aspect-[5/4] w-full bg-[#f3e8d6] object-cover"
                  />
                  <div className="p-4">
                    <h3 className="text-xl font-semibold" lang="sa">
                      {story.title}
                    </h3>
                    {story.description && (
                      <p className="mt-1 text-sm text-[#888]">{story.description}</p>
                    )}
                    <p className="mt-2 text-sm text-[#e58b43]">
                      {story.pageCount} pages{story.audio ? " · 🔊 audio" : ""}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {!bySection.size && <p className="mt-10 text-[#888]">Stories are coming soon.</p>}
    </main>
  );
}
