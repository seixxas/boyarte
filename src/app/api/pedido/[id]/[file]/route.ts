import { ORDER_FILES, isOrderFile, readOrderFile } from "@/lib/order";
import { orderCode } from "@/lib/order-id";

// Entrega a arte ou a prévia de um pedido. ?download=1 força o download.
export async function GET(request: Request, { params }: { params: Promise<{ id: string; file: string }> }) {
  const { id, file } = await params;
  if (!isOrderFile(file)) return new Response("Não encontrado", { status: 404 });
  const buf = await readOrderFile(id, file);
  if (!buf) return new Response("Não encontrado", { status: 404 });

  const headers: Record<string, string> = {
    "Content-Type": ORDER_FILES[file].type,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Robots-Tag": "noindex",
  };
  if (new URL(request.url).searchParams.has("download")) {
    const name = file === "arte.png" ? `boyarte-${orderCode(id)}-arte-20x7cm.png` : `boyarte-${orderCode(id)}-previa.jpg`;
    headers["Content-Disposition"] = `attachment; filename="${name}"`;
  }
  return new Response(new Uint8Array(buf), { headers });
}
