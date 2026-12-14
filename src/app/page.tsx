import type { CSSProperties } from "react";
import Link from "next/link";
import { SectionWatch } from "@/components/analytics/SectionWatch";
import { WarmStripe } from "@/components/checkout/WarmStripe";
import { HERO_BUY_ID, HERO_STAGE, Hero } from "@/components/Hero";
import { Record } from "@/components/Record";
import { TopBar } from "@/components/TopBar";
import { PACK_PRICE_CENTS, TERMS } from "@/components/PreorderCta";
import { LAB } from "@/content/lab";
import { PRIVACY } from "@/content/privacy";
import { PREORDER } from "@/content/preorder";
import { AIM, CAN, INGREDIENTS, PACK, SITE, WHY } from "@/content/site";
import { CATALOG, LINE_PHOTO_NAME } from "@/content/catalog";
import pictures from "@/content/home-images.json";
import { AimLine } from "@/components/home/AimLine";
import { Pour } from "@/components/home/Pour";
import { Reveal } from "@/components/home/Reveal";
import { PreorderLink } from "@/components/analytics/PreorderLink";
import { StagePicture } from "@/components/product/StagePicture";
import { aimBetween } from "@/lib/scroll";
import { formatUsd } from "@/lib/preorder";
import { checkoutConfig } from "@/lib/checkout/config";
import { FollowGroove } from "@/components/FollowGroove";

// The flavour on sale, named beside the can.
const [MIAMI] = CATALOG;

// The can's back, with the line printed on it: the pre-order gallery's picture of it.
const LINE_PHOTO = MIAMI.gallery.find((photo) => photo.name === LINE_PHOTO_NAME);

// The black chapters: the top bar goes black over anything with this class.
const DARK = "chapter-dark";

// The buttons the top bar gives way to.
const PACK_BUY_ID = "pack-buy";
const BUY_IDS = [HERO_BUY_ID, PACK_BUY_ID] as const;

// Where on the line Groove is aimed, from the figures beside the copy.
const AIM_AT = aimBetween(AIM.from.ph, AIM.to.ph, AIM.target.ph);

const PACK_SRC_SET = (Object.keys(pictures.pack.widths) as (keyof typeof pictures.pack.widths)[])
  .map((tag) => `${pictures.pack.srcs[tag]} ${pictures.pack.widths[tag]}w`)
  .join(", ");

// Tells search engines who the site belongs to and where else the brand lives.
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE.name,
  url: SITE.url,
  logo: new URL("/icon-512.png", SITE.url).href,
  description: SITE.description,
  sameAs: SITE.social.map(({ href }) => href),
};

// What's for sale, for search engines: the pack, its price, and that it's a pre-order.
const PRODUCT_DATA = {
  "@context": "https://schema.org",
  "@type": "Product",
  name: PREORDER.name,
  description: TERMS,
  brand: { "@type": "Brand", name: SITE.name },
  url: SITE.url,
  offers: {
    "@type": "Offer",
    url: SITE.url,
    priceCurrency: "USD",
    price: (PACK_PRICE_CENTS / 100).toFixed(2),
    availability: "https://schema.org/PreOrder",
    itemCondition: "https://schema.org/NewCondition",
    shippingDetails: { "@type": "OfferShippingDetails", shippingDestination: { "@type": "DefinedRegion", addressCountry: "US" } },
  },
};

const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");

export default function Home() {
  // Warm Stripe for /preorder only when checkout can actually open.
  const checkout = checkoutConfig(process.env);
  return (
    <main style={{ "--hero-stage": HERO_STAGE } as CSSProperties}>
      {checkout.ok && <WarmStripe publishableKey={checkout.value.publishableKey} />}
      <SectionWatch />
      {/* JSON can't close the script tag once "<" is escaped. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(STRUCTURED_DATA) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(PRODUCT_DATA) }} />
      {/* The first screen: the can, why you'd want it, and the button, on a black stage.
          The bar stays with the reader and offers Pre-order while neither of the page's
          own buttons is in view. */}
      <TopBar name={SITE.name} label={PREORDER.button} watchIds={BUY_IDS} darkSelector={`.${DARK}`} />
      <div className={`first-screen ${DARK}`}>
        <div className="page">
          <Hero />
        </div>
      </div>

      {/* Why, still on the black stage: the founders' line, then the aim drawn as a line. */}
      <div className={DARK}>
        <div className="page">
          <section aria-labelledby="why" className="block why">
            <h2 id="why" className="eyebrow">
              Why we’re building it
            </h2>
            <blockquote className="pull">{WHY.quote}</blockquote>
            <div className="prose">
              {WHY.lines.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <AimLine from={AIM.from} to={AIM.to} target={AIM.target} aim={AIM_AT} alt={AIM.alt} />
            <p className="aim-note">{AIM.note}</p>
          </section>
        </div>
      </div>

      <div className="page">
        <section aria-labelledby="inside" className="block">
          <h2 id="inside" className="eyebrow">
            What goes into it
          </h2>
          <Reveal className="ingredients">
            {INGREDIENTS.map(({ image, title, body, alt }) => (
              <figure key={title} className="ingredient">
                <picture className="bare-picture">
                  <img src={pictures.ingredients[image].src} alt={alt} width={pictures.ingredients[image].width} height={pictures.ingredients[image].height} loading="lazy" decoding="async" />
                </picture>
                <figcaption>
                  <strong>{title}</strong>
                  <span>{body}</span>
                </figcaption>
              </figure>
            ))}
          </Reveal>
        </section>
      </div>

      {/* The can, held on screen while the ingredients go into it and it opens. */}
      <Pour
        headingId="can"
        title={`${MIAMI.name}.`}
        flavor={`${MIAMI.flavor}.`}
        can={{
          closed: { src: pictures.can.closed, alt: CAN.closedAlt },
          open: { src: pictures.can.open, alt: CAN.openAlt },
          width: pictures.can.width,
          height: pictures.can.height,
          mouth: { x: pictures.can.mouth[0], y: pictures.can.mouth[1] },
        }}
        ingredients={INGREDIENTS.map(({ image, alt }) => ({ src: pictures.ingredients[image].src, alt }))}
      />

      <div className="page">
        {/* The can says the line; the record turns beside it. */}
        <section aria-labelledby="people" className="block people">
          {LINE_PHOTO && (
            <Reveal className="people-photo">
              <StagePicture photo={LINE_PHOTO} />
            </Reveal>
          )}
          <div className="people-words">
            <h2 id="people" className="eyebrow">
              For people in the groove
            </h2>
            {/* The can says the line (the photo, and its alt text), so it isn't set again. */}
            <Record joined={false} />
          </div>
        </section>
      </div>

      {/* The last screen before the Lab: the carton, the price, and the button again. */}
      <div className={DARK}>
        <div className="page">
          <section aria-labelledby="pack" className="block pack">
            <picture className="pack-picture">
              <img
                src={pictures.pack.srcs["1x"]}
                srcSet={PACK_SRC_SET}
                sizes={PACK.sizes}
                alt={PACK.alt}
                width={pictures.pack.width}
                height={pictures.pack.height}
                loading="lazy"
                decoding="async"
              />
            </picture>
            <div className="pack-words">
              <h2 id="pack" className="pull">
                {PREORDER.cansPerPack} cans. {formatUsd(PACK_PRICE_CENTS)}.
              </h2>
              <p className="pack-facts">
                Ships {PREORDER.shipWindow}. {PREORDER.refund}
              </p>
              <div id={PACK_BUY_ID} className="pack-buy">
                <PreorderLink from="pack" className="preorder-button">
                  {PREORDER.button} · {formatUsd(PACK_PRICE_CENTS)}
                </PreorderLink>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="page">
        <section aria-labelledby="lab" className="block">
          <h2 id="lab" className="eyebrow">
            {LAB.name}
          </h2>
          <p className="statement">{LAB.teaser.statement}</p>
          <div className="prose">
            <p>{LAB.teaser.body}</p>
          </div>
          <Link href={LAB.path} className="lab-link">
            {LAB.teaser.link} →
          </Link>
        </section>

        <footer className="footer">
          <FollowGroove />
          <Link href={LAB.path} className="social">
            <span className="eyebrow">For brands</span>
            <span>{LAB.name} →</span>
          </Link>
          <Link href={PRIVACY.path} className="social">
            <span className="eyebrow">The fine print</span>
            <span>{PRIVACY.name} →</span>
          </Link>
        </footer>
      </div>
    </main>
  );
}
