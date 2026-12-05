"use client";

import { asset } from "@/lib/paths";

export type SoundName =
  | "page-turn"
  | "play"
  | "stop"
  | "page-star"
  | "star-earn"
  | "story-complete"
  | "level-up";

const cache = new Map<SoundName, HTMLAudioElement>();

function getAudio(name: SoundName): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  let el = cache.get(name);
  if (!el) {
    el = new Audio(asset(`/sounds/${name}.mp3`));
    el.preload = "auto";
    el.volume = 0.7;
    cache.set(name, el);
  }
  return el;
}

export function playSound(name: SoundName) {
  const el = getAudio(name);
  if (!el) return;
  try {
    el.currentTime = 0;
    void el.play().catch(() => {});
  } catch {
    /* autoplay blocked or unsupported — stay silent */
  }
}
