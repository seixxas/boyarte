"use client";

import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { DESIGNS } from "@/lib/designs";
import { SITE, whatsappLink } from "@/lib/site";
import { useInView, useNear } from "./three/useInView";
import { Arrow, Cursor, Smiley, Sparkle } from "./Doodles";

const HeroScene = dynamic(() => import("./three/HeroScene"), {
  ssr: false,
  loading: () => <div className="scene scene--loading" />,
});

const AUTOPLAY_MS = 4800;
const WORD = SITE.short.split("");

export default function Hero() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cycle, setCycle] = useState(0);
  const { ref, inView } = useInView<HTMLElement>();
  const ready = useNear(ref);
  const list = useRef<HTMLDivElement>(null);
  const still = paused || !inView; // fora da tela não troca de caneca
  const design = DESIGNS[index];

  const go = useCallback((dir: number) => {
    setIndex((i) => (i + dir + DESIGNS.length) % DESIGNS.length);
    setCycle((c) => c + 1);
  }, []);
  const pick = (i: number) => {
    setIndex(i);
    setCycle((c) => c + 1);
  };

  useEffect(() => {
    if (still) return;
    const t = setTimeout(() => go(1), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [still, cycle, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  // parallax do letreiro
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const wordX = useTransform(sx, (v) => v * -18);
  const wordY = useTransform(sy, (v) => v * -10);
  const doodleX = useTransform(sx, (v) => v * 26);
  const doodleY = useTransform(sy, (v) => v * 18);

  // no celular a lista rola: mantém o modelo atual à vista
  useEffect(() => {
    const el = list.current;
    const item = el?.children[index + 1] as HTMLElement | undefined;
    if (el && item) el.scrollTo({ left: item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2, behavior: "smooth" });
  }, [index]);

  return (
    <section
      ref={ref}
      className="hero"
      onPointerMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
    >
      <header className="nav">
        <a href="#" className="nav__logo">
          {SITE.short}
          <span>canecas</span>
        </a>
        <nav className="nav__links">
          <a href="#vitrine">Vitrine</a>
          <a href="#estudio">Monte a sua</a>
          <a href="#como">Como funciona</a>
        </nav>
        <a className="btn btn--cream btn--sm" href={whatsappLink("Oi! Vim pelo site e quero uma caneca personalizada.")} target="_blank" rel="noreferrer">
          Fazer pedido
        </a>
      </header>

      <motion.h1 className="hero__word" style={{ x: wordX, y: wordY }} aria-label={SITE.name}>
        {WORD.map((ch, i) => (
          <motion.span
            key={i}
            initial={{ y: "-120%", rotate: -12, opacity: 0 }}
            animate={{ y: "0%", rotate: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 14, delay: 0.15 + i * 0.07 }}
            whileHover={{ y: "-8%", rotate: i % 2 ? 6 : -6 }}
          >
            {ch}
          </motion.span>
        ))}
      </motion.h1>

      <div className="hero__stage" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
        <svg className="hero__orbit" viewBox="0 0 600 220" aria-hidden>
          <ellipse cx="300" cy="110" rx="290" ry="96" />
        </svg>
        {ready ? <HeroScene index={index} /> : <div className="scene scene--loading" />}
        <div className="hero__hint">
          <Cursor className="hero__hint-icon" />
          arraste pra girar
        </div>
      </div>

      <motion.div className="hero__doodles" style={{ x: doodleX, y: doodleY }} aria-hidden>
        <Smiley className="doodle doodle--smiley" />
        <Sparkle className="doodle doodle--sparkle" />
        <Sparkle className="doodle doodle--sparkle2" />
      </motion.div>

      <div className="hero__info">
        <p className="eyebrow">Selecione sua caneca</p>
        <AnimatePresence mode="wait">
          <motion.div
            key={design.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
          >
            <span className="chip chip--pink">{design.tag}</span>
            <h2 className="hero__title">{design.name}</h2>
            <p className="hero__blurb">{design.blurb}</p>
          </motion.div>
        </AnimatePresence>
        <div className="hero__ctas">
          <a className="btn btn--pink" href={whatsappLink(`Oi! Quero a caneca "${design.name}" que vi no site.`)} target="_blank" rel="noreferrer">
            Quero essa
          </a>
          <a className="btn btn--ghost" href="#estudio">
            Monte a sua
          </a>
        </div>
      </div>

      <div className="hero__side" aria-hidden>
        <span className="hero__count">
          {String(index + 1).padStart(2, "0")}
          <small>/{String(DESIGNS.length).padStart(2, "0")}</small>
        </span>
        <Arrow className="hero__arrow" />
        <span className="hero__side-label">
          sublimação
          <br />
          que não desbota
        </span>
      </div>

      <div ref={list} className="select" role="tablist" aria-label="Modelos de caneca">
        <button className="select__arrow" onClick={() => go(-1)} aria-label="Anterior">
          ◀
        </button>
        {DESIGNS.map((d, i) => (
          <button
            key={d.id}
            role="tab"
            aria-selected={i === index}
            className="select__item"
            data-active={i === index || undefined}
            onClick={() => pick(i)}
            style={{ ["--swatch" as string]: d.body, ["--swatch2" as string]: d.handle }}
          >
            <span className="select__dot" />
            {d.tag}
            {i === index && !still && <span key={cycle} className="select__progress" style={{ animationDuration: `${AUTOPLAY_MS}ms` }} />}
          </button>
        ))}
        <button className="select__arrow" onClick={() => go(1)} aria-label="Próxima">
          ▶
        </button>
      </div>
    </section>
  );
}
