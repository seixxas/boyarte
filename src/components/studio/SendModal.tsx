"use client";

import { upload } from "@vercel/blob/client";
import { useEffect, useState } from "react";
import { PRINT_CM, PRINT_DPI, PRINT_PX, downloadBlob } from "@/lib/print";
import { whatsappLink } from "@/lib/site";

type Files = { art: File; mock: File | null; artUrl: string; mockUrl: string | null };

type Up = "subindo" | "ok" | "falhou";

export default function SendModal({
  id,
  code,
  message,
  warnings,
  makeArt,
  makeMockup,
  onClose,
}: {
  id: string;
  code: string;
  /** monta a mensagem; com link quando as imagens subiram */
  message: (link: string | null) => string;
  warnings: string[];
  makeArt: () => Promise<Blob>;
  makeMockup: () => Promise<Blob | null>;
  onClose: () => void;
}) {
  const [files, setFiles] = useState<Files | null>(null);
  const [error, setError] = useState(false);
  const [done, setDone] = useState<{ a?: boolean; b?: boolean }>({});
  const [canShare, setCanShare] = useState(false);
  const [up, setUp] = useState<Up>("subindo");
  const [link, setLink] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    let urls: string[] = [];
    (async () => {
      try {
        const [art, mock] = await Promise.all([makeArt(), makeMockup()]);
        if (!alive) return;
        const artFile = new File([art], `boyarte-${code}-arte-20x7cm.png`, { type: "image/png" });
        const mockFile = mock ? new File([mock], `boyarte-${code}-previa.jpg`, { type: "image/jpeg" }) : null;
        const artUrl = URL.createObjectURL(artFile);
        const mockUrl = mockFile ? URL.createObjectURL(mockFile) : null;
        urls = [artUrl, mockUrl].filter(Boolean) as string[];
        const list = mockFile ? [artFile, mockFile] : [artFile];
        setCanShare(typeof navigator.canShare === "function" && navigator.canShare({ files: list }) && matchMedia("(pointer: coarse)").matches);
        setFiles({ art: artFile, mock: mockFile, artUrl, mockUrl });
        // sobe as imagens pra loja receber a foto da caneca pelo link da mensagem
        try {
          const opts = { access: "public" as const, handleUploadUrl: "/api/pedido" };
          await Promise.all([
            upload(`pedidos/${id}/arte.png`, artFile, opts),
            mockFile ? upload(`pedidos/${id}/previa.jpg`, mockFile, opts) : null,
          ]);
          if (!alive) return;
          setLink(`${location.origin}/p/${id}`);
          setUp("ok");
        } catch {
          if (alive) setUp("falhou");
        }
      } catch {
        if (alive) setError(true);
      }
    })();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const list = files ? ([files.art, files.mock].filter(Boolean) as File[]) : [];
  const download = () => list.forEach((f, i) => setTimeout(() => downloadBlob(f, f.name), i * 400));
  const share = async () => {
    try {
      await navigator.share({ files: list, title: `Pedido ${code}` });
      setDone((d) => ({ ...d, b: true }));
    } catch (e) {
      if ((e as Error).name !== "AbortError") download();
    }
  };
  const chat = (
    <a className="btn btn--pink btn--block" href={whatsappLink(message(link))} target="_blank" rel="noreferrer" onClick={() => setDone((d) => ({ ...d, a: true }))}>
      {link ? "Enviar pedido no WhatsApp →" : canShare ? "Abrir conversa com a Boyarte" : "Abrir WhatsApp com o pedido"}
    </a>
  );

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Enviar pedido" onClick={onClose}>
      <div className="modal__box" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal__x" onClick={onClose} aria-label="Fechar">
          ×
        </button>
        <p className="eyebrow eyebrow--cobalt">Pedido {code}</p>
        <h3 className="modal__title">Bora mandar pro WhatsApp</h3>

        {error && <p className="warn">Não consegui gerar a imagem. Tenta de novo?</p>}
        {!files && !error && <div className="modal__loading">Preparando a arte em alta qualidade…</div>}

        {files && (
          <>
            <div className="modal__files">
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={files.artUrl} alt="Arte para impressão" />
                <figcaption>
                  <b>Arte pra impressão</b>
                  {PRINT_CM.w} × {PRINT_CM.h} cm · {PRINT_PX.w}×{PRINT_PX.h}px · {PRINT_DPI} DPI
                </figcaption>
              </figure>
              {files.mockUrl && (
                <figure className="modal__mock">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={files.mockUrl} alt="Prévia da caneca" />
                  <figcaption>
                    <b>Prévia</b>pra conferir
                  </figcaption>
                </figure>
              )}
            </div>

            {warnings.length > 0 && (
              <ul className="warn">
                {warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}

            {up === "subindo" && <div className="modal__loading">Enviando as imagens pra Boyarte…</div>}

            {up === "ok" && (
              <div className="sendone" data-done={done.a || undefined}>
                {chat}
                <small>A foto da caneca e a arte em {PRINT_CM.w}×{PRINT_CM.h} cm vão junto, no link da mensagem. É só apertar enviar.</small>
              </div>
            )}

            {up === "falhou" && (
            <ol className="sendsteps">
              {canShare ? (
                <>
                  <li data-done={done.a || undefined}>
                    <span>1</span>
                    <div>
                      {chat}
                      <small>Manda a mensagem com o resumo do pedido.</small>
                    </div>
                  </li>
                  <li data-done={done.b || undefined}>
                    <span>2</span>
                    <div>
                      <button type="button" className="btn btn--cobalt btn--block" onClick={share}>
                        Enviar as imagens
                      </button>
                      <small>Escolha o WhatsApp e a conversa da Boyarte (vai estar no topo).</small>
                    </div>
                  </li>
                </>
              ) : (
                <>
                  <li data-done={done.b || undefined}>
                    <span>1</span>
                    <div>
                      <button
                        type="button"
                        className="btn btn--cobalt btn--block"
                        onClick={() => {
                          download();
                          setDone((d) => ({ ...d, b: true }));
                        }}
                      >
                        Baixar arte e prévia
                      </button>
                      <small>Salva os 2 arquivos no seu computador.</small>
                    </div>
                  </li>
                  <li data-done={done.a || undefined}>
                    <span>2</span>
                    <div>
                      {chat}
                      <small>Na conversa, arraste os 2 arquivos baixados (ou clique no 📎).</small>
                    </div>
                  </li>
                </>
              )}
            </ol>
            )}
            {up !== "subindo" && (canShare || up === "ok") && (
              <button type="button" className="link link--center" onClick={download}>
                ou baixar os arquivos
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
