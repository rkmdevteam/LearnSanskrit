"use client";

import { useEffect, useState } from "react";
import Carousel from "@/components/Carousel";
import StoryCard from "@/components/StoryCard";
import { getReadSlugs, PROGRESS_EVENT } from "@/lib/progress";
import type { StorySummary } from "@/lib/stories";

export default function ReadAgainRow({
  stories,
}: {
  stories: StorySummary[];
}) {
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    const update = () => setSlugs(getReadSlugs());
    update();
    window.addEventListener(PROGRESS_EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  const read = slugs
    .map((slug) => stories.find((s) => s.slug === slug))
    .filter((s): s is StorySummary => !!s);
  if (!read.length) return null;

  return (
    <section className="section-row">
      <h2 className="section-row-head">
        <span className="section-row-icon" aria-hidden>
          🔁
        </span>
        <span>Read again</span>
      </h2>
      <Carousel>
        {read.map((story) => (
          <StoryCard key={story.id} story={story} />
        ))}
      </Carousel>
    </section>
  );
}
