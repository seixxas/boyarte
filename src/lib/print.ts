/**
 * Medidas de impressão da Boyarte: a arte sai num papel de 20 cm × 7 cm
 * (20 de largura dando a volta na caneca, 7 de altura).
 */
export const PRINT_CM = { w: 20, h: 7 };
export const PRINT_DPI = 300;
export const PRINT_PX = {
  w: Math.round((PRINT_CM.w / 2.54) * PRINT_DPI), // 2362
  h: Math.round((PRINT_CM.h / 2.54) * PRINT_DPI), // 827
};
/** resolução da prévia na tela (mesma proporção, mais leve) */
export const PREVIEW_PX = { w: 1600, h: Math.round((1600 * PRINT_CM.h) / PRINT_CM.w) };

/** caneca padrão de 325 ml: 8,2 cm de diâmetro, 9,5 cm de altura */
export const MUG_CM = { diameter: 8.2, height: 9.5 };
/** quanto da volta da caneca o papel de 20 cm cobre (o resto fica atrás da alça) */
export const WRAP_FRACTION = PRINT_CM.w / (Math.PI * MUG_CM.diameter);
/** margem de segurança: nada importante a menos de 3 mm da borda */
export const SAFE_CM = 0.3;

/** DPI real que uma foto vai ter impressa com `printedWidthCm` de largura */
export function effectiveDpi(pixelWidth: number, printedWidthCm: number) {
  return pixelWidth / (printedWidthCm / 2.54);
}

export function dpiQuality(dpi: number): { level: "otima" | "boa" | "baixa"; label: string } {
  if (dpi >= 200) return { level: "otima", label: "Qualidade ótima" };
  if (dpi >= 120) return { level: "boa", label: "Qualidade boa" };
  return { level: "baixa", label: "Foto pequena: pode sair borrada" };
}

/* ---------- PNG com DPI gravado (abre em 20×7 cm no programa de impressão) ---------- */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** insere o bloco pHYs (pixels por metro) logo depois do IHDR */
export async function withDpi(png: Blob, dpi = PRINT_DPI): Promise<Blob> {
  const src = new Uint8Array(await png.arrayBuffer());
  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(4 + 4 + 9 + 4);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  dv.setUint32(8, ppm);
  dv.setUint32(12, ppm);
  chunk[16] = 1; // unidade: metro
  dv.setUint32(17, crc32(chunk.subarray(4, 17)));
  const ihdrEnd = 8 + 4 + 4 + 13 + 4; // assinatura + IHDR
  const out = new Uint8Array(src.length + chunk.length);
  out.set(src.subarray(0, ihdrEnd), 0);
  out.set(chunk, ihdrEnd);
  out.set(src.subarray(ihdrEnd), ihdrEnd + chunk.length);
  return new Blob([out], { type: "image/png" });
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/png", quality?: number) {
  return new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob falhou"))), type, quality));
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
