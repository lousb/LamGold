"use client";

import {
  createContext,
  ReactNode,
  useContext,
  useMemo,
  useState,
} from "react";

import { formatPrice } from "../../../../data/products";
import { Product, ProductVariant } from "../../../../shopify/types";
import s from "./variant-options.module.css";

/**
 * Variants on the product page (Dev Dispatch update): when the Shopify
 * product has more than one value for Karat, Thickness or Length, that spec
 * gets a small chevron and becomes a picker. The chosen combination is the
 * variant Add To Cart adds, and its price shows on the button.
 * Products with a single variant look and behave exactly as before.
 */

export type SpecSlot = "karat" | "thickness" | "length";

/** Shopify option names that belong to each spec */
const SLOT_PATTERNS: Record<SpecSlot, RegExp> = {
  karat: /karat|carat|gold/i,
  thickness: /thick|width/i,
  length: /length|size/i,
};

type VariantContextType = {
  product: Product | null;
  selected: Record<string, string>;
  select: (name: string, value: string) => void;
  variant: ProductVariant | null;
};

const VariantContext = createContext<VariantContextType | null>(null);

const firstVariant = (product: Product | null) =>
  product?.variants.find((v) => v.availableForSale) ??
  product?.variants[0] ??
  null;

export function VariantProvider({
  product,
  children,
}: {
  product: Product | null;
  children: ReactNode;
}) {
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      firstVariant(product)?.selectedOptions.map((o) => [o.name, o.value]) ??
        [],
    ),
  );

  const value = useMemo(() => {
    const variant =
      product?.variants.find((v) =>
        v.selectedOptions.every((o) => selected[o.name] === o.value),
      ) ?? null;
    return {
      product,
      selected,
      select: (name: string, value: string) =>
        setSelected((current) => ({ ...current, [name]: value })),
      variant,
    };
  }, [product, selected]);

  return (
    <VariantContext.Provider value={value}>{children}</VariantContext.Provider>
  );
}

/** The chosen variant, or null outside a product page / with no variants */
export function useSelectedVariant() {
  const context = useContext(VariantContext);
  if (!context?.product || context.product.variants.length < 2) return null;
  return context.variant;
}

/** Button price: the chosen variant's when there are variants */
export function useVariantPrice(fallback: string) {
  const variant = useSelectedVariant();
  return variant ? formatPrice(Number(variant.price.amount)) : fallback;
}

/** One spec value: plain text, or a picker when the product varies on it */
export function SpecValue({
  slot,
  fallback,
}: {
  slot: SpecSlot;
  fallback: string;
}) {
  const context = useContext(VariantContext);
  const option = context?.product?.options.find((o) =>
    SLOT_PATTERNS[slot].test(o.name),
  );

  if (!context || !option || option.values.length < 2) {
    return <>{fallback || " "}</>;
  }

  const current = context.selected[option.name] ?? option.values[0] ?? "";

  return (
    <label className={s.picker}>
      <span className="visually-hidden">{option.name}</span>
      <span aria-hidden="true">{current}</span>
      <svg
        className={s.chevron}
        width="7"
        height="6"
        viewBox="0 0 7 6"
        aria-hidden="true"
      >
        <path d="M0 0H7L3.5 6Z" fill="currentColor" />
      </svg>
      <select
        className={s.select}
        value={current}
        onChange={(e) => context.select(option.name, e.target.value)}
      >
        {option.values.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </label>
  );
}
