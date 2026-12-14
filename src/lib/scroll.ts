// Where things are as the page scrolls. Pure: positions in, positions out. The
// components that read the scroll position and move the pictures are in
// src/components/home.

export const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

// How far `value` has got from `from` to `to`, 0 to 1. A span of no length is done.
export const between = (value: number, from: number, to: number): number =>
  to === from ? 1 : clamp01((value - from) / (to - from));

// Fast at first, coming to rest.
export const settle = (t: number): number => 1 - (1 - clamp01(t)) ** 3;

// ---------- The aim line ----------

// Where a target sits between two reference values, as a share of the line.
export const aimBetween = (from: number, to: number, target: number): number => between(target, from, to);

// The line is crossed while it travels up the screen: nothing until it is `enter` of
// the screen's height above the bottom edge, done at `rest`.
export const AIM_TRAVEL = { enter: 0.12, rest: 0.6 } as const;

export const aimProgress = (lineY: number, viewport: number): number =>
  viewport <= 0 ? 1 : between(viewport - lineY, AIM_TRAVEL.enter * viewport, AIM_TRAVEL.rest * viewport);

export type Roll = { readonly x: number; readonly deg: number };

// A record of `radius` rolling along a line `width` long without slipping: it starts
// with its edge on the line's left end and comes to rest centred on the aim, upright.
// x is its centre; deg is how far it is turned from upright, counted back from where
// it stops, so the label reads level at rest.
export const rollAlong = (progress: number, width: number, aim: number, radius: number): Roll => {
  const end = Math.max(radius, clamp01(aim) * width);
  const x = radius + clamp01(progress) * (end - radius);
  return { x, deg: radius > 0 ? (((x - end) / radius) * 180) / Math.PI : 0 };
};

// ---------- The pinned can ----------

// How far through a pinned section the reader is: 0 when its top reaches the top of
// the screen, 1 when its bottom reaches the bottom. A section no taller than the
// screen has nothing to scroll through.
export const pinProgress = (top: number, height: number, viewport: number): number =>
  height <= viewport ? 1 : clamp01(-top / (height - viewport));

// The order of events while pinned, as shares of the scroll: the ingredients go in one
// after another until `arrivals`, each taking `flight` of the scroll, and the can
// opens between `opens` and `opened`; the rest of the scroll is the opened can, held.
// `lift` is how far above the can's mouth an ingredient climbs before it drops in, in
// can-heights.
export const POUR = { arrivals: 0.62, flight: 0.4, opens: 0.66, opened: 0.78, canFrom: 0.82, shrinkTo: 0.16, fadeFrom: 0.8, lift: 0.15 } as const;

export type Point = { readonly x: number; readonly y: number };
export type Flight = Point & { readonly scale: number; readonly opacity: number };

// A point `t` of the way along the curve from `from` to `to` that bends toward `via`.
export const curve = (from: number, via: number, to: number, t: number): number =>
  (1 - t) ** 2 * from + 2 * (1 - t) * t * via + t ** 2 * to;

// Ingredient `index` of `count`: where it is, how big and how visible, on its way from
// where it waits to the can's mouth. It climbs beside the can, staying on its own side,
// and drops into the mouth from above; it shrinks as it goes and is gone on arrival.
export const flight = (progress: number, index: number, count: number, from: Point, to: Point): Flight => {
  const start = count > 1 ? (index / (count - 1)) * (POUR.arrivals - POUR.flight) : 0;
  const t = settle(between(progress, start, start + POUR.flight));
  return {
    x: curve(from.x, from.x, to.x, t),
    y: curve(from.y, to.y - POUR.lift, to.y, t),
    scale: 1 - (1 - POUR.shrinkTo) * t,
    opacity: 1 - between(t, POUR.fadeFrom, 1),
  };
};

// The can grows to full size while the ingredients go in.
export const canScale = (progress: number): number =>
  POUR.canFrom + (1 - POUR.canFrom) * settle(between(progress, 0, POUR.arrivals));

// How far the opened can has replaced the closed one.
export const opened = (progress: number): number => between(progress, POUR.opens, POUR.opened);
