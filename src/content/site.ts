// All homepage copy and links live here. Claims are the founders' own words;
// swap in lab numbers (pH, titratable acidity) once testing exists.

export const SITE = {
  name: "groove",
  // The production address. Canonical URLs, share cards and the sitemap all derive from it.
  url: "https://www.groovedrinks.com",
  tagline: "Ambition shouldn’t cost you your health.",
  description:
    "Groove is a premium sparkling energy drink for creators and people devoted to their craft.",
  // The one line under the hero's headline: what it is and why you'd want it. The
  // comparison with coffee, the story and the caffeine live further down.
  pitch: "A simple, natural sparkling energy drink, made with your teeth in mind.",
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

// The founders' own account, told by Faris as a short story: the pull quote, then one beat per
// paragraph. His little brother has no diabetes, drank the same drinks, and his teeth showed it
// later (Faris, 2026-12-15). No saliva percentage is given: studies agree on "less", not on one figure.
export const WHY = {
  quote: "I have type 1 diabetes, and I ran on energy drinks. My teeth paid for it first.",
  paragraphs: [
    "My little brother and I got through the same long days on the same cans.",
    "Energy drinks are far more acidic than coffee. Saliva shields your teeth from acid, and diabetes leaves you with less of it, so it showed on mine first.",
    "Then it showed on his. He doesn’t have diabetes. It only took longer.",
    "So the two of us are making one with far less acid, and fewer, natural ingredients.",
    "Long hours shouldn’t be paid for with your body.",
  ],
} as const;

export const INGREDIENTS = [
  {
    icon: "bean",
    title: "Smoother energy",
    body: "About 120 mg of caffeine from green coffee beans. That’s enough to feel it, with a gentler comedown.",
  },
  {
    icon: "droplet",
    title: "Less acid, by design",
    body: "We’re formulating for lower acidity.",
  },
  {
    icon: "sprout",
    title: "Real ingredients",
    body: "Organic cane sugar, stevia leaf, and natural sources wherever we can use them.",
  },
  {
    icon: "microscope",
    title: "Backed by research",
    body: "Built with a professional lab and grounded in the dental science on enamel erosion.",
  },
] as const;

export const AUDIENCE =
  "Groove is for the ones who lose track of time.";
