"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Mascot from "@/components/Mascot";
import StarPill from "@/components/StarPill";
import { asset } from "@/lib/paths";
import { markGameFinished, markPairMatched } from "@/lib/progress";
import { playSound } from "@/lib/sounds";
import type { Game } from "@/lib/games";

type Mode = "flash" | "memory";

type MemCard = { cardIdx: number; kind: "image" | "text" };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function GamePlayer({ game }: { game: Game }) {
  const [mode, setMode] = useState<Mode>("flash");

  // Flashcards: which cards are flipped to text
  const [flipped, setFlipped] = useState<Set<number>>(new Set());

  // Memory: shuffled deck of image+text pairs, open indices, matched card idxs
  const [deck, setDeck] = useState<MemCard[]>(() =>
    shuffle(
      game.cards.flatMap((_, i) => [
        { cardIdx: i, kind: "image" as const },
        { cardIdx: i, kind: "text" as const },
      ]),
    ),
  );
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const [lock, setLock] = useState(false);

  const total = game.cards.length;
  const won = mode === "memory" && matched.size === total;
  const progress =
    (mode === "memory" ? matched.size : flipped.size) / Math.max(total, 1);

  useEffect(() => {
    if (won && markGameFinished(game.slug)) playSound("level-up");
  }, [won, game.slug]);

  const flipFlash = (i: number) =>
    setFlipped((s) => {
      const next = new Set(s);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const clickMem = (i: number) => {
    if (lock || open.includes(i) || matched.has(deck[i].cardIdx)) return;
    const next = [...open, i];
    setOpen(next);
    if (next.length !== 2) return;
    setMoves((m) => m + 1);
    const [a, b] = next.map((x) => deck[x]);
    if (a.cardIdx === b.cardIdx && a.kind !== b.kind) {
      setMatched((s) => new Set(s).add(a.cardIdx));
      if (markPairMatched(game.slug, a.cardIdx)) playSound("star-earn");
      setOpen([]);
    } else {
      setLock(true);
      setTimeout(() => {
        setOpen([]);
        setLock(false);
      }, 900);
    }
  };

  const playAgain = () => {
    setDeck(
      shuffle(
        game.cards.flatMap((_, i) => [
          { cardIdx: i, kind: "image" as const },
          { cardIdx: i, kind: "text" as const },
        ]),
      ),
    );
    setOpen([]);
    setMatched(new Set());
    setMoves(0);
    setLock(false);
  };

  return (
    <div className="reader game">
      <header className="reader-header">
        <div className="reader-top">
          <Link href="/" className="reader-back" aria-label="Home">
            ←
          </Link>
          <strong lang="sa">{game.title}</strong>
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
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </header>

      <div className="game-tabs">
        <button
          type="button"
          className={`mode-tab ${mode === "flash" ? "active" : ""}`}
          onClick={() => setMode("flash")}
        >
          🃏 Flashcards
        </button>
        <button
          type="button"
          className={`mode-tab ${mode === "memory" ? "active" : ""}`}
          onClick={() => setMode("memory")}
        >
          🧠 Memory match
        </button>
        {mode === "memory" && (
          <span className="moves-chip">Moves: {moves}</span>
        )}
      </div>

      {won && (
        <div className="game-won" role="status">
          <span>
            🎉 You matched all pairs in {moves} moves! ⭐
          </span>
          <button type="button" onClick={playAgain}>
            Play again
          </button>
        </div>
      )}

      <main className="game-area">
        {mode === "flash" ? (
          <div className="game-grid">
            {game.cards.map((card, i) => (
              <div
                key={i}
                className={`flip-card ${flipped.has(i) ? "flipped" : ""}`}
                role="button"
                tabIndex={0}
                aria-label={flipped.has(i) ? card.text : "Flip card"}
                onClick={() => flipFlash(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    flipFlash(i);
                  }
                }}
              >
                <div className="flip-inner">
                  <div className="flip-face">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={asset(card.image)} alt={card.text} />
                  </div>
                  <div className="flip-face flip-back">
                    <span className="big-text" lang="sa">
                      {card.text}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="game-grid">
            {deck.map((c, i) => {
              const up = open.includes(i) || matched.has(c.cardIdx);
              return (
                <div
                  key={i}
                  className={`flip-card ${up ? "flipped" : ""} ${
                    matched.has(c.cardIdx) ? "matched" : ""
                  }`}
                  role="button"
                  tabIndex={0}
                  aria-label={up ? "Card face up" : "Card face down"}
                  onClick={() => clickMem(i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      clickMem(i);
                    }
                  }}
                >
                  <div className="flip-inner">
                    <div className="flip-face card-back" aria-hidden>
                      🕉️
                    </div>
                    <div className="flip-face flip-back">
                      {c.kind === "image" ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={asset(game.cards[c.cardIdx].image)}
                          alt=""
                          className="mem-img"
                        />
                      ) : (
                        <span className="big-text" lang="sa">
                          {game.cards[c.cardIdx].text}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Mascot />
    </div>
  );
}
