"use client";

import { useState } from "react";
import {
  applyTemplate,
  EMOJIS,
  layerLabel,
  newImage,
  newShape,
  newText,
  PATTERNS,
  SHAPES,
  SIDE,
  type Background,
  type ImageLayer,
  type Layer,
  type TextLayer,
} from "@/lib/editor/model";
import type { EditorApi } from "./api";
import type { Tab } from "./Editor";
import { ColorRow, Section, Seg, Slider, Step } from "./controls";
import { ImageEditor, LayerEditor, TextEditor, UploadButton } from "./LayerEditors";
import TemplatePicker from "./TemplatePicker";

/* ---------- fundo ---------- */

export function BackgroundEditor({ api, quick }: { api: EditorApi; quick?: boolean }) {
  const b = api.design.background;
  const set = (p: Partial<Background>, key?: string) => api.updateBg(p, key);
  return (
    <div className="ed">
      <Seg
        value={b.kind}
        onChange={(kind) => set({ kind })}
        options={[
          { id: "cor", label: "Cor lisa" },
          { id: "degrade", label: "Degradê" },
          { id: "estampa", label: "Estampa" },
        ]}
      />
      <ColorRow label={b.kind === "degrade" ? "Cor 1" : "Cor do fundo"} value={b.color} onChange={(color) => set({ color }, "bg1")} />
      {b.kind === "degrade" && (
        <>
          <ColorRow label="Cor 2" value={b.color2} onChange={(color2) => set({ color2 }, "bg2")} />
          {!quick && <Slider label="Direção" value={b.angle} min={0} max={360} step={1} onChange={(angle) => set({ angle }, "ang")} format={(v) => `${v}°`} />}
        </>
      )}
      {b.kind === "estampa" && (
        <>
          <div className="pills">
            {PATTERNS.map((p) => (
              <button key={p.id} type="button" className="pill" aria-pressed={b.pattern === p.id} onClick={() => set({ pattern: p.id })}>
                {p.label}
              </button>
            ))}
          </div>
          <ColorRow label="Cor da estampa" value={b.patternColor} onChange={(patternColor) => set({ patternColor }, "pc")} />
          {b.pattern === "confete" && <ColorRow label="Cor 2 do confete" value={b.color2} onChange={(color2) => set({ color2 }, "bg2")} />}
          {!quick && (
            <>
              <Slider label="Tamanho da estampa" value={b.patternScale} min={0.4} max={2.5} onChange={(patternScale) => set({ patternScale }, "ps")} format={(v) => `${v.toFixed(1)}×`} />
              <Slider label="Força" value={b.patternOpacity} min={0.1} max={1} onChange={(patternOpacity) => set({ patternOpacity }, "po")} format={(v) => `${Math.round(v * 100)}%`} />
            </>
          )}
        </>
      )}
    </div>
  );
}

/* ---------- modo simples ---------- */

export function SimplePanel({ api, tab, onAdvanced }: { api: EditorApi; tab: Tab; onAdvanced: () => void }) {
  const [tpl, setTpl] = useState<string | null>("nome");
  const texts = api.design.layers.filter((l): l is TextLayer => l.type === "text");
  const photos = api.design.layers.filter((l): l is ImageLayer => l.type === "image");

  return (
    <div className="panel">
      <Step n={1} title="Escolha um modelo" off={tab !== "modelo"}>
        <TemplatePicker
          active={tpl}
          onPick={(t) => {
            setTpl(t.id);
            api.setDesign(applyTemplate(t, api.design));
            api.select(null);
          }}
        />
        <label className="both">
          <input type="checkbox" checked={api.design.repeat} onChange={(e) => api.setDesign({ ...api.design, repeat: e.target.checked })} />
          Mesmo desenho dos dois lados da caneca
        </label>
      </Step>

      <Step n={2} title="Escreva do seu jeito" off={tab !== "textos"}>
        {texts.length === 0 && <p className="muted">Esse modelo não tem texto. Quer colocar um?</p>}
        {texts.map((l, i) => (
          <div key={l.id} className="card-ed" data-active={api.selected?.id === l.id || undefined}>
            <div className="card-ed__head">
              <span>Texto {i + 1}</span>
              <button type="button" className="x" onClick={() => api.remove(l.id)} aria-label="Remover texto">
                ×
              </button>
            </div>
            <TextEditor l={l} api={api} compact />
            <button type="button" className="ed__tap" onClick={() => api.select(l.id)}>
              Mudar letra, cor e tamanho
            </button>
          </div>
        ))}
        <button type="button" className="addbtn" onClick={() => api.add(newText())}>
          + Adicionar texto
        </button>
      </Step>

      <Step n={3} title="Fotos" off={tab !== "fotos"}>
        {photos.map((l, i) => (
          <div key={l.id} className="card-ed" data-active={api.selected?.id === l.id || undefined}>
            <div className="card-ed__head">
              <span>Foto {i + 1}</span>
              <button type="button" className="x" onClick={() => api.remove(l.id)} aria-label="Remover foto">
                ×
              </button>
            </div>
            <ImageEditor l={l} api={api} compact />
          </div>
        ))}
        <UploadButton className="addbtn" label="+ Adicionar foto" onFile={(f) => api.upload(f)} />
      </Step>

      <Step n={4} title="Fundo" off={tab !== "fundo"}>
        <BackgroundEditor api={api} quick />
      </Step>

      <button type="button" className="gotoadv" onClick={onAdvanced} data-off={tab !== "modelo" || undefined}>
        Quer controlar tudo? <b>Abrir modo avançado →</b>
        <small>camadas, curvatura, contorno, sombra, filtros, figurinhas…</small>
      </button>
    </div>
  );
}

/* ---------- modo avançado ---------- */

function LayerRow({ l, api, index, total }: { l: Layer; api: EditorApi; index: number; total: number }) {
  const icon = l.type === "text" ? "T" : l.type === "image" ? "▣" : "✦";
  return (
    <li className="lrow" data-active={api.selected?.id === l.id || undefined} data-hidden={l.hidden || undefined}>
      <button type="button" className="lrow__main" onClick={() => api.select(l.id)}>
        <i>{icon}</i>
        <span style={l.type === "text" ? { color: l.color } : undefined}>{layerLabel(l)}</span>
      </button>
      <button type="button" title={l.hidden ? "Mostrar" : "Esconder"} onClick={() => api.updateLayer(l.id, { hidden: !l.hidden })}>
        {l.hidden ? "◌" : "◉"}
      </button>
      <button type="button" title={l.locked ? "Destravar" : "Travar no lugar"} onClick={() => api.updateLayer(l.id, { locked: !l.locked })}>
        {l.locked ? "🔒" : "🔓"}
      </button>
      <button type="button" title="Trazer pra frente" disabled={index === total - 1} onClick={() => api.reorder(l.id, "up")}>
        ↑
      </button>
      <button type="button" title="Mandar pra trás" disabled={index === 0} onClick={() => api.reorder(l.id, "down")}>
        ↓
      </button>
    </li>
  );
}

export function AdvancedPanel({ api, tab }: { api: EditorApi; tab: Tab }) {
  const [stickers, setStickers] = useState(false);
  const layers = api.design.layers;
  const sel = api.selected;

  return (
    <div className="panel">
      <div className="pane" data-off={tab !== "editar" || undefined}>
        <div className="addbar">
          <button type="button" onClick={() => api.add(newText())}>
            <b>T</b> Texto
          </button>
          <UploadButton className="addbar__up" label="▣ Foto" onFile={(f) => api.upload(f)} />
          <button type="button" onClick={() => api.add(newImage({ w: 0.7 }))} title="Espaço reservado pra foto">
            ⬚ Espaço
          </button>
          <button type="button" aria-pressed={stickers} onClick={() => setStickers((s) => !s)}>
            ✦ Figurinha
          </button>
        </div>
        {stickers && (
          <div className="stickers">
            {SHAPES.map((s) => (
              <button key={s.id} type="button" title={s.label} onClick={() => api.add(newShape({ shape: s.id }))}>
                {s.glyph}
              </button>
            ))}
            {EMOJIS.map((e) => (
              <button key={e} type="button" onClick={() => api.add(newText({ text: e, font: "body", size: 0.2, x: SIDE + (Math.random() - 0.5) * 0.2 }))}>
                {e}
              </button>
            ))}
          </div>
        )}

        <Section title={`Camadas (${layers.length})`}>
          {layers.length === 0 ? (
            <p className="muted">Nada aqui ainda. Comece adicionando um texto ou uma foto.</p>
          ) : (
            <ol className="layers">
              {[...layers].reverse().map((l) => {
                const i = layers.indexOf(l);
                return <LayerRow key={l.id} l={l} api={api} index={i} total={layers.length} />;
              })}
            </ol>
          )}
          <p className="muted">Em cima da lista = na frente na caneca.</p>
        </Section>

        {sel ? (
          <section className="inspector">
            <header>
              <span>{sel.type === "text" ? "Texto" : sel.type === "image" ? "Foto" : "Figurinha"}</span>
              <div>
                <button type="button" onClick={() => api.duplicate(sel.id)} title="Duplicar (Ctrl+D)">
                  ⧉ Duplicar
                </button>
                <button type="button" className="danger" onClick={() => api.remove(sel.id)} title="Apagar (Delete)">
                  🗑 Apagar
                </button>
              </div>
            </header>
            <LayerEditor l={sel} api={api} />
          </section>
        ) : (
          <p className="hintbox">Toque em algo na arte (ou na lista de camadas) pra editar.</p>
        )}
      </div>

      <div className="pane" data-off={tab !== "fundo" || undefined}>
        <Section title="Fundo" open={!sel || tab === "fundo"}>
          <BackgroundEditor api={api} />
        </Section>
      </div>
    </div>
  );
}
