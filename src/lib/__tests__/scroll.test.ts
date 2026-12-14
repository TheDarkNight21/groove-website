import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { POUR, aimBetween, aimProgress, between, canScale, flight, opened, pinProgress, rollAlong, settle } from "../scroll";

const unit = fc.double({ min: 0, max: 1, noNaN: true });
const anyNumber = fc.double({ min: -1e5, max: 1e5, noNaN: true });
const length = fc.double({ min: 1, max: 4000, noNaN: true });
const point = fc.record({ x: fc.double({ min: -2, max: 3, noNaN: true }), y: fc.double({ min: -2, max: 3, noNaN: true }) });
const count = fc.integer({ min: 1, max: 8 });

describe("between", () => {
  it("stays within 0 and 1 and never goes back as the value grows", () => {
    fc.assert(
      fc.property(anyNumber, anyNumber, anyNumber, anyNumber, (a, b, from, to) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        const [f, t] = from <= to ? [from, to] : [to, from];
        const p = between(lo, f, t);
        const q = between(hi, f, t);
        expect(p).toBeGreaterThanOrEqual(0);
        expect(q).toBeLessThanOrEqual(1);
        expect(q).toBeGreaterThanOrEqual(p);
      }),
    );
  });
  it("is 0 at the start and 1 at the end", () => {
    expect(between(2, 2, 5)).toBe(0);
    expect(between(5, 2, 5)).toBe(1);
  });
});

describe("the aim line", () => {
  it("puts the target between the two ends in proportion", () => {
    expect(aimBetween(3, 5, 4)).toBeCloseTo(0.5, 12);
    expect(aimBetween(3, 5, 9)).toBe(1);
  });
  it("rolls without slipping: the turn is the distance over the radius", () => {
    fc.assert(
      fc.property(unit, length, unit, fc.double({ min: 1, max: 200, noNaN: true }), (p, width, aim, radius) => {
        const here = rollAlong(p, width, aim, radius);
        const start = rollAlong(0, width, aim, radius);
        expect(((here.deg - start.deg) * Math.PI) / 180).toBeCloseTo((here.x - start.x) / radius, 6);
      }),
    );
  });
  it("starts with its edge on the line's end and comes to rest on the aim", () => {
    fc.assert(
      fc.property(length, unit, fc.double({ min: 1, max: 200, noNaN: true }), (width, aim, radius) => {
        expect(rollAlong(0, width, aim, radius).x).toBeCloseTo(radius, 9);
        expect(rollAlong(1, width, aim, radius).x).toBeCloseTo(Math.max(radius, aim * width), 9);
        // Upright at rest, so the label reads level.
        expect(rollAlong(1, width, aim, radius).deg).toBeCloseTo(0, 9);
      }),
    );
  });
  it("only moves forward as the line travels up the screen", () => {
    fc.assert(
      fc.property(length, anyNumber, anyNumber, (viewport, a, b) => {
        const [higher, lower] = a <= b ? [a, b] : [b, a];
        expect(aimProgress(higher, viewport)).toBeGreaterThanOrEqual(aimProgress(lower, viewport));
      }),
    );
  });
});

describe("the pinned can", () => {
  it("has nothing to scroll through when the section fits the screen", () => {
    fc.assert(
      fc.property(anyNumber, length, (top, viewport) => {
        expect(pinProgress(top, viewport, viewport)).toBe(1);
      }),
    );
  });
  it("runs from 0 at its top to 1 at its bottom", () => {
    expect(pinProgress(0, 2500, 1000)).toBe(0);
    expect(pinProgress(-750, 2500, 1000)).toBeCloseTo(0.5, 12);
    expect(pinProgress(-1500, 2500, 1000)).toBe(1);
  });
  it("starts every ingredient where it waits, full size and fully visible", () => {
    fc.assert(
      fc.property(count, point, point, (n, from, to) => {
        const f = flight(0, 0, n, from, to);
        // Compared as numbers: -0 and 0 are the same place.
        expect(f.x).toBeCloseTo(from.x, 12);
        expect(f.y).toBeCloseTo(from.y, 12);
        expect(f.scale).toBe(1);
        expect(f.opacity).toBe(1);
      }),
    );
  });
  it("has every ingredient at the can's mouth, and gone, before the can opens", () => {
    fc.assert(
      fc.property(count, point, point, fc.double({ min: POUR.arrivals, max: 1, noNaN: true }), (n, from, to, p) => {
        for (let i = 0; i < n; i++) {
          const f = flight(p, i, n, from, to);
          expect(f.x).toBeCloseTo(to.x, 9);
          expect(f.y).toBeCloseTo(to.y, 9);
          expect(f.opacity).toBeCloseTo(0, 9);
        }
        expect(POUR.opens).toBeGreaterThanOrEqual(POUR.arrivals);
      }),
    );
  });
  it("keeps size and visibility within bounds all the way", () => {
    fc.assert(
      fc.property(unit, count, point, point, (p, n, from, to) => {
        for (let i = 0; i < n; i++) {
          const f = flight(p, i, n, from, to);
          expect(f.scale).toBeGreaterThanOrEqual(POUR.shrinkTo - 1e-9);
          expect(f.scale).toBeLessThanOrEqual(1);
          expect(f.opacity).toBeGreaterThanOrEqual(0);
          expect(f.opacity).toBeLessThanOrEqual(1);
        }
      }),
    );
  });
  it("sends them in order: a later ingredient is never ahead of an earlier one", () => {
    fc.assert(
      fc.property(unit, fc.integer({ min: 2, max: 8 }), (p, n) => {
        const from = { x: 0, y: 0 };
        const to = { x: 1, y: 0 };
        for (let i = 1; i < n; i++) expect(flight(p, i, n, from, to).x).toBeLessThanOrEqual(flight(p, i - 1, n, from, to).x + 1e-9);
      }),
    );
  });
  it("brings each ingredient in from above the mouth, on its own side of the can", () => {
    fc.assert(
      fc.property(unit, fc.boolean(), fc.double({ min: 0.2, max: 0.9, noNaN: true }), (p, left, y) => {
        const to = { x: 0.5, y: 0.1 };
        const from = { x: left ? -0.4 : 1.4, y };
        const f = flight(p, 0, 1, from, to);
        // Never past the mouth to the other side, never below where it waited.
        expect(left ? f.x <= to.x + 1e-9 : f.x >= to.x - 1e-9).toBe(true);
        expect(f.y).toBeLessThanOrEqual(from.y + 1e-9);
        // Its last step is downward: it arrives from above.
        const before = flight(POUR.flight * 0.9, 0, 1, from, to);
        expect(before.y).toBeLessThanOrEqual(to.y + 1e-9);
      }),
    );
  });
  it("holds the opened can on screen for a good share of the scroll", () => {
    expect(1 - POUR.opened).toBeGreaterThanOrEqual(0.2);
  });
  it("grows the can to full size and ends opened", () => {
    expect(canScale(0)).toBeCloseTo(POUR.canFrom, 12);
    expect(canScale(1)).toBe(1);
    expect(opened(0)).toBe(0);
    expect(opened(1)).toBe(1);
    fc.assert(
      fc.property(unit, (p) => {
        expect(settle(p)).toBeLessThanOrEqual(1);
      }),
    );
  });
});
