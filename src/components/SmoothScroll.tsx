"use client";

import { useEffect } from "react";

export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // no toque a rolagem do próprio celular já é suave (e mais leve)
    if (window.matchMedia("(pointer: coarse)").matches) return;
    let stop = () => {};
    let gone = false;
    import("lenis").then(({ default: Lenis }) => {
      if (gone) return;
      const lenis = new Lenis({ lerp: 0.1, anchors: true });
      let id = 0;
      const raf = (t: number) => {
        lenis.raf(t);
        id = requestAnimationFrame(raf);
      };
      id = requestAnimationFrame(raf);
      stop = () => {
        cancelAnimationFrame(id);
        lenis.destroy();
      };
    });
    return () => {
      gone = true;
      stop();
    };
  }, []);
  return null;
}
