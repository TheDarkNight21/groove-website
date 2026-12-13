import Link from "next/link";
import { WarmStripe } from "@/components/checkout/WarmStripe";
import { ScrollHome } from "@/components/home/ScrollHome";
import { PACK_PRICE_CENTS, TERMS } from "@/components/PreorderCta";
import { LAB } from "@/content/lab";
import { PRIVACY } from "@/content/privacy";
import { PREORDER } from "@/content/preorder";
import { SITE } from "@/content/site";
import { checkoutConfig } from "@/lib/checkout/config";
import { FollowGroove } from "@/components/FollowGroove";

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
    <main>
      {checkout.ok && <WarmStripe publishableKey={checkout.value.publishableKey} />}
      {/* JSON can't close the script tag once "<" is escaped. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(STRUCTURED_DATA) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(PRODUCT_DATA) }} />

      {/* Six screens, one can turning once from the top of the page to the bottom. */}
      <ScrollHome />

      <div className="home-footer">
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
