"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import BottomNav from "@/components/BottomNav";
import Mascot from "@/components/Mascot";
import ReadAgainRow from "@/components/ReadAgainRow";
import SectionRow from "@/components/SectionRow";
import StarPill from "@/components/StarPill";
import { asset } from "@/lib/paths";
import type { GameSummary } from "@/lib/games";
import type { StoryLanguage, StorySummary } from "@/lib/stories";

const LANG_KEY = "ls:lang";

export default function HomeFeed({
  stories,
  games,
}: {
  stories: StorySummary[];
  games: GameSummary[];
}) {
  const [lang, setLang] = useState<StoryLanguage>("sa");

  useEffect(() => {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "sa") setLang(saved);
  }, []);

  const selectLang = (l: StoryLanguage) => {
    setLang(l);
    window.localStorage.setItem(LANG_KEY, l);
  };

  const visible = useMemo(
    () => stories.filter((s) => (s.language ?? "sa") === lang),
    [stories, lang],
  );

  const bySection = useMemo(() => {
    const map = new Map<string, StorySummary[]>();
    for (const story of visible) {
      map.set(story.section, [...(map.get(story.section) ?? []), story]);
    }
    return map;
  }, [visible]);

  const gamesBySection = useMemo(() => {
    const map = new Map<string, GameSummary[]>();
    for (const game of games) {
      map.set(game.section, [...(map.get(game.section) ?? []), game]);
    }
    return map;
  }, [games]);

  const hero = visible[0];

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

      <div className="lang-bar">
        <div
          className="lang-toggle"
          role="tablist"
          aria-label="Story language"
        >
          <button
            type="button"
            role="tab"
            aria-selected={lang === "sa"}
            className={`lang-tab${lang === "sa" ? " active" : ""}`}
            onClick={() => selectLang("sa")}
          >
            संस्कृतम्
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={lang === "en"}
            className={`lang-tab${lang === "en" ? " active" : ""}`}
            onClick={() => selectLang("en")}
          >
            English
          </button>
        </div>
      </div>

      <main className="home-main">
        {hero && (
          <Link href={`/stories/${hero.slug}`} className="hero-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset(hero.cover)} alt={hero.title} />
            <span className="level-badge">{hero.level}</span>
            <span className="hero-card-title" lang={hero.language === "en" ? "en" : "sa"}>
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

        <ReadAgainRow stories={visible} />

        {!visible.length && (
          <p className="mt-10 text-[#888]">Stories are coming soon.</p>
        )}
      </main>

      <Mascot />
      <BottomNav />
    </div>
  );
}
