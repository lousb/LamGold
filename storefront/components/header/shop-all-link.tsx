"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** "Shop All" goes to Home and stays underlined while you're on it */
export function ShopAllLink({
  className,
  activeClassName,
}: {
  className?: string;
  activeClassName: string;
}) {
  const active = usePathname() === "/";
  return (
    <Link
      href="/"
      className={`${className ?? ""} ${active ? activeClassName : ""}`}
      aria-current={active ? "page" : undefined}
    >
      Shop All
    </Link>
  );
}
