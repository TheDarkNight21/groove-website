import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { aimBetween, aimProgress, between, rollAlong, settle } from "../scroll";

const unit = fc.double({ min: 0, max: 1, noNaN: true });
const anyNumber = fc.double({ min: -1e5, max: 1e5, noNaN: true });
const length = fc.double({ min: 1, max: 4000, noNaN: true });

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

describe("settle", () => {
  it("starts at 0, ends at 1 and never goes back", () => {
    expect(settle(0)).toBe(0);
    expect(settle(1)).toBe(1);
    fc.assert(
      fc.property(unit, unit, (a, b) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        expect(settle(hi)).toBeGreaterThanOrEqual(settle(lo));
      }),
    );
  });
});
