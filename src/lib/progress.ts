"use client";

const STARS_KEY = "ls:stars";
const PAGES_KEY = "ls:read-pages";
const DONE_KEY = "ls:finished";
const READ_KEY = "ls:recently-read";
const PAIRS_KEY = "ls:matched-pairs";
const GAMES_KEY = "ls:finished-games";

export const PROGRESS_EVENT = "ls:progress";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(PROGRESS_EVENT));
}

export function getStars(): number {
  return read(STARS_KEY, 0);
}

function addStars(n: number) {
  write(STARS_KEY, getStars() + n);
}

function remember(slug: string) {
  const slugs = read<string[]>(READ_KEY, []).filter((s) => s !== slug);
  slugs.unshift(slug);
  write(READ_KEY, slugs.slice(0, 20));
}

export function getReadSlugs(): string[] {
  return read(READ_KEY, []);
}

/** +1 star the first time each page is viewed; records the story in "Read again".
 *  Returns true when a star was actually awarded. */
export function markPageRead(slug: string, page: number): boolean {
  remember(slug);
  const pages = new Set(read<string[]>(PAGES_KEY, []));
  const key = `${slug}:${page}`;
  if (pages.has(key)) return false;
  pages.add(key);
  write(PAGES_KEY, Array.from(pages));
  addStars(1);
  return true;
}

/** +5 stars the first time a story is finished.
 *  Returns true when the bonus was awarded. */
export function markStoryFinished(slug: string): boolean {
  const done = new Set(read<string[]>(DONE_KEY, []));
  if (done.has(slug)) return false;
  done.add(slug);
  write(DONE_KEY, Array.from(done));
  addStars(5);
  return true;
}

/** +1 star the first time each pair is matched in a game.
 *  Returns true when a star was actually awarded. */
export function markPairMatched(gameSlug: string, pair: number): boolean {
  const pairs = new Set(read<string[]>(PAIRS_KEY, []));
  const key = `${gameSlug}:${pair}`;
  if (pairs.has(key)) return false;
  pairs.add(key);
  write(PAIRS_KEY, Array.from(pairs));
  addStars(1);
  return true;
}

/** +5 stars the first time a memory game is completed.
 *  Returns true when the bonus was awarded. */
export function markGameFinished(gameSlug: string): boolean {
  const done = new Set(read<string[]>(GAMES_KEY, []));
  if (done.has(gameSlug)) return false;
  done.add(gameSlug);
  write(GAMES_KEY, Array.from(done));
  addStars(5);
  return true;
}
