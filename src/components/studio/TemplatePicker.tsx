"use client";

import { useEffect, useMemo, useRef } from "react";
import { TEMPLATES, type Template } from "@/lib/editor/model";
import { ensureFonts, renderDesign } from "@/lib/editor/render";

const TW = 400;
const TH = 140;

export default function TemplatePicker({ active, onPick }: { active: string | null; onPick: (t: Template) => void }) {
  const designs = useMemo(() => TEMPLATES.map((t) => t.make()), []);
  const refs = useRef<(HTMLCanvasElement | null)[]>([]);

  useEffect(() => {
    let alive = true;
    const paint = () =>
      designs.forEach((d, i) => {
        const c = refs.current[i];
        if (c) renderDesign(c.getContext("2d")!, TW, TH, d, { preview: true });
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
            width={TW}
            height={TH}
          />
          <span>{t.name}</span>
        </button>
      ))}
    </div>
  );
}
