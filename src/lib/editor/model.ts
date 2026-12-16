import { COLORS } from "../site";

/* ---------- fontes que o cliente pode escolher ---------- */

export const FONTS = [
  { key: "fat", label: "Bolota", cssVar: "--font-fat" },
  { key: "display", label: "Bloco", cssVar: "--font-display" },
  { key: "fredoka", label: "Fofinha", cssVar: "--font-fredoka" },
  { key: "bebas", label: "Alta", cssVar: "--font-bebas" },
  { key: "body", label: "Moderna", cssVar: "--font-body" },
  { key: "playfair", label: "Elegante", cssVar: "--font-playfair" },
  { key: "pacifico", label: "Cursiva", cssVar: "--font-pacifico" },
  { key: "lobster", label: "Retrô", cssVar: "--font-lobster" },
  { key: "vibes", label: "Convite", cssVar: "--font-vibes" },
  { key: "caveat", label: "À mão", cssVar: "--font-caveat" },
  { key: "marker", label: "Marcador", cssVar: "--font-marker" },
  { key: "mono", label: "Máquina", cssVar: "--font-mono" },
] as const;
export type FontKey = (typeof FONTS)[number]["key"];

/* ---------- paleta ---------- */

export const PALETTE = [
  COLORS.pink,
  COLORS.cobalt,
  COLORS.cream,
  COLORS.ink,
  "#FFFFFF",
  "#FFC93C",
  "#FF7A2F",
  "#E5173F",
  "#2BD18B",
  "#36B5FF",
  "#8B5CF6",
  "#F8B4D0",
];

/* ---------- tipos ---------- */

type LayerBase = {
  id: string;
  /** posição do centro, 0..1 da largura / altura da arte */
  x: number;
  y: number;
  /** graus */
  rotation: number;
  opacity: number;
  hidden?: boolean;
  locked?: boolean;
  /** usado pelos modelos prontos pra levar textos/fotos de um modelo pro outro */
  slot?: string;
};

export type TextLayer = LayerBase & {
  type: "text";
  text: string;
  font: FontKey;
  /** altura da letra em fração da altura da arte */
  size: number;
  color: string;
  bold: boolean;
  italic: boolean;
  uppercase: boolean;
  align: "left" | "center" | "right";
  /** em "em" */
  letterSpacing: number;
  lineHeight: number;
  strokeColor: string;
  /** 0..0.3 do tamanho da letra */
  strokeWidth: number;
  shadowColor: string;
  /** 0..0.15 do tamanho da letra */
  shadow: number;
  /** -100 (sorriso) .. 100 (arco) */
  curve: number;
};

export type ImageShape = "original" | "arredondada" | "quadrado" | "circulo" | "coracao" | "estrela";
export type ImageFilter = "normal" | "pb" | "sepia" | "vivo" | "suave" | "frio";

export type ImageLayer = LayerBase & {
  type: "image";
  src: string | null;
  natW: number;
  natH: number;
  /** largura em fração da altura da arte */
  w: number;
  shape: ImageShape;
  /** força a proporção da caixa (altura/largura) nos formatos retos — usado em "foto na arte toda" */
  boxRatio?: number;
  /** enquadramento dentro do formato */
  zoom: number;
  panX: number;
  panY: number;
  flipX: boolean;
  filter: ImageFilter;
  /** fração da altura da arte */
  border: number;
  borderColor: string;
};

export type ShapeKind = "estrela" | "brilho" | "coracao" | "pata" | "circulo" | "raio";
export type ShapeLayer = LayerBase & {
  type: "shape";
  shape: ShapeKind;
  size: number;
  color: string;
  strokeColor: string;
  strokeWidth: number;
};

export type Layer = TextLayer | ImageLayer | ShapeLayer;

export type Pattern = "bolinhas" | "estrelas" | "coracoes" | "patas" | "listras" | "xadrez" | "ondas" | "confete";
export type Background = {
  kind: "cor" | "degrade" | "estampa";
  color: string;
  color2: string;
  angle: number;
  pattern: Pattern;
  patternColor: string;
  patternScale: number;
  patternOpacity: number;
};

export type MugType = "branca" | "colorida" | "magica";
export type MugConfig = { type: MugType; color: string };

export type Design = { background: Background; layers: Layer[] };

/* ---------- opções de UI ---------- */

export const PATTERNS: { id: Pattern; label: string }[] = [
  { id: "bolinhas", label: "• Bolinhas" },
  { id: "estrelas", label: "✦ Estrelas" },
  { id: "coracoes", label: "♥ Corações" },
  { id: "patas", label: "🐾 Patinhas" },
  { id: "listras", label: "≡ Listras" },
  { id: "xadrez", label: "▦ Xadrez" },
  { id: "ondas", label: "∿ Ondas" },
  { id: "confete", label: "✶ Confete" },
];

export const IMAGE_SHAPES: { id: ImageShape; label: string }[] = [
  { id: "original", label: "Original" },
  { id: "arredondada", label: "Cantinhos" },
  { id: "quadrado", label: "Quadrado" },
  { id: "circulo", label: "Círculo" },
  { id: "coracao", label: "Coração" },
  { id: "estrela", label: "Estrela" },
];

export const IMAGE_FILTERS: { id: ImageFilter; label: string }[] = [
  { id: "normal", label: "Normal" },
  { id: "vivo", label: "Viva" },
  { id: "suave", label: "Suave" },
  { id: "pb", label: "P&B" },
  { id: "sepia", label: "Sépia" },
  { id: "frio", label: "Fria" },
];

export const SHAPES: { id: ShapeKind; label: string; glyph: string }[] = [
  { id: "estrela", label: "Estrela", glyph: "★" },
  { id: "brilho", label: "Brilho", glyph: "✦" },
  { id: "coracao", label: "Coração", glyph: "♥" },
  { id: "pata", label: "Patinha", glyph: "🐾" },
  { id: "circulo", label: "Círculo", glyph: "●" },
  { id: "raio", label: "Raio", glyph: "⚡" },
];

export const EMOJIS = ["❤️", "💙", "⭐", "✨", "☕", "🎉", "🎂", "👑", "🌸", "🌈", "🦋", "🍀", "🐶", "🐱", "😂", "😍", "🥰", "😎", "🔥", "⚽", "🎮", "📚", "🎵", "🙏"];

export const MUG_TYPES: { id: MugType; label: string; hint: string }[] = [
  { id: "branca", label: "Branca", hint: "a clássica" },
  { id: "colorida", label: "Alça e interior coloridos", hint: "escolha a cor" },
  { id: "magica", label: "Mágica", hint: "preta, revela com calor" },
];

export const MUG_COLORS = [
  { name: "Rosa", c: COLORS.pink },
  { name: "Azul", c: COLORS.cobalt },
  { name: "Azul-claro", c: "#36B5FF" },
  { name: "Vermelha", c: "#E5173F" },
  { name: "Amarela", c: "#FFC93C" },
  { name: "Laranja", c: "#FF7A2F" },
  { name: "Verde", c: "#2BD18B" },
  { name: "Preta", c: "#16162E" },
];

/* ---------- fábrica de camadas ---------- */

let seq = 0;
export const uid = () => `l${Date.now().toString(36)}${(seq++).toString(36)}`;

export function newText(p: Partial<TextLayer> = {}): TextLayer {
  return {
    id: uid(),
    type: "text",
    x: 0.5,
    y: 0.5,
    rotation: 0,
    opacity: 1,
    text: "Seu texto",
    font: "fat",
    size: 0.22,
    color: COLORS.cobalt,
    bold: false,
    italic: false,
    uppercase: false,
    align: "center",
    letterSpacing: 0,
    lineHeight: 1.05,
    strokeColor: COLORS.cream,
    strokeWidth: 0,
    shadowColor: COLORS.pink,
    shadow: 0,
    curve: 0,
    ...p,
  };
}

export function newImage(p: Partial<ImageLayer> = {}): ImageLayer {
  return {
    id: uid(),
    type: "image",
    x: 0.5,
    y: 0.5,
    rotation: 0,
    opacity: 1,
    src: null,
    natW: 1000,
    natH: 1000,
    w: 0.7,
    shape: "arredondada",
    zoom: 1,
    panX: 0,
    panY: 0,
    flipX: false,
    filter: "normal",
    border: 0.018,
    borderColor: COLORS.ink,
    ...p,
  };
}

export function newShape(p: Partial<ShapeLayer> = {}): ShapeLayer {
  return {
    id: uid(),
    type: "shape",
    x: 0.5,
    y: 0.5,
    rotation: 0,
    opacity: 1,
    shape: "estrela",
    size: 0.2,
    color: COLORS.pink,
    strokeColor: COLORS.ink,
    strokeWidth: 0,
    ...p,
  };
}

export function bg(p: Partial<Background> = {}): Background {
  return {
    kind: "cor",
    color: COLORS.cream,
    color2: COLORS.pink,
    angle: 90,
    pattern: "estrelas",
    patternColor: COLORS.pink,
    patternScale: 1,
    patternOpacity: 1,
    ...p,
  };
}

export function layerLabel(l: Layer) {
  if (l.type === "text") return l.text.trim().split("\n")[0].slice(0, 22) || "Texto vazio";
  if (l.type === "image") return l.src ? "Foto" : "Espaço pra foto";
  return SHAPES.find((s) => s.id === l.shape)?.label ?? "Figura";
}

/** foto cobrindo os 20 × 7 cm inteiros */
export const FULL_BLEED = { x: 0.5, y: 0.5, rotation: 0, w: 20 / 7, boxRatio: 7 / 20, shape: "quadrado" as const };

/* ---------- modelos prontos ---------- */

export type Template = { id: string; name: string; make: () => Design };

const C = COLORS;

export const TEMPLATES: Template[] = [
  {
    id: "nome",
    name: "Nome gigante",
    make: () => ({
      background: bg({ kind: "estampa", color: C.cream, pattern: "bolinhas", patternColor: "#F8B4D0", patternOpacity: 0.55 }),
      layers: [
        newShape({ x: 0.17, y: 0.3, size: 0.28, shape: "brilho", color: "#FFC93C", strokeColor: C.cobalt, strokeWidth: 0.06 }),
        newShape({ x: 0.83, y: 0.7, size: 0.28, shape: "brilho", color: "#FFC93C", strokeColor: C.cobalt, strokeWidth: 0.06 }),
        newShape({ x: 0.2, y: 0.76, size: 0.17, shape: "coracao", color: C.pink, rotation: -14 }),
        newShape({ x: 0.8, y: 0.24, size: 0.17, shape: "coracao", color: C.pink, rotation: 14 }),
        newShape({ x: 0.08, y: 0.5, size: 0.2, shape: "estrela", color: C.cobalt, rotation: -10 }),
        newShape({ x: 0.92, y: 0.5, size: 0.2, shape: "estrela", color: C.cobalt, rotation: 10 }),
        newText({ slot: "t2", text: "a caneca da", font: "pacifico", size: 0.15, y: 0.15, color: C.cobalt, strokeColor: C.cream, strokeWidth: 0.16 }),
        newText({ slot: "t1", text: "ANA", font: "fat", size: 0.54, y: 0.53, color: C.pink, strokeColor: C.cobalt, strokeWidth: 0.09, shadowColor: C.cobalt, shadow: 0.05 }),
        newText({ slot: "t3", text: "NÃO PEGUE!", font: "display", size: 0.085, y: 0.9, color: C.cream, strokeColor: C.cobalt, strokeWidth: 0.3 }),
      ],
    }),
  },
  {
    id: "foto-nome",
    name: "Foto + nome",
    make: () => ({
      background: bg({ kind: "degrade", color: C.pink, color2: "#FF7A2F", angle: 30 }),
      layers: [
        newShape({ x: 0.375, y: 0.5, size: 0.8, shape: "circulo", color: "#FFC93C" }),
        newImage({ slot: "f1", x: 0.375, y: 0.5, w: 0.7, shape: "circulo", border: 0.03, borderColor: C.cream }),
        newShape({ x: 0.55, y: 0.16, size: 0.16, shape: "brilho", color: C.cream }),
        newShape({ x: 0.82, y: 0.22, size: 0.16, shape: "brilho", color: "#FFC93C" }),
        newShape({ x: 0.12, y: 0.24, size: 0.16, shape: "coracao", color: C.cream, rotation: -12 }),
        newShape({ x: 0.12, y: 0.76, size: 0.12, shape: "brilho", color: C.cream }),
        newText({ slot: "t1", text: "Ana", font: "pacifico", size: 0.3, x: 0.625, y: 0.47, color: C.cream, shadowColor: C.cobalt, shadow: 0.05 }),
        newText({ slot: "t2", text: "2026", font: "display", size: 0.1, x: 0.625, y: 0.8, color: C.cream, strokeColor: C.cobalt, strokeWidth: 0.3 }),
      ],
    }),
  },
  {
    id: "frase",
    name: "Frase",
    make: () => ({
      background: bg({ kind: "estampa", color: C.cobalt, pattern: "ondas", patternColor: "#1A4BC0" }),
      layers: [
        newText({ slot: "t1", text: "BOM DIA\nSÓ DEPOIS\nDO CAFÉ", font: "fat", size: 0.25, y: 0.5, color: "#FFC93C", lineHeight: 1.12, strokeColor: C.ink, strokeWidth: 0.08, shadowColor: C.pink, shadow: 0.06 }),
        newText({ slot: "t2", text: "☕", font: "body", size: 0.36, x: 0.18, y: 0.52, rotation: -12 }),
        newShape({ x: 0.82, y: 0.5, size: 0.46, shape: "raio", color: C.pink, strokeColor: C.cream, strokeWidth: 0.05, rotation: 10 }),
        newShape({ x: 0.08, y: 0.24, size: 0.14, shape: "brilho", color: C.cream }),
        newShape({ x: 0.92, y: 0.76, size: 0.14, shape: "brilho", color: C.cream }),
      ],
    }),
  },
  {
    id: "foto-inteira",
    name: "Foto inteira",
    make: () => ({
      background: bg({ kind: "degrade", color: "#F8B4D0", color2: C.cream, angle: 0 }),
      layers: [
        newImage({ slot: "f1", ...FULL_BLEED, border: 0 }),
        newText({ slot: "t1", text: "Família", font: "pacifico", size: 0.24, y: 0.78, color: "#FFFFFF", strokeColor: C.ink, strokeWidth: 0.05, shadowColor: C.ink, shadow: 0.04 }),
      ],
    }),
  },
  {
    id: "pet",
    name: "Pet",
    make: () => ({
      background: bg({ kind: "estampa", color: "#FFC93C", pattern: "patas", patternColor: "#FFDB7D" }),
      layers: [
        newShape({ x: 0.5, y: 0.5, size: 0.98, shape: "coracao", color: C.pink }),
        newImage({ slot: "f1", x: 0.5, y: 0.5, w: 0.82, shape: "coracao", border: 0.03, borderColor: C.cream }),
        newText({ slot: "t1", text: "Thor", font: "fat", size: 0.3, x: 0.2, y: 0.46, color: C.cream, rotation: -8, strokeColor: C.cobalt, strokeWidth: 0.1, shadowColor: C.cobalt, shadow: 0.05 }),
        newText({ slot: "t2", text: "o dono\nda casa", font: "pacifico", size: 0.15, x: 0.79, y: 0.46, color: C.cobalt, rotation: 6, lineHeight: 1.2, strokeColor: "#FFC93C", strokeWidth: 0.16 }),
        newShape({ x: 0.2, y: 0.82, size: 0.16, shape: "pata", color: C.cobalt, rotation: -14 }),
        newShape({ x: 0.79, y: 0.82, size: 0.16, shape: "pata", color: C.cobalt, rotation: 14 }),
      ],
    }),
  },
  {
    id: "casal",
    name: "Casal",
    make: () => ({
      background: bg({ kind: "estampa", color: "#FFE3EC", pattern: "coracoes", patternColor: "#FFC9DB" }),
      layers: [
        newShape({ x: 0.385, y: 0.41, size: 0.74, shape: "circulo", color: "#FFC93C" }),
        newShape({ x: 0.615, y: 0.41, size: 0.74, shape: "circulo", color: C.pink }),
        newImage({ slot: "f1", x: 0.385, y: 0.41, w: 0.64, shape: "circulo", border: 0.022, borderColor: C.cream }),
        newImage({ slot: "f2", x: 0.615, y: 0.41, w: 0.64, shape: "circulo", border: 0.022, borderColor: C.cream }),
        newShape({ x: 0.5, y: 0.41, size: 0.3, shape: "coracao", color: C.pink, strokeColor: C.cream, strokeWidth: 0.09 }),
        newText({ slot: "t1", text: "Ana + Léo", font: "pacifico", size: 0.15, y: 0.9, color: C.cobalt }),
        newShape({ x: 0.12, y: 0.42, size: 0.28, shape: "coracao", color: C.pink, rotation: -14 }),
        newShape({ x: 0.88, y: 0.42, size: 0.28, shape: "coracao", color: C.cobalt, rotation: 14 }),
      ],
    }),
  },
  {
    id: "arco",
    name: "Texto em arco",
    make: () => ({
      background: bg({ kind: "estampa", color: C.cobalt, pattern: "bolinhas", patternColor: "#1A4BC0" }),
      layers: [
        newText({ slot: "t1", text: "MELHOR PAI", font: "fat", size: 0.24, y: 0.32, color: "#FFC93C", curve: 55, strokeColor: C.ink, strokeWidth: 0.09, shadowColor: C.pink, shadow: 0.05 }),
        newShape({ x: 0.5, y: 0.59, size: 0.36, shape: "estrela", color: C.pink, strokeColor: C.cream, strokeWidth: 0.07 }),
        newText({ slot: "t2", text: "DO MUNDO", font: "display", size: 0.12, y: 0.88, color: C.cream, letterSpacing: 0.06 }),
        newShape({ x: 0.17, y: 0.5, size: 0.28, shape: "estrela", color: "#FFC93C", rotation: -12 }),
        newShape({ x: 0.83, y: 0.5, size: 0.28, shape: "estrela", color: "#FFC93C", rotation: 12 }),
        newShape({ x: 0.08, y: 0.22, size: 0.14, shape: "brilho", color: C.cream }),
        newShape({ x: 0.92, y: 0.78, size: 0.14, shape: "brilho", color: C.cream }),
      ],
    }),
  },
  {
    id: "branco",
    name: "Em branco",
    make: () => ({ background: bg({ kind: "cor", color: "#FFFFFF" }), layers: [] }),
  },
];

/** letras da linha mais comprida */
export const longestLine = (t: string) => Math.max(...t.split("\n").map((l) => l.trim().length));

/** textos de exemplo dos modelos: não são "o que a pessoa escreveu" */
const SAMPLES = new Set(TEMPLATES.flatMap((t) => t.make().layers.map((l) => (l.type === "text" ? l.text : ""))));

/** texto maior que o do modelo encolhe pra não passar por cima do resto */
function fitText(l: TextLayer, text: string): TextLayer {
  const k = Math.min(1, longestLine(l.text) / (longestLine(text) || 1), l.text.split("\n").length / text.split("\n").length);
  return { ...l, text, size: l.size * k };
}

/** troca de modelo levando junto o que a pessoa já escreveu e as fotos que já subiu */
export function applyTemplate(t: Template, current: Design): Design {
  const next = t.make();
  const bySlot = new Map(current.layers.filter((l) => l.slot).map((l) => [l.slot!, l]));
  const photos = current.layers.filter((l): l is ImageLayer => l.type === "image" && !!l.src);
  let photoIdx = 0;
  next.layers = next.layers.map((l) => {
    const old = l.slot ? bySlot.get(l.slot) : undefined;
    if (l.type === "text" && old?.type === "text" && !SAMPLES.has(old.text)) return fitText(l, old.text);
    if (l.type === "image") {
      const src = old?.type === "image" && old.src ? old : photos[photoIdx];
      if (src) {
        photoIdx++;
        return { ...l, src: src.src, natW: src.natW, natH: src.natH };
      }
    }
    return l;
  });
  return next;
}
