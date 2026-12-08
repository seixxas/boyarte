"use client";

import { useCallback, useRef, useState } from "react";

type H<T> = { past: T[]; present: T; future: T[] };

/**
 * Estado com desfazer/refazer. Mudanças seguidas com a mesma `key`
 * (arrastar, mexer num slider) viram um passo só.
 */
export function useHistory<T>(init: () => T) {
  const [h, setH] = useState<H<T>>(() => ({ past: [], present: init(), future: [] }));
  const last = useRef<{ key: string; t: number } | null>(null);

  const set = useCallback((up: T | ((prev: T) => T), key?: string) => {
    const now = performance.now();
    const merge = !!key && last.current?.key === key && now - last.current.t < 900;
    last.current = key ? { key, t: now } : null;
    setH((s) => {
      const next = typeof up === "function" ? (up as (p: T) => T)(s.present) : up;
      if (Object.is(next, s.present)) return s;
      return { past: merge ? s.past : [...s.past.slice(-80), s.present], present: next, future: [] };
    });
  }, []);

  const undo = useCallback(() => {
    last.current = null;
    setH((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s));
  }, []);

  const redo = useCallback(() => {
    last.current = null;
    setH((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s));
  }, []);

  return { state: h.present, set, undo, redo, canUndo: h.past.length > 0, canRedo: h.future.length > 0 };
}
