import Link from "next/link";
import { asset } from "@/lib/paths";
import { getAllStories } from "@/lib/stories";

export default function Home() {
  const stories = getAllStories();

  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <h1 className="text-3xl font-bold" lang="sa">
        संस्कृतम् पठामः
      </h1>
      <p className="mt-1 text-[#777]">Learn Sanskrit through read-along stories</p>

      <ul className="mt-8 grid gap-6 sm:grid-cols-2">
        {stories.map((story) => (
          <li key={story.slug}>
            <Link
              href={`/stories/${story.slug}`}
              className="block overflow-hidden rounded-[20px] border border-[#eee5d6] bg-white transition hover:shadow-md"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={asset(story.cover)}
                alt={story.titleEnglish}
                className="aspect-[5/4] w-full bg-[#f3e8d6] object-cover"
              />
              <div className="p-4">
                <h2 className="text-xl font-semibold" lang="sa">
                  {story.title}
                </h2>
                <p className="text-[#777]">{story.titleEnglish}</p>
                {story.description && (
                  <p className="mt-2 text-sm text-[#999]">{story.description}</p>
                )}
                <p className="mt-2 text-sm text-[#e58b43]">
                  {story.pages.length} pages
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
