"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Mascot from "@/components/Mascot";
import StarPill from "@/components/StarPill";
import { asset } from "@/lib/paths";
import { markPageRead, markStoryFinished } from "@/lib/progress";
import { sectionIcon } from "@/lib/sectionMeta";
import { playSound } from "@/lib/sounds";
import type { Story, StoryPage } from "@/lib/stories";
import { useSegmentPlayer } from "@/lib/useSegmentPlayer";

export default function StoryReader({ story }: { story: Story }) {
  const storyRef = useRef<HTMLElement>(null);
  const pageRefs = useRef<(HTMLElement | null)[]>([]);
  const currentRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const flyLayerRef = useRef<HTMLDivElement>(null);
  const starPillRef = useRef<HTMLSpanElement>(null);
  const { play, stop, playingKey } = useSegmentPlayer(audioRef);
  const [current, setCurrent] = useState(0);
  const [activeWord, setActiveWord] = useState(-1);
  const [started, setStarted] = useState(false);
  const total = story.pages.length;
  const isSa = story.language !== "en";
  const primaryText = useCallback(
    (page: StoryPage) => (isSa ? page.sanskrit : page.english),
    [isSa],
  );
  const secondaryText = useCallback(
    (page: StoryPage) => (isSa ? page.english : page.sanskrit),
    [isSa],
  );

  // Fly `count` stars from a source rect (usually the page text) into the
  // top star pill, synced with the star-earn sound.
  const flyStars = useCallback((count: number, from: DOMRect | null) => {
    const layer = flyLayerRef.current;
    const pill = starPillRef.current;
    if (!layer || !pill) return;
    const lRect = layer.getBoundingClientRect();
    const tRect = pill.getBoundingClientRect();
    const tx = tRect.left + tRect.width / 2 - lRect.left;
    const ty = tRect.top + tRect.height / 2 - lRect.top;
    const sx = from ? from.left + from.width / 2 - lRect.left : tx;
    const sy = from ? from.top + from.height / 2 - lRect.top : ty;
    const dx = tx - sx;
    const dy = ty - sy;
    playSound("star-earn");
    for (let i = 0; i < count; i++) {
      const star = document.createElement("span");
      star.className = "star-fly";
      star.textContent = "⭐";
      star.style.left = `${sx - 14}px`;
      star.style.top = `${sy - 14}px`;
      layer.appendChild(star);
      const anim = star.animate(
        [
          { transform: "translate(0, 0) scale(0.4)", opacity: 0 },
          {
            transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(1.3)`,
            opacity: 1,
            offset: 0.55,
          },
          {
            transform: `translate(${dx}px, ${dy}px) scale(0.7)`,
            opacity: 0.9,
          },
        ],
        {
          duration: 750,
          delay: i * 90,
          easing: "cubic-bezier(.3,.7,.4,1)",
          fill: "forwards",
        },
      );
      anim.onfinish = () => star.remove();
    }
  }, []);

  const pageTextRect = useCallback((index: number) => {
    const page = pageRefs.current[index];
    const text = page?.querySelector(".reader-text");
    return text?.getBoundingClientRect() ?? null;
  }, []);

  useEffect(() => stop(), [current, stop]);

  useEffect(() => {
    if (!started) return;
    if (markPageRead(story.slug, current)) {
      playSound("page-star");
      flyStars(1, pageTextRect(current));
    }
    if (current === total - 1 && markStoryFinished(story.slug)) {
      playSound("story-complete");
      flyStars(5, pageTextRect(current));
    }
  }, [current, started, story.slug, total, flyStars, pageTextRect]);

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
    if (!audio || !started) return;
    const update = () => {
      const page =
        typeof playingKey === "number" ? story.pages[playingKey] : undefined;
      if (page?.audioStart == null || page.audioEnd == null) {
        setActiveWord(-1);
        return;
      }
      const words = primaryText(page).trim().split(/\s+/).length;
      const t =
        (audio.currentTime - page.audioStart) /
        (page.audioEnd - page.audioStart);
      setActiveWord(Math.max(0, Math.min(words - 1, Math.floor(t * words))));
    };
    update();
    audio.addEventListener("timeupdate", update);
    return () => audio.removeEventListener("timeupdate", update);
  }, [playingKey, story.pages, started, primaryText]);

  useEffect(() => {
    const root = storyRef.current;
    if (!root || !started) return;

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
  }, [goToPage, total, started]);

  // Pages whose content is taller than the viewport get the compact layout:
  // smaller illustration and smaller text so everything fits one screen.
  useEffect(() => {
    const root = storyRef.current;
    if (!root || !started) return;
    const check = () => {
      pageRefs.current.forEach((el) => {
        if (!el) return;
        el.classList.toggle(
          "is-compact",
          el.scrollHeight > el.clientHeight + 2,
        );
      });
    };
    check();
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (fonts?.ready) void fonts.ready.then(check);
    const ro = new ResizeObserver(check);
    ro.observe(root);
    return () => ro.disconnect();
  }, [started]);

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
          <strong lang={isSa ? "sa" : "en"}>{story.title}</strong>
          <div className="reader-top-right">
            <span ref={starPillRef} className="star-pill-anchor">
              <StarPill />
            </span>
            <span className="avatar" aria-hidden>
              🙇
            </span>
          </div>
        </div>
        <div className="reader-track">
          <div
            className="reader-progress"
            style={{ width: `${started ? ((current + 1) / total) * 100 : 0}%` }}
          />
        </div>
      </header>

      {!started ? (
        <main className="reader-cover">
          <div className="cover-card">
            <p className="cover-section">
              <span className="section-row-icon" aria-hidden>
                {sectionIcon(story.section)}
              </span>
              {story.section}
            </p>
            <div className="cover-art">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(story.cover)} alt={story.title} />
              <span className="level-badge">{story.level}</span>
            </div>
            <h1 className="cover-title" lang={isSa ? "sa" : "en"}>
              {story.title}
            </h1>
            {story.description && (
              <p className="cover-desc">{story.description}</p>
            )}
            <button
              type="button"
              className="cover-start"
              onClick={() => {
                playSound("play");
                setStarted(true);
              }}
            >
              ▶ Start
            </button>
          </div>
        </main>
      ) : (
        <>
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
                  <img
                    src={asset(page.image)}
                    alt={secondaryText(page) || story.title}
                  />
                </div>
                <div className="reader-text">
                  <h1 className="reader-sanskrit" lang={isSa ? "sa" : "en"}>
                    {primaryText(page)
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
                  {secondaryText(page).trim() && (
                    <p
                      className="reader-english"
                      lang={isSa ? "en" : "sa"}
                    >
                      {secondaryText(page)}
                    </p>
                  )}
                </div>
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
                  play(
                    currentPage.audioStart!,
                    currentPage.audioEnd!,
                    current,
                  );
                  playSound("play");
                }
              }}
            >
              {playingKey === current ? "■" : "▶"}
            </button>
          )}
        </>
      )}
      <div className="star-fly-layer" ref={flyLayerRef} aria-hidden />
      <Mascot />
    </div>
  );
}
