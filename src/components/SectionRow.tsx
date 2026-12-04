import Carousel from "@/components/Carousel";
import StoryCard, { type CardStory } from "@/components/StoryCard";
import { sectionIcon } from "@/lib/sectionMeta";

export default function SectionRow({
  title,
  stories,
  hrefPrefix = "/stories",
}: {
  title: string;
  stories: CardStory[];
  hrefPrefix?: string;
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
          <StoryCard key={story.id} story={story} hrefPrefix={hrefPrefix} />
        ))}
      </Carousel>
    </section>
  );
}
