"use client";

import { useId, type ReactNode } from "react";
import { PALETTE } from "@/lib/editor/model";

export function Slider({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
  format = (v) => v.toFixed(2),
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const id = useId();
  return (
    <div className="ctl">
      <label className="ctl__label" htmlFor={id}>
        {label}
        <output>{format(value)}</output>
      </label>
      <input
        id={id}
        className="range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ ["--p" as string]: `${((value - min) / (max - min)) * 100}%` }}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

export function ColorRow({
  label,
  value,
  onChange,
  colors = PALETTE,
}: {
  label?: string;
  value: string;
  onChange: (c: string) => void;
  colors?: string[];
}) {
  const custom = !colors.some((c) => c.toLowerCase() === value.toLowerCase());
  return (
    <div className="ctl">
      {label && <span className="ctl__label">{label}</span>}
      <div className="colors">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            className="dot"
            style={{ background: c }}
            aria-label={c}
            aria-pressed={c.toLowerCase() === value.toLowerCase()}
            onClick={() => onChange(c)}
          />
        ))}
        <label className="dot dot--custom" data-active={custom || undefined} title="Outra cor" style={custom ? { background: value } : undefined}>
          <input type="color" value={value.length === 7 ? value : "#000000"} onChange={(e) => onChange(e.target.value.toUpperCase())} />
          {!custom && "+"}
        </label>
      </div>
    </div>
  );
}

export function Seg<T extends string>({
  label,
  options,
  value,
  onChange,
  small,
}: {
  label?: string;
  options: { id: T; label: ReactNode; title?: string }[];
  value: T;
  onChange: (v: T) => void;
  small?: boolean;
}) {
  return (
    <div className="ctl">
      {label && <span className="ctl__label">{label}</span>}
      <div className={`seg${small ? " seg--sm" : ""}`}>
        {options.map((o) => (
          <button key={o.id} type="button" title={o.title} aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, on, onChange }: { label: ReactNode; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" className="toggle" aria-pressed={on} onClick={() => onChange(!on)}>
      {label}
    </button>
  );
}

export function Section({ title, children, open = true, badge }: { title: string; children: ReactNode; open?: boolean; badge?: ReactNode }) {
  return (
    <details className="sect" open={open}>
      <summary>
        {title}
        {badge}
      </summary>
      <div className="sect__body">{children}</div>
    </details>
  );
}

export function Step({ n, title, children, off }: { n: number; title: string; children: ReactNode; off?: boolean }) {
  return (
    <section className="stepbox" data-off={off || undefined}>
      <h3 className="stepbox__title">
        <span>{n}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}
