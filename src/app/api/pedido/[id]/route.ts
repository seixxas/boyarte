import { NextResponse } from "next/server";
import { MAX_BYTES, isOrderFile, looksLike, saveOrderFile } from "@/lib/order";
import { ORDER_ID } from "@/lib/order-id";

// Recebe a arte e a prévia de um pedido (multipart: campos "arte.png" e "previa.jpg").
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ORDER_ID.test(id)) return bad("Pedido inválido");
  const len = Number(request.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES * 2) return bad("Arquivo grande demais", 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return bad("Envio inválido");
  }

  const files: [string, Buffer][] = [];
  for (const [name, value] of form) {
    if (!isOrderFile(name) || typeof value === "string") return bad("Arquivo inesperado");
    if (value.size > MAX_BYTES) return bad("Arquivo grande demais", 413);
    const buf = Buffer.from(await value.arrayBuffer());
    if (!looksLike(name, buf)) return bad("Formato inválido");
    files.push([name, buf]);
  }
  if (!files.some(([n]) => n === "arte.png")) return bad("Falta a arte");

  try {
    for (const [name, buf] of files) await saveOrderFile(id, name as "arte.png" | "previa.jpg", buf);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST") return bad("Pedido já enviado", 409);
    console.error("Falha ao salvar pedido", id, e);
    return bad("Não deu pra salvar", 500);
  }
  return NextResponse.json({ ok: true });
}

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
