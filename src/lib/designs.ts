import { COLORS } from "./site";

export type Fonts = { display: string; fat: string; body: string; mono: string };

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

export const PRINT_W = 2048;
export const PRINT_H = 640;

/* ---------- helpers ---------- */

export function readFonts(): Fonts {
  const s = getComputedStyle(document.documentElement);
  const v = (n: string, fb: string) => s.getPropertyValue(n).trim() || fb;
  return {
    display: v("--font-display", "monospace"),
    fat: v("--font-fat", "sans-serif"),
    body: v("--font-body", "sans-serif"),
    mono: v("--font-mono", "monospace"),
  };
}

function fitText(ctx: CanvasRenderingContext2D, text: string, family: string, maxW: number, maxSize: number) {
  let size = maxSize;
  ctx.font = `${size}px ${family}`;
  while (ctx.measureText(text).width > maxW && size > 12) {
    size -= 4;
    ctx.font = `${size}px ${family}`;
  }
  return size;
}

export function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, points = 4) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.32;
    const a = (Math.PI / points) * i - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

export function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 1.1, y - s * 0.35, x - s * 0.45, y - s * 1.05, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.45, y - s * 1.05, x + s * 1.1, y - s * 0.35, x, y + s * 0.35);
  ctx.closePath();
  ctx.fill();
}

export function paw(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) {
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

function stickerText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  family: string,
  size: number,
  fill: string,
  stroke: string,
  shadow: string,
) {
  ctx.font = `${size}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.fillStyle = shadow;
  ctx.fillText(text, x + size * 0.07, y + size * 0.08);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = size * 0.12;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/** pseudo-random estável (mesma estampa sempre) */
export function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function scatter(w: number, h: number, n: number, seed: number, avoidX: number, avoidW: number) {
  const r = rng(seed);
  const pts: { x: number; y: number; s: number; a: number }[] = [];
  let guard = 0;
  while (pts.length < n && guard++ < 500) {
    const x = r() * w;
    const y = 60 + r() * (h - 120);
    if (Math.abs(x - avoidX) < avoidW) continue;
    pts.push({ x, y, s: 0.6 + r() * 0.8, a: r() * Math.PI });
  }
  return pts;
}

/* ---------- desenhos ---------- */

export const DESIGNS: MugDesign[] = [
  {
    id: "nome",
    name: "Com o seu nome",
    tag: "NOME",
    blurb: "O nome que você quiser, gigante e colorido. A caneca que ninguém do escritório vai pegar emprestada.",
    body: COLORS.cream,
    handle: COLORS.pink,
    inside: COLORS.pink,
    draw(ctx, w, h, f) {
      const cx = w / 2;
      scatter(w, h, 26, 7, cx, 520).forEach((p, i) => {
        ctx.fillStyle = i % 2 ? COLORS.pink : COLORS.cobalt;
        star(ctx, p.x, p.y, 34 * p.s);
      });
      ctx.fillStyle = COLORS.cobalt;
      ctx.font = `44px ${f.mono}`;
      ctx.textAlign = "center";
      ctx.fillText("a caneca da", cx, h * 0.22);
      const size = fitText(ctx, "ANA", f.fat, 820, 340);
      stickerText(ctx, "ANA", cx, h * 0.55, f.fat, size, COLORS.pink, COLORS.cobalt, COLORS.cobalt);
      ctx.fillStyle = COLORS.cobalt;
      ctx.font = `40px ${f.mono}`;
      ctx.fillText("✦ não pegue ✦", cx, h * 0.86);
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
      const cy = h * 0.42;
      ctx.fillStyle = "rgba(254,241,207,0.55)";
      scatter(w, h, 16, 3, cx, 460).forEach((p) => paw(ctx, p.x, p.y, 46 * p.s, p.a));
      // cabeça
      ctx.fillStyle = COLORS.cream;
      ctx.beginPath();
      ctx.moveTo(cx - 190, cy - 60);
      ctx.lineTo(cx - 170, cy - 250);
      ctx.lineTo(cx - 60, cy - 150);
      ctx.lineTo(cx + 60, cy - 150);
      ctx.lineTo(cx + 170, cy - 250);
      ctx.lineTo(cx + 190, cy - 60);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy, 220, 170, 0, 0, Math.PI * 2);
      ctx.fill();
      // olhos
      ctx.fillStyle = COLORS.cobalt;
      [-80, 80].forEach((dx) => {
        ctx.beginPath();
        ctx.ellipse(cx + dx, cy - 10, 30, 40, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = COLORS.white;
      [-70, 90].forEach((dx) => {
        ctx.beginPath();
        ctx.arc(cx + dx, cy - 24, 10, 0, Math.PI * 2);
        ctx.fill();
      });
      // nariz + boca
      ctx.fillStyle = COLORS.pink;
      ctx.beginPath();
      ctx.moveTo(cx - 22, cy + 45);
      ctx.lineTo(cx + 22, cy + 45);
      ctx.lineTo(cx, cy + 68);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = COLORS.cobalt;
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx - 22, cy + 72, 22, 0, Math.PI);
      ctx.arc(cx + 22, cy + 72, 22, Math.PI, 0, true);
      ctx.stroke();
      // bigodes
      [-1, 1].forEach((d) => {
        [0, 26].forEach((o) => {
          ctx.beginPath();
          ctx.moveTo(cx + d * 110, cy + 50 + o);
          ctx.lineTo(cx + d * 290, cy + 30 + o * 1.6);
          ctx.stroke();
        });
      });
      const size = fitText(ctx, "O GATO MANDA AQUI", f.display, 900, 64);
      ctx.fillStyle = COLORS.cream;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `${size}px ${f.display}`;
      ctx.fillText("O GATO MANDA AQUI", cx, h * 0.86);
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
      const cy = h * 0.58;
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - 560, 0, 1120, h * 0.78);
      ctx.clip();
      for (let i = 0; i < 24; i++) {
        if (i % 2) continue;
        const a0 = (Math.PI * 2 * i) / 24;
        const a1 = (Math.PI * 2 * (i + 1)) / 24;
        ctx.fillStyle = COLORS.pink;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, 900, a0, a1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = COLORS.cobalt;
      ctx.beginPath();
      ctx.arc(cx, cy, 170, Math.PI, 0);
      ctx.fill();
      // listras de baixo, 360°
      const bands = [COLORS.cobalt, COLORS.cream, COLORS.pink, COLORS.cream, COLORS.cobalt];
      bands.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, h * 0.78 + i * 26, w, 26);
      });
      const size = fitText(ctx, "BOM DIA", f.fat, 980, 250);
      stickerText(ctx, "BOM DIA", cx, h * 0.34, f.fat, size, COLORS.cream, COLORS.cobalt, COLORS.cobalt);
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
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, COLORS.cobalt);
      g.addColorStop(0.5, COLORS.pink);
      g.addColorStop(1, COLORS.cobalt);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      scatter(w, h, 22, 11, cx, 480).forEach((p, i) => {
        ctx.fillStyle = i % 2 ? COLORS.cream : COLORS.white;
        if (i % 3) heart(ctx, p.x, p.y, 40 * p.s);
        else star(ctx, p.x, p.y, 40 * p.s);
      });
      const size = fitText(ctx, "SURPRESA!", f.fat, 900, 230);
      stickerText(ctx, "SURPRESA!", cx, h * 0.5, f.fat, size, COLORS.cream, COLORS.cobalt, "#16162E");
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
      ctx.fillStyle = COLORS.pink;
      heart(ctx, cx, h * 0.5, 330);
      ctx.fillStyle = "rgba(252,59,127,0.25)";
      scatter(w, h, 18, 5, cx, 520).forEach((p) => heart(ctx, p.x, p.y, 40 * p.s));
      const size = fitText(ctx, "VOCÊ + EU", f.display, 700, 110);
      ctx.fillStyle = COLORS.cream;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `${size}px ${f.display}`;
      ctx.fillText("VOCÊ + EU", cx, h * 0.4);
      ctx.fillStyle = COLORS.cobalt;
      ctx.font = `46px ${f.mono}`;
      ctx.fillText("desde sempre", cx, h * 0.9);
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
      const s = 95;
      for (let y = 0; y < h + s; y += s) {
        for (let x = 0; x < w; x += s) {
          const on = (x / s + y / s) % 2 === 0;
          ctx.fillStyle = on ? COLORS.pink : COLORS.cream;
          const wave = Math.sin((x / w) * Math.PI * 4) * 22;
          ctx.fillRect(x, y + wave - s / 2, s + 1, s + 1);
        }
      }
      const cx = w / 2;
      ctx.fillStyle = COLORS.cobalt;
      ctx.beginPath();
      ctx.arc(cx, h / 2, 230, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.cream;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `150px ${f.display}`;
      ctx.fillText("360", cx, h / 2 - 20);
      ctx.font = `44px ${f.mono}`;
      ctx.fillText("volta inteira", cx, h / 2 + 95);
    },
  },
];
