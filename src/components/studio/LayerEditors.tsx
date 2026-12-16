"use client";

import { useEffect, useRef } from "react";
import {
  FONTS,
  FULL_BLEED,
  IMAGE_FILTERS,
  IMAGE_SHAPES,
  SHAPES,
  SIDE,
  type FontKey,
  type ImageLayer,
  type Layer,
  type ShapeLayer,
  type TextLayer,
} from "@/lib/editor/model";
import { dpiQuality, effectiveDpi } from "@/lib/print";
import { printedWidthCm, type EditorApi } from "./api";
import { ColorRow, Section, Seg, Slider, Toggle } from "./controls";

const pct = (v: number) => `${Math.round(v * 100)}%`;
const deg = (v: number) => `${Math.round(v)}°`;

export function FontPicker({ value, onChange, row }: { value: FontKey; onChange: (f: FontKey) => void; row?: boolean }) {
  // na fileira, deixa a letra escolhida à vista
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = row && box.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (on) box.current!.scrollTo({ left: on.offsetLeft - box.current!.offsetLeft - 80 });
  }, [value, row]);
  return (
    <div ref={box} className={row ? "fonts fonts--row" : "fonts"}>
      {FONTS.map((f) => (
        <button
          key={f.key}
          type="button"
          aria-pressed={value === f.key}
          onClick={() => onChange(f.key)}
          style={{ fontFamily: `var(${f.cssVar})` }}
          title={f.label}
        >
          <b>Aa</b>
          <small>{f.label}</small>
        </button>
      ))}
    </div>
  );
}

export function QualityBadge({ l }: { l: ImageLayer }) {
  if (!l.src) return null;
  const dpi = effectiveDpi(l.natW, printedWidthCm(l));
  const q = dpiQuality(dpi);
  return (
    <span className="quality" data-level={q.level} title={`${Math.round(dpi)} DPI na impressão`}>
      {q.label}
    </span>
  );
}

export function UploadButton({ label, onFile, className = "upload" }: { label: string; onFile: (f: File) => void; className?: string }) {
  return (
    <label className={className}>
      <input
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
      <span>{label}</span>
    </label>
  );
}

/* ---------- texto ---------- */

export function TextEditor({ l, api, compact }: { l: TextLayer; api: EditorApi; compact?: boolean }) {
  const set = (p: Partial<TextLayer>, key?: string) => api.updateLayer(l.id, p, key ? `${key}-${l.id}` : undefined);
  const lines = l.text.split("\n").length;
  return (
    <div className="ed">
      <textarea
        id={`txt-${l.id}`}
        className="input input--area"
        value={l.text}
        rows={Math.min(Math.max(lines, 1), 4)}
        maxLength={120}
        style={{ fontFamily: `var(${FONTS.find((f) => f.key === l.font)?.cssVar})` }}
        onFocus={() => api.select(l.id)}
        onChange={(e) => set({ text: e.target.value }, "text")}
        placeholder="Escreva aqui"
        aria-label="Texto"
      />
      <div className="ed__more">
        <FontPicker value={l.font} onChange={(font) => set({ font })} row={compact} />
        <ColorRow label={compact ? undefined : "Cor da letra"} value={l.color} onChange={(color) => set({ color }, "color")} />
        {l.plate && <ColorRow label="Cor da plaquinha" value={l.plate} onChange={(plate) => set({ plate }, "plate")} />}
        {compact && <Slider label="Tamanho" value={l.size} min={0.04} max={0.9} onChange={(size) => set({ size }, "size")} format={pct} />}
      </div>
      {compact ? null : (
        <>
          <Slider label="Tamanho" value={l.size} min={0.04} max={1.2} onChange={(size) => set({ size }, "size")} format={pct} />
          <div className="ctl">
            <span className="ctl__label">Estilo</span>
            <div className="seg">
              <Toggle label={<b>N</b>} on={l.bold} onChange={(bold) => set({ bold })} />
              <Toggle label={<i>I</i>} on={l.italic} onChange={(italic) => set({ italic })} />
              <Toggle label="AA" on={l.uppercase} onChange={(uppercase) => set({ uppercase })} />
            </div>
          </div>
          {lines > 1 && (
            <>
              <Seg
                label="Alinhamento"
                value={l.align}
                onChange={(align) => set({ align })}
                options={[
                  { id: "left", label: "⇤ Esq." },
                  { id: "center", label: "↔ Centro" },
                  { id: "right", label: "Dir. ⇥" },
                ]}
              />
              <Slider label="Entre linhas" value={l.lineHeight} min={0.7} max={2} onChange={(lineHeight) => set({ lineHeight }, "lh")} />
            </>
          )}
          <Slider label="Espaço entre letras" value={l.letterSpacing} min={-0.1} max={0.8} onChange={(letterSpacing) => set({ letterSpacing }, "ls")} />
          <Slider
            label={lines > 1 ? "Curvatura (só 1 linha)" : "Curvatura"}
            value={l.curve}
            min={-100}
            max={100}
            step={1}
            onChange={(curve) => set({ curve }, "curve")}
            format={(v) => (v === 0 ? "reto" : v > 0 ? `arco ${v}` : `sorriso ${-v}`)}
          />
          <Section title="Contorno" open={l.strokeWidth > 0}>
            <Slider label="Grossura" value={l.strokeWidth} min={0} max={0.3} onChange={(strokeWidth) => set({ strokeWidth }, "sw")} format={pct} />
            <ColorRow value={l.strokeColor} onChange={(strokeColor) => set({ strokeColor, strokeWidth: l.strokeWidth || 0.08 }, "sc")} />
          </Section>
          <Section title="Sombra" open={l.shadow > 0}>
            <Slider label="Distância" value={l.shadow} min={0} max={0.15} onChange={(shadow) => set({ shadow }, "sh")} format={pct} />
            <ColorRow value={l.shadowColor} onChange={(shadowColor) => set({ shadowColor, shadow: l.shadow || 0.06 }, "shc")} />
          </Section>
          <CommonEditor l={l} api={api} />
        </>
      )}
    </div>
  );
}

/* ---------- foto ---------- */

export function ImageEditor({ l, api, compact }: { l: ImageLayer; api: EditorApi; compact?: boolean }) {
  const set = (p: Partial<ImageLayer>, key?: string) => api.updateLayer(l.id, p, key ? `${key}-${l.id}` : undefined);
  const full = l.boxRatio !== undefined;
  return (
    <div className="ed">
      <div className="photo">
        <UploadButton
          className="photo__drop"
          label={l.src ? "Trocar foto" : "📷 Escolher foto"}
          onFile={(f) => api.upload(f, l.id)}
        />
        {l.src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={l.src} alt="" className="photo__thumb" />
        )}
        <QualityBadge l={l} />
      </div>
      <Seg
        label="Formato"
        small
        value={full ? "quadrado" : l.shape}
        onChange={(shape) => set({ shape, boxRatio: undefined, ...(full ? { w: 0.8 } : {}) })}
        options={IMAGE_SHAPES.map((s) => ({ id: s.id, label: s.label }))}
      />
      <div className="row">
        <Slider label="Tamanho" value={l.w} min={0.15} max={full ? 3 : 2.9} onChange={(w) => set({ w }, "w")} format={pct} />
      </div>
      <button type="button" className="chipbtn" aria-pressed={full} onClick={() => set(full ? { boxRatio: undefined, w: 0.8 } : { ...FULL_BLEED, zoom: 1, panX: 0, panY: 0 })}>
        {full ? "✓ Foto cobrindo a arte toda" : "⤢ Foto cobrindo a arte toda"}
      </button>
      {!compact && (
        <>
          <Section title="Enquadrar" open={l.zoom > 1}>
            <Slider label="Zoom" value={l.zoom} min={1} max={3} onChange={(zoom) => set({ zoom }, "zoom")} format={(v) => `${v.toFixed(1)}×`} />
            <Slider label="← →" value={l.panX} min={-1} max={1} onChange={(panX) => set({ panX }, "px")} format={(v) => v.toFixed(2)} />
            <Slider label="↑ ↓" value={l.panY} min={-1} max={1} onChange={(panY) => set({ panY }, "py")} format={(v) => v.toFixed(2)} />
          </Section>
          <Seg label="Filtro" small value={l.filter} onChange={(filter) => set({ filter })} options={IMAGE_FILTERS} />
          <Toggle label="⇋ Espelhar" on={l.flipX} onChange={(flipX) => set({ flipX })} />
          <Section title="Borda" open={l.border > 0}>
            <Slider label="Grossura" value={l.border} min={0} max={0.08} step={0.002} onChange={(border) => set({ border }, "bw")} format={pct} />
            <ColorRow value={l.borderColor} onChange={(borderColor) => set({ borderColor, border: l.border || 0.02 }, "bc")} />
          </Section>
          <CommonEditor l={l} api={api} />
        </>
      )}
    </div>
  );
}

/* ---------- figurinha ---------- */

export function ShapeEditor({ l, api }: { l: ShapeLayer; api: EditorApi }) {
  const set = (p: Partial<ShapeLayer>, key?: string) => api.updateLayer(l.id, p, key ? `${key}-${l.id}` : undefined);
  return (
    <div className="ed">
      <Seg label="Forma" value={l.shape} onChange={(shape) => set({ shape })} options={SHAPES.map((s) => ({ id: s.id, label: s.glyph, title: s.label }))} />
      <Slider label="Tamanho" value={l.size} min={0.04} max={1.2} onChange={(size) => set({ size }, "size")} format={pct} />
      <ColorRow label="Cor" value={l.color} onChange={(color) => set({ color }, "color")} />
      <Section title="Contorno" open={l.strokeWidth > 0}>
        <Slider label="Grossura" value={l.strokeWidth} min={0} max={0.2} onChange={(strokeWidth) => set({ strokeWidth }, "sw")} format={pct} />
        <ColorRow value={l.strokeColor} onChange={(strokeColor) => set({ strokeColor, strokeWidth: l.strokeWidth || 0.06 }, "sc")} />
      </Section>
      <CommonEditor l={l} api={api} />
    </div>
  );
}

/* ---------- posição, giro, transparência ---------- */

export function CommonEditor({ l, api }: { l: Layer; api: EditorApi }) {
  const set = (p: Partial<Layer>, key?: string) => api.updateLayer(l.id, p, key ? `${key}-${l.id}` : undefined);
  return (
    <Section title="Posição e giro" open={false}>
      <div className="seg">
        <button type="button" onClick={() => set({ x: SIDE })}>
          ↔ Centralizar
        </button>
        <button type="button" onClick={() => set({ y: 0.5 })}>
          ↕ Meio
        </button>
        <button type="button" onClick={() => set({ rotation: 0 })}>
          ⟲ Reto
        </button>
      </div>
      <Slider label="Horizontal" value={l.x} min={0} max={1} step={0.002} onChange={(x) => set({ x }, "x")} format={pct} />
      <Slider label="Vertical" value={l.y} min={0} max={1} step={0.002} onChange={(y) => set({ y }, "y")} format={pct} />
      <Slider label="Girar" value={l.rotation} min={-180} max={180} step={1} onChange={(rotation) => set({ rotation }, "rot")} format={deg} />
      <Slider label="Transparência" value={l.opacity} min={0.1} max={1} onChange={(opacity) => set({ opacity }, "op")} format={pct} />
    </Section>
  );
}

export function LayerEditor({ l, api }: { l: Layer; api: EditorApi }) {
  if (l.type === "text") return <TextEditor l={l} api={api} />;
  if (l.type === "image") return <ImageEditor l={l} api={api} />;
  return <ShapeEditor l={l} api={api} />;
}
