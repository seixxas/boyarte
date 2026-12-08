import { list } from "@vercel/blob";
import { ORDER_ID } from "./order-id";

export { orderCode } from "./order-id";

export async function orderFiles(id: string) {
  if (!ORDER_ID.test(id)) return null;
  try {
    const { blobs } = await list({ prefix: `pedidos/${id}/` });
    const art = blobs.find((b) => b.pathname.endsWith("/arte.png"));
    const mock = blobs.find((b) => b.pathname.endsWith("/previa.jpg"));
    if (!art && !mock) return null;
    return { art: art?.url ?? null, mock: mock?.url ?? null, at: (art ?? mock)!.uploadedAt };
  } catch {
    return null;
  }
}
