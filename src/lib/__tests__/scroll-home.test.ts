import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import FRAMES from "@/content/frames.manifest.json";
import { COPY, FRAME_SPEC, GROOVE_PH_PLACEHOLDER, INGREDIENT_ITEMS, SCREENS } from "@/content/scroll-home";
import { HOME_SECTIONS } from "@/lib/analytics/events";
import {
  COPY_FADE,
  COPY_HOLD,
  centreOf,
  ease,
  frameFor,
  frameUrl,
  loadOrder,
  nearestLoaded,
  sceneAt,
  screenShown,
  stillFrameFor,
} from "@/lib/scroll-home";

const progress = fc.double({ min: 0, max: 1, noNaN: true });
const count = fc.integer({ min: 1, max: 240 });
const unit = (x: number) => x >= 0 && x <= 1;

describe("the one easing curve", () => {
  it("starts at 0, ends at 1, and is symmetric about the middle", () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    fc.assert(fc.property(progress, (t) => Math.abs(ease(t) + ease(1 - t) - 1) < 1e-12));
  });
  it("never goes backwards and clamps outside [0, 1]", () => {
    fc.assert(fc.property(progress, progress, (a, b) => ease(Math.min(a, b)) <= ease(Math.max(a, b))));
    fc.assert(fc.property(fc.double({ min: -5, max: 5, noNaN: true }), (t) => unit(ease(t))));
  });
});

describe("sceneAt", () => {
  it("keeps every layer between 0 and 1", () => {
    fc.assert(
      fc.property(progress, (p) => {
        const s = sceneAt(p);
        return [s.turn, s.can, s.lid, s.flood, s.sweep, s.sweepAt, ...s.copy, ...s.ingredients].every(unit);
      }),
    );
  });
  it("shows one claim at a time: never two screens' words together", () => {
    fc.assert(fc.property(progress, (p) => sceneAt(p).copy.filter((o) => o > 0).length <= 1));
    expect(COPY_HOLD + COPY_FADE).toBeLessThan(centreOf(1, SCREENS.length) / 2);
  });
  it("shows each screen's words in full at its centre, and only those", () => {
    SCREENS.forEach((_, i) => {
      const { copy } = sceneAt(centreOf(i, SCREENS.length));
      expect(copy.map((o) => Math.round(o * 1e9) / 1e9)).toEqual(SCREENS.map((__, j) => (j === i ? 1 : 0)));
      expect(screenShown(copy)).toBe(i);
    });
  });
  it("turns the can once, never backwards, from the top of the page to the bottom", () => {
    expect(sceneAt(0).turn).toBe(0);
    expect(sceneAt(1).turn).toBe(1);
    fc.assert(fc.property(progress, progress, (a, b) => sceneAt(Math.min(a, b)).turn <= sceneAt(Math.max(a, b)).turn));
  });
  it("has no cut: a small scroll is a small turn", () => {
    fc.assert(
      fc.property(progress, fc.double({ min: 0, max: 0.001, noNaN: true }), (p, d) => {
        return Math.abs(sceneAt(Math.min(1, p + d)).turn - sceneAt(p).turn) <= (Math.PI / 2) * d + 1e-12;
      }),
    );
  });
  it("trades the can for the lid and back, the two always adding up to one", () => {
    fc.assert(fc.property(progress, (p) => Math.abs(sceneAt(p).can + sceneAt(p).lid - 1) < 1e-12));
    expect(sceneAt(centreOf(4, SCREENS.length)).lid).toBe(1);
    [0, 1, 2, 3, 5].forEach((i) => expect(sceneAt(centreOf(i, SCREENS.length)).can).toBeCloseTo(1, 9));
  });
  it("floods only at the end", () => {
    [0, 1, 2, 3, 4].forEach((i) => expect(sceneAt(centreOf(i, SCREENS.length)).flood).toBe(0));
    expect(sceneAt(1).flood).toBe(1);
  });
  it("brings the ingredients in one after another and has them all on their screen", () => {
    const at = centreOf(3, SCREENS.length);
    expect(sceneAt(at).ingredients.map((o) => Math.round(o * 1e9) / 1e9)).toEqual(INGREDIENT_ITEMS.map(() => 1));
    fc.assert(
      fc.property(fc.double({ min: at - 0.1, max: at, noNaN: true }), (p) => {
        const o = sceneAt(p).ingredients;
        return o.every((v, i) => i === 0 || v <= o[i - 1] + 1e-12);
      }),
    );
  });
});

describe("frames", () => {
  it("picks a frame in range, the front at both ends of the turn", () => {
    fc.assert(fc.property(progress, count, (t, n) => Number.isInteger(frameFor(t, n)) && frameFor(t, n) >= 0 && frameFor(t, n) < n));
    fc.assert(fc.property(count, (n) => frameFor(0, n) === 0 && frameFor(1, n) === 0));
  });
  it("names frame 0 can_0001.webp", () => {
    expect(frameUrl("/frames/turn", FRAME_SPEC, 0)).toBe("/frames/turn/can_0001.webp");
    expect(frameUrl("/frames/turn", FRAME_SPEC, 119)).toBe("/frames/turn/can_0120.webp");
  });
  it("fetches every frame exactly once, the wanted one first, then its neighbours", () => {
    fc.assert(
      fc.property(count, fc.nat(), (n, k) => {
        const from = k % n;
        const order = loadOrder(from, n);
        const dist = (i: number) => Math.min((i - from + n) % n, (from - i + n) % n);
        return (
          order.length === n &&
          new Set(order).size === n &&
          order[0] === from &&
          order.every((f, i) => i === 0 || dist(f) >= dist(order[i - 1]))
        );
      }),
    );
  });
  it("draws the wanted frame when it is there, the nearest when it is not, none when none is", () => {
    fc.assert(
      fc.property(count, fc.nat(), fc.array(fc.nat(), { maxLength: 40 }), (n, k, raw) => {
        const wanted = k % n;
        const have = new Set(raw.map((r) => r % n));
        const got = nearestLoaded(wanted, (i) => have.has(i), n);
        if (have.size === 0) return got === undefined;
        if (have.has(wanted)) return got === wanted;
        const dist = (i: number) => Math.min((i - wanted + n) % n, (wanted - i + n) % n);
        return got !== undefined && have.has(got) && [...have].every((h) => dist(got) <= dist(h));
      }),
    );
  });
});

describe("the page's content", () => {
  it("names every screen as an analytics section", () => {
    SCREENS.forEach((id) => expect(HOME_SECTIONS).toContain(id));
  });
  it("never prints the placeholder pH", () => {
    const words = JSON.stringify([COPY, INGREDIENT_ITEMS]);
    expect(words).not.toContain(String(GROOVE_PH_PLACEHOLDER));
    expect(words).not.toMatch(/\bpH\s*\d/i);
  });
  it("says minimally erosive, never safe for teeth", () => {
    const words = JSON.stringify(COPY).toLowerCase();
    expect(words).toContain("minimally erosive");
    expect(words).not.toMatch(/safe for (your )?teeth|tooth[- ]safe|enamel[- ]safe/);
    expect(words).not.toContain("!");
  });
});

describe("public/frames against the manifest", () => {
  const pub = join(process.cwd(), "public");
  it("matches the frame spec", () => {
    expect(FRAMES.desktop.count).toBe(FRAME_SPEC.desktop.count);
    expect(FRAMES.desktop.height).toBe(FRAME_SPEC.desktop.height);
    expect(FRAMES.mobile.count).toBe(FRAME_SPEC.mobile.count);
    expect(FRAMES.mobile.height).toBe(FRAME_SPEC.mobile.height);
    expect(FRAME_SPEC.degreesPerTurn / FRAMES.desktop.count).toBe(3);
  });
  it("has every frame, both silhouettes, the lid and each listed still on disk", () => {
    const files = [
      ...(["desktop", "mobile"] as const).flatMap((v) => [
        FRAMES[v].mask,
        ...Array.from({ length: FRAMES[v].count }, (_, i) => frameUrl(FRAMES[v].dir, FRAME_SPEC, i)),
      ]),
      FRAMES.lid.src,
      ...Object.values(FRAMES.ingredients).flatMap((s) => (s ? [s.src] : [])),
    ];
    expect(files.filter((f) => !existsSync(join(pub, f)))).toEqual([]);
  });
  it("uses stills that exist for every screen", () => {
    SCREENS.forEach((_, i) => {
      const f = stillFrameFor(i, SCREENS.length, FRAMES.desktop.count);
      expect(existsSync(join(pub, frameUrl(FRAMES.desktop.dir, FRAME_SPEC, f)))).toBe(true);
    });
  });
  it("keeps scripts/frames.py on the same spec", () => {
    const py = readFileSync(join(process.cwd(), "scripts/frames.py"), "utf8");
    expect(py).toContain(`DESKTOP = ("${FRAME_SPEC.desktop.dir}", ${FRAME_SPEC.desktop.count}, ${FRAME_SPEC.desktop.height})`);
    expect(py).toContain(`MOBILE = ("${FRAME_SPEC.mobile.dir}", ${FRAME_SPEC.mobile.count}, ${FRAME_SPEC.mobile.height})`);
    INGREDIENT_ITEMS.forEach(({ id }) => expect(py).toContain(`"${id}"`));
  });
});
