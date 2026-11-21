"use client";

import { useEffect, useState } from "react";
import { getStars, PROGRESS_EVENT } from "@/lib/progress";

export default function StarPill() {
  const [stars, setStars] = useState(0);

  useEffect(() => {
    const update = () => setStars(getStars());
    update();
    window.addEventListener(PROGRESS_EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  return (
    <span className="star-pill" aria-label={`${stars} stars earned`}>
      ⭐ <b>{stars}</b>
    </span>
  );
}
