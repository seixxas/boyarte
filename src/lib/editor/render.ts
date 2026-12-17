import { heart, paw, rng, star } from "../designs";
import { FONTS, MIRROR, repeats, type Background, type Design, type FontKey, type ImageLayer, type Layer, type ShapeLayer, type TextLayer } from "./model";

/** caixa de cada camada em px do canvas (centro, tamanho, rotação em rad) */
export type Box = { cx: number; cy: number; w: number; h: number; rot: number };
export type Boxes = Map<string, Box>;

/* ---------- fontes ---------- */

const familyCache = new Map<FontKey, string>();
export function fontFamily(key: FontKey) {
  let f = familyCache.get(key);
  if (!f) {
    const def = FONTS.find((x) => x.key === key)!;
    f = getComputedStyle(document.documentElement).getPropertyValue(def.cssVar).trim() || "sans-serif";
    familyCache.set(key, f);
  }
  return f;
}

function fontString(l: TextLayer, px: number) {
  return `${l.italic ? "italic " : ""}${l.bold ? "700 " : "400 "}${px}px ${fontFamily(l.font)}`;
}

/** cada fonte é pedida uma vez só: se o aparelho não consegue carregar, a arte segue com a fonte reserva */
const asked = new Map<string, Promise<unknown>>();
const loadFont = (f: string) => {
  let p = asked.get(f);
  if (!p) {
    p = Promise.race([document.fonts.load(f).catch(() => null), new Promise((r) => setTimeout(r, 8000))]);
    asked.set(f, p);
  }
  return p;
};

/** carrega as fontes usadas; resolve `true` se alguma acabou de chegar (precisa redesenhar) */
export async function ensureFonts(layers: Layer[]) {
  if (!document.fonts) return false;
  const wanted = new Set<string>();
  for (const l of layers) if (l.type === "text") wanted.add(fontString(l, 64));
  const missing = [...wanted].filter((f) => !document.fonts.check(f));
  if (!missing.length) return false;
  await Promise.all(missing.map(loadFont));
  // só vale redesenhar se alguma chegou mesmo; senão vira um laço sem fim que trava o editor
  return missing.some((f) => document.fonts.check(f));
}

/* ---------- imagens ---------- */

const images = new Map<string, HTMLImageElement>();
const waiting = new Map<string, Set<() => void>>();

export function getImage(src: string, onLoad?: () => void) {
  let img = images.get(src);
  if (!img) {
    img = new Image();
    img.decoding = "async";
    images.set(src, img);
    img.onload = () => {
      waiting.get(src)?.forEach((cb) => cb());
      waiting.delete(src);
    };
    img.src = src;
  }
  if (!img.complete && onLoad) {
    if (!waiting.has(src)) waiting.set(src, new Set());
    waiting.get(src)!.add(onLoad);
  }
  return img.complete && img.naturalWidth ? img : null;
}

/** lado maior da cópia reduzida que o editor usa (a foto original só entra no arquivo de impressão) */
const PREVIEW_SIDE = 1400;
const previews = new Map<string, HTMLCanvasElement>();

function makePreview(src: string, img: HTMLImageElement) {
  const k = PREVIEW_SIDE / Math.max(img.naturalWidth, img.naturalHeight);
  if (k >= 1) return null;
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * k);
  c.height = Math.round(img.naturalHeight * k);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, c.width, c.height);
  previews.set(src, c);
  images.delete(src); // solta a original da memória
  return c;
}

function getPreview(src: string, onLoad?: () => void) {
  const ready = previews.get(src);
  if (ready) return ready;
  const img = getImage(src, onLoad);
  return img && (makePreview(src, img) ?? img);
}

/** depois de gerar o arquivo de impressão, solta as fotos originais da memória */
export function releaseOriginals() {
  for (const src of previews.keys()) images.delete(src);
}

export function loadImageFile(file: File) {
  return new Promise<{ src: string; natW: number; natH: number }>((res, rej) => {
    const src = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (!makePreview(src, img)) images.set(src, img);
      res({ src, natW: img.naturalWidth, natH: img.naturalHeight });
    };
    img.onerror = () => rej(new Error("imagem inválida"));
    img.src = src;
  });
}

/* ---------- fundo ---------- */

function drawBackground(ctx: CanvasRenderingContext2D, W: number, H: number, b: Background) {
  if (b.kind === "degrade") {
    const a = (b.angle * Math.PI) / 180;
    const dx = Math.cos(a) * W * 0.5;
    const dy = Math.sin(a) * H * 0.5;
    const g = ctx.createLinearGradient(W / 2 - dx, H / 2 - dy, W / 2 + dx, H / 2 + dy);
    g.addColorStop(0, b.color);
    g.addColorStop(1, b.color2);
    ctx.fillStyle = g;
  } else ctx.fillStyle = b.color;
  ctx.fillRect(0, 0, W, H);
  if (b.kind !== "estampa") return;

  ctx.save();
  ctx.globalAlpha = b.patternOpacity;
  ctx.fillStyle = b.patternColor;
  ctx.strokeStyle = b.patternColor;
  const u = H * b.patternScale;
  const r = rng(11);

  const grid = (cell: number, fn: (x: number, y: number, s: number, a: number, i: number) => void) => {
    let i = 0;
    for (let y = -cell / 2; y < H + cell; y += cell)
      for (let x = -cell / 2; x < W + cell; x += cell) {
        const jx = (r() - 0.5) * cell * 0.5;
        const jy = (r() - 0.5) * cell * 0.5;
        fn(x + jx, y + jy, 0.7 + r() * 0.6, r() * Math.PI * 2, i++);
      }
  };

  switch (b.pattern) {
    case "bolinhas": {
      const s = u * 0.16;
      let row = 0;
      for (let y = s / 2; y < H + s; y += s, row++)
        for (let x = (row % 2) * (s / 2); x < W + s; x += s) {
          ctx.beginPath();
          ctx.arc(x, y, s * 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
      break;
    }
    case "estrelas":
      grid(u * 0.34, (x, y, s) => star(ctx, x, y, u * 0.06 * s));
      break;
    case "coracoes":
      grid(u * 0.34, (x, y, s) => heart(ctx, x, y, u * 0.065 * s));
      break;
    case "patas":
      grid(u * 0.36, (x, y, s, a) => paw(ctx, x, y, u * 0.07 * s, a));
      break;
    case "listras": {
      const p = u * 0.2;
      for (let y = 0; y < H; y += p) ctx.fillRect(0, y, W, p / 2);
      break;
    }
    case "xadrez": {
      const s = u * 0.14;
      for (let y = 0, row = 0; y < H; y += s, row++) for (let x = (row % 2) * s; x < W; x += s * 2) ctx.fillRect(x, y, s, s);
      break;
    }
    case "ondas": {
      const p = u * 0.18;
      ctx.lineWidth = u * 0.025;
      ctx.lineCap = "round";
      for (let y = p / 2; y < H + p; y += p) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 6) ctx.lineTo(x, y + Math.sin((x / (u * 0.25)) * Math.PI) * u * 0.035);
        ctx.stroke();
      }
      break;
    }
    case "confete":
      grid(u * 0.2, (x, y, s, a, i) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = i % 3 === 0 ? b.color2 : b.patternColor;
        ctx.fillRect(-u * 0.035 * s, -u * 0.012, u * 0.07 * s, u * 0.024);
        ctx.restore();
      });
      break;
  }
  ctx.restore();
}

/* ---------- texto ---------- */

function drawText(ctx: CanvasRenderingContext2D, W: number, H: number, l: TextLayer): Box {
  const size = l.size * H;
  const content = l.uppercase ? l.text.toUpperCase() : l.text;
  const lines = (content || " ").split("\n");
  const spacing = l.letterSpacing * size;
  ctx.font = fontString(l, size);
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  const cx = l.x * W;
  const cy = l.y * H;
  const rot = (l.rotation * Math.PI) / 180;
  const stroke = l.strokeWidth * size;
  const sh = l.shadow * size;

  // largura de cada letra (pra espaçamento e arco)
  const charW = (s: string) => [...s].map((ch) => ctx.measureText(ch).width + spacing);
  const lineW = (s: string) => charW(s).reduce((a, b) => a + b, 0) - (s.length ? spacing : 0);

  const depth = (l.depth ?? 0) * size;
  const paint = (fn: (dx: number, dy: number, mode: "shadow" | "stroke" | "fill") => void) => {
    const step = Math.max(size * 0.03, 1);
    if (l.halo) {
      ctx.strokeStyle = l.halo;
      ctx.lineWidth = stroke * 4.6;
      for (let d = depth; d >= 0; d -= step) fn(0, d, "stroke");
    }
    if (depth > 0) {
      ctx.strokeStyle = l.strokeColor;
      ctx.lineWidth = stroke * 2;
      for (let d = depth; d > 0; d -= step) fn(0, d, "stroke");
    }
    if (sh > 0) {
      ctx.fillStyle = l.shadowColor;
      ctx.strokeStyle = l.shadowColor;
      ctx.lineWidth = stroke * 2;
      fn(sh, sh, "shadow");
    }
    if (stroke > 0) {
      ctx.strokeStyle = l.strokeColor;
      ctx.lineWidth = stroke * 2;
      fn(0, 0, "stroke");
    }
    ctx.fillStyle = l.color;
    fn(0, 0, "fill");
  };

  const glyph = (ch: string, x: number, y: number, mode: "shadow" | "stroke" | "fill") => {
    if (mode === "stroke" || (mode === "shadow" && stroke > 0)) ctx.strokeText(ch, x, y);
    if (mode !== "stroke") ctx.fillText(ch, x, y);
  };

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = l.opacity;
  ctx.textAlign = "left";

  let box: Box;
  if (l.curve !== 0 && lines.length === 1) {
    const ws = charW(lines[0]);
    const total = ws.reduce((a, b) => a + b, 0) - spacing;
    const span = (Math.abs(l.curve) / 100) * Math.PI * 1.15;
    const R = Math.max(total / span, size);
    const up = l.curve > 0 ? 1 : -1; // 1 = arco (∩), -1 = sorriso (∪)
    const sag = R * (1 - Math.cos(Math.min(span, Math.PI * 2) / 2));
    const oy = (-up * sag) / 2; // centraliza o arco na caixa
    paint((dx, dy, mode) => {
      let acc = -total / 2;
      [...lines[0]].forEach((ch, i) => {
        const mid = acc + (ws[i] - spacing) / 2;
        const a = mid / R;
        ctx.save();
        ctx.translate(dx + Math.sin(a) * R, dy + oy + up * (R - Math.cos(a) * R));
        ctx.rotate(up * a);
        ctx.textAlign = "center";
        glyph(ch, 0, 0, mode);
        ctx.restore();
        acc += ws[i];
      });
    });
    const bw = span >= Math.PI ? 2 * R + size : 2 * R * Math.sin(span / 2) + size;
    box = { cx, cy, w: bw + stroke * 2, h: sag + size * 1.1 + stroke * 2, rot };
  } else {
    const lh = size * l.lineHeight;
    const widths = lines.map(lineW);
    const maxW = Math.max(...widths, size * 0.3);
    const top = (-(lines.length - 1) * lh) / 2;
    const plateW = maxW + size * 1.5;
    const plateH = lh * (lines.length - 1) + size * 1.75;
    if (l.plate) {
      ctx.fillStyle = l.plate;
      ctx.beginPath();
      ctx.roundRect(-plateW / 2, -plateH / 2, plateW, plateH, size * 0.875);
      ctx.fill();
    }
    paint((dx, dy, mode) => {
      lines.forEach((line, i) => {
        const w = widths[i];
        let x = -w / 2;
        if (l.align === "left") x = -maxW / 2;
        if (l.align === "right") x = maxW / 2 - w;
        const y = top + i * lh;
        if (!spacing) glyph(line, x + dx, y + dy, mode);
        else {
          let acc = x;
          for (const ch of line) {
            glyph(ch, acc + dx, y + dy, mode);
            acc += ctx.measureText(ch).width + spacing;
          }
        }
      });
    });
    box = l.plate
      ? { cx, cy, w: plateW, h: plateH, rot }
      : { cx, cy, w: maxW + stroke * 2 + size * 0.1, h: lh * (lines.length - 1) + size * 1.15 + stroke * 2, rot };
  }
  ctx.restore();
  return box;
}

/* ---------- formas ---------- */

function shapePath(ctx: CanvasRenderingContext2D, kind: string, w: number, h: number) {
  ctx.beginPath();
  if (kind === "circulo") ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  else if (kind === "coracao") {
    const s = w / 2;
    ctx.moveTo(0, h * 0.42);
    ctx.bezierCurveTo(-s * 1.25, -h * 0.05, -s * 0.75, -h * 0.62, 0, -h * 0.25);
    ctx.bezierCurveTo(s * 0.75, -h * 0.62, s * 1.25, -h * 0.05, 0, h * 0.42);
  } else if (kind === "estrela" || kind === "brilho") {
    const n = kind === "estrela" ? 5 : 4;
    const inner = kind === "estrela" ? 0.45 : 0.3;
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 === 0 ? 1 : inner;
      const a = (Math.PI / n) * i - Math.PI / 2;
      ctx.lineTo((Math.cos(a) * r * w) / 2, (Math.sin(a) * r * h) / 2);
    }
  } else if (kind === "explosao") {
    for (let i = 0; i < 40; i++) {
      const r = i % 2 ? 0.43 : 0.5;
      const a = (Math.PI / 20) * i - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r * w, Math.sin(a) * r * h);
    }
  } else if (kind === "raio") {
    const pts = [[0.1, -0.5], [-0.32, 0.06], [-0.02, 0.06], [-0.12, 0.5], [0.32, -0.08], [0.02, -0.08]];
    pts.forEach(([x, y]) => ctx.lineTo(x * w, y * h));
  }
  ctx.closePath();
}

function drawShape(ctx: CanvasRenderingContext2D, W: number, H: number, l: ShapeLayer): Box {
  const s = l.size * H;
  const sh = s * (l.ratio ?? 1);
  const cx = l.x * W;
  const cy = l.y * H;
  const rot = (l.rotation * Math.PI) / 180;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = l.opacity;
  ctx.fillStyle = l.color;
  ctx.strokeStyle = l.strokeColor;
  ctx.lineJoin = "round";
  const sw = l.strokeWidth * s;
  if (l.shape === "pata") {
    if (sw > 0) {
      ctx.save();
      ctx.fillStyle = l.strokeColor;
      ctx.scale(1 + (sw * 2) / s, 1 + (sw * 2) / s);
      paw(ctx, 0, 0, s * 0.5, 0);
      ctx.restore();
    }
    paw(ctx, 0, 0, s * 0.5, 0);
  } else {
    shapePath(ctx, l.shape, s, sh);
    if (sw > 0) {
      ctx.lineWidth = sw * 2;
      ctx.stroke();
    }
    ctx.fill();
  }
  ctx.restore();
  return { cx, cy, w: s + sw * 2, h: sh + sw * 2, rot };
}

/* ---------- foto ---------- */

const FILTERS: Record<ImageLayer["filter"], string> = {
  normal: "none",
  pb: "grayscale(1) contrast(1.08)",
  sepia: "sepia(0.85) contrast(1.05)",
  vivo: "saturate(1.45) contrast(1.08)",
  suave: "saturate(0.8) brightness(1.08) contrast(0.92)",
  frio: "saturate(1.1) hue-rotate(-12deg) brightness(1.03)",
};

export function imageBox(l: ImageLayer, H: number) {
  const w = l.w * H;
  const square = l.shape === "circulo" || l.shape === "coracao" || l.shape === "estrela";
  const ratio = square ? 1 : (l.boxRatio ?? l.natH / l.natW);
  return { w, h: w * ratio };
}

function clipFor(ctx: CanvasRenderingContext2D, l: ImageLayer, w: number, h: number) {
  if (l.shape === "circulo" || l.shape === "coracao" || l.shape === "estrela") shapePath(ctx, l.shape, w, h);
  else {
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, l.shape === "arredondada" ? Math.min(w, h) * 0.12 : 0);
  }
}

function drawImage(ctx: CanvasRenderingContext2D, W: number, H: number, l: ImageLayer, preview: boolean, onAsset?: () => void): Box {
  const { w, h } = imageBox(l, H);
  const cx = l.x * W;
  const cy = l.y * H;
  const rot = (l.rotation * Math.PI) / 180;
  const img = l.src ? (preview ? getPreview(l.src, onAsset) : getImage(l.src, onAsset)) : null;
  const iw = img ? (img instanceof HTMLImageElement ? img.naturalWidth : img.width) : 0;
  const ih = img ? (img instanceof HTMLImageElement ? img.naturalHeight : img.height) : 0;
  const bw = l.border * H;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = l.opacity;

  if (img) {
    ctx.save();
    clipFor(ctx, l, w, h);
    ctx.clip();
    const scale = Math.max(w / iw, h / ih) * l.zoom;
    const dw = iw * scale;
    const dh = ih * scale;
    const ox = (l.panX * (dw - w)) / 2;
    const oy = (l.panY * (dh - h)) / 2;
    if (l.flipX) ctx.scale(-1, 1);
    ctx.filter = FILTERS[l.filter];
    ctx.drawImage(img, -dw / 2 - ox, -dh / 2 - oy, dw, dh);
    ctx.filter = "none";
    ctx.restore();
  } else if (preview && !l.src) {
    clipFor(ctx, l, w, h);
    ctx.fillStyle = "rgba(0, 50, 168, 0.1)";
    ctx.fill();
    ctx.setLineDash([H * 0.025, H * 0.02]);
    ctx.lineWidth = H * 0.008;
    ctx.strokeStyle = "rgba(0, 50, 168, 0.55)";
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(0, 50, 168, 0.75)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${H * 0.06}px sans-serif`;
    ctx.fillText("📷 SUA FOTO", 0, 0);
  }

  if (bw > 0 && (img || !preview || l.src)) {
    clipFor(ctx, l, w, h);
    ctx.lineWidth = bw;
    ctx.lineJoin = "round";
    ctx.strokeStyle = l.borderColor;
    ctx.stroke();
  }
  ctx.restore();
  return { cx, cy, w: w + bw, h: h + bw, rot };
}

/* ---------- arte completa ---------- */

export function renderDesign(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  d: Design,
  opts: { preview: boolean; onAsset?: () => void },
): Boxes {
  const boxes: Boxes = new Map();
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx, W, H, d.background);
  for (const l of d.layers) {
    if (l.hidden) continue;
    if (!opts.preview && l.type === "image" && !l.src) continue;
    const draw = (l: Layer) =>
      l.type === "text" ? drawText(ctx, W, H, l) : l.type === "image" ? drawImage(ctx, W, H, l, opts.preview, opts.onAsset) : drawShape(ctx, W, H, l);
    if (repeats(d, l)) draw({ ...l, x: l.x - MIRROR });
    boxes.set(l.id, draw(l));
  }
  ctx.restore();
  return boxes;
}

/** ponto (px) dentro da caixa rotacionada? */
export function hitBox(b: Box, x: number, y: number, pad = 0) {
  const dx = x - b.cx;
  const dy = y - b.cy;
  const c = Math.cos(-b.rot);
  const s = Math.sin(-b.rot);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  return Math.abs(lx) <= b.w / 2 + pad && Math.abs(ly) <= b.h / 2 + pad;
}
