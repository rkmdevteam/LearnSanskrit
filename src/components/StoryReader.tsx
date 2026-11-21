"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { asset } from "@/lib/paths";
import type { Story } from "@/lib/stories";
import { useSegmentPlayer } from "@/lib/useSegmentPlayer";

export default function StoryReader({ story }: { story: Story }) {
  const storyRef = useRef<HTMLElement>(null);
  const pageRefs = useRef<(HTMLElement | null)[]>([]);
  const currentRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const { play, stop, playingKey } = useSegmentPlayer(audioRef);
  const [current, setCurrent] = useState(0);
  const total = story.pages.length;

  useEffect(() => stop(), [current, stop]);

  const goToPage = useCallback(
    (index: number) => {
      const target = Math.max(0, Math.min(index, total - 1));
      pageRefs.current[target]?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    },
    [total],
  );

  useEffect(() => {
    const root = storyRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = pageRefs.current.indexOf(
              entry.target as HTMLElement,
            );
            if (index >= 0) {
              currentRef.current = index;
              setCurrent(index);
            }
          }
        });
      },
      { root, threshold: 0.6 },
    );
    pageRefs.current.forEach((page) => page && observer.observe(page));

    let scrollTimer: ReturnType<typeof setTimeout>;
    const onScroll = () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        goToPage(Math.round(root.scrollTop / root.clientHeight));
      }, 150);
    };
    root.addEventListener("scroll", onScroll, { passive: true });

    const onKeyDown = (event: KeyboardEvent) => {
      const actions: Record<string, () => number> = {
        ArrowDown: () => currentRef.current + 1,
        PageDown: () => currentRef.current + 1,
        ArrowUp: () => currentRef.current - 1,
        PageUp: () => currentRef.current - 1,
        Home: () => 0,
        End: () => total - 1,
      };
      const action = actions[event.key];
      if (action) {
        event.preventDefault();
        goToPage(action());
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      observer.disconnect();
      clearTimeout(scrollTimer);
      root.removeEventListener("scroll", onScroll);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [goToPage, total]);

  return (
    <div className="reader">
      <header className="reader-header">
        <div className="reader-top">
          <Link href="/" className="reader-back" aria-label="All stories">
            ←
          </Link>
          <strong>{story.title}</strong>
          <span>
            {current + 1} / {total}
          </span>
        </div>
        <div className="reader-track">
          <div
            className="reader-progress"
            style={{ width: `${((current + 1) / total) * 100}%` }}
          />
        </div>
      </header>

      {story.audio && (
        <audio ref={audioRef} src={asset(story.audio)} preload="auto" />
      )}

      <main className="reader-story" ref={storyRef}>
        {story.pages.map((page, i) => (
          <section
            key={i}
            className="reader-page"
            ref={(el) => {
              pageRefs.current[i] = el;
            }}
          >
            <div className="reader-illustration">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(page.image)} alt={page.translation} />
            </div>
            <h1 className="reader-sanskrit" lang="sa">
              {page.sanskrit}
            </h1>
            {page.translation && (
              <p className="reader-english">{page.translation}</p>
            )}
            {story.audio &&
              page.audioStart !== null &&
              page.audioEnd !== null && (
                <button
                  type="button"
                  className="reader-listen"
                  aria-label={playingKey === i ? "Stop audio" : "Listen"}
                  onClick={() =>
                    playingKey === i
                      ? stop()
                      : play(page.audioStart!, page.audioEnd!, i)
                  }
                >
                  {playingKey === i ? "■ Stop" : "🔊 Listen"}
                </button>
              )}
            <p className="reader-hint">
              {i === total - 1
                ? "You finished the story! ⭐"
                : "↓ Scroll to continue"}
            </p>
          </section>
        ))}
      </main>
    </div>
  );
}
