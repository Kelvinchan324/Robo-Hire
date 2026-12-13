"use client";

import { useEffect } from "react";

/**
 * Document-level pointer flashlight across `.fl-surface` cards.
 * Follows MengTo/Skills `gradient-border-flashlight`:
 * - Tracks visible surfaces with IntersectionObserver
 * - Batches getBoundingClientRect() reads before writing unclamped local CSS pixel vars
 * - Lights neighboring rims across gutters simultaneously
 * - Skips on touch/coarse pointers and forced-colors; clears on blur/leave/cancel
 */
export function FlashlightController() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(hover: none)").matches ||
      window.matchMedia("(forced-colors: active)").matches
    ) {
      return;
    }

    const RADIUS = 280;
    const visible = new Set<HTMLElement>();
    const pointer = { x: -9999, y: -9999, active: false };
    let rafId = 0;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          if (entry.isIntersecting) {
            visible.add(el);
          } else {
            visible.delete(el);
            el.style.setProperty("--fl-o", "0");
          }
        }
      },
      { rootMargin: "120px 0px" }
    );

    const observeAll = () => {
      document.querySelectorAll<HTMLElement>(".fl-surface").forEach((el) => io.observe(el));
    };

    const flush = () => {
      rafId = 0;
      if (!pointer.active) {
        visible.forEach((el) => el.style.setProperty("--fl-o", "0"));
        return;
      }

      // Read all layout rects first
      const measurements: Array<{ el: HTMLElement; rect: DOMRect }> = [];
      visible.forEach((el) => {
        measurements.push({ el, rect: el.getBoundingClientRect() });
      });

      // Write unclamped coordinates so gutters light both facing rims
      for (const { el, rect } of measurements) {
        const x = pointer.x - rect.left;
        const y = pointer.y - rect.top;
        const dx = Math.max(0, -x, x - rect.width);
        const dy = Math.max(0, -y, y - rect.height);
        const lit = Math.hypot(dx, dy) < RADIUS;

        if (lit) {
          el.style.setProperty("--fl-x", `${x.toFixed(1)}px`);
          el.style.setProperty("--fl-y", `${y.toFixed(1)}px`);
          el.style.setProperty("--fl-o", "1");
        } else {
          el.style.setProperty("--fl-o", "0");
        }
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(flush);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      schedule();
    };

    const clearPointer = () => {
      pointer.active = false;
      schedule();
    };

    const onScrollOrResize = () => {
      if (pointer.active) schedule();
    };

    observeAll();
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", clearPointer);
    document.addEventListener("pointercancel", clearPointer);
    window.addEventListener("blur", clearPointer);
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", clearPointer);
      document.removeEventListener("pointercancel", clearPointer);
      window.removeEventListener("blur", clearPointer);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, []);

  return null;
}
