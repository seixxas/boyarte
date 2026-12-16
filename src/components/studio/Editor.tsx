"use client";

import { motion } from "motion/react";
import dynamic from "next/dynamic";
import { useCallback, useDeferredValue, useRef, useState } from "react";
import {
  layerLabel,
  longestLine,
  MUG_COLORS,
  MUG_TYPES,
  newImage,
  SIDE,
  TEMPLATES,
  uid,
  type Design,
  type Layer,
  type MugConfig,
} from "@/lib/editor/model";
import { ensureFonts, getImage, loadImageFile, releaseOriginals, renderDesign, type Boxes } from "@/lib/editor/render";
import { useHistory } from "@/lib/editor/useHistory";
import { useNear } from "../three/useInView";
import type { MugShot } from "../three/StudioScene";
import { canvasToBlob, dpiQuality, effectiveDpi, PREVIEW_PX, PRINT_CM, PRINT_PX, SAFE_CM, withDpi } from "@/lib/print";
import { COLORS } from "@/lib/site";
import { orderCode } from "@/lib/order-id";
import { patchLayer, pickLayer, printedWidthCm, reorderLayer, sizeOf, withSize, type EditorApi } from "./api";
import { AdvancedPanel, SimplePanel } from "./Panels";
import PrintCanvas from "./PrintCanvas";
import SendModal from "./SendModal";

const StudioScene = dynamic(() => import("../three/StudioScene"), {
  ssr: false,
  loading: () => <div className="scene scene--loading" />,
});

type Mode = "simples" | "avancado";
/** abas dos controles no celular (no desktop tudo aparece junto) */
export type Tab = "modelo" | "textos" | "fotos" | "fundo" | "editar" | "pedido";
const TABS: Record<Mode, { id: Tab; label: string }[]> = {
  simples: [
    { id: "modelo", label: "Modelo" },
    { id: "textos", label: "Textos" },
    { id: "fotos", label: "Fotos" },
    { id: "fundo", label: "Fundo" },
    { id: "pedido", label: "Pedido ✓" },
  ],
  avancado: [
    { id: "editar", label: "Editar" },
    { id: "fundo", label: "Fundo" },
    { id: "pedido", label: "Pedido ✓" },
  ],
};
const isPhone = () => matchMedia("(max-width: 900px)").matches;
type Order = { name: string; qty: number; notes: string };

const rand = (n: number, chars: string) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => chars[b % chars.length]).join("");
/** id do pedido: "BOY-74N9" (fala com o cliente) + parte secreta (endereço da página do pedido) */
const newOrderId = () => `BOY-${rand(4, "ABCDEFGHJKLMNPQRSTUVWXYZ23456789")}-${rand(10, "abcdefghijkmnpqrstuvwxyz23456789")}`;

export default function Editor() {
  const h = useHistory<Design>(() => {
    // ids fixos no começo: servidor e navegador montam o mesmo HTML
    const d = TEMPLATES[0].make();
    return { ...d, layers: d.layers.map((l, i) => ({ ...l, id: `inicio-${i}` })) };
  });
  const design = h.state;
  // digitando rápido num celular lento, a arte pula etapas em vez de travar o teclado
  const drawn = useDeferredValue(design);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("simples");
  const [tab, setTab] = useState<Tab>("modelo");
  const [view, setView] = useState<"caneca" | "arte">("caneca");
  const dockRef = useRef<HTMLDivElement>(null);
  const near = useNear(dockRef, "700px");
  const controlsRef = useRef<HTMLDivElement>(null);
  const [mug, setMug] = useState<MugConfig>({ type: "colorida", color: COLORS.pink });
  const [order, setOrder] = useState<Order>({ name: "", qty: 1, notes: "" });
  const [art, setArt] = useState<{ canvas: HTMLCanvasElement | null; version: number; boxes: Boxes; of: Design }>({ canvas: null, version: 0, boxes: new Map(), of: design });
  const [guides, setGuides] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [sending, setSending] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState(false);
  const shot = useRef<MugShot | null>(null);
  const onShot = useCallback((s: MugShot) => {
    shot.current = s;
  }, []);

  /** o 3D avisa o giro a cada quadro; vai direto pro CSS pra não redesenhar o editor */
  const onAngle = useCallback((x: number) => dockRef.current?.style.setProperty("--seen", x.toFixed(3)), []);

  const selected = design.layers.find((l) => l.id === selectedId) ?? null;
  const select = (id: string | null) => {
    setSelectedId(id);
    // tocou em algo na arte: abre a aba que edita aquilo
    const l = id ? design.layers.find((x) => x.id === id) : null;
    if (!l) return;
    if (mode === "avancado") setTab("editar");
    else if (l.type === "text") setTab("textos");
    else if (l.type === "image") setTab("fotos");
  };
  const changeMode = (m: Mode) => {
    setMode(m);
    setTab(TABS[m][0].id);
    setView(m === "avancado" ? "arte" : "caneca");
  };
  /** troca de aba e, se a pessoa já desceu, volta pro começo dos controles (logo abaixo da caneca fixa) */
  const goTab = (t: Tab) => {
    setTab(t);
    if (t === "pedido") setView("caneca");
    requestAnimationFrame(() => {
      const c = controlsRef.current;
      const d = dockRef.current;
      if (!c || !d || !isPhone()) return;
      const y = c.getBoundingClientRect().top + scrollY - d.offsetHeight - 12;
      if (scrollY > y) scrollTo({ top: y, behavior: "smooth" });
    });
  };
  const tabs = TABS[mode];
  const next = tabs[tabs.findIndex((t) => t.id === tab) + 1];

  /** digitou um texto comprido: diminui a letra pra caber na frente da caneca */
  const fitTyped = (id: string, patch: Partial<Layer>): Partial<Layer> => {
    const l = design.layers.find((x) => x.id === id);
    // a arte desenhada pode estar uma ou duas letras atrás do que já foi digitado
    const was = art.of.layers.find((x) => x.id === id);
    const measured = art.boxes.get(id)?.w;
    if (l?.type !== "text" || was?.type !== "text" || !measured || !("text" in patch) || !patch.text || !l.text.trim() || !was.text.trim()) return patch;
    const w = (measured * longestLine(l.text) * l.size) / (longestLine(was.text) * was.size);
    const limit = Math.max(w, PREVIEW_PX.w * (Math.abs(l.x - SIDE) > 0.05 ? 0.18 : 0.36));
    const next = (w * longestLine(patch.text)) / longestLine(l.text);
    return next > limit ? { ...patch, size: (l.size * limit) / next } : patch;
  };

  const api: EditorApi = {
    design,
    selected,
    select,
    updateLayer: (id, patch, key) => {
      // mexeu em algo: é isso que a caneca destaca
      if (!("hidden" in patch) && !("locked" in patch)) setSelectedId(id);
      h.set((d) => patchLayer(d, id, fitTyped(id, patch)), key);
    },
    updateBg: (patch, key) => h.set((d) => ({ ...d, background: { ...d.background, ...patch } }), key),
    add: (l) => {
      h.set((d) => ({ ...d, layers: [...d.layers, l] }));
      select(l.id);
    },
    remove: (id) => {
      h.set((d) => ({ ...d, layers: d.layers.filter((l) => l.id !== id) }));
      if (selectedId === id) select(null);
    },
    duplicate: (id) => {
      const src = design.layers.find((l) => l.id === id);
      if (!src) return;
      const copy = { ...src, id: uid(), x: Math.min(src.x + 0.04, 0.98), y: Math.min(src.y + 0.06, 0.98), slot: undefined } as Layer;
      h.set((d) => {
        const i = d.layers.findIndex((l) => l.id === id);
        const layers = [...d.layers];
        layers.splice(i + 1, 0, copy);
        return { ...d, layers };
      });
      select(copy.id);
    },
    reorder: (id, to) => h.set((d) => reorderLayer(d, id, to)),
    setDesign: (d) => h.set(d),
    upload: async (file, id) => {
      try {
        setUploadError(false);
        const info = await loadImageFile(file);
        if (id) {
          h.set((d) => patchLayer(d, id, { ...info, zoom: 1, panX: 0, panY: 0 }));
          select(id);
        } else {
          const l = newImage({ ...info, w: 0.8, shape: "arredondada", border: 0 });
          h.set((d) => ({ ...d, layers: [...d.layers, l] }));
          select(l.id);
        }
      } catch {
        setUploadError(true);
      }
    },
  };

  const editText = (id: string) => {
    select(id);
    requestAnimationFrame(() => document.getElementById(`txt-${id}`)?.focus());
  };

  const onKey = (e: React.KeyboardEvent) => {
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && k === "z") {
      e.preventDefault();
      if (e.shiftKey) h.redo();
      else h.undo();
      return;
    }
    if (mod && k === "y") {
      e.preventDefault();
      h.redo();
      return;
    }
    if (!selected) return;
    if (mod && k === "d") {
      e.preventDefault();
      api.duplicate(selected.id);
    } else if (k === "delete" || k === "backspace") {
      e.preventDefault();
      api.remove(selected.id);
    } else if (k === "escape") select(null);
    else if (k.startsWith("arrow") && !selected.locked) {
      e.preventDefault();
      const step = e.shiftKey ? 0.02 : 0.004;
      const dx = k === "arrowleft" ? -step : k === "arrowright" ? step : 0;
      const dy = k === "arrowup" ? -step * 2.8 : k === "arrowdown" ? step * 2.8 : 0;
      api.updateLayer(selected.id, { x: selected.x + dx, y: selected.y + dy }, `nudge-${selected.id}`);
    }
  };

  /* ---------- arquivos que vão pro WhatsApp ---------- */

  const makeArt = async () => {
    const c = document.createElement("canvas");
    c.width = PRINT_PX.w;
    c.height = PRINT_PX.h;
    await ensureFonts(design.layers);
    await Promise.all(
      design.layers.map((l) =>
        l.type === "image" && l.src && !getImage(l.src)
          ? new Promise<void>((r) => {
              setTimeout(r, 8000);
              if (getImage(l.src!, r)) r();
            })
          : null,
      ),
    );
    renderDesign(c.getContext("2d")!, c.width, c.height, design, { preview: false });
    releaseOriginals();
    return withDpi(await canvasToBlob(c));
  };

  const makeMockup = async (code: string) => {
    const a = art.canvas;
    if (!a) return null;
    const S = 1080;
    const c = document.createElement("canvas");
    c.width = S;
    c.height = 1240;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = COLORS.cobalt;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "rgba(11,11,43,0.12)";
    for (let y = 12; y < c.height; y += 36) for (let x = 12; x < S; x += 36) ctx.fillRect(x, y, 4, 4);
    const g = shot.current?.();
    if (g && g.width) {
      // recorta o miolo da cena pra caneca ocupar a foto
      const cw = g.width * 0.68;
      const ch = g.height * 0.68;
      const box = { w: S, h: 780 };
      const s = Math.min(box.w / cw, box.h / ch);
      ctx.drawImage(g, (g.width - cw) / 2, (g.height - ch) / 2 + g.height * 0.02, cw, ch, (S - cw * s) / 2, 10 + (box.h - ch * s) / 2, cw * s, ch * s);
    }
    const aw = S - 120;
    const ah = (aw * PRINT_CM.h) / PRINT_CM.w;
    ctx.fillStyle = "#0B0B2B";
    ctx.fillRect(60 + 8, 810 + 10, aw, ah);
    ctx.drawImage(a, 60, 810, aw, ah);
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#0B0B2B";
    ctx.strokeRect(60, 810, aw, ah);
    ctx.fillStyle = COLORS.cream;
    ctx.font = `700 34px ${getComputedStyle(document.documentElement).getPropertyValue("--font-body")}`;
    ctx.textAlign = "center";
    ctx.fillText(`Pedido ${code} · arte ${PRINT_CM.w} × ${PRINT_CM.h} cm`, S / 2, 1200);
    return canvasToBlob(c, "image/jpeg", 0.82);
  };

  const mugLabel =
    mug.type === "branca"
      ? "Branca"
      : mug.type === "magica"
        ? "Mágica (preta, revela com calor)"
        : `Alça e interior coloridos (${MUG_COLORS.find((m) => m.c === mug.color)?.name ?? mug.color})`;

  const buildMessage = (code: string, link: string | null) => {
    const texts = design.layers
      .filter((l) => l.type === "text" && !l.hidden && /[\p{L}\p{N}]/u.test(l.text))
      .map((l) => `"${(l as { text: string }).text.replace(/\n/g, " ")}"`);
    const photos = design.layers.filter((l) => l.type === "image" && l.src && !l.hidden).length;
    const name = order.name.trim();
    const notes = order.notes.trim();
    const lines = [
      "Oi, Boyarte! Montei minha caneca no site.",
      `*Pedido ${code}*`,
      "",
      `• Caneca: ${mugLabel}`,
      `• Quantidade: ${order.qty}`,
      name ? `• Nome: ${name}` : null,
      texts.length > 0 ? `• Textos: ${texts.join(" / ")}` : null,
      photos > 0 ? `• Fotos: ${photos}` : null,
      notes ? `• Obs: ${notes}` : null,
      "",
      link
        ? `Veja como a caneca vai ficar e baixe a arte (${PRINT_CM.w}×${PRINT_CM.h} cm):\n${link}`
        : `Vou mandar a arte (${PRINT_CM.w}×${PRINT_CM.h} cm) e a prévia aqui na conversa.`,
    ];
    return lines.filter((x) => x !== null).join("\n");
  };
  const warnings = () => {
    const out: string[] = [];
    const W = PREVIEW_PX.w;
    const H = PREVIEW_PX.h;
    const sx = (SAFE_CM / PRINT_CM.w) * W;
    const sy = (SAFE_CM / PRINT_CM.h) * H;
    const empty = design.layers.filter((l) => l.type === "image" && !l.src && !l.hidden).length;
    if (empty) out.push(`Tem ${empty} espaço${empty > 1 ? "s" : ""} de foto vazio${empty > 1 ? "s" : ""}: ele${empty > 1 ? "s" : ""} não vai${empty > 1 ? "ão" : ""} na arte.`);
    for (const l of design.layers) {
      if (l.hidden) continue;
      if (l.type === "image" && l.src && dpiQuality(effectiveDpi(l.natW, printedWidthCm(l))).level === "baixa")
        out.push("Uma das fotos é pequena pra esse tamanho e pode sair borrada. Se tiver uma versão maior, melhor.");
      const b = art.boxes.get(l.id);
      if (l.type === "image" || !b || b.w > W * 0.9) continue;
      const c = Math.cos(b.rot);
      const s = Math.sin(b.rot);
      const ex = (Math.abs(c) * b.w + Math.abs(s) * b.h) / 2;
      const ey = (Math.abs(s) * b.w + Math.abs(c) * b.h) / 2;
      if (b.cx - ex < sx || b.cx + ex > W - sx || b.cy - ey < sy * 0.6 || b.cy + ey > H - sy * 0.6)
        out.push(`"${layerLabel(l)}" está encostando na borda e pode ser cortado na impressão.`);
    }
    if (!design.layers.some((l) => !l.hidden && (l.type !== "image" || l.src))) out.push("A arte está só com o fundo. Tá certo isso?");
    return [...new Set(out)];
  };

  const box = selected && !selected.hidden ? (art.boxes.get(selected.id) ?? null) : null;
  const kind = selected && { text: "Texto", image: "Foto", shape: "Figurinha" }[selected.type];
  const resize = (k: number) => selected && api.updateLayer(selected.id, withSize(selected, sizeOf(selected) * k), `size-${selected.id}`);

  return (
    <>
      <div className="modes" role="tablist" aria-label="Modo do editor">
        <button role="tab" aria-selected={mode === "simples"} onClick={() => changeMode("simples")}>
          Simples
          <small>modelos prontos, rapidinho</small>
        </button>
        <button role="tab" aria-selected={mode === "avancado"} onClick={() => changeMode("avancado")}>
          Avançado
          <small>controle total, camada por camada</small>
        </button>
      </div>

      <div className="studio__grid">
        <div className="studio__left" ref={dockRef} data-view={view}>
          {/* só no celular: alterna caneca 3D / arte e desfaz sem sair do lugar */}
          <div className="dock__bar">
            <div className="dock__view" role="tablist" aria-label="Ver">
              <button type="button" role="tab" aria-selected={view === "caneca"} onClick={() => setView("caneca")}>
                Caneca 3D
              </button>
              <button type="button" role="tab" aria-selected={view === "arte"} onClick={() => setView("arte")}>
                Arte
              </button>
            </div>
            <div className="tools">
              <button type="button" onClick={h.undo} disabled={!h.canUndo} aria-label="Desfazer">
                ↶
              </button>
              <button type="button" onClick={h.redo} disabled={!h.canRedo} aria-label="Refazer">
                ↷
              </button>
            </div>
          </div>
          <motion.div className="studio__stage" initial={{ rotate: -1.5 }} whileInView={{ rotate: 1 }} transition={{ type: "spring", stiffness: 60 }}>
            {near ? <StudioScene
              art={art.canvas}
              version={art.version}
              mug={mug}
              highlight={box}
              focusX={box ? Math.min(Math.max(box.cx / PREVIEW_PX.w, 0), 1) : null}
              onPick={(x, y) => select(pickLayer(design, art.boxes, x * PREVIEW_PX.w, y * PREVIEW_PX.h, 8)?.id ?? null)}
              onShot={onShot}
              onAngle={onAngle}
            /> : <div className="scene scene--loading" />}
            <span className="sticker sticker--tilt">ao vivo</span>
            {selected && !selected.hidden ? (
              <div className="editing">
                <span className="editing__what">
                  <small>Mudando · {kind}</small>
                  <b>{layerLabel(selected)}</b>
                </span>
                <button type="button" onClick={() => resize(1 / 1.1)} aria-label="Diminuir">
                  −
                </button>
                <button type="button" onClick={() => resize(1.1)} aria-label="Aumentar">
                  +
                </button>
                <button type="button" onClick={() => api.remove(selected.id)} aria-label="Apagar" title="Apagar">
                  🗑
                </button>
                <button type="button" className="editing__ok" onClick={() => select(null)}>
                  Pronto
                </button>
              </div>
            ) : (
              <span className="stage__note">{mug.type === "magica" ? "Com café quente a estampa aparece" : "Toque num item da caneca pra mudar"}</span>
            )}
          </motion.div>

          <div className="printbox">
            <div className="printbox__bar">
              <b>Arte de impressão</b>
              <div className="tools">
                <button type="button" onClick={h.undo} disabled={!h.canUndo} title="Desfazer (Ctrl+Z)" aria-label="Desfazer">
                  ↶
                </button>
                <button type="button" onClick={h.redo} disabled={!h.canRedo} title="Refazer (Ctrl+Y)" aria-label="Refazer">
                  ↷
                </button>
                <button type="button" aria-pressed={guides} onClick={() => setGuides((g) => !g)} title="Mostrar margem de segurança">
                  Guias
                </button>
                <button type="button" aria-pressed={design.repeat} onClick={() => h.set((d) => ({ ...d, repeat: !d.repeat }))} title="Repetir o desenho dos dois lados da caneca">
                  2 lados
                </button>
                <button type="button" onClick={() => setZoom((z) => (z >= 2 ? 1 : z + 0.5))} title="Ampliar a arte">
                  {zoom * 100}%
                </button>
              </div>
            </div>
            <PrintCanvas
              design={drawn}
              boxes={art.boxes}
              selectedId={selectedId}
              onSelect={select}
              onLayer={(id, patch, key) => api.updateLayer(id, patch, key)}
              onRender={(canvas, boxes) => setArt((a) => ({ canvas, boxes, of: drawn, version: a.version + 1 }))}
              onEditText={editText}
              onKey={onKey}
              guides={guides}
              zoom={zoom}
            />
            <p className="printbox__hint">
              Arraste pra mover · bolinha de cima gira · cantos aumentam · 2 cliques edita o texto. Deixe o importante dentro da linha tracejada.
            </p>
            {uploadError && <p className="warn">Não consegui abrir essa imagem. Tenta outra (JPG ou PNG).</p>}
          </div>

          <nav className="mtabs" role="tablist" aria-label="O que mudar">
            {tabs.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => goTab(t.id)}>
                {t.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="studio__right" ref={controlsRef}>
          {mode === "simples" ? (
            <SimplePanel api={api} tab={tab} onAdvanced={() => changeMode("avancado")} />
          ) : (
            <AdvancedPanel api={api} tab={tab} />
          )}

          {next && (
            <button type="button" className="mnext" onClick={() => goTab(next.id)}>
              Próximo: <b>{next.label}</b> →
            </button>
          )}

          <section className="orderbox" data-off={tab !== "pedido" || undefined}>
            <h3 className="stepbox__title">
              <span>✓</span>
              Sua caneca
            </h3>
            <div className="mugtypes">
              {MUG_TYPES.map((t) => (
                <button key={t.id} type="button" aria-pressed={mug.type === t.id} onClick={() => setMug((m) => ({ ...m, type: t.id }))}>
                  <b>{t.label}</b>
                  <small>{t.hint}</small>
                </button>
              ))}
            </div>
            {mug.type === "colorida" && (
              <div className="swatches">
                {MUG_COLORS.map((c) => (
                  <button
                    key={c.c}
                    type="button"
                    className="swatch"
                    title={c.name}
                    aria-label={c.name}
                    aria-pressed={mug.color === c.c}
                    style={{ background: c.c }}
                    onClick={() => setMug((m) => ({ ...m, color: c.c }))}
                  />
                ))}
              </div>
            )}
            <div className="orderbox__row">
              <label className="field">
                <span className="field__label">Seu nome</span>
                <input className="input input--sm" value={order.name} maxLength={60} onChange={(e) => setOrder((o) => ({ ...o, name: e.target.value }))} placeholder="Como te chamamos?" />
              </label>
              <div className="field">
                <span className="field__label">Quantidade</span>
                <div className="qty">
                  <button type="button" onClick={() => setOrder((o) => ({ ...o, qty: Math.max(1, o.qty - 1) }))} aria-label="Menos">
                    −
                  </button>
                  <output>{order.qty}</output>
                  <button type="button" onClick={() => setOrder((o) => ({ ...o, qty: Math.min(999, o.qty + 1) }))} aria-label="Mais">
                    +
                  </button>
                </div>
              </div>
            </div>
            <label className="field">
              <span className="field__label">Observação (opcional)</span>
              <textarea
                className="input input--sm input--area"
                rows={2}
                maxLength={400}
                value={order.notes}
                onChange={(e) => setOrder((o) => ({ ...o, notes: e.target.value }))}
                placeholder="Ex.: é presente, preciso até sexta"
              />
            </label>
            <button type="button" className="btn btn--pink btn--lg btn--block" onClick={() => setSending(newOrderId())}>
              Enviar no WhatsApp →
            </button>
            <p className="fineprint">
              A gente recebe a arte pronta em {PRINT_CM.w}×{PRINT_CM.h} cm e confirma tudo com você antes de imprimir.
            </p>
          </section>
        </div>
      </div>

      {sending && (
        <SendModal
          id={sending}
          code={orderCode(sending)}
          message={(link) => buildMessage(orderCode(sending), link)}
          warnings={warnings()}
          makeArt={makeArt}
          makeMockup={() => makeMockup(orderCode(sending))}
          onClose={() => setSending(null)}
        />
      )}
    </>
  );
}
