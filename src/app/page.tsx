import Link from "next/link";
import BottomNav from "@/components/BottomNav";
import Mascot from "@/components/Mascot";
import ReadAgainRow from "@/components/ReadAgainRow";
import SectionRow from "@/components/SectionRow";
import StarPill from "@/components/StarPill";
import { asset } from "@/lib/paths";
import { listGames } from "@/lib/games";
import { listStories, type StorySummary } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default function Home() {
  const stories = listStories({ visibleOnly: true });
  const bySection = new Map<string, StorySummary[]>();
  for (const story of stories) {
    bySection.set(story.section, [
      ...(bySection.get(story.section) ?? []),
      story,
    ]);
  }
  const games = listGames({ visibleOnly: true });
  const gamesBySection = new Map<string, typeof games>();
  for (const game of games) {
    gamesBySection.set(game.section, [
      ...(gamesBySection.get(game.section) ?? []),
      game,
    ]);
  }
  const hero = stories[0];

  return (
    <div className="home">
      <header className="home-header">
        <div className="home-header-inner">
          <h1 className="home-title" lang="sa">
            संस्कृतम् पठामः
          </h1>
          <div className="home-header-right">
            <StarPill />
            <span className="avatar" aria-hidden>
              🙇
            </span>
          </div>
        </div>
      </header>

      <main className="home-main">
        {hero && (
          <Link href={`/stories/${hero.slug}`} className="hero-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset(hero.cover)} alt={hero.title} />
            <span className="level-badge">{hero.level}</span>
            <span className="hero-card-title" lang="sa">
              {hero.title}
            </span>
          </Link>
        )}

        <div id="sections">
          {Array.from(bySection).map(([section, sectionStories]) => (
            <SectionRow
              key={section}
              title={section}
              stories={sectionStories}
            />
          ))}
          {Array.from(gamesBySection).map(([section, sectionGames]) => (
            <SectionRow
              key={section}
              title={section}
              stories={sectionGames}
              hrefPrefix="/games"
            />
          ))}
        </div>

        <ReadAgainRow stories={stories} />

        {!stories.length && (
          <p className="mt-10 text-[#888]">Stories are coming soon.</p>
        )}
      </main>

      <Mascot />
      <BottomNav />
    </div>
  );
}
