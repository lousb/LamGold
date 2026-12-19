import Link from "next/link";

import { LocalCart } from "../../app/(site)/_cart/local-cart";
import { sanityFetch } from "../../data/sanity";
import { SETTINGS_QUERY } from "../../data/sanity/queries";
import {
  FooterNewsletter,
} from "../footer/footer-newsletter";
import {
  PLACEHOLDER_CONNECT_LINKS,
  PLACEHOLDER_INFO_LINKS,
  PLACEHOLDER_PRODUCT_TYPES,
} from "../footer/footer";
import { OverlayTrigger } from "../overlays/overlay-context";
import SanityLink from "../sanity-link";
// import { BackLink } from "./back-link";
import { MobileMenu } from "./mobile-menu";
import m from "./mobile-menu.module.css";
import { ShopAllLink } from "./shop-all-link";
import s from "./header.module.css";

const capitalise = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

/**
 * Desktop (Home design): fixed bar 20px from the top/left, 100vw - 40px wide,
 * Shop All (Home) / product types / Custom / Index + Cart. Custom and
 * Index line up with the left edges of tiles 2 and 3.
 * Mobile: "Menu" top left and "Cart (0)" top right on every page. Menu
 * opens the full-page mobile menu.
 */
export async function Header() {
  const { data: settings } = await sanityFetch({ query: SETTINGS_QUERY });

  // Same product types as the footer's Products column
  const productTypes = settings?.footer?.productTypes?.length
    ? settings.footer.productTypes
    : PLACEHOLDER_PRODUCT_TYPES;
  const infoLinks = settings?.footer?.infoLinks?.length
    ? settings.footer.infoLinks
    : null;
  const connectLinks = settings?.footer?.connectLinks?.length
    ? settings.footer.connectLinks
    : null;

  return (
    <header className={s.header}>
      <nav className={s.bar} aria-label="Main">
        <ul role="list" className={`${s.products} ${s.desktop}`}>
          <li>
            <ShopAllLink activeClassName={s.active} />
            {productTypes.length ? "," : ""}
          </li>
          {productTypes.map((type, i) => (
            <li key={type}>
              <Link href={`/products?type=${type}`}>
                {capitalise(type)}
                {i < productTypes.length - 1 ? "," : ""}
              </Link>
            </li>
          ))}
        </ul>

        <div className={`${s.section} ${s.custom} ${s.desktop}`}>
          <OverlayTrigger name="enquiry">Custom</OverlayTrigger>
        </div>

        {/* Mobile "Back" replaced by Menu on every page (Dec 2026)
        <BackLink className={s.back} />
        */}

        <MobileMenu className={s.menuButton}>
          <ul role="list" className={`${m.group} ${m.types}`}>
            <li>
              <ShopAllLink activeClassName={m.active} />
            </li>
            {productTypes.map((type) => (
              <li key={type}>
                <Link href={`/products?type=${type}`}>{capitalise(type)}</Link>
              </li>
            ))}
          </ul>
          {/* Index is desktop only, so the mobile menu leaves it out */}
          <ul role="list" className={`${m.group} ${m.custom}`}>
            <li>
              <OverlayTrigger name="enquiry">Custom</OverlayTrigger>
            </li>
          </ul>
          <ul role="list" className={`${m.group} ${m.info}`}>
            {infoLinks
              ? infoLinks.map((link) => (
                  <li key={link._key}>
                    <SanityLink link={link} showExternalArrow={false}>
                      {link.label}
                    </SanityLink>
                  </li>
                ))
              : PLACEHOLDER_INFO_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link href={link.url}>{link.label}</Link>
                  </li>
                ))}
          </ul>
          <ul role="list" className={`${m.group} ${m.connect}`}>
            {connectLinks
              ? connectLinks.map((link) => (
                  <li key={link._key}>
                    <SanityLink link={link} showExternalArrow={false}>
                      {link.label}
                    </SanityLink>
                  </li>
                ))
              : PLACEHOLDER_CONNECT_LINKS.map((link) => (
                  <li key={link.label}>
                    <a href={link.url}>{link.label}</a>
                  </li>
                ))}
          </ul>
          <div className={m.newsletter}>
            <FooterNewsletter id="menu-email" />
          </div>
        </MobileMenu>

        <div className={`${s.section} ${s.split}`}>
          <Link href="/#index" className={s.desktop}>
            Index
          </Link>
          <LocalCart />
        </div>
      </nav>
    </header>
  );
}
