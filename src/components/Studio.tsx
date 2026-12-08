import { Squiggle } from "./Doodles";
import Editor from "./studio/Editor";

export default function Studio() {
  return (
    <section className="studio" id="estudio">
      <div className="studio__head">
        <p className="eyebrow eyebrow--cobalt">Estúdio</p>
        <h2 className="section-title">
          Monte a sua <Squiggle className="studio__squiggle" />
        </h2>
        <p className="section-sub">
          Escolha um modelo pronto ou monte do zero: textos, fotos, figurinhas, cores. A caneca 3D muda na hora e a arte já sai no tamanho
          de impressão (20 × 7 cm). Gostou? Manda pra gente no WhatsApp.
        </p>
      </div>
      <Editor />
    </section>
  );
}
