"use client";

import { useEffect, useState } from "react";
import { PreorderLink } from "@/components/analytics/PreorderLink";

// The bar offers Pre-order exactly when none of the page's own buttons can be seen, so
// there is one way to buy on screen at a time.
export const offersPreorder = (buttonsInView: readonly boolean[]): boolean => !buttonsInView.some(Boolean);

// The bar takes the ground of whatever is under it: black over the black chapters,
// white over the rest of the page.
export type Ground = "dark" | "light";
export const barGround = (darkChaptersUnderBar: readonly boolean[]): Ground => (darkChaptersUnderBar.some(Boolean) ? "dark" : "light");

// One button's news applied to what was known: a new record, the old one untouched.
export const withSeen = (seen: Readonly<Record<string, boolean>>, id: string, inView: boolean): Readonly<Record<string, boolean>> => ({
  ...seen,
  [id]: inView,
});

// The homepage's top bar: the wordmark, and a Pre-order link while neither the hero's
// button nor the one beside the carton is on screen. It stays with the reader down the
// page and takes the ground under it: black over the chapters marked `darkSelector`
// (the page opens on one), white over the rest. Without JavaScript the link never shows
// and the page's own buttons are the way to buy.
export function TopBar({ name, label, watchIds, darkSelector }: { name: string; label: string; watchIds: readonly string[]; darkSelector: string }) {
  // The hero's button is on screen when the page loads, on the hero's black.
  const [seen, setSeen] = useState<Readonly<Record<string, boolean>>>(() => ({ [watchIds[0] ?? ""]: true }));
  const [dark, setDark] = useState<ReadonlyMap<Element, boolean> | null>(null);
  useEffect(() => {
    const bar = document.getElementById("top-bar");
    if (!("IntersectionObserver" in window)) return;
    // The part of the screen under the bar doesn't count as in view.
    const covered = bar ? Math.round(bar.getBoundingClientRect().height) : 0;
    const buttons = new IntersectionObserver(
      (entries) => setSeen((was) => entries.reduce((acc, e) => withSeen(acc, e.target.id, e.isIntersecting), was)),
      { rootMargin: `-${covered}px 0px 0px 0px` },
    );
    for (const id of watchIds) {
      const button = document.getElementById(id);
      if (button) buttons.observe(button);
    }
    // Only the strip of screen the bar covers counts: a chapter is under the bar while
    // it crosses the bar's lower edge.
    const below = Math.max(0, window.innerHeight - covered);
    const chapters = new IntersectionObserver(
      (entries) => setDark((was) => new Map([...(was ?? []), ...entries.map((e) => [e.target, e.isIntersecting] as const)])),
      { rootMargin: `-${Math.max(0, covered - 1)}px 0px -${below}px 0px` },
    );
    for (const chapter of document.querySelectorAll(darkSelector)) chapters.observe(chapter);
    return () => {
      buttons.disconnect();
      chapters.disconnect();
    };
  }, [watchIds, darkSelector]);
  return (
    <div
      id="top-bar"
      className="topbar"
      data-shown={offersPreorder(Object.values(seen))}
      data-ground={dark ? barGround([...dark.values()]) : "dark"}
    >
      <div className="page topline">
        <span className="wordmark">{name}</span>
        <span className="topbar-buy">
          <PreorderLink from="top-bar" className="topbar-button">
            {label}
          </PreorderLink>
        </span>
      </div>
    </div>
  );
}
