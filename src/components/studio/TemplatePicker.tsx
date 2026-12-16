"use client";

import { useEffect, useMemo, useRef } from "react";
import { SIDE, TEMPLATES, type Template } from "@/lib/editor/model";
import { ensureFonts, renderDesign } from "@/lib/editor/render";

const TW = 800;
const TH = 280;
/** a miniatura mostra só o lado que se vê de frente */
const CROP = Math.round(TW * 0.42);

export default function TemplatePicker({ active, onPick }: { active: string | null; onPick: (t: Template) => void }) {
  const designs = useMemo(() => TEMPLATES.map((t) => t.make()), []);
  const refs = useRef<(HTMLCanvasElement | null)[]>([]);

  useEffect(() => {
    let alive = true;
    const paint = () =>
      designs.forEach((d, i) => {
        const c = refs.current[i];
        if (!c) return;
        const ctx = c.getContext("2d")!;
        ctx.setTransform(1, 0, 0, 1, CROP / 2 - SIDE * TW, 0);
        renderDesign(ctx, TW, TH, d, { preview: true });
      });
    paint();
    ensureFonts(designs.flatMap((d) => d.layers)).then(() => alive && paint());
    return () => {
      alive = false;
    };
  }, [designs]);

  return (
    <div className="tpl">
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
