import { COLORS } from "./site";

export type Fonts = { display: string; fat: string; body: string; mono: string; script: string };

export type MugDesign = {
  id: string;
  name: string;
  tag: string;
  blurb: string;
  body: string;
  handle: string;
  inside: string;
  magic?: boolean;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, f: Fonts) => void;
};

/* A arte dá a volta inteira na caneca. De frente só se lê bem uns 700 px em volta do centro:
   o desenho principal tem que caber aí. x = 0 (e x = PRINT_W) é a parte de trás. */
export const PRINT_W = 2048;
export const PRINT_H = 640;

const YELLOW = "#FFC93C";
const ORANGE = "#FF7A2F";
const BLUSH = "#F8B4D0";

type Ctx = CanvasRenderingContext2D;

/* ---------- helpers ---------- */

export function readFonts(): Fonts {
  const s = getComputedStyle(document.documentElement);
  const v = (n: string, fb: string) => s.getPropertyValue(n).trim() || fb;
  return {
    display: v("--font-display", "monospace"),
    fat: v("--font-fat", "sans-serif"),
    body: v("--font-body", "sans-serif"),
    mono: v("--font-mono", "monospace"),
    script: v("--font-pacifico", "cursive"),
  };
}

/** o canvas não espera a fonte chegar: carrega antes de redesenhar */
export async function loadPrintFonts() {
  if (!document.fonts) return;
  await Promise.all(Object.values(readFonts()).map((f) => document.fonts.load(`64px ${f}`).catch(() => null)));
  await document.fonts.ready;
}

function fitText(ctx: Ctx, text: string, family: string, maxW: number, maxSize: number) {
  ctx.font = `${maxSize}px ${family}`;
  return Math.min(maxSize, (maxSize * maxW) / ctx.measureText(text).width);
}

export function star(ctx: Ctx, x: number, y: number, r: number, points = 4) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.32;
    const a = (Math.PI / points) * i - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

/** coração com a caixa centrada em (x, y): largura w, altura 0.9 w */
function heartPath(ctx: Ctx, x: number, y: number, w: number) {
  const h = w * 0.9;
  const c = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) =>
    ctx.bezierCurveTo(x + x1 * w, y + y1 * h, x + x2 * w, y + y2 * h, x + x3 * w, y + y3 * h);
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.5);
  c(-0.16, 0.34, -0.5, 0.12, -0.5, -0.18);
  c(-0.5, -0.37, -0.39, -0.5, -0.25, -0.5);
  c(-0.13, -0.5, -0.04, -0.42, 0, -0.29);
  c(0.04, -0.42, 0.13, -0.5, 0.25, -0.5);
  c(0.39, -0.5, 0.5, -0.37, 0.5, -0.18);
  c(0.5, 0.12, 0.16, 0.34, 0, 0.5);
  ctx.closePath();
}

export function heart(ctx: Ctx, x: number, y: number, s: number) {
  heartPath(ctx, x, y, s * 1.24);
  ctx.fill();
}

export function paw(ctx: Ctx, x: number, y: number, s: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.35, s * 0.55, s * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  [[-0.55, -0.25], [-0.2, -0.6], [0.2, -0.6], [0.55, -0.25]].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.ellipse(dx * s, dy * s, s * 0.2, s * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function disc(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** texto centrado pela altura real da letra (`ref`), sem contar acento nem perna */
function label(ctx: Ctx, text: string, x: number, y: number, family: string, size: number, color: string, ref = "H") {
  ctx.font = `${size}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const by = y + ctx.measureText(ref).actualBoundingBoxAscent / 2;
  ctx.fillStyle = color;
  ctx.fillText(text, x, by);
  return by;
}

/** letra de adesivo: contorno grosso + volume pra baixo */
function sticker(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  family: string,
  size: number,
  o: { fill: string; edge: string; line?: number; depth?: number; halo?: string },
) {
  const line = size * (o.line ?? 0.13);
  const depth = size * (o.depth ?? 0.09);
  ctx.lineJoin = "round";
  const by = label(ctx, text, x, y, family, size, o.edge);
  if (o.halo) {
    ctx.strokeStyle = o.halo;
    ctx.lineWidth = line * 2.3;
    for (let d = depth; d >= 0; d -= 3) ctx.strokeText(text, x, by + d);
  }
  ctx.strokeStyle = o.edge;
  ctx.lineWidth = line;
  for (let d = depth; d >= 0; d -= 2) ctx.strokeText(text, x, by + d);
  ctx.fillStyle = o.fill;
  ctx.fillText(text, x, by);
}

function pill(ctx: Ctx, text: string, x: number, y: number, family: string, size: number, color: string, ink: string, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.font = `${size}px ${family}`;
  const w = ctx.measureText(text).width + size * 1.5;
  const h = size * 1.75;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
  ctx.fill();
  label(ctx, text, 0, 0, family, size, ink);
  ctx.restore();
}

/** faixa com as pontas dobradas pra trás */
function ribbon(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, fold: string) {
  [-1, 1].forEach((d) => {
    const e = x + (d * w) / 2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(e - d * 34, y - h / 2 + 18);
    ctx.lineTo(e + d * 62, y - h / 2 + 18);
    ctx.lineTo(e + d * 36, y + 18);
    ctx.lineTo(e + d * 62, y + h / 2 + 18);
    ctx.lineTo(e - d * 34, y + h / 2 + 18);
    ctx.fill();
    ctx.fillStyle = fold;
    ctx.beginPath();
    ctx.moveTo(e, y + h / 2);
    ctx.lineTo(e - d * 34, y + h / 2);
    ctx.lineTo(e - d * 34, y + h / 2 + 18);
    ctx.fill();
  });
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
}

/** letras distribuídas por igual numa volta completa */
function ringText(ctx: Ctx, text: string, r: number, family: string, size: number, color: string) {
  const chars = [...text];
  chars.forEach((ch, i) => {
    ctx.save();
    ctx.rotate((i / chars.length) * Math.PI * 2);
    label(ctx, ch, 0, -r, family, size, color);
    ctx.restore();
  });
}

/** contorno em explosão de quadrinhos */
function burst(ctx: Ctx, x: number, y: number, rx: number, ry: number, n: number, inner: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const k = i % 2 ? inner : 1;
    const a = (Math.PI / n) * i - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k);
  }
  ctx.closePath();
  ctx.fill();
}

function flower(ctx: Ctx, x: number, y: number, r: number, petal: string, core: string) {
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    disc(ctx, x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.42, petal);
  }
  disc(ctx, x, y, r * 0.36, core);
}

/** desenha na parte de trás, onde a arte emenda (metade em cada ponta) */
function onBack(ctx: Ctx, w: number, fn: () => void) {
  [0, w].forEach((dx) => {
    ctx.save();
    ctx.translate(dx, 0);
    fn();
    ctx.restore();
  });
}

/** pseudo-random estável (mesma estampa sempre) */
export function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** espalha enfeites sem encostar um no outro nem nos desenhos (zonas [centro, meia largura]) */
function scatter(w: number, h: number, seed: number, gap: number, zones: [number, number][], pad = 50) {
  const r = rng(seed);
  const pts: { x: number; y: number; s: number; a: number }[] = [];
  const dist = (a: number, b: number) => Math.min(Math.abs(a - b), w - Math.abs(a - b));
  for (let i = 0; i < 1500; i++) {
    const x = pad + r() * (w - pad * 2);
    const y = pad + r() * (h - pad * 2);
    const s = 0.7 + r() * 0.6;
    const a = (r() - 0.5) * 1.2;
    if (zones.some(([zx, zw]) => dist(x, zx) < zw)) continue;
    if (pts.some((p) => Math.hypot(dist(x, p.x), y - p.y) < gap)) continue;
    pts.push({ x, y, s, a });
  }
  return pts;
}

/* ---------- ilustrações ---------- */

function catHead(ctx: Ctx) {
  ctx.beginPath();
  ctx.moveTo(-196, 10);
  ctx.lineTo(-186, -178);
  ctx.quadraticCurveTo(-180, -204, -156, -188);
  ctx.lineTo(-74, -128);
  ctx.quadraticCurveTo(0, -146, 74, -128);
  ctx.lineTo(156, -188);
  ctx.quadraticCurveTo(180, -204, 186, -178);
  ctx.lineTo(196, 10);
  ctx.bezierCurveTo(196, 120, 100, 166, 0, 166);
  ctx.bezierCurveTo(-100, 166, -196, 120, -196, 10);
  ctx.closePath();
}

function cat(ctx: Ctx, x: number, y: number, k: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  catHead(ctx);
  ctx.strokeStyle = COLORS.cobalt;
  ctx.lineWidth = 30;
  ctx.stroke();
  ctx.fillStyle = COLORS.cream;
  ctx.fill();
  // manchas, recortadas na cabeça
  ctx.save();
  catHead(ctx);
  ctx.clip();
  ctx.fillStyle = YELLOW;
  ctx.beginPath();
  ctx.ellipse(150, -110, 130, 130, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ORANGE;
  [-44, 0, 44].forEach((dx) => {
    ctx.beginPath();
    ctx.roundRect(dx - 11, -160, 22, dx ? 64 : 86, 11);
    ctx.fill();
  });
  ctx.restore();
  ctx.fillStyle = COLORS.pink;
  [-1, 1].forEach((d) => {
    ctx.beginPath();
    ctx.moveTo(d * 164, -152);
    ctx.lineTo(d * 108, -108);
    ctx.lineTo(d * 166, -78);
    ctx.closePath();
    ctx.fill();
  });
  [-82, 82].forEach((dx) => {
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.ellipse(dx, 0, 36, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    disc(ctx, dx + 12, -16, 14, COLORS.white);
    disc(ctx, dx - 12, 16, 7, COLORS.white);
  });
  ctx.fillStyle = BLUSH;
  [-134, 134].forEach((dx) => {
    ctx.beginPath();
    ctx.ellipse(dx, 60, 30, 19, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = COLORS.pink;
  heartPath(ctx, 0, 56, 42);
  ctx.fill();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 9;
  [-1, 1].forEach((d) => {
    ctx.beginPath();
    ctx.arc(d * 24, 80, 24, 0, Math.PI);
    ctx.stroke();
  });
  ctx.strokeStyle = COLORS.cobalt;
  ctx.lineWidth = 8;
  [-1, 1].forEach((d) =>
    [0, 30].forEach((o) => {
      ctx.beginPath();
      ctx.moveTo(d * 172, 44 + o);
      ctx.lineTo(d * 262, 32 + o * 1.7);
      ctx.stroke();
    }),
  );
  ctx.restore();
}

function crown(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  [[-1, 0.5], [-1.1, -0.4], [-0.5, 0], [0, -0.75], [0.5, 0], [1.1, -0.4], [1, 0.5]].forEach(([a, b]) => ctx.lineTo(a * s, b * s));
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.strokeStyle = COLORS.cobalt;
  ctx.lineWidth = 22;
  ctx.stroke();
  ctx.fillStyle = YELLOW;
  ctx.fill();
  [-0.55, 0, 0.55].forEach((d) => disc(ctx, d * s, 0.24 * s, s * 0.11, COLORS.pink));
  ctx.restore();
}

function retroSun(ctx: Ctx, x: number, y: number, r: number) {
  [COLORS.cobalt, COLORS.pink, ORANGE, YELLOW, COLORS.cream, COLORS.pink].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r * (1 - i * 0.145), Math.PI, 0);
    ctx.fill();
  });
}

/* ---------- desenhos ---------- */

export const DESIGNS: MugDesign[] = [
  {
    id: "nome",
    name: "Com o seu nome",
    tag: "NOME",
    blurb: "O nome que você quiser, gigante e colorido. A caneca que ninguém do escritório vai pegar emprestada.",
    body: COLORS.white,
    handle: COLORS.pink,
    inside: COLORS.pink,
    draw(ctx, w, h, f) {
      const cx = w / 2;
      scatter(w, h, 7, 118, [[cx, 420], [0, 340]]).forEach((p, i) => {
        ctx.fillStyle = [COLORS.pink, COLORS.cobalt, YELLOW][i % 3];
        if (i % 4 === 1) heart(ctx, p.x, p.y, 34 * p.s);
        else star(ctx, p.x, p.y, 42 * p.s);
      });
      const art = (x: number, k: number) => {
        ctx.save();
        ctx.translate(x, h / 2);
        ctx.scale(k, k);
        burst(ctx, 0, 0, 385, 300, 20, 0.86, YELLOW);
        const size = fitText(ctx, "ANA", f.fat, 560, 330);
        sticker(ctx, "ANA", 0, -8, f.fat, size, { fill: COLORS.pink, edge: COLORS.cobalt, halo: COLORS.cream });
        pill(ctx, "A CANECA DA", 0, -196, f.display, 38, COLORS.cobalt, COLORS.cream, -0.04);
        pill(ctx, "NÃO PEGUE!", 0, 204, f.display, 38, COLORS.pink, COLORS.cream, 0.04);
        ctx.restore();
      };
      art(cx, 1);
      onBack(ctx, w, () => art(0, 0.78));
    },
  },
  {
    id: "pet",
    name: "Retrato do pet",
    tag: "PET",
    blurb: "Seu bicho vira ilustração. Mande a foto e a gente desenha cada bigode.",
    body: COLORS.pink,
    handle: COLORS.cobalt,
    inside: COLORS.cream,
    draw(ctx, w, h, f) {
      const cx = w / 2;
      const band = 116;
      const mid = (h - band) / 2;
      scatter(w, h - band, 3, 130, [[cx, 340], [0, 270]]).forEach((p, i) => {
        ctx.fillStyle = i % 3 ? "rgba(254,241,207,0.6)" : YELLOW;
        if (i % 3) paw(ctx, p.x, p.y, 40 * p.s, p.a);
        else heart(ctx, p.x, p.y, 30 * p.s);
      });
      disc(ctx, cx, mid + 24, 262, COLORS.white);
      cat(ctx, cx, mid + 66, 0.98);
      crown(ctx, cx, mid - 142, 74);
      onBack(ctx, w, () => {
        ctx.fillStyle = COLORS.cream;
        paw(ctx, 0, mid + 10, 200, 0);
        ctx.fillStyle = COLORS.pink;
        heart(ctx, 0, mid + 84, 62);
      });
      // faixa 360° com a frase repetida, uma delas bem de frente
      ctx.fillStyle = COLORS.cobalt;
      ctx.fillRect(0, h - band, w, band);
      ctx.fillStyle = YELLOW;
      ctx.fillRect(0, h - band, w, 12);
      const step = w / 3;
      const phrase = "O GATO MANDA AQUI";
      const size = fitText(ctx, phrase, f.fat, step - 130, 80);
      onBack(ctx, w, () => {
        [-1, 0, 1].forEach((i) => {
          label(ctx, phrase, cx + i * step, h - band / 2 + 6, f.fat, size, COLORS.cream);
          ctx.fillStyle = COLORS.pink;
          heart(ctx, cx + (i + 0.5) * step, h - band / 2 + 6, 28);
        });
      });
    },
  },
  {
    id: "retro",
    name: "Bom dia retrô",
    tag: "RETRÔ",
    blurb: "Sol de anos 70, listras e tipografia gordinha. Combina com café passado.",
    body: COLORS.cream,
    handle: COLORS.cobalt,
    inside: COLORS.cobalt,
    draw(ctx, w, h, f) {
      const cx = w / 2;
      const base = 400;
      scatter(w, base, 9, 120, [[cx, 410], [0, 340]], 56).forEach((p, i) => {
        ctx.fillStyle = COLORS.cobalt;
        if (i % 2) flower(ctx, p.x, p.y, 44 * p.s, COLORS.pink, YELLOW);
        else star(ctx, p.x, p.y, 34 * p.s);
      });
      retroSun(ctx, cx, base, 355);
      onBack(ctx, w, () => retroSun(ctx, 0, base, 280));
      // ondas que fecham certinho na emenda
      [COLORS.cobalt, COLORS.pink, ORANGE, YELLOW, COLORS.cobalt].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) ctx.lineTo(x, base - 6 + i * 40 + Math.cos((x / w) * Math.PI * 12) * 14);
        ctx.lineTo(w, h);
        ctx.fill();
      });
      const size = fitText(ctx, "BOM DIA", f.fat, 640, 220);
      sticker(ctx, "BOM DIA", cx, 372, f.fat, size, { fill: COLORS.cream, edge: COLORS.cobalt, line: 0.16, depth: 0.11 });
      label(ctx, "só depois do café", cx, 600, f.script, 46, COLORS.cream, "x");
    },
  },
  {
    id: "magica",
    name: "Caneca mágica",
    tag: "MÁGICA",
    blurb: "Preta por fora. Coloca o café quente e a estampa aparece. Passe o mouse pra ver.",
    body: "#16162E",
    handle: COLORS.pink,
    inside: COLORS.pink,
    magic: true,
    draw(ctx, w, h, f) {
      const cx = w / 2;
      const cy = h / 2;
      const g = ctx.createLinearGradient(0, 0, w, 0);
      [COLORS.cobalt, "#8B5CF6", COLORS.pink, "#8B5CF6", COLORS.cobalt].forEach((c, i) => g.addColorStop(i / 4, c));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      scatter(w, h, 11, 112, [[cx, 420]]).forEach((p, i) => {
        ctx.fillStyle = [COLORS.cream, YELLOW, COLORS.white][i % 3];
        if (i % 4 === 2) heart(ctx, p.x, p.y, 34 * p.s);
        else star(ctx, p.x, p.y, 44 * p.s);
      });
      burst(ctx, cx, cy + 14, 400, 296, 18, 0.74, COLORS.ink);
      burst(ctx, cx, cy, 392, 288, 18, 0.74, YELLOW);
      burst(ctx, cx, cy, 340, 244, 18, 0.76, COLORS.cream);
      const size = fitText(ctx, "SURPRESA!", f.fat, 610, 200);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.07);
      sticker(ctx, "SURPRESA!", 0, 0, f.fat, size, { fill: COLORS.pink, edge: COLORS.ink, line: 0.18, depth: 0.12 });
      ctx.restore();
      label(ctx, "tcharam", cx, cy - 118, f.script, 58, COLORS.cobalt, "x");
      ctx.fillStyle = COLORS.cobalt;
      [-64, 0, 64].forEach((dx) => star(ctx, cx + dx, cy + 126, dx ? 20 : 30));
    },
  },
  {
    id: "casal",
    name: "Pra quem é seu par",
    tag: "CASAL",
    blurb: "Uma caneca pra cada um. Separadas são bonitas, juntas formam o desenho.",
    body: COLORS.white,
    handle: COLORS.pink,
    inside: COLORS.pink,
    draw(ctx, w, h, f) {
      const cx = w / 2;
      const cy = 296;
      scatter(w, h, 5, 108, [[cx, 390], [0, 290]]).forEach((p, i) => {
        ctx.fillStyle = [BLUSH, COLORS.pink, BLUSH, COLORS.cobalt][i % 4];
        heart(ctx, p.x, p.y, 36 * p.s);
      });
      ctx.fillStyle = COLORS.cobalt;
      heartPath(ctx, cx, cy + 12, 624);
      ctx.fill();
      ctx.fillStyle = COLORS.pink;
      heartPath(ctx, cx, cy, 596);
      ctx.fill();
      ctx.strokeStyle = COLORS.cream;
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.setLineDash([20, 18]);
      heartPath(ctx, cx, cy - 2, 538);
      ctx.stroke();
      ctx.setLineDash([]);
      // o texto cabe inteiro dentro do coração
      sticker(ctx, "VOCÊ", cx, 222, f.fat, 150, { fill: COLORS.cream, edge: COLORS.cobalt, line: 0.14, depth: 0.08 });
      sticker(ctx, "+ EU", cx, 362, f.fat, 138, { fill: YELLOW, edge: COLORS.cobalt, line: 0.14, depth: 0.08 });
      ribbon(ctx, cx, 530, 450, 84, COLORS.cobalt, COLORS.ink);
      label(ctx, "desde sempre", cx, 530, f.script, 50, COLORS.cream, "x");
      onBack(ctx, w, () => {
        ctx.lineJoin = "round";
        ctx.lineWidth = 38;
        ctx.strokeStyle = COLORS.cobalt;
        heartPath(ctx, -78, 300, 270);
        ctx.stroke();
        ctx.strokeStyle = COLORS.pink;
        heartPath(ctx, 78, 340, 270);
        ctx.stroke();
      });
    },
  },
  {
    id: "360",
    name: "Estampa 360°",
    tag: "360°",
    blurb: "A arte dá a volta inteira na caneca, sem área branca. Sublimação total.",
    body: COLORS.cobalt,
    handle: COLORS.cream,
    inside: COLORS.cream,
    draw(ctx, w, h, f) {
      const cx = w / 2;
      // xadrez ondulado: número par de colunas, então a emenda some
      const cols = 20;
      const s = w / cols;
      const wave = (x: number) => Math.sin((x / w) * Math.PI * 8) * 26;
      ctx.fillStyle = COLORS.cream;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = COLORS.pink;
      for (let r = -1; r < h / s + 1; r++)
        for (let c = 0; c < cols; c++) {
          if ((r + c) % 2) continue;
          ctx.beginPath();
          for (let i = 0; i <= 8; i++) ctx.lineTo((c + i / 8) * s, r * s + wave((c + i / 8) * s));
          for (let i = 8; i >= 0; i--) ctx.lineTo((c + i / 8) * s, (r + 1) * s + wave((c + i / 8) * s));
          ctx.fill();
        }
      [[0.25, 0.27], [0.25, 0.73], [0.75, 0.27], [0.75, 0.73]].forEach(([x, y], i) => {
        disc(ctx, w * x, h * y, 98, COLORS.cobalt);
        flower(ctx, w * x, h * y, 84, i % 2 ? YELLOW : COLORS.white, i % 2 ? COLORS.pink : YELLOW);
      });
      const badge = (x: number, k: number) => {
        ctx.save();
        ctx.translate(x, h / 2);
        ctx.scale(k, k);
        burst(ctx, 0, 0, 306, 306, 24, 0.91, COLORS.cobalt);
        disc(ctx, 0, 0, 262, COLORS.cream);
        disc(ctx, 0, 0, 252, COLORS.cobalt);
        ringText(ctx, "VOLTA INTEIRA ✦ VOLTA INTEIRA ✦ ", 212, f.display, 32, COLORS.cream);
        disc(ctx, 0, 0, 170, YELLOW);
        sticker(ctx, "360°", 10, -4, f.fat, 130, { fill: COLORS.cream, edge: COLORS.cobalt, line: 0.18, depth: 0.1 });
        ctx.restore();
      };
      badge(cx, 1);
      onBack(ctx, w, () => badge(0, 0.86));
    },
  },
];
