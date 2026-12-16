"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** Pausa o que é animado quando sai da tela (economiza bateria no celular). */
export function useInView<T extends HTMLElement>(rootMargin = "0px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);
  return { ref, inView };
}

/** Vira `true` (e fica) quando o elemento chega perto da tela e o navegador está livre: adia o que é pesado de montar. */
export function useNear(ref: RefObject<HTMLElement | null>, rootMargin = "0px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancel = () => {};
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const go = () => setNear(true);
        if ("requestIdleCallback" in window) {
          const id = requestIdleCallback(go, { timeout: 800 });
          cancel = () => cancelIdleCallback(id);
        } else {
          const id = setTimeout(go, 60);
          cancel = () => clearTimeout(id);
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancel();
    };
  }, [ref, rootMargin]);
  return near;
}
