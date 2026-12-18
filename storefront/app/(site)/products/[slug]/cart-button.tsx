"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useOverlay } from "../../../../components/overlays/overlay-context";
import { buttonClassName } from "../../../../components/ui/cta-button";
import { Product, ProductVariant } from "../../../../shopify/types";
import { getCartProduct } from "../../actions";
import { useCart } from "../../_cart/cart-context";
import { useSelectedVariant, useVariantPrice } from "./variant-options";

/** Sanity data used for a demo cart line when Shopify isn't connected */
export type DemoCartProduct = {
  handle: string;
  title: string;
  price: number;
  image?: string;
};

function demoProduct(demo: DemoCartProduct): {
  product: Product;
  variant: ProductVariant;
} {
  const image = {
    url: demo.image ?? "",
    altText: demo.title,
    width: 1667,
    height: 2500,
  };
  const variant = {
    id: `demo-${demo.handle}`,
    title: "Default Title",
    availableForSale: true,
    selectedOptions: [],
    price: { amount: String(demo.price), currencyCode: "AUD" },
    image,
  } as unknown as ProductVariant;
  const product = {
    id: `demo-${demo.handle}`,
    handle: demo.handle,
    title: demo.title,
    availableForSale: true,
    featuredImage: image,
    variants: [variant],
  } as unknown as Product;
  return { product, variant };
}

/**
 * "Add To Cart ... AU$ 780" bar. Adds the variant picked in the specs (see
 * variant-options.tsx), or the first available one when the product has a
 * single variant, and slides the cart in.
 *
 * The page passes the Shopify product it fetched while rendering. If that
 * came back empty (page built before the store was connected, a cached
 * failure, a hiccup), the button asks Shopify again when the page loads
 * and again on click, so it never sits there doing nothing. Without
 * Shopify at all, `demo` adds a fake line instead.
 */
export function CartButton({
  handle,
  product: initialProduct,
  demo,
  price,
  className = "",
}: {
  handle: string;
  product: Product | null;
  demo?: DemoCartProduct | null;
  price: string;
  className?: string;
}) {
  const { addCartItem } = useCart();
  const { openOverlay } = useOverlay();
  const [product, setProduct] = useState(initialProduct);
  const [pending, setPending] = useState(false);
  const selectedVariant = useSelectedVariant();
  const shownPrice = useVariantPrice(price);

  // Page rendered without the Shopify product: fetch it fresh
  useEffect(() => {
    if (initialProduct || demo) return;
    let cancelled = false;
    getCartProduct(handle).then((fresh) => {
      if (!cancelled && fresh) setProduct(fresh);
    });
    return () => {
      cancelled = true;
    };
  }, [handle, initialProduct, demo]);

  const soldOut =
    (!!product && !product.availableForSale) ||
    (!!selectedVariant && !selectedVariant.availableForSale);

  const add = async () => {
    let source: Product | null = product;
    if (!source && !demo) {
      setPending(true);
      source = await getCartProduct(handle);
      setPending(false);
      if (source) setProduct(source);
    }
    if (!source && demo) source = demoProduct(demo).product;

    const variant =
      (selectedVariant &&
        source?.variants.find((v) => v.id === selectedVariant.id)) ||
      source?.variants.find((v) => v.availableForSale) ||
      source?.variants[0];

    if (!source || !variant) {
      toast.error("Sorry, this piece couldn't be added. Please try again.");
      return;
    }
    if (!source.availableForSale || !variant.availableForSale) {
      toast.error("Sorry, this piece is currently unavailable.");
      return;
    }
    addCartItem(variant, source);
    openOverlay("cart");
  };

  return (
    <button
      type="button"
      className={`${buttonClassName} ${className}`}
      disabled={pending || soldOut}
      aria-busy={pending || undefined}
      onClick={add}
    >
      <span>
        {soldOut ? "Out Of Stock" : pending ? "Adding…" : "Add To Cart"}
      </span>
      <span>{shownPrice}</span>
    </button>
  );
}
