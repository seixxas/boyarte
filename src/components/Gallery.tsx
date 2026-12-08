"use client";

import { motion } from "motion/react";
import Image from "next/image";

// Fotos provisórias (Unsplash/Pexels, licença livre). Troque pelas fotos reais do cliente em /public/vitrine.
const PHOTOS = [
  { src: "https://images.unsplash.com/photo-1680337673561-531bca1cf5b7", tag: "Minimal", label: "Coração de traço", tone: "pink" },
  { src: "https://images.unsplash.com/photo-1714928829549-b6d9964e7459", tag: "Aniversário", label: "Happy Birthday", tone: "cream" },
  { src: "https://images.unsplash.com/photo-1573317004357-91bfead79b7c", tag: "Coleção", label: "Kit colorido", tone: "cobalt" },
  { src: "https://images.unsplash.com/photo-1724905136845-b56958ce82cf", tag: "Casal", label: "Par que combina", tone: "cream" },
  { src: "https://images.pexels.com/photos/7005032/pexels-photo-7005032.jpeg", tag: "Datas", label: "Dia dos Pais", tone: "pink" },
  { src: "https://images.unsplash.com/photo-1608620190795-27acc9b669e3", tag: "Esmaltada", label: "Camping azul", tone: "cobalt" },
  { src: "https://images.unsplash.com/photo-1720698992880-ae93ea16aac9", tag: "Frases", label: "Happiness", tone: "pink" },
  { src: "https://images.pexels.com/photos/3747154/pexels-photo-3747154.jpeg", tag: "Frases", label: "Rosa babe", tone: "cream" },
];

export default function Gallery() {
  return (
    <section className="gallery" id="vitrine">
      <div className="gallery__head">
        <p className="eyebrow">Vitrine</p>
        <h2 className="section-title section-title--cream">Já saiu do forno</h2>
        <p className="section-sub section-sub--cream">Alguns trabalhos pra você ter ideia. Tudo dá pra adaptar: cor, nome, frase, foto.</p>
      </div>
      <div className="gallery__grid">
        {PHOTOS.map((p, i) => (
          <motion.figure
            key={p.src}
            className={`card card--${p.tone}`}
            initial={{ y: 60, opacity: 0, rotate: i % 2 ? 4 : -4 }}
            whileInView={{ y: 0, opacity: 1, rotate: i % 3 === 0 ? -1.5 : i % 3 === 1 ? 1 : 0 }}
            whileHover={{ y: -10, rotate: i % 2 ? 3 : -3, scale: 1.03 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ type: "spring", stiffness: 160, damping: 16 }}
          >
            <div className="card__img">
              <Image src={p.src} alt={p.label} fill sizes="(max-width: 700px) 50vw, 25vw" />
            </div>
            <figcaption>
              <span className="chip">{p.tag}</span>
              {p.label}
            </figcaption>
          </motion.figure>
        ))}
      </div>
    </section>
  );
}
