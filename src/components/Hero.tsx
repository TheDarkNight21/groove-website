import { PreorderLink } from "@/components/analytics/PreorderLink";
import { Emphasis } from "@/components/Emphasis";
import { PACK_PRICE_CENTS } from "@/components/PreorderCta";
import image from "@/content/hero-image.json";
import { PREORDER } from "@/content/preorder";
import { HERO, SITE } from "@/content/site";
import { formatUsd } from "@/lib/preorder";

// The top bar's Pre-order link watches this element: it shows only once the hero's
// button is out of view, so there is one way to buy on screen at a time.
export const HERO_BUY_ID = "hero-buy";

const src = (tag: keyof typeof image.widths) => `/can/hero-${tag}.webp`;
const SRC_SET = (Object.keys(image.widths) as (keyof typeof image.widths)[])
  .map((tag) => `${src(tag)} ${image.widths[tag]}w`)
  .join(", ");

// The first screen, in the order a first visitor asks: what it is (the can itself),
// why you'd want it (the headline and one line), where to get it (the button). The
// first screen is a black stage, the colour of the photograph's own backdrop, so the
// white can is the brightest thing on it. The photograph is the largest thing on the
// screen, so it loads first.
// The black the photograph stands on, measured from the photograph itself.
export const HERO_STAGE = image.stage;

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <picture className="hero-picture">
        <img
          className="hero-can"
          src={src("1x")}
          srcSet={SRC_SET}
          sizes={HERO.sizes}
          alt={HERO.alt}
          width={image.width}
          height={image.height}
          fetchPriority="high"
          decoding="async"
        />
      </picture>
      <div className="hero-copy">
        <h1 id="hero-title" className="display">
          <Emphasis line={SITE.tagline} phrase={SITE.taglineAccent} />
        </h1>
        <p className="lede">{SITE.pitch}</p>
        <div id={HERO_BUY_ID} className="hero-buy">
          <PreorderLink from="hero" className="preorder-button">
            {PREORDER.button} · {formatUsd(PACK_PRICE_CENTS)}
          </PreorderLink>
        </div>
        <p className="hero-facts">
          {PREORDER.cansPerPack} cans · Ships {PREORDER.shipWindow}
        </p>
      </div>
    </section>
  );
}
