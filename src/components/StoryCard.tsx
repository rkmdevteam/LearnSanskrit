import Link from "next/link";
import { asset } from "@/lib/paths";

export type CardStory = {
  id: number;
  slug: string;
  title: string;
  cover: string;
  level: number;
  language?: "sa" | "en";
  audio?: string | null;
};

export default function StoryCard({
  story,
  hrefPrefix = "/stories",
}: {
  story: CardStory;
  hrefPrefix?: string;
}) {
  return (
    <Link href={`${hrefPrefix}/${story.slug}`} className="story-card">
      <span className="story-card-cover">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset(story.cover)}
          alt={story.title}
          className="story-card-img"
        />
        {story.audio && <span className="audio-badge">🔊</span>}
        <span className="level-badge">{story.level}</span>
      </span>
      <span
        className="story-card-title"
        lang={story.language === "en" ? "en" : "sa"}
      >
        {story.title}
      </span>
    </Link>
  );
}
