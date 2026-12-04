"use client";

import { useEffect } from "react";
import { asset } from "@/lib/paths";

export default function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register(asset("/sw.js")).catch(() => {});
    }
  }, []);
  return null;
}
