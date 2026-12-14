"use client";

import { useEffect, useState } from "react";
import { PreorderLink } from "@/components/analytics/PreorderLink";

// The bar offers Pre-order exactly when the hero's own button can't be seen.
export const offersPreorder = (heroButtonInView: boolean): boolean => !heroButtonInView;

// The homepage's top bar: the wordmark, and a Pre-order link once the hero's button
// has scrolled away. It stays with the reader down the page: black while the hero's
// black stage is under it, white from then on. Without JavaScript the link never shows
// and the hero's button is the way to buy.
export function TopBar({ name, label, watchId }: { name: string; label: string; watchId: string }) {
  const [heroButtonInView, setHeroButtonInView] = useState(true);
  useEffect(() => {
    const button = document.getElementById(watchId);
    const bar = document.getElementById("top-bar");
    if (!button || !("IntersectionObserver" in window)) return;
    // The part of the screen under the bar doesn't count as in view.
    const covered = bar ? Math.round(bar.getBoundingClientRect().height) : 0;
    const observer = new IntersectionObserver(([entry]) => setHeroButtonInView(entry.isIntersecting), {
      rootMargin: `-${covered}px 0px 0px 0px`,
    });
    observer.observe(button);
    return () => observer.disconnect();
  }, [watchId]);
  return (
    <div id="top-bar" className="topbar" data-shown={offersPreorder(heroButtonInView)}>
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
