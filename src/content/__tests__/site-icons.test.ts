import { describe, expect, it } from "vitest";
import { INGREDIENT_ICON_NAMES } from "@/components/IngredientIcon";
import { INGREDIENTS } from "@/content/site";

describe("ingredient icons", () => {
  it("gives every item an icon that exists", () => {
    for (const { icon } of INGREDIENTS) {
      expect(INGREDIENT_ICON_NAMES).toContain(icon);
    }
  });
  it("never uses the same icon twice", () => {
    const icons = INGREDIENTS.map(({ icon }) => icon);
    expect(new Set(icons).size).toBe(icons.length);
  });
});

import { SITE, WHY } from "@/content/site";

describe("accented phrases", () => {
  it("are words that are really in the copy, so the accent can't silently vanish", () => {
    expect(SITE.tagline).toContain(SITE.taglineAccent);
    expect(WHY.paragraphs.some((p) => p.includes(WHY.emphasis))).toBe(true);
  });
});
