import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

// Libera o navegador do cliente a subir a arte e a prévia direto pro Vercel Blob.
// Só aceita os dois arquivos de um pedido, nesse caminho exato.
const PATH = /^pedidos\/BOY-[A-Z0-9]{4}-[a-z0-9]{10}\/(arte\.png|previa\.jpg)$/;

export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!PATH.test(pathname)) throw new Error("Caminho inválido");
        return {
          allowedContentTypes: ["image/png", "image/jpeg"],
          maximumSizeInBytes: 25 * 1024 * 1024,
          addRandomSuffix: false,
        };
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
