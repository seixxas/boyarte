import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { ORDER_ID } from "./order-id";

export { orderCode } from "./order-id";

// As imagens dos pedidos ficam no disco do servidor. No Docker é /app/data,
// que precisa ser um volume pra não sumir a cada deploy.
const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), ".data");

export const ORDER_FILES = {
  "arte.png": { type: "image/png", magic: [0x89, 0x50, 0x4e, 0x47] },
  "previa.jpg": { type: "image/jpeg", magic: [0xff, 0xd8, 0xff] },
} as const;
export type OrderFile = keyof typeof ORDER_FILES;

export const MAX_BYTES = 20 * 1024 * 1024;

/** Quantos dias a arte e a prévia ficam guardadas (dá tempo da loja baixar). */
export const KEEP_DAYS = Math.max(1, Number(process.env.ORDER_KEEP_DAYS) || 7);
const KEEP_MS = KEEP_DAYS * 24 * 60 * 60 * 1000;

const dir = (id: string) => path.join(DATA_DIR, "pedidos", id);

export const isOrderFile = (name: string): name is OrderFile => name in ORDER_FILES;

/** Confere se os bytes são mesmo PNG/JPEG (não confia no tipo que o navegador manda). */
export const looksLike = (name: OrderFile, buf: Buffer) => ORDER_FILES[name].magic.every((b, i) => buf[i] === b);

export async function saveOrderFile(id: string, name: OrderFile, buf: Buffer) {
  await mkdir(dir(id), { recursive: true });
  // "wx": não sobrescreve um pedido que já existe
  await writeFile(path.join(dir(id), name), buf, { flag: "wx" });
}

export async function readOrderFile(id: string, name: OrderFile) {
  if (!ORDER_ID.test(id)) return null;
  try {
    return await readFile(path.join(dir(id), name));
  } catch {
    return null;
  }
}

export async function orderFiles(id: string) {
  if (!ORDER_ID.test(id)) return null;
  const info = async (name: OrderFile) => stat(path.join(dir(id), name)).catch(() => null);
  const [art, mock] = await Promise.all([info("arte.png"), info("previa.jpg")]);
  if (!art && !mock) return null;
  const url = (name: OrderFile) => `/api/pedido/${id}/${name}`;
  const at = (art ?? mock)!.mtime;
  return {
    art: art ? url("arte.png") : null,
    mock: mock ? url("previa.jpg") : null,
    at,
    until: new Date(at.getTime() + KEEP_MS),
  };
}

/** Apaga os pedidos mais velhos que KEEP_DAYS. Roda sozinho (ver src/instrumentation.ts). */
export async function purgeOldOrders() {
  const root = path.join(DATA_DIR, "pedidos");
  const ids = await readdir(root).catch(() => [] as string[]);
  let removed = 0;
  for (const id of ids) {
    if (!ORDER_ID.test(id)) continue;
    const info = await stat(dir(id)).catch(() => null);
    if (info && Date.now() - info.mtimeMs > KEEP_MS) {
      await rm(dir(id), { recursive: true, force: true });
      removed++;
    }
  }
  if (removed) console.log(`[pedidos] ${removed} pedido(s) com mais de ${KEEP_DAYS} dias apagado(s)`);
}
