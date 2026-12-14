import { existsSync } from "node:fs";
import { join } from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import pictures from "../home-images.json";
import { CATALOG, LINE_PHOTO_NAME } from "../catalog";
import { AIM, INGREDIENTS } from "../site";
import { aimBetween } from "../../lib/scroll";
import { barGround, offersPreorder, withSeen } from "../../components/TopBar";
import { REACH, reachFor, waitingPlace } from "../../components/home/Pour";

const publicFile = (url: string) => join(process.cwd(), "public", url);

describe("the homepage's pictures", () => {
  it("has an encoded picture, with its size, for every ingredient named in the copy", () => {
    for (const { image, alt, title, body } of INGREDIENTS) {
      const picture = pictures.ingredients[image];
      expect(existsSync(publicFile(picture.src)), picture.src).toBe(true);
      expect(picture.width).toBeGreaterThan(0);
      expect(picture.height).toBeGreaterThan(0);
      expect(alt.length, title).toBeGreaterThan(0);
      expect(body.length, title).toBeGreaterThan(0);
    }
  });
  it("has the can closed and opened at one size, with its mouth on the picture", () => {
    expect(existsSync(publicFile(pictures.can.closed))).toBe(true);
    expect(existsSync(publicFile(pictures.can.open))).toBe(true);
    for (const share of pictures.can.mouth) {
      expect(share).toBeGreaterThan(0);
      expect(share).toBeLessThan(1);
    }
  });
  it("has the carton at every width it offers", () => {
    for (const src of Object.values(pictures.pack.srcs)) expect(existsSync(publicFile(src)), src).toBe(true);
  });
  it("finds the line photo in the gallery", () => {
    expect(CATALOG[0].gallery.map((photo) => photo.name)).toContain(LINE_PHOTO_NAME);
  });
  it("calls no picture a photograph: they are generated", () => {
    for (const { alt } of INGREDIENTS) expect(alt.toLowerCase()).not.toContain("photo");
  });
});

describe("the aim", () => {
  it("lies between the two ends of the line, in the order the labels read", () => {
    expect(AIM.from.ph).toBeLessThan(AIM.target.ph);
    expect(AIM.target.ph).toBeLessThan(AIM.to.ph);
    const at = aimBetween(AIM.from.ph, AIM.to.ph, AIM.target.ph);
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(1);
  });
  it("prints no pH figure in its words", () => {
    for (const text of [AIM.from.label, AIM.to.label, AIM.target.label, AIM.alt]) expect(text).not.toMatch(/\d/);
  });
});

describe("the top bar", () => {
  it("offers Pre-order only while none of the page's buttons is in view", () => {
    fc.assert(
      fc.property(fc.array(fc.boolean()), (inView) => {
        expect(offersPreorder(inView)).toBe(inView.every((seen) => !seen));
      }),
    );
  });
  it("is on black exactly while a black chapter is under it", () => {
    fc.assert(
      fc.property(fc.array(fc.boolean()), (under) => {
        expect(barGround(under)).toBe(under.some(Boolean) ? "dark" : "light");
      }),
    );
  });
  it("records one button's news without touching the others", () => {
    const was = { a: true, b: false };
    expect(withSeen(was, "b", true)).toEqual({ a: true, b: true });
    expect(was).toEqual({ a: true, b: false });
  });
});

describe("where the ingredients wait", () => {
  it("is beside the can, never on it, alternating sides", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 8 }), fc.double({ min: 0, max: 5000, noNaN: true }), fc.double({ min: 0, max: 2000, noNaN: true }), (count, stage, canWidth) => {
        const reach = reachFor(stage, canWidth);
        expect(reach).toBeGreaterThanOrEqual(REACH.min);
        expect(reach).toBeLessThanOrEqual(REACH.max);
        for (let i = 0; i < count; i++) {
          const { x, y } = waitingPlace(i, count, reach);
          expect(x < 0 || x > 1).toBe(true);
          expect(x < 0).toBe(i % 2 === 0);
          expect(y).toBeGreaterThan(0);
          expect(y).toBeLessThan(1);
        }
      }),
    );
  });
});
