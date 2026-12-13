"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PreorderLink } from "@/components/analytics/PreorderLink";
import { PACK_PRICE_CENTS } from "@/components/PreorderCta";
import FRAMES from "@/content/frames.manifest.json";
import { PREORDER } from "@/content/preorder";
import {
  COPY,
  FLAVOR,
  FRAME_SPEC,
  INGREDIENT_ITEMS,
  MOBILE_MAX_WIDTH,
  MOTION,
  SCREENS,
  type ScreenId,
} from "@/content/scroll-home";
import { SITE } from "@/content/site";
import { track } from "@/lib/analytics/client";
import { formatUsd } from "@/lib/preorder";
import { RECORD, RINGS, markSvg } from "@/lib/record-art";
import {
  degreesFor,
  frameFor,
  frameUrl,
  loadOrder,
  nearestLoaded,
  sceneAt,
  screenShown,
  stillFrameFor,
} from "@/lib/scroll-home";

// The home page. As served it is six plain screens, each with a still: that is what a
// visitor without JavaScript or with reduced motion keeps. Once this component is
// running and motion is allowed, the same markup becomes one pinned stage: the scroll
// position (through GSAP's ScrollTrigger) sets a single progress number, and everything
// on screen is `sceneAt(progress)`.

type View = "desktop" | "mobile";
type FrameSet = (typeof FRAMES)[View];

const urlOf = (set: FrameSet, index: number): string => frameUrl(set.dir, FRAME_SPEC, index);

const CAN_ALT =
  "The Miami Groove can: white, with a black record in an orange splash, the word groove, and MIAMI round the top.";
const MARK = `data:image/svg+xml,${encodeURIComponent(markSvg())}`;

// The lid sits where a record's label would, and fills this much of the record.
const LID_RADIUS = 60;
// The lid picture's subject (the lid's rim) spans this fraction of the picture.
const LID_FILL = 0.9;
const OUTER_RINGS = RINGS.filter(({ r }) => r > LID_RADIUS + 2);

// The can at one frame, as an ordinary picture: the phone's frame on a phone.
function CanStill({ index, eager = false, className }: { index: (set: FrameSet) => number; eager?: boolean; className: string }) {
  const { desktop, mobile } = FRAMES;
  return (
    <picture className={className}>
      <source media={`(max-width: ${MOBILE_MAX_WIDTH}px)`} srcSet={urlOf(mobile, index(mobile))} />
      <img
        src={urlOf(desktop, index(desktop))}
        alt={CAN_ALT}
        width={desktop.width}
        height={desktop.height}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        decoding={eager ? "sync" : "async"}
      />
    </picture>
  );
}

// The record with the can's lid at its centre, seen from straight above.
function LidRecord({ className, discRef }: { className: string; discRef?: React.Ref<HTMLDivElement> }) {
  const lidSize = (2 * LID_RADIUS) / LID_FILL;
  return (
    <div className={className}>
      <div ref={discRef} className="sh-record-disc">
        <svg viewBox="0 0 200 200" role="img" aria-label="The top of the can from above, at the centre of a black vinyl record.">
          <circle cx="100" cy="100" r={RECORD.radius} fill="var(--vinyl)" />
          {OUTER_RINGS.map(({ r, opacity }) => (
            <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#fff" strokeOpacity={opacity} strokeWidth="0.35" />
          ))}
          <circle cx="100" cy="100" r={RECORD.rimRadius} fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="0.6" />
          <image href={FRAMES.lid.src} x={100 - lidSize / 2} y={100 - lidSize / 2} width={lidSize} height={lidSize} />
        </svg>
      </div>
    </div>
  );
}

function Screen({ id, children }: { id: ScreenId; children: ReactNode }) {
  return (
    <section className={`sh-screen sh-on-${id}`} data-screen={id} aria-labelledby={`sh-${id}`}>
      {children}
    </section>
  );
}

const style = {
  "--sh-flood": FLAVOR.accent,
  "--sh-frame-ratio": FRAMES.desktop.width / FRAMES.desktop.height,
  "--sh-mask-desktop": `url(${FRAMES.desktop.mask})`,
  "--sh-mask-mobile": `url(${FRAMES.mobile.mask})`,
  "--sh-scroll-desktop": MOTION.screenScroll.desktop,
  "--sh-scroll-mobile": MOTION.screenScroll.mobile,
  "--sh-screens": SCREENS.length,
} as CSSProperties;

export function ScrollHome() {
  const root = useRef<HTMLDivElement>(null);
  const canBox = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sweep = useRef<HTMLDivElement>(null);
  const flood = useRef<HTMLDivElement>(null);
  const record = useRef<HTMLDivElement>(null);
  const disc = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia(`(max-width: ${MOBILE_MAX_WIDTH}px)`);
    const screens = SCREENS.map((id) => el.querySelector<HTMLElement>(`[data-screen="${id}"]`));
    const copies = screens.map((s) => s?.querySelector<HTMLElement>(".sh-copy") ?? null);
    const items = INGREDIENT_ITEMS.map(({ id }) => el.querySelector<HTMLElement>(`[data-ingredient="${id}"]`));
    const seen = new Set<ScreenId>();
    const view = (i: number) => {
      const id = SCREENS[i];
      if (seen.has(id)) return;
      seen.add(id);
      track({ kind: "section_viewed", section: id });
    };

    // Nothing moves: say which screens were read as they pass the middle of the window.
    const watchStills = (): (() => void) => {
      if (!("IntersectionObserver" in window)) return () => {};
      const io = new IntersectionObserver(
        (entries) => entries.filter((e) => e.isIntersecting).forEach((e) => view(screens.indexOf(e.target as HTMLElement))),
        { threshold: 0.5 },
      );
      screens.forEach((s) => s && io.observe(s));
      return () => io.disconnect();
    };

    const scrub = (which: View): (() => void) => {
      const set = FRAMES[which];
      const box = canBox.current, cv = canvas.current;
      const ctx = cv?.getContext("2d", { alpha: false });
      if (!box || !cv || !ctx) return watchStills();

      el.dataset.scrub = which;
      const images: (HTMLImageElement | undefined)[] = Array.from({ length: set.count });
      const state = { p: 0 };
      let drawn = -1;
      let alive = true;

      const draw = (force = false) => {
        const wanted = frameFor(sceneAt(state.p).turn, set.count);
        const have = nearestLoaded(wanted, (i) => images[i] !== undefined, set.count);
        if (have === undefined || (have === drawn && !force)) return;
        ctx.drawImage(images[have]!, 0, 0, cv.width, cv.height);
        drawn = have;
        cv.dataset.ready = "";
      };

      const apply = () => {
        const scene = sceneAt(state.p);
        copies.forEach((c, i) => {
          if (!c) return;
          c.style.opacity = String(scene.copy[i]);
          c.style.pointerEvents = scene.copy[i] > 0.5 ? "auto" : "none";
        });
        items.forEach((item, i) => item && (item.style.opacity = String(scene.ingredients[i])));
        box.style.opacity = String(scene.can);
        if (record.current) record.current.style.opacity = String(scene.lid);
        if (disc.current) disc.current.style.transform = `rotate(${degreesFor(scene.turn, FRAME_SPEC.degreesPerTurn)}deg)`;
        if (flood.current) flood.current.style.opacity = String(scene.flood);
        if (sweep.current) {
          sweep.current.style.opacity = String(scene.sweep);
          sweep.current.style.setProperty("--sh-sweep-at", String(scene.sweepAt));
        }
        draw();
        const shown = screenShown(scene.copy);
        if (shown !== undefined) view(shown);
      };

      // The canvas has as many pixels as it is shown at, up to the cap.
      const fit = () => {
        const r = box.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, MOTION.dprCap);
        const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
        if (cv.width === w && cv.height === h) return;
        cv.width = w;
        cv.height = h;
        draw(true);
      };
      const ro = new ResizeObserver(fit);
      ro.observe(box);
      fit();

      // The rest of the frames, a few at a time, nearest the scroll position first.
      // Scrolling never waits for them: `draw` shows the nearest one that has arrived.
      const queue = [...loadOrder(frameFor(sceneAt(state.p).turn, set.count), set.count)];
      const next = () => {
        const i = queue.shift();
        if (!alive || i === undefined) return;
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          if (!alive) return;
          images[i] = img;
          draw();
          next();
        };
        img.onerror = next;
        img.src = urlOf(set, i);
      };
      Array.from({ length: MOTION.fetchLanes }).forEach(next);

      gsap.registerPlugin(ScrollTrigger);
      const tween = gsap.to(state, {
        p: 1,
        ease: "none",
        onUpdate: apply,
        scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: MOTION.scrubLag },
      });
      apply();

      return () => {
        alive = false;
        tween.scrollTrigger?.kill();
        tween.kill();
        ro.disconnect();
        delete el.dataset.scrub;
        delete cv.dataset.ready;
        [...copies, ...items, box, record.current, disc.current, flood.current, sweep.current].forEach((n) => n?.removeAttribute("style"));
      };
    };

    let stop = () => {};
    const start = () => {
      stop();
      stop = reduce.matches ? watchStills() : scrub(narrow.matches ? "mobile" : "desktop");
    };
    start();
    reduce.addEventListener("change", start);
    narrow.addEventListener("change", start);
    return () => {
      reduce.removeEventListener("change", start);
      narrow.removeEventListener("change", start);
      stop();
    };
  }, []);

  // The button is at the end of the scroll: a keyboard that reaches it brings the page there.
  const toEnd = () => {
    const el = root.current;
    if (!el?.dataset.scrub) return;
    window.scrollTo({ top: el.offsetTop + el.offsetHeight - window.innerHeight });
  };

  const price = formatUsd(PACK_PRICE_CENTS);

  return (
    <div ref={root} className="sh" style={style}>
      <div className="sh-stage">
        <div ref={flood} className="sh-flood" aria-hidden />

        <header className="sh-topline">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={MARK} alt="" width={22} height={22} />
          <span className="wordmark">{SITE.name}</span>
        </header>

        {/* The one object. Frame 1 is an ordinary image; the canvas takes over above it. */}
        <div className="sh-object">
          <div ref={canBox} className="sh-can">
            <CanStill index={() => 0} eager className="sh-frame" />
            <canvas ref={canvas} className="sh-canvas" aria-hidden />
            <div ref={sweep} className="sh-sweep" aria-hidden />
          </div>
          <div ref={record} className="sh-record sh-record-live" aria-hidden>
            <LidRecord className="sh-record-box" discRef={disc} />
          </div>
        </div>

        <Screen id="hero">
          <div className="sh-copy">
            <h1 id="sh-hero" className="sh-line">
              {COPY.hero.headline}
            </h1>
          </div>
        </Screen>

        <Screen id="turn">
          <CanStill index={(set) => stillFrameFor(1, SCREENS.length, set.count)} className="sh-can sh-still" />
          <div className="sh-copy">
            <h2 id="sh-turn" className="sh-line">
              {COPY.turn.line}
            </h2>
          </div>
        </Screen>

        <Screen id="fact">
          <CanStill index={(set) => stillFrameFor(2, SCREENS.length, set.count)} className="sh-can sh-still" />
          <div className="sh-copy">
            <h2 id="sh-fact" className="sh-line sh-fact-lines">
              {COPY.fact.lines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h2>
            <p className="sh-source">{COPY.fact.source}</p>
            <p className="sh-note">{COPY.fact.note}</p>
          </div>
        </Screen>

        <Screen id="ingredients">
          <CanStill index={(set) => stillFrameFor(3, SCREENS.length, set.count)} className="sh-can sh-still" />
          <div className="sh-copy sh-ingredients-copy">
            <h2 id="sh-ingredients" className="sr-only">
              {COPY.ingredients.eyebrow}
            </h2>
            <ul className="sh-ingredients">
              {INGREDIENT_ITEMS.map((item) => {
                const still = FRAMES.ingredients[item.id];
                return (
                  <li key={item.id} data-ingredient={item.id} data-place={item.place}>
                    {still && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={still.src} alt="" width={still.width} height={still.height} loading="lazy" decoding="async" />
                    )}
                    <span className="sh-label">{item.label}</span>
                    {"detail" in item && <span className="sh-label sh-label-detail">{item.detail}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        </Screen>

        <Screen id="record">
          <LidRecord className="sh-record sh-still" />
          <div className="sh-copy">
            <h2 id="sh-record" className="sh-line">
              {COPY.record.line}
            </h2>
          </div>
        </Screen>

        <Screen id="miami">
          <CanStill index={(set) => stillFrameFor(5, SCREENS.length, set.count)} className="sh-can sh-still" />
          <div className="sh-copy">
            <p className="eyebrow">{FLAVOR.flavor}</p>
            <h2 id="sh-miami" className="sh-line">
              {FLAVOR.name}
            </h2>
            <p className="sh-closing">{COPY.miami.closing}</p>
            <div onFocus={toEnd}>
              <PreorderLink from="miami" className="preorder-button">
                {PREORDER.button} · {price}
              </PreorderLink>
            </div>
            <p className="sh-terms">
              {PREORDER.cansPerPack} cans · Ships {PREORDER.shipWindow}
            </p>
          </div>
        </Screen>
      </div>
    </div>
  );
}
