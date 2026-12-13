// The home page: six screens, one object and one claim each. All of its copy and every
// number that shapes its motion live here; src/lib/scroll-home.ts is the arithmetic and
// src/components/home/ScrollHome.tsx only draws.

import { CATALOG } from "@/content/catalog";

// PLACEHOLDER. Groove's pH has not been measured. 4.2 is the formulation's working
// target (company/docs/product.md), kept here so the one place to change is known.
// It is never shown on the page; a test checks that no copy carries it.
export const GROOVE_PH_PLACEHOLDER = 4.2;

// The screens in page order. The ids are also the analytics section names.
export const SCREENS = ["hero", "turn", "fact", "ingredients", "record", "miami"] as const;
export type ScreenId = (typeof SCREENS)[number];

// The frames the page expects under public/frames/. `npm run frames` checks a folder
// against this and writes src/content/frames.manifest.json from what it finds.
export const FRAME_SPEC = {
  root: "/frames",
  desktop: { dir: "turn", count: 120, height: 1600 },
  mobile: { dir: "turn-mobile", count: 60, height: 900 },
  // can_0001.webp is the front; each frame after it is one step further round.
  prefix: "can_",
  digits: 4,
  extension: "webp",
  degreesPerTurn: 360,
  lid: "lid.webp",
  ingredients: "ingredients",
} as const;

// Under this width the page uses the phone frames and the shorter scroll.
export const MOBILE_MAX_WIDTH = 767;

export const MOTION = {
  // How much scrolling one screen takes, in viewport heights. The phone's is shorter.
  screenScroll: { desktop: 1.3, mobile: 0.95 },
  // Seconds the picture takes to catch up with the scroll, so a wheel's steps read as
  // one move.
  scrubLag: 0.6,
  // Canvas pixels per CSS pixel are capped here: past it the frames have no more detail.
  dprCap: 2,
  // Frames fetched at once after the first is on screen.
  fetchLanes: 4,
} as const;

// One claim a screen. The fact's numbers are Faris's line (2026-12-12); the survey is
// Reddy, Norris, Momeni, Waldo and Ruby, "The pH of beverages in the United States",
// JADA 2016, which sorts drinks by pH: below 4.0 erosive, 4.0 and above minimally
// erosive. The note under it says what the study measured and that Groove's own
// number is still to come.
export const COPY = {
  hero: { headline: "Discipline over motivation." },
  turn: { line: "Flow over a rush." },
  fact: {
    lines: ["380 drinks tested.", "93% erode enamel.", "Groove is built for the other 7%."],
    source: "Reddy et al., JADA 2016",
    note: "The study sorts drinks by pH. Groove is formulated for its minimally erosive range. Lab measurement to come.",
  },
  ingredients: { eyebrow: "What goes into it" },
  record: { line: "For the ones who lose track of time." },
  miami: { closing: "Stay in it." },
} as const;

// Around the can on the fourth screen. Caffeine is the can's own printed figure
// (catalog: "12 fl oz. 120 mg caffeine."). No carbohydrate figure is shown: the only
// one in the repos is a model value (5 g cane sugar, company/docs/product.md).
export const INGREDIENT_ITEMS = [
  { id: "peach", label: "peach", place: "top-left" },
  { id: "mango", label: "mango", place: "top-right" },
  { id: "pineapple", label: "pineapple", place: "bottom-left" },
  { id: "green-coffee-bean", label: "green coffee bean", detail: "120 mg caffeine", place: "bottom-right" },
] as const;
export type IngredientId = (typeof INGREDIENT_ITEMS)[number]["id"];

// The flavor the last screen floods with: the catalog's accent, the one place the
// site keeps Miami's colour.
export const FLAVOR = CATALOG[0];
