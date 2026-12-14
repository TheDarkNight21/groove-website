"use client";

import { useEffect, useSyncExternalStore } from "react";

// Runs `paint` once now and then at most once a frame while the page scrolls or the
// window changes size. `paint` reads the layout and writes styles; nothing else here
// touches the page. Does nothing for readers who asked for less motion: the styles'
// resting state is what they see.
export function useScrollFrame(paint: () => void, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const request = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        paint();
      });
    };
    paint();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, [paint, enabled]);
}

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribe = (changed: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

// Whether the scroll may move the pictures: the reader hasn't asked for less motion.
// False on the server and until the page is running in the browser, so the resting
// state is what is sent.
export const useMotion = (): boolean =>
  useSyncExternalStore(subscribe, () => !window.matchMedia(REDUCED).matches, () => false);
