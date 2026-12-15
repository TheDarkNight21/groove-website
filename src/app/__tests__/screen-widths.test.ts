import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The stylesheet's width steps, as its opening comment lists them.
const STEPS = [600, 720, 900, 1200] as const;
// A max-width ends one pixel below the next step.
const CEILINGS = STEPS.map((s) => s - 1);
// The narrowest phones (the pack stepper).
const EXCEPTIONS = [420] as const;

const css = readFileSync(join(import.meta.dirname, "..", "globals.css"), "utf8");

const widths = (kind: "min" | "max"): readonly number[] =>
  [...css.matchAll(new RegExp(`\\(${kind}-width:\\s*(\\d+)px\\)`, "g"))].map((m) => Number(m[1]));

describe("globals.css screen widths", () => {
  it("has width queries to check", () => {
    expect(widths("min").length).toBeGreaterThan(0);
  });
  it("uses only the listed steps for min-width", () => {
    expect(widths("min").filter((w) => !STEPS.includes(w as (typeof STEPS)[number]))).toEqual([]);
  });
  it("ends a max-width one pixel under a step, or at a listed exception", () => {
    const allowed: readonly number[] = [...CEILINGS, ...EXCEPTIONS];
    expect(widths("max").filter((w) => !allowed.includes(w))).toEqual([]);
  });
  it("lays the first screen out in the visible screen and runs the black on below it by a tail", () => {
    const rule = css.match(/\.first-screen \{[^}]*\}/)?.[0] ?? "";
    expect(rule).toContain("min-height: calc(100svh - 4.25rem + var(--tail))");
    expect(rule).toContain("padding-bottom: var(--tail)");
    // No unit measures the strip under Safari's floating bar; lvh was tried and did not reach it.
    expect(css).not.toMatch(/\d+lvh/);
    const narrow = css.match(/@media \(max-width: 899px\) \{\s*\.first-screen \{[^}]*\}/)?.[0] ?? "";
    expect(narrow).toContain("--tail: 8rem");
  });
});
