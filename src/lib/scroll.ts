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
