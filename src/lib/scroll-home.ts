// The home page's arithmetic. Pure: a scroll progress in [0, 1] goes in, and what every
// layer should look like comes out. The component only applies it.
//
// Six screens sit at evenly spaced centres along the progress (0, 0.2, ... 1). The can
// turns once across the whole of it. Words hold around their screen's centre and fade
// where they stand; between two screens there is a moment with no words at all.

const clamp01 = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x);

// The one easing curve: sine in, sine out. CSS mirrors it as --ease-groove
// (cubic-bezier(0.37, 0, 0.63, 1)) and GSAP knows it as "sine.inOut".
export const ease = (t: number): number => (1 - Math.cos(Math.PI * clamp01(t))) / 2;
export const EASE_CSS = "cubic-bezier(0.37, 0, 0.63, 1)";

// Where screen `i` of `count` sits along the progress.
export const centreOf = (i: number, count: number): number => (count <= 1 ? 0 : i / (count - 1));

// 1 within `hold` of `centre`, easing to 0 over the next `fade`.
export const plateau = (p: number, centre: number, hold: number, fade: number): number =>
  1 - ease((Math.abs(p - centre) - hold) / fade);

// 0 before `from`, easing to 1 at `to`.
export const rise = (p: number, from: number, to: number): number => ease((p - from) / (to - from));

// Words: fully there within HOLD of their centre, gone FADE later. HOLD + FADE is less
// than half the gap between screens, so two screens' words never show together.
export const COPY_HOLD = 0.04;
export const COPY_FADE = 0.05;

const SCREEN_COUNT = 6;
const [, TURN_AT, , INGREDIENTS_AT, RECORD_AT] = Array.from({ length: SCREEN_COUNT }, (_, i) => centreOf(i, SCREEN_COUNT));

export type Scene = {
  // How far round the can is, in turns: 0 at the top of the page, 1 at the bottom.
  readonly turn: number;
  // Each screen's words, 0 to 1.
  readonly copy: readonly number[];
  // The can from the side and the lid from above: one fades into the other for the
  // record screen and back. They always add up to 1.
  readonly can: number;
  readonly lid: number;
  // The flavor's colour filling the ground.
  readonly flood: number;
  // The light across the can on the second screen: where it is (0 left, 1 right) and
  // how strong.
  readonly sweepAt: number;
  readonly sweep: number;
  // The four ingredients, arriving one after another, leaving together.
  readonly ingredients: readonly number[];
};

const INGREDIENT_COUNT = 4;
const INGREDIENT_STAGGER = 0.012;

export const sceneAt = (progress: number): Scene => {
  const p = clamp01(progress);
  const lid = plateau(p, RECORD_AT, 0.05, 0.05);
  const around = plateau(p, INGREDIENTS_AT, COPY_HOLD, COPY_FADE);
  return {
    turn: ease(p),
    copy: Array.from({ length: SCREEN_COUNT }, (_, i) => plateau(p, centreOf(i, SCREEN_COUNT), COPY_HOLD, COPY_FADE)),
    can: 1 - lid,
    lid,
    flood: rise(p, 0.88, 0.98),
    sweepAt: rise(p, TURN_AT - 0.1, TURN_AT + 0.1),
    sweep: plateau(p, TURN_AT, 0.03, 0.07),
    ingredients: Array.from({ length: INGREDIENT_COUNT }, (_, i) => {
      const start = INGREDIENTS_AT - COPY_HOLD - COPY_FADE + i * INGREDIENT_STAGGER;
      return Math.min(around, rise(p, start, start + COPY_FADE));
    }),
  };
};

// The frame for a turn: frame 0 is the front, each frame one step further round, and a
// whole turn comes back to frame 0.
export const frameFor = (turn: number, count: number): number =>
  count <= 0 ? 0 : ((Math.round(turn * count) % count) + count) % count;

// Degrees for a turn, for the lid and the record, which are flat pictures rotated.
export const degreesFor = (turn: number, degreesPerTurn: number): number => turn * degreesPerTurn;

export type FrameNaming = { readonly prefix: string; readonly digits: number; readonly extension: string };

// can_0001.webp is frame 0.
export const frameUrl = (dir: string, naming: FrameNaming, index: number): string =>
  `${dir}/${naming.prefix}${String(index + 1).padStart(naming.digits, "0")}.${naming.extension}`;

// Frames in the order to fetch them: outward from `from` round the turn, so the frames
// nearest the scroll position arrive first in both directions.
export const loadOrder = (from: number, count: number): readonly number[] =>
  Array.from({ length: count }, (_, k) => {
    const step = Math.ceil(k / 2);
    const signed = k % 2 === 1 ? step : -step;
    return (((from + signed) % count) + count) % count;
  }).filter((frame, k, all) => all.indexOf(frame) === k);

// The frame to draw when the wanted one hasn't arrived: the nearest loaded one round
// the turn, or none.
export const nearestLoaded = (wanted: number, loaded: (i: number) => boolean, count: number): number | undefined =>
  loadOrder(wanted, count).find(loaded);

// The first screen whose words are fully there, if any: what analytics calls "viewed".
export const screenShown = (copy: readonly number[]): number | undefined => {
  const i = copy.findIndex((o) => o >= 0.99);
  return i < 0 ? undefined : i;
};

// The stills a screen shows when nothing moves (reduced motion, no JavaScript): the
// frame the can would be on at that screen's centre.
export const stillFrameFor = (screen: number, screens: number, count: number): number =>
  frameFor(sceneAt(centreOf(screen, screens)).turn, count);
