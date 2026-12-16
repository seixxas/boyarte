"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { isLite } from "@/lib/device";
import { SIDE, type Design, type Layer } from "@/lib/editor/model";
import { ensureFonts, renderDesign, type Boxes } from "@/lib/editor/render";
import { PREVIEW_PX, PRINT_CM, SAFE_CM } from "@/lib/print";
import { pickLayer, sizeOf, withSize } from "./api";

const W = PREVIEW_PX.w;
const H = PREVIEW_PX.h;

type Drag = {
  mode: "move" | "scale" | "rotate";
  id: string;
  sx: number;
  sy: number;
  start: Layer;
  cx: number;
  cy: number;
};

export default function PrintCanvas({
  design,
  boxes,
  selectedId,
  onSelect,
  onLayer,
  onRender,
  onEditText,
  onKey,
  guides,
  zoom,
}: {
  design: Design;
  boxes: Boxes;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onLayer: (id: string, patch: Partial<Layer>, key: string) => void;
  onRender: (canvas: HTMLCanvasElement, boxes: Boxes) => void;
  onEditText: (id: string) => void;
  onKey: (e: React.KeyboardEvent) => void;
  guides: boolean;
  zoom: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [snap, setSnap] = useState<{ v: boolean; h: boolean }>({ v: false, h: false });
  const [tick, bump] = useReducer((x: number) => x + 1, 0);

  // desenha a arte sempre que algo muda (e de novo quando fonte/foto terminam de carregar)
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    // no celular a arte da tela é menor (a de impressão é sempre gerada à parte, em 300 dpi)
    const k = isLite() ? 0.64 : 1;
    if (c.width !== Math.round(W * k)) {
      c.width = Math.round(W * k);
      c.height = Math.round(H * k);
    }
    const ctx = c.getContext("2d")!;
    ctx.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
    onRender(c, renderDesign(ctx, W, H, design, { preview: true, onAsset: bump }));
    let alive = true;
    ensureFonts(design.layers).then((changed) => {
      if (alive && changed) bump();
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design, tick]);

  const toPx = (e: React.PointerEvent) => {
    const r = overlay.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H, scale: W / r.width };
  };

  const onDown = (e: React.PointerEvent) => {
    const p = toPx(e);
    const target = e.target as HTMLElement;
    const handle = target.closest("[data-handle]")?.getAttribute("data-handle") as "scale" | "rotate" | undefined;
    const sel = design.layers.find((l) => l.id === selectedId);
    if (handle && sel) {
      const b = boxes.get(sel.id)!;
      drag.current = { mode: handle, id: sel.id, sx: p.x, sy: p.y, start: sel, cx: b.cx, cy: b.cy };
      overlay.current!.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    const hit = pickLayer(design, boxes, p.x, p.y, 6 * p.scale);
    if (!hit) {
      onSelect(null);
      return;
    }
    // no toque, o primeiro toque só seleciona (pra não travar a rolagem da página)
    if (e.pointerType !== "mouse" && hit.id !== selectedId) {
      onSelect(hit.id);
      return;
    }
    onSelect(hit.id);
    const b = boxes.get(hit.id)!;
    drag.current = { mode: "move", id: hit.id, sx: p.x, sy: p.y, start: hit, cx: b.cx, cy: b.cy };
    overlay.current!.setPointerCapture(e.pointerId);
    overlay.current!.focus({ preventScroll: true });
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toPx(e);
    const l = d.start;
    if (d.mode === "move") {
      let x = l.x + (p.x - d.sx) / W;
      let y = l.y + (p.y - d.sy) / H;
      const tol = 7 * p.scale;
      const v = Math.abs(x - SIDE) * W < tol;
      const h = Math.abs(y * H - H / 2) < tol;
      if (v) x = SIDE;
      if (h) y = 0.5;
      setSnap((s) => (s.v === v && s.h === h ? s : { v, h }));
      onLayer(d.id, { x, y }, `move-${d.id}`);
    } else if (d.mode === "scale") {
      const d0 = Math.hypot(d.sx - d.cx, d.sy - d.cy) || 1;
      const d1 = Math.hypot(p.x - d.cx, p.y - d.cy);
      onLayer(d.id, withSize(l, sizeOf(l) * (d1 / d0)), `scale-${d.id}`);
    } else {
      const a0 = Math.atan2(d.sy - d.cy, d.sx - d.cx);
      const a1 = Math.atan2(p.y - d.cy, p.x - d.cx);
      let deg = l.rotation + ((a1 - a0) * 180) / Math.PI;
      deg = ((((deg + 180) % 360) + 360) % 360) - 180;
      const near = Math.round(deg / 45) * 45;
      if (!e.shiftKey && Math.abs(deg - near) < 4) deg = near;
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      onLayer(d.id, { rotation: Math.round(deg * 10) / 10 }, `rot-${d.id}`);
    }
  };

  const onUp = () => {
    drag.current = null;
    setSnap({ v: false, h: false });
  };

  const selBox = selectedId ? boxes.get(selectedId) : undefined;
  const sel = design.layers.find((l) => l.id === selectedId);
  const safeX = (SAFE_CM / PRINT_CM.w) * 100;
  const safeY = (SAFE_CM / PRINT_CM.h) * 100;

  return (
    <div className="pc">
      <div className="pc__scroll">
        <div className="pc__paper" style={{ width: `${zoom * 100}%` }}>
          <canvas ref={canvas} width={W} height={H} className="pc__canvas" />
          {guides && (
            <svg className="pc__guides" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <rect x={safeX} y={safeY} width={100 - safeX * 2} height={100 - safeY * 2} />
              <line x1={SIDE * 100} y1="0" x2={SIDE * 100} y2="100" className="pc__center" />
            </svg>
          )}
          {guides && (
            <>
              {/* acompanha o giro da caneca: --seen vem do 3D */}
              <span className="pc__seen" aria-hidden />
              <span className="pc__tag pc__tag--l">← alça</span>
              <span className="pc__tag pc__tag--r">alça →</span>
            </>
          )}
          {snap.v && <span className="pc__snap pc__snap--v" style={{ left: `${SIDE * 100}%` }} />}
          {snap.h && <span className="pc__snap pc__snap--h" />}
          <div
            ref={overlay}
            className="pc__overlay"
            tabIndex={0}
            role="application"
            aria-label="Arte da caneca. Arraste pra mover, use as setas pra ajustar."
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onKeyDown={onKey}
            onDoubleClick={() => sel?.type === "text" && onEditText(sel.id)}
          >
            {selBox && sel && (
              <div
                className="pc__sel"
                data-selected
                data-locked={sel.locked || undefined}
                style={{
                  left: `${(selBox.cx / W) * 100}%`,
                  top: `${(selBox.cy / H) * 100}%`,
                  width: `${(selBox.w / W) * 100}%`,
                  height: `${(selBox.h / H) * 100}%`,
                  transform: `translate(-50%, -50%) rotate(${selBox.rot}rad)`,
                }}
              >
                {!sel.locked && (
                  <>
                    <span className="pc__h pc__h--rot" data-handle="rotate" title="Girar" />
                    {["tl", "tr", "bl", "br"].map((c) => (
                      <span key={c} className={`pc__h pc__h--${c}`} data-handle="scale" title="Aumentar / diminuir" />
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="pc__ruler">
        <span>{guides ? "Parte clara: de frente na caneca agora" : "Dá a volta na caneca"}</span>
        <span>20 × 7 cm</span>
      </div>
    </div>
  );
}
