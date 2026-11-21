import Link from "next/link";
import { asset } from "@/lib/paths";
import type { StorySummary } from "@/lib/stories";

export default function StoryCard({ story }: { story: StorySummary }) {
  return (
    <Link href={`/stories/${story.slug}`} className="story-card">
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
      <span className="story-card-title" lang="sa">
        {story.title}
      </span>
    </Link>
  );
}
