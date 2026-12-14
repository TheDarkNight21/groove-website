// What can be bought, one entry per flavor. Each flavor is a city's groove.
// Selling now: Miami. Next, once each recipe is set: Boston (blueberry) and
// Detroit (apple cider); each is one entry here plus `npm run stripe-catalog`.
// The Stripe price for each entry is found
// by its lookup key, which is the same string in test and live mode, so no price id
// lives in the repo or in env. scripts/stripe-catalog.mts creates the prices.
//
// weightOz is the shipped weight of one pack (cans plus box), used for postage.
// PROVISIONAL: 170 oz is a comparable 12 x 12 fl oz energy-drink case (~10.6 lb),
// not a weighed Groove box. Weigh a packed box and replace it before shipping.

// The product shot: a transparent render, served as webp with a png fallback.
// width and height are the files' own pixels, so the page reserves the right space.
export type ProductImage = {
  readonly webp: string;
  readonly png: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
};

// A photo in the /preorder gallery or on the thanks page. Two kinds share the shape:
// studio pictures of the Miami can as it is now (V3.4: the orange splash behind the
// record; generated images, 2026-12-11, cropped to 4:5, the front view with the stray
// marks at the can's edges taken out as scripts/hero-image.py does), and the line on
// the back of the can (generated 2026-12-14 from the earlier render of it, to be as
// cold and wet as the others). They picture a can that is not yet made, so no
// caption calls one a photograph of the product. Each 4:5 source is committed in
// assets/products/ and `npm run stage-photos` scales and encodes it into
// public/products/<name>.webp/.jpg. The homepage's own picture of the can is the hero's
// (src/content/hero.ts), cut by scripts/hero-image.py.
export type StagePhoto = {
  readonly name: string;
  // The picture it is made from, in assets/products/.
  readonly source: string;
  readonly webp: string;
  readonly jpg: string;
  readonly alt: string;
  // One line under the photo in the gallery, in the site's voice.
  readonly caption: string;
  readonly width: number;
  readonly height: number;
};

// Every stage photo is this size (4:5), so the gallery never changes height.
export const STAGE_PHOTO_SIZE = { width: 1600, height: 2000 } as const;

const stagePhoto = (name: string, source: string, alt: string, caption: string): StagePhoto => ({
  name,
  source,
  webp: `/products/${name}.webp`,
  jpg: `/products/${name}.jpg`,
  alt,
  caption,
  ...STAGE_PHOTO_SIZE,
});

export type Product = {
  readonly sku: string;
  readonly name: string;
  // The city the flavor is named for: the one word of the name set in the flavor's color.
  readonly city: string;
  // What it tastes like, as printed under the name.
  readonly flavor: string;
  readonly lookupKey: string;
  readonly weightOz: number;
  readonly image: ProductImage;
  // The photos on /preorder, in order: the can front on, the can from above, and last
  // the line on the back of the can. The homepage's picture (the can on black) is not among them: the buyer
  // has just seen it (Faris, 2026-11-26).
  readonly gallery: readonly [StagePhoto, ...StagePhoto[]];
  // The photo beside the order on the thanks page: one the buyer has not seen yet, so
  // it is never one of the gallery's (2026-11-26). Miami: the can just opened.
  readonly thanks: StagePhoto;
  // The flavor's color: the ink printed on the can and the box (Miami: PANTONE 1565 C,
  // #FFA06A on screens, the same orange as the record in the Instagram carousels). The
  // stage photos show it darker (#B26C41) because of the studio light; the page uses the
  // ink itself, Faris's choice on 2026-11-18. Used once on a page: the city in the
  // product's name on /preorder, as MIAMI is the orange word on the
  // can. It is 2:1 on white, so it is only ever set at heading size. Buttons stay black.
  readonly accent: string;
};

// The name split round its city, so the city can take the flavor's color. Undefined when
// the name doesn't contain the city.
export const nameParts = (
  product: Pick<Product, "name" | "city">,
): { readonly before: string; readonly city: string; readonly after: string } | undefined => {
  const at = product.city ? product.name.indexOf(product.city) : -1;
  return at < 0
    ? undefined
    : { before: product.name.slice(0, at), city: product.city, after: product.name.slice(at + product.city.length) };
};

export const CATALOG: readonly Product[] = [
  {
    sku: "miami-12pk",
    name: "The Miami Groove",
    city: "Miami",
    flavor: "Peach pineapple",
    lookupKey: "miami-groove-12pk",
    weightOz: 170,
    // Front view of the proposed Miami can (groove-can), rendered for the pre-order.
    image: {
      webp: "/products/miami-can.webp",
      png: "/products/miami-can.png",
      alt: "The Miami Groove can: white, with a black record and a peach label. Peach pineapple sparkling energy drink.",
      width: 900,
      height: 2501,
    },
    gallery: [
      stagePhoto(
        "miami-white",
        "v34-white.png",
        "The Miami Groove can, cold and wet, standing on white, front on: MIAMI round the top, a black record on an orange splash, groove, sparkling energy drink, peach pineapple, 12 fl oz, 120 mg caffeine.",
        "12 fl oz. 120 mg caffeine.",
      ),
      stagePhoto(
        "miami-above",
        "v34-above.png",
        "The Miami Groove can on white, seen from above and to one side: the orange tab on the lid, MIAMI round the top, and the record on its orange splash.",
        "An orange tab on top.",
      ),
      // The line printed on the back of the can, close, cold and wet like the other two.
      stagePhoto(
        "miami-line",
        "v34-line.png",
        "The back of the can, close, beaded with condensation: two lines of small black type, “For the ones who lose track of time.”",
        "For the ones who lose track of time.",
      ),
    ],
    thanks: stagePhoto(
      "miami-open",
      "v34-open.png",
      "The Miami Groove can just opened, its orange tab lifted, on orange.",
      "Order received.",
    ),
    accent: "#ffa06a",
  },
];

// The gallery picture of the line on the back of the can; the homepage shows it too,
// beside the record.
export const LINE_PHOTO_NAME = "miami-line";

// Every stage photo a product uses, on any page: what gets encoded and checked.
export const stagePhotosOf = (p: Product): readonly StagePhoto[] => [...p.gallery, p.thanks];

export const productBySku = (catalog: readonly Product[], sku: string): Product | undefined =>
  catalog.find((p) => p.sku === sku);

export const productByLookupKey = (catalog: readonly Product[], key: string): Product | undefined =>
  catalog.find((p) => p.lookupKey === key);
