"use client";

import { useEffect, useMemo, useRef } from "react";
import { SIDE, TEMPLATES, type Template } from "@/lib/editor/model";
import { useNear } from "../three/useInView";
import { ensureFonts, renderDesign } from "@/lib/editor/render";

const TW = 640;
const TH = 224;
/** a miniatura mostra só o lado que se vê de frente */
const CROP = Math.round(TW * 0.42);

export default function TemplatePicker({ active, onPick }: { active: string | null; onPick: (t: Template) => void }) {
  const designs = useMemo(() => TEMPLATES.map((t) => t.make()), []);
  const root = useRef<HTMLDivElement>(null);
  const near = useNear(root, "500px");
  const refs = useRef<(HTMLCanvasElement | null)[]>([]);

  useEffect(() => {
    if (!near) return;
    let alive = true;
    // uma miniatura por quadro, pra não travar a rolagem
    const paint = (i: number) => {
      if (!alive || i >= designs.length) return;
      const c = refs.current[i];
      if (c) {
        const ctx = c.getContext("2d")!;
        ctx.setTransform(1, 0, 0, 1, CROP / 2 - SIDE * TW, 0);
        renderDesign(ctx, TW, TH, designs[i], { preview: true });
      }
      requestAnimationFrame(() => paint(i + 1));
    };
    ensureFonts(designs.flatMap((d) => d.layers)).then(() => paint(0));
    return () => {
      alive = false;
    };
  }, [designs, near]);

  return (
    <div className="tpl" ref={root}>
      {TEMPLATES.map((t, i) => (
        <button key={t.id} type="button" className="tpl__item" aria-pressed={active === t.id} onClick={() => onPick(t)}>
          <canvas
            ref={(el) => {
              refs.current[i] = el;
            }}
            width={CROP}
            height={TH}
          />
          <span>{t.name}</span>
        </button>
      ))}
    </div>
  );
}
