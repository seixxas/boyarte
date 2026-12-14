import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { orderCode, orderFiles } from "@/lib/order";
import { PRINT_CM, PRINT_DPI, PRINT_PX } from "@/lib/print";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const f = await orderFiles(id);
  // o WhatsApp precisa do endereço completo da imagem pra mostrar a prévia
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto")?.split(",")[0] ?? "https";
  const base = host ? `${proto}://${host}` : "";
  const title = `Pedido ${orderCode(id)} · Canecas Boyarte`;
  const description = `Prévia da caneca e arte pronta pra imprimir (${PRINT_CM.w}×${PRINT_CM.h} cm).`;
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      images: f?.mock ? [{ url: base + f.mock, width: 1080, height: 1240, alt: "Prévia da caneca" }] : [],
    },
  };
}

export default async function OrderPage({ params }: Props) {
  const { id } = await params;
  const f = await orderFiles(id);
  if (!f) notFound();
  const code = orderCode(id);

  return (
    <main className="order">
      <div className="order__box">
        <p className="eyebrow eyebrow--cobalt">Canecas Boyarte · pedido {code}</p>
        <h1 className="order__title">Assim a caneca vai ficar</h1>
        {f.mock && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="order__mock" src={f.mock} alt="Prévia da caneca" />
        )}
        {f.art && (
          <section className="order__art">
            <h2>Arte pra impressão</h2>
            <p>
              {PRINT_CM.w} × {PRINT_CM.h} cm · {PRINT_PX.w}×{PRINT_PX.h} px · {PRINT_DPI} DPI
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.art} alt="Arte de impressão 20 por 7 centímetros" />
            <a className="btn btn--pink btn--block" href={`${f.art}?download=1`}>
              Baixar arte (PNG {PRINT_CM.w}×{PRINT_CM.h} cm)
            </a>
          </section>
        )}
        <p className="order__date">
          Enviado em {fmt(f.at)}. A arte fica disponível até {fmt(f.until)}, depois é apagada.
        </p>
      </div>
    </main>
  );
}

const fmt = (d: Date) =>
  d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
