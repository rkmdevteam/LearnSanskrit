"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

export function useSegmentPlayer(audioRef: RefObject<HTMLAudioElement>) {
  const endRef = useRef<number | null>(null);
  const [playingKey, setPlayingKey] = useState<string | number | null>(null);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    endRef.current = null;
    setPlayingKey(null);
  }, [audioRef]);

  const play = useCallback(
    (start: number, end: number, key: string | number) => {
      const audio = audioRef.current;
      if (!audio) return;
      endRef.current = end;
      audio.currentTime = start;
      setPlayingKey(key);
      audio.play().catch(() => setPlayingKey(null));
    },
    [audioRef],
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => {
      if (endRef.current !== null && audio.currentTime >= endRef.current) stop();
    };
    const onPause = () => setPlayingKey(null);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onPause);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onPause);
    };
  }, [audioRef, stop]);

  return { play, stop, playingKey };
}
