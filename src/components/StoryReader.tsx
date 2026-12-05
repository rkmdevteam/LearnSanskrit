"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Mascot from "@/components/Mascot";
import StarPill from "@/components/StarPill";
import { asset } from "@/lib/paths";
import { markPageRead, markStoryFinished } from "@/lib/progress";
import { playSound } from "@/lib/sounds";
import type { Story } from "@/lib/stories";
import { useSegmentPlayer } from "@/lib/useSegmentPlayer";

export default function StoryReader({ story }: { story: Story }) {
  const storyRef = useRef<HTMLElement>(null);
  const pageRefs = useRef<(HTMLElement | null)[]>([]);
  const currentRef = useRef(0);
  const lastSoundPageRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const { play, stop, playingKey } = useSegmentPlayer(audioRef);
  const [current, setCurrent] = useState(0);
  const [activeWord, setActiveWord] = useState(-1);
  const total = story.pages.length;

  useEffect(() => stop(), [current, stop]);

  useEffect(() => {
    if (current !== lastSoundPageRef.current) {
      playSound("page-turn");
      lastSoundPageRef.current = current;
    }
    if (markPageRead(story.slug, current)) playSound("page-star");
    if (current === total - 1 && markStoryFinished(story.slug)) {
      playSound("story-complete");
    }
  }, [current, story.slug, total]);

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

  // Highlight the word being spoken: position within the audio segment is
  // interpolated across the page's words (no word-level timestamps exist).
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const update = () => {
      const page =
        typeof playingKey === "number" ? story.pages[playingKey] : undefined;
      if (page?.audioStart == null || page.audioEnd == null) {
        setActiveWord(-1);
        return;
      }
      const words = page.sanskrit.trim().split(/\s+/).length;
      const t =
        (audio.currentTime - page.audioStart) /
        (page.audioEnd - page.audioStart);
      setActiveWord(Math.max(0, Math.min(words - 1, Math.floor(t * words))));
    };
    update();
    audio.addEventListener("timeupdate", update);
    return () => audio.removeEventListener("timeupdate", update);
  }, [playingKey, story.pages]);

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

  const currentPage = story.pages[current];
  const canPlay =
    !!story.audio &&
    currentPage?.audioStart != null &&
    currentPage?.audioEnd != null;

  return (
    <div className="reader">
      <header className="reader-header">
        <div className="reader-top">
          <Link href="/" className="reader-back" aria-label="All stories">
            ←
          </Link>
          <strong lang="sa">{story.title}</strong>
          <div className="reader-top-right">
            <StarPill />
            <span className="avatar" aria-hidden>
              🙇
            </span>
          </div>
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
              {page.sanskrit
                .trim()
                .split(/\s+/)
                .map((word, wi) => (
                  <Fragment key={wi}>
                    <span
                      className={
                        playingKey === i && wi === activeWord
                          ? "word word-active"
                          : "word"
                      }
                    >
                      {word}
                    </span>{" "}
                  </Fragment>
                ))}
            </h1>
            {page.translation && (
              <p className="reader-english">{page.translation}</p>
            )}
            <p className="reader-hint">
              {i === total - 1
                ? "You finished the story! ⭐"
                : "↓ Scroll to continue"}
            </p>
          </section>
        ))}
      </main>

      {canPlay && (
        <button
          type="button"
          className="play-fab"
          aria-label={playingKey === current ? "Stop audio" : "Listen"}
          onClick={() => {
            if (playingKey === current) {
              stop();
              playSound("stop");
            } else {
              play(currentPage.audioStart!, currentPage.audioEnd!, current);
              playSound("play");
            }
          }}
        >
          {playingKey === current ? "■" : "▶"}
        </button>
      )}
      <Mascot />
    </div>
  );
}
