import type { Background, Design, ImageLayer, Layer } from "@/lib/editor/model";
import { PRINT_CM } from "@/lib/print";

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
