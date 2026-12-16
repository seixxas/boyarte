import { MIRROR, repeats, type Background, type Design, type ImageLayer, type Layer } from "@/lib/editor/model";
import { hitBox, type Boxes } from "@/lib/editor/render";
import { PREVIEW_PX, PRINT_CM } from "@/lib/print";

export type EditorApi = {
  design: Design;
  selected: Layer | null;
  select: (id: string | null) => void;
  updateLayer: (id: string, patch: Partial<Layer>, key?: string) => void;
  updateBg: (patch: Partial<Background>, key?: string) => void;
  add: (l: Layer) => void;
  remove: (id: string) => void;
  duplicate: (id: string) => void;
  reorder: (id: string, to: "up" | "down" | "top" | "bottom") => void;
  setDesign: (d: Design) => void;
  /** sobe uma foto: com `id` troca a foto daquela camada, sem `id` cria uma nova */
  upload: (file: File, id?: string) => Promise<void>;
};

/** item de cima (ou a cópia dele do outro lado) que está no ponto (x, y) da arte, em px da prévia */
export function pickLayer(d: Design, boxes: Boxes, x: number, y: number, pad = 0) {
  return [...d.layers].reverse().find((l) => {
    const b = boxes.get(l.id);
    return !l.hidden && !l.locked && b && (hitBox(b, x, y, pad) || (repeats(d, l) && hitBox(b, x + MIRROR * PREVIEW_PX.w, y, pad)));
  });
}

/** tamanho de qualquer camada (a foto guarda em `w`, o resto em `size`) */
export const sizeOf = (l: Layer) => (l.type === "image" ? l.w : l.size);
export function withSize(l: Layer, v: number): Partial<Layer> {
  if (l.type === "image") return { w: Math.min(Math.max(v, 0.08), 6) };
  return { size: Math.min(Math.max(v, 0.03), 1.6) };
}

export function patchLayer(d: Design, id: string, patch: Partial<Layer>): Design {
  return { ...d, layers: d.layers.map((l) => (l.id === id ? ({ ...l, ...patch } as Layer) : l)) };
}

export function reorderLayer(d: Design, id: string, to: "up" | "down" | "top" | "bottom"): Design {
  const i = d.layers.findIndex((l) => l.id === id);
  if (i < 0) return d;
  const layers = [...d.layers];
  const [l] = layers.splice(i, 1);
  const j = to === "up" ? Math.min(i + 1, layers.length) : to === "down" ? Math.max(i - 1, 0) : to === "top" ? layers.length : 0;
  layers.splice(j, 0, l);
  return { ...d, layers };
}

/** largura impressa da foto, em cm (pra calcular a qualidade) */
export function printedWidthCm(l: ImageLayer) {
  const square = l.shape === "circulo" || l.shape === "coracao" || l.shape === "estrela";
  const boxW = l.w * PRINT_CM.h;
  const boxH = boxW * (square ? 1 : (l.boxRatio ?? l.natH / l.natW));
  // a foto é esticada pra cobrir a caixa (cover) e depois o zoom
  const cover = Math.max(boxW / l.natW, boxH / l.natH);
  return l.natW * cover * l.zoom;
}
