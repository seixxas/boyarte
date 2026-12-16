"use client";

import { ContactShadows, Environment, Float, Lightformer } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { DESIGNS } from "@/lib/designs";
import { MugModel, usePrintTexture, useSpin } from "./Mug";
import { useInView } from "./useInView";

function Stage({ index, revealed, spin }: { index: number; revealed: boolean; spin: ReturnType<typeof useSpin>["api"] }) {
  const squash = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const [shown, setShown] = useState(index);
  const design = DESIGNS[shown];
  const texture = usePrintTexture(design.draw, [shown]);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const g = squash.current;
    if (!g) return;
    spin.kick(16);
    const tl = gsap.timeline();
    tl.to(g.scale, { x: 1.25, y: 0.72, z: 1.25, duration: 0.14, ease: "power2.in" })
      .to(g.position, { y: 0.7, duration: 0.28, ease: "power2.out" }, ">")
      .to(g.scale, { x: 0.85, y: 1.2, z: 0.85, duration: 0.2 }, "<")
      .call(() => setShown(index))
      .to(g.position, { y: 0, duration: 0.3, ease: "power2.in" })
      .to(g.scale, { x: 1.18, y: 0.82, z: 1.18, duration: 0.1 })
      .to(g.scale, { x: 1, y: 1, z: 1, duration: 0.7, ease: "elastic.out(1.1, 0.35)" });
    return () => {
      tl.kill();
    };
  }, [index, spin]);

  useFrame((_, dt) => {
    if (turn.current) turn.current.rotation.y = spin.step(dt);
  });

  return (
    <group ref={squash} position={[0, 0, 0]}>
      <group ref={turn} rotation={[0.12, 0, 0]}>
        <MugModel body={design.body} handle={design.handle} inside={design.inside} texture={texture} magic={design.magic} revealed={revealed} />
      </group>
    </group>
  );
}

export default function HeroScene({ index }: { index: number }) {
  const spin = useSpin(0.5);
  const { ref: viewRef, inView } = useInView<HTMLDivElement>();
  const [revealed, setRevealed] = useState(false);

  return (
    <div
      ref={viewRef}
      className="scene"
      data-grabbing={spin.grabbing || undefined}
      onPointerDown={spin.bind.onPointerDown}
      onPointerEnter={() => setRevealed(true)}
      onPointerLeave={() => setRevealed(false)}
    >
      <Canvas flat frameloop={inView ? "always" : "never"} camera={{ position: [0, 0.55, 3.6], fov: 34 }} dpr={[1, 2]} gl={{ alpha: true, antialias: true }} shadows>
        <ambientLight intensity={1.7} />
        <directionalLight position={[3, 4, 3]} intensity={1.2} castShadow />
        <directionalLight position={[-4, 1, -2]} intensity={1.2} color="#FC3B7F" />
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={1.8} position={[0, 3, 3]} scale={[6, 2, 1]} />
          <Lightformer form="rect" intensity={1} color="#FC3B7F" position={[-4, 0, 1]} rotation-y={Math.PI / 2} scale={[4, 4, 1]} />
          <Lightformer form="ring" intensity={2} color="#FEF1CF" position={[3, 1, 2]} scale={2} />
        </Environment>
        <Float speed={2.2} rotationIntensity={0.25} floatIntensity={0.6} floatingRange={[-0.06, 0.06]}>
          <group position={[0, 0.05, 0]}>
            <Stage index={index} revealed={revealed} spin={spin.api} />
          </group>
        </Float>
        <ContactShadows position={[0, -0.72, 0]} opacity={0.45} scale={4} blur={2.6} far={2} color="#000033" />
      </Canvas>
    </div>
  );
}
