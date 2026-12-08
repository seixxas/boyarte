"use client";

import { motion } from "motion/react";

const STEPS = [
  { n: "01", t: "Você escolhe", d: "Um modelo da vitrine, uma ideia sua ou o que montou no estúdio.", c: "pink" },
  { n: "02", t: "A gente cria", d: "Mandamos a arte pra você aprovar. Ajusta quantas vezes precisar.", c: "cream" },
  { n: "03", t: "Sai do forno", d: "Sublimação em alta temperatura: a estampa não desbota nem sai na lavagem.", c: "cobalt" },
];

const SPECS = [
  ["325 ml", "cerâmica"],
  ["360°", "estampa total"],
  ["1 un.", "sem pedido mínimo"],
  ["100%", "arte aprovada"],
];

export default function HowItWorks() {
  return (
    <section className="how" id="como">
      <div className="how__head">
        <p className="eyebrow eyebrow--cobalt">Como funciona</p>
        <h2 className="section-title">Três passos, zero dor de cabeça</h2>
      </div>
      <div className="how__steps">
        {STEPS.map((s, i) => (
          <motion.article
            key={s.n}
            className={`step step--${s.c}`}
            initial={{ y: 80, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ type: "spring", stiffness: 120, damping: 14, delay: i * 0.12 }}
          >
            <span className="step__n">{s.n}</span>
            <h3>{s.t}</h3>
            <p>{s.d}</p>
          </motion.article>
        ))}
      </div>
      <dl className="specs">
        {SPECS.map(([a, b]) => (
          <div key={a}>
            <dt>{a}</dt>
            <dd>{b}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
