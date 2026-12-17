"use client";

import { Environment, Float, Lightformer } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { isLite } from "@/lib/device";
import { DESIGNS } from "@/lib/designs";
import { MugModel, useDesignTextures, useSpin } from "./Mug";
import { FrameWatch, SoftShadow, useDpr } from "./quality";
import { useInView } from "./useInView";

// quadro atrasado: a animação espera em vez de pular um pedaço
gsap.ticker.lagSmoothing(80, 16);

function Stage({ index, revealed, spin, lite }: { lite: boolean; index: number; revealed: boolean; spin: ReturnType<typeof useSpin>["api"] }) {
  const squash = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const [shown, setShown] = useState(index);
  const design = DESIGNS[shown];
  const art = useDesignTextures(DESIGNS, lite);
  const texture = art.get(shown);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const g = squash.current;
    if (!g) return;
    art.get(index); // se ainda não deu tempo de preparar, faz antes de sair do chão
    // no celular a área 3D é baixa: pulo menor pra caneca não ser cortada em cima
    spin.kick(lite ? 9 : 16);
    const tl = gsap.timeline();
    tl.to(g.scale, { x: 1.25, y: 0.72, z: 1.25, duration: 0.14, ease: "power2.in" })
      .to(g.position, { y: lite ? 0.24 : 0.7, duration: 0.28, ease: "power2.out" }, ">")
      .to(g.scale, { x: 0.85, y: lite ? 1.1 : 1.2, z: 0.85, duration: 0.2 }, "<")
      .call(() => setShown(index))
      .to(g.position, { y: 0, duration: 0.3, ease: "power2.in" })
      .to(g.scale, { x: 1.18, y: 0.82, z: 1.18, duration: 0.1 })
      .to(g.scale, { x: 1, y: 1, z: 1, duration: 0.7, ease: "elastic.out(1.1, 0.35)" });
    return () => {
      tl.kill();
    };
  }, [index, spin, lite, art]);

  useFrame((_, dt) => {
    if (turn.current) turn.current.rotation.y = spin.step(dt);
  });

  return (
    <group ref={squash} position={[0, 0, 0]}>
      <group ref={turn} rotation={[0.12, 0, 0]}>
        <MugModel body={design.body} handle={design.handle} inside={design.inside} texture={texture} magic={design.magic} revealed={revealed} lite={lite} />
      </group>
    </group>
  );
}

export default function HeroScene({ index }: { index: number }) {
  const spin = useSpin(0.5);
  const { ref: viewRef, inView } = useInView<HTMLDivElement>();
  const [revealed, setRevealed] = useState(false);
  const [lite] = useState(isLite);
  const { dpr, drop } = useDpr();

  return (
    <div
      ref={viewRef}
      className="scene"
      data-grabbing={spin.grabbing || undefined}
      onPointerDown={spin.bind.onPointerDown}
      onPointerEnter={() => setRevealed(true)}
      onPointerLeave={() => setRevealed(false)}
    >
      <Canvas flat frameloop={inView ? "always" : "never"} camera={{ position: [0, 0.55, 3.6], fov: 34 }} dpr={dpr} gl={{ alpha: true, antialias: true }}>
        <FrameWatch onSlow={drop} />
        <ambientLight intensity={lite ? 2.5 : 1.7} />
        <directionalLight position={[3, 4, 3]} intensity={lite ? 1.5 : 1.2} />
        <directionalLight position={[-4, 1, -2]} intensity={1.2} color="#FC3B7F" />
        {!lite && (
          <Environment resolution={256}>
            <Lightformer form="rect" intensity={1.8} position={[0, 3, 3]} scale={[6, 2, 1]} />
            <Lightformer form="rect" intensity={1} color="#FC3B7F" position={[-4, 0, 1]} rotation-y={Math.PI / 2} scale={[4, 4, 1]} />
            <Lightformer form="ring" intensity={2} color="#FEF1CF" position={[3, 1, 2]} scale={2} />
          </Environment>
        )}
        <Float speed={2.2} rotationIntensity={0.25} floatIntensity={0.6} floatingRange={[-0.06, 0.06]}>
          <group position={[0, 0.05, 0]}>
            <Stage index={index} revealed={revealed} spin={spin.api} lite={lite} />
          </group>
        </Float>
        <SoftShadow y={-0.72} opacity={0.45} />
      </Canvas>
    </div>
  );
}
