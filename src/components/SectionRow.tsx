import Carousel from "@/components/Carousel";
import StoryCard from "@/components/StoryCard";
import { sectionIcon } from "@/lib/sectionMeta";
import type { StorySummary } from "@/lib/stories";

export default function SectionRow({
  title,
  stories,
}: {
  title: string;
  stories: StorySummary[];
}) {
  return (
    <section className="section-row">
      <h2 className="section-row-head">
        <span className="section-row-icon" aria-hidden>
          {sectionIcon(title)}
        </span>
        <span>{title}</span>
      </h2>
      <Carousel>
        {stories.map((story) => (
          <StoryCard key={story.id} story={story} />
        ))}
      </Carousel>
    </section>
  );
}
