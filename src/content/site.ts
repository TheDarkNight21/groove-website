// All homepage copy and links live here. Claims are the founders' own words;
// swap in lab numbers (pH, titratable acidity) once testing exists.

export const SITE = {
  name: "groove",
  // The production address. Canonical URLs, share cards and the sitemap all derive from it.
  url: "https://www.groovedrinks.com",
  tagline: "Energy for the flow state.",
  description:
    "Groove is a premium sparkling energy drink for creators and people devoted to their craft.",
  // The one line under the hero's headline: what it is and why you'd want it. The
  // comparison with coffee, the story and the caffeine live further down.
  pitch: "A sparkling energy drink, designed to be gentler on your teeth.",
  // In the page description and on the share image, not on the page itself: the hero's
  // button says it.
  status: "Pre-orders open.",
  // Where to follow Groove: one group, both accounts post the same content (Faris,
  // 2026-11-07). The footer of the homepage and the Lab shows it under `follow`, /thanks
  // under `watch`, each account naming its app. Nothing in the top line or on /preorder:
  // no exits before someone buys (Steve).
  follow: "Follow Groove",
  watch: "Watch it get made",
  social: [
    {
      handle: "@groove.drinks",
      app: "TikTok",
      href: "https://www.tiktok.com/@groove.drinks",
    },
    {
      handle: "@drink.groove",
      app: "Instagram",
      href: "https://www.instagram.com/drink.groove",
    },
  ],
} as const;

// The hero's picture of the can. It is a generated image of a can not yet made, so the
// words describe the can and never call it a photograph of the product.
export const HERO = {
  alt: "The Miami Groove can, cold and wet with condensation, on black: MIAMI round the top, a black record on an orange splash, groove, sparkling energy drink, peach pineapple.",
  // How wide the can is drawn: beside the words on a wide screen, above them on a phone.
  sizes: "(min-width: 900px) 42vw, 80vw",
} as const;

export const SHORT_VERSION =
  "Groove is a premium sparkling energy drink for creators and people devoted to their craft. It gives you clean, steady energy that gets you into the work and keeps you there, without the harsh spike or the hard crash.";

// Why Groove exists, on the black stage under the hero: the founders' line set large,
// then the problem and the answer in a sentence each.
export const WHY = {
  quote: "We learned that the hard way, with our own teeth.",
  lines: [
    "Most energy drinks are far more acidic than coffee.",
    "Groove is designed to be gentler on enamel.",
  ],
} as const;

// The aim, drawn as a line from energy drinks to coffee with a mark where Groove's recipe
// is aimed. The mark's place is worked out from pH figures, none of which is printed on
// the page:
//   target  the lab brief's target for Groove ("pH: Near / At 4.00", formulation proposal
//           of 2026-11-12). A TARGET, not a measurement: no can has been tested.
//   from/to typical published pH of a leading energy drink (about 3.4) and of black
//           coffee (about 5.0). TO VERIFY against a cited source before launch.
// pH is itself a logarithmic scale, so equal steps along the line are equal steps in pH.
export const AIM = {
  from: { label: "Most energy drinks", ph: 3.4 },
  to: { label: "Coffee", ph: 5.0 },
  target: { label: "Where we’re aiming", ph: 4.0 },
  note: "Formulated with a professional lab. We’ll publish the measured pH when the final can is tested.",
  alt: "A line from most energy drinks to coffee, with a mark between them where Groove is aiming.",
} as const;

// What goes into the can: a picture each, what it is and why it is there. The facts are
// the lab brief's (2026-11-12): 120 mg caffeine; a Reb M, stevia and cane sugar sweetener
// system with no sucralose; under 20 calories a serving (a target); vitamin C and a B stack
// (B3, B5, B6, B12), amounts not yet set. That Reb M is the least bitter part of the leaf
// is from the formulation notes. The pictures are generated stand-ins
// (assets/home/SOURCE.txt), so no words call one a photograph.
export const INGREDIENTS = [
  {
    image: "green-coffee",
    title: "Caffeine from green coffee beans",
    body: "120 mg in every can. It is purified from coffee beans before they are roasted, so you get the caffeine without the coffee.",
    alt: "A heap of unroasted green coffee beans on black slate.",
  },
  {
    image: "stevia",
    title: "Stevia Reb M",
    body: "Reb M is the part of the stevia leaf that tastes most like sugar, without the bitter aftertaste stevia is known for. It keeps the sugar low with no sucralose.",
    alt: "Fresh green stevia leaves on black slate.",
  },
  {
    image: "cane-sugar",
    title: "Organic cane sugar",
    body: "A little real sugar, for taste. We are aiming for under 20 calories a can.",
    alt: "Golden cane sugar crystals with a cut piece of sugar cane, on black slate.",
  },
  {
    image: "vitamin-c",
    title: "Vitamin C",
    body: "In every can, along with B vitamins: B3, B5, B6 and B12.",
    alt: "A heap of fine white vitamin C powder on black slate.",
  },
] as const;

// The carton and the can on black, beside the last Pre-order button.
export const PACK = {
  alt: "The Miami Groove can, wet, in front of its white twelve-pack carton, on black.",
  sizes: "(min-width: 900px) 52vw, 100vw",
} as const;

export const AUDIENCE =
  "Groove is for the ones who lose track of time.";
