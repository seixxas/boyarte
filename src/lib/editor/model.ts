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
  /** volume pra baixo, na cor do contorno (fração do tamanho da letra) */
  depth?: number;
  /** segundo contorno, por fora */
  halo?: string;
  /** cor da plaquinha atrás do texto */
  plate?: string;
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

export type ShapeKind = "explosao" | "estrela" | "brilho" | "coracao" | "pata" | "circulo" | "raio";
export type ShapeLayer = LayerBase & {
  type: "shape";
  shape: ShapeKind;
  size: number;
  /** altura / largura (padrão 1) */
  ratio?: number;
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

/** `repeat`: cada item sai também do outro lado da caneca (MIRROR pra esquerda) */
export type Design = { background: Background; layers: Layer[]; repeat: boolean };

/** x do desenho que se vê segurando a caneca com a alça à direita */
export const SIDE = 0.78;
/** distância até o mesmo ponto do outro lado da caneca (alça à esquerda) */
export const MIRROR = SIDE * 2 - 1;
/** foto que já dá a volta toda não se repete */
export const repeats = (d: Design, l: Layer) => d.repeat && !(l.type === "image" && l.w > 1.7);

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
  { id: "explosao", label: "Explosão", glyph: "✹" },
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
    x: SIDE,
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
    x: SIDE,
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
    x: SIDE,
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
const YELLOW = "#FFC93C";

/** distância do centro do desenho (em alturas da arte) → x */
const at = (u: number) => SIDE + (u * 7) / 20;
/** meio da arte, do lado oposto à alça: enfeite que liga os dois desenhos */
const gap = (...l: Partial<ShapeLayer>[]) => l.map((p) => newShape({ x: 0.5, size: 0.2, ...p }));

/* o desenho principal cabe em ~1,1 altura em volta de SIDE: é o que se vê de frente, com a alça do lado */
export const TEMPLATES: Template[] = [
  {
    id: "nome",
    name: "Nome gigante",
    make: () => ({
      repeat: true,
      background: bg({ color: C.white }),
      layers: [
        ...gap(
          { y: 0.22, shape: "brilho", color: C.pink },
          { y: 0.5, shape: "coracao", color: C.cobalt, size: 0.17 },
          { y: 0.78, shape: "brilho", color: YELLOW },
        ),
        newShape({ y: 0.5, size: 1.14, ratio: 0.8, shape: "explosao", color: YELLOW }),
        newText({ slot: "t1", text: "ANA", font: "fat", size: 0.4, y: 0.49, color: C.pink, strokeColor: C.cobalt, strokeWidth: 0.065, depth: 0.09, halo: C.cream }),
        newText({ slot: "t2", text: "A CANECA DA", font: "display", size: 0.062, y: 0.2, color: C.cream, plate: C.cobalt, rotation: -2 }),
        newText({ slot: "t3", text: "NÃO PEGUE!", font: "display", size: 0.062, y: 0.81, color: C.cream, plate: C.pink, rotation: 2 }),
      ],
    }),
  },
  {
    id: "voce-eu",
    name: "Você + eu",
    make: () => ({
      repeat: true,
      background: bg({ color: C.white }),
      layers: [
        ...gap(
          { y: 0.2, shape: "coracao", color: "#F8B4D0", rotation: -14 },
          { y: 0.5, shape: "coracao", color: C.pink, size: 0.26 },
          { y: 0.8, shape: "coracao", color: C.cobalt, rotation: 14 },
        ),
        newShape({ y: 0.5, size: 1.12, shape: "coracao", color: C.pink, strokeColor: C.cobalt, strokeWidth: 0.014 }),
        newText({ slot: "t1", text: "VOCÊ", font: "fat", size: 0.2, y: 0.36, color: C.cream, strokeColor: C.cobalt, strokeWidth: 0.07, depth: 0.08 }),
        newText({ slot: "t2", text: "+ EU", font: "fat", size: 0.19, y: 0.58, color: YELLOW, strokeColor: C.cobalt, strokeWidth: 0.07, depth: 0.08 }),
        newText({ slot: "t3", text: "desde sempre", font: "pacifico", size: 0.075, y: 0.88, color: C.cream, plate: C.cobalt }),
      ],
    }),
  },
  {
    id: "foto-nome",
    name: "Foto + nome",
    make: () => ({
      repeat: true,
      background: bg({ kind: "degrade", color: C.pink, color2: "#FF7A2F", angle: 30 }),
      layers: [
        ...gap({ y: 0.2, shape: "coracao", color: C.cream }, { y: 0.5, shape: "brilho", color: YELLOW }, { y: 0.8, shape: "coracao", color: C.cream }),
        newShape({ y: 0.42, size: 0.86, ratio: 0.94, shape: "explosao", color: YELLOW }),
        newImage({ slot: "f1", y: 0.42, w: 0.62, shape: "circulo", border: 0.03, borderColor: C.cream }),
        newText({ slot: "t1", text: "Ana", font: "pacifico", size: 0.23, y: 0.78, color: C.cream, strokeColor: C.cobalt, strokeWidth: 0.08, depth: 0.06 }),
        newText({ slot: "t2", text: "MELHOR DO MUNDO", font: "display", size: 0.05, y: 0.945, color: C.cream }),
      ],
    }),
  },
  {
    id: "casal",
    name: "Casal",
    make: () => ({
      repeat: true,
      background: bg({ kind: "estampa", color: "#FFE3EC", pattern: "coracoes", patternColor: "#FFC9DB" }),
      layers: [
        ...gap({ y: 0.5, shape: "coracao", color: C.pink, size: 0.26 }),
        newShape({ x: at(-0.25), y: 0.4, size: 0.58, shape: "circulo", color: YELLOW }),
        newShape({ x: at(0.25), y: 0.4, size: 0.58, shape: "circulo", color: C.pink }),
        newImage({ slot: "f1", x: at(-0.25), y: 0.4, w: 0.5, shape: "circulo", border: 0.022, borderColor: C.cream }),
        newImage({ slot: "f2", x: at(0.25), y: 0.4, w: 0.5, shape: "circulo", border: 0.022, borderColor: C.cream }),
        newShape({ y: 0.58, size: 0.22, shape: "coracao", color: C.pink, strokeColor: C.cream, strokeWidth: 0.09 }),
        newText({ slot: "t1", text: "Ana + Léo", font: "pacifico", size: 0.14, y: 0.84, color: C.cream, plate: C.cobalt }),
      ],
    }),
  },
  {
    id: "pet",
    name: "Pet",
    make: () => ({
      repeat: true,
      background: bg({ kind: "estampa", color: YELLOW, pattern: "patas", patternColor: "#FFDB7D" }),
      layers: [
        ...gap({ y: 0.28, shape: "pata", color: C.cobalt, rotation: -14 }, { y: 0.72, shape: "pata", color: C.pink, rotation: 14 }),
        newShape({ y: 0.43, size: 0.94, shape: "coracao", color: C.pink }),
        newImage({ slot: "f1", y: 0.43, w: 0.78, shape: "coracao", border: 0.03, borderColor: C.cream }),
        newText({ slot: "t1", text: "Thor", font: "fat", size: 0.24, y: 0.76, color: C.cream, strokeColor: C.cobalt, strokeWidth: 0.09, depth: 0.08 }),
        newText({ slot: "t2", text: "O DONO DA CASA", font: "display", size: 0.05, y: 0.935, color: C.cream, plate: C.cobalt }),
      ],
    }),
  },
  {
    id: "surpresa",
    name: "Explosão",
    make: () => ({
      repeat: true,
      background: bg({ kind: "degrade", color: C.cobalt, color2: C.pink, angle: 0 }),
      layers: [
        ...gap({ y: 0.22, shape: "brilho", color: C.cream }, { y: 0.5, shape: "coracao", color: YELLOW }, { y: 0.78, shape: "brilho", color: C.white }),
        newShape({ y: 0.53, size: 1.14, ratio: 0.78, shape: "explosao", color: C.ink }),
        newShape({ y: 0.5, size: 1.12, ratio: 0.78, shape: "explosao", color: YELLOW }),
        newShape({ y: 0.5, size: 0.96, ratio: 0.78, shape: "explosao", color: C.cream }),
        newText({ slot: "t1", text: "SURPRESA!", font: "fat", size: 0.175, y: 0.51, color: C.pink, strokeColor: C.ink, strokeWidth: 0.09, depth: 0.12, rotation: -4 }),
        newText({ slot: "t2", text: "tcharam", font: "pacifico", size: 0.1, y: 0.32, color: C.cobalt }),
        newShape({ y: 0.7, size: 0.1, shape: "brilho", color: C.cobalt }),
      ],
    }),
  },
  {
    id: "frase",
    name: "Frase",
    make: () => ({
      repeat: true,
      background: bg({ kind: "estampa", color: C.cobalt, pattern: "ondas", patternColor: "#1A4BC0" }),
      layers: [
        newText({ text: "☕", font: "body", size: 0.26, x: 0.5, y: 0.5, rotation: -12 }),
        ...gap({ y: 0.16, shape: "brilho", color: C.cream, size: 0.14 }, { y: 0.84, shape: "brilho", color: C.cream, size: 0.14 }),
        newText({ slot: "t1", text: "BOM DIA\nSÓ DEPOIS\nDO CAFÉ", font: "fat", size: 0.21, y: 0.49, color: YELLOW, lineHeight: 1.28, strokeColor: C.ink, strokeWidth: 0.08, depth: 0.08 }),
      ],
    }),
  },
  {
    id: "arco",
    name: "Texto em arco",
    make: () => ({
      repeat: true,
      background: bg({ kind: "estampa", color: C.cobalt, pattern: "bolinhas", patternColor: "#1A4BC0" }),
      layers: [
        ...gap({ y: 0.25, shape: "estrela", color: YELLOW }, { y: 0.75, shape: "estrela", color: C.pink }),
        newText({ slot: "t1", text: "MELHOR PAI", font: "fat", size: 0.19, y: 0.3, color: YELLOW, curve: 62, strokeColor: C.ink, strokeWidth: 0.08, depth: 0.08 }),
        newShape({ y: 0.56, size: 0.4, shape: "estrela", color: C.pink, strokeColor: C.cream, strokeWidth: 0.07 }),
        newText({ slot: "t2", text: "DO MUNDO", font: "display", size: 0.085, y: 0.87, color: C.cobalt, plate: C.cream }),
      ],
    }),
  },
  {
    id: "foto-inteira",
    name: "Foto inteira",
    make: () => ({
      repeat: true,
      background: bg({ kind: "degrade", color: "#F8B4D0", color2: C.cream, angle: 0 }),
      layers: [
        newImage({ slot: "f1", ...FULL_BLEED, border: 0 }),
        newText({ slot: "t1", text: "Família", font: "pacifico", size: 0.24, y: 0.78, color: "#FFFFFF", strokeColor: C.ink, strokeWidth: 0.05, shadowColor: C.ink, shadow: 0.04 }),
      ],
    }),
  },
  {
    id: "branco",
    name: "Em branco",
    make: () => ({ repeat: true, background: bg({ kind: "cor", color: "#FFFFFF" }), layers: [] }),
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
  const next = { ...t.make(), repeat: current.repeat };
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
