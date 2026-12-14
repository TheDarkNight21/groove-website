"use client";

import { useCallback, useRef, type CSSProperties } from "react";
import { canScale, flight, opened, pinProgress, type Point } from "@/lib/scroll";
import { useMotion, useScrollFrame } from "./useScrollFrame";

export type PourPicture = { readonly src: string; readonly alt: string };
type Props = {
  readonly title: string;
  readonly flavor: string;
  readonly headingId: string;
  readonly can: { readonly closed: PourPicture; readonly open: PourPicture; readonly width: number; readonly height: number; readonly mouth: Point };
  readonly ingredients: readonly PourPicture[];
};

// How far outside the can's edge an ingredient's centre waits, in can-widths: half the
// room beside the can, kept between REACH.min (a phone, where there is little room) and
// REACH.max (a wide screen, where it would otherwise drift away from the can).
export const REACH = { min: 0.3, max: 0.5 } as const;
export const reachFor = (stageWidth: number, canWidth: number): number =>
  canWidth <= 0 ? REACH.min : Math.min(REACH.max, Math.max(REACH.min, (stageWidth - canWidth) / (4 * canWidth)));

// Where ingredient `index` of `count` waits before it goes in: down the can's two
// sides in turn, as shares of the can's own box (so 0 to 1 is on the can).
export const waitingPlace = (index: number, count: number, reach: number): Point => {
  const rows = Math.max(1, Math.ceil(count / 2));
  const row = Math.floor(index / 2);
  return { x: index % 2 === 0 ? -reach : 1 + reach, y: rows === 1 ? 0.5 : 0.3 + (row / (rows - 1)) * 0.42 };
};

// How many screens tall the section is while it moves: one to stand in, and a screen
// and a half of scrolling for the ingredients to go in and the can to open.
const PIN_SCREENS = 2.5;

// The can, held on screen while the reader scrolls: the four ingredients go into it
// one after another, it grows to full size, and it opens. Without JavaScript, or for
// readers who asked for less motion, the section is one screen: the opened can.
export function Pour({ title, flavor, headingId, can, ingredients }: Props) {
  const section = useRef<HTMLElement>(null);
  const rig = useRef<HTMLDivElement>(null);
  const openCan = useRef<HTMLImageElement>(null);
  const pieces = useRef<(HTMLImageElement | null)[]>([]);
  const live = useMotion();
  const paint = useCallback(() => {
    const el = section.current;
    if (!el || !rig.current || !openCan.current) return;
    const box = el.getBoundingClientRect();
    const p = pinProgress(box.top, box.height, window.innerHeight);
    rig.current.style.transform = `scale(${canScale(p)})`;
    openCan.current.style.opacity = String(opened(p));
    const reach = reachFor(box.width, rig.current.offsetWidth);
    pieces.current.forEach((piece, i) => {
      if (!piece) return;
      const f = flight(p, i, ingredients.length, waitingPlace(i, ingredients.length, reach), can.mouth);
      piece.style.transform = `translate(${f.x * 100}cqw, ${f.y * 100}cqh) translate(-50%, -50%) scale(${f.scale})`;
      piece.style.opacity = String(f.opacity);
    });
  }, [can.mouth, ingredients.length]);
  useScrollFrame(paint, live);
  return (
    <section
      ref={section}
      className="pour"
      aria-labelledby={headingId}
      data-live={live}
      style={{ "--pour-screens": PIN_SCREENS } as CSSProperties}
    >
      <div className="pour-stage">
        <div className="pour-words">
          <h2 id={headingId} className="pour-title">
            {title}
          </h2>
          <p className="pour-flavor">{flavor}</p>
        </div>
        <div ref={rig} className="pour-rig" style={{ aspectRatio: `${can.width} / ${can.height}` }}>
          {/* <picture> only so the plain <img> is allowed; it takes no box of its own. */}
          <picture className="bare-picture">
            <img className="pour-can" src={can.closed.src} alt={can.closed.alt} width={can.width} height={can.height} loading="lazy" decoding="async" />
            <img ref={openCan} className="pour-can pour-can-open" src={can.open.src} alt={can.open.alt} width={can.width} height={can.height} loading="lazy" decoding="async" />
            {ingredients.map((piece, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- images are served unoptimized (next.config); it is inside the <picture> above
              <img
                key={piece.src}
                ref={(node) => {
                  pieces.current[i] = node;
                }}
                className="pour-piece"
                src={piece.src}
                alt=""
                loading="lazy"
                decoding="async"
              />
            ))}
          </picture>
        </div>
      </div>
    </section>
  );
}
