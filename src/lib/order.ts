import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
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
  return { art: art ? url("arte.png") : null, mock: mock ? url("previa.jpg") : null, at: (art ?? mock)!.mtime };
}
