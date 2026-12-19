"use client";

import { usePathname } from "next/navigation";
import { ReactNode, useEffect } from "react";

import { useOverlay } from "../overlays/overlay-context";
import s from "./mobile-menu.module.css";

/**
 * Mobile (LAMGOLD Dev Dispatch menu mockup): "Menu" top left opposite Cart
 * on every page, fixed as you scroll. Also used on narrow desktops
 * (768-1279px), where the product links don't fit in the header bar. Opens a full-page black menu with "Close" in
 * the same spot. The links come from the server (Site Settings).
 */
export function MobileMenu({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const { open, openOverlay, closeOverlay } = useOverlay();
  const isOpen = open === "menu";
  const pathname = usePathname();

  // Close when a link changes the page
  useEffect(() => {
    closeOverlay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // No page scroll behind the menu; Escape closes it
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeOverlay();
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, closeOverlay]);

  return (
    <>
      <button
        type="button"
        className={className}
        aria-expanded={isOpen}
        aria-controls="mobile-menu"
        onClick={() => openOverlay("menu")}
      >
        Menu
      </button>

      <div
        id="mobile-menu"
        className={s.menu}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        hidden={!isOpen}
        onClick={(e) => {
          // Links and buttons inside close the menu (Custom opens the enquiry)
          const target = e.target as HTMLElement;
          if (target.closest("a")) closeOverlay();
        }}
      >
        <button type="button" className={s.close} onClick={closeOverlay}>
          Close
        </button>
        {children}
      </div>
    </>
  );
}
