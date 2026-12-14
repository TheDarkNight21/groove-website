import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { emphasize } from "@/lib/emphasis";

describe("emphasize", () => {
  it("always joins back into the line it was given", () => {
    fc.assert(
      fc.property(fc.string(), fc.string(), (line, phrase) => {
        expect(emphasize(line, phrase).map(({ text }) => text).join("")).toBe(line);
      }),
    );
  });
  it("marks exactly the phrase when the line contains it", () => {
    fc.assert(
      fc.property(fc.string(), fc.string({ minLength: 1 }), fc.string(), (before, phrase, after) => {
        const strong = emphasize(before + phrase + after, phrase).filter((part) => part.strong);
        expect(strong).toEqual([{ text: phrase, strong: true }]);
      }),
    );
  });
  it("leaves the line whole when the phrase is missing or empty", () => {
    expect(emphasize("far less acid", "sugar")).toEqual([{ text: "far less acid", strong: false }]);
    expect(emphasize("far less acid", "")).toEqual([{ text: "far less acid", strong: false }]);
  });
});
