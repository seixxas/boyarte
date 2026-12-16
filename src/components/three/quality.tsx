"use client";

import { useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { isLite } from "@/lib/device";

/** nitidez do 3D: começa no teto do aparelho e cai se ele não der conta */
export function useDpr() {
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, isLite() ? 1.75 : 2));
  const drop = useCallback(() => setDpr((d) => Math.max(1, d * 0.75)), []);
  return { dpr, drop };
}

/** mede os quadros e chama `onSlow` quando a média fica abaixo de 35 por segundo */
export function FrameWatch({ onSlow }: { onSlow: () => void }) {
  const s = useRef({ n: -15, t: 0 }); // os primeiros quadros são de carregamento, não contam
  useFrame((_, dt) => {
    const m = s.current;
    if (dt > 1) return; // estava pausado
    if (++m.n <= 0) return;
    m.t += dt;
    if (m.n < 24) return;
    if (m.t / m.n > 1 / 35) onSlow();
    m.n = 0;
    m.t = 0;
  });
  return null;
}

/** sombra no chão pronta (um degradê), em vez de recalcular a sombra a cada quadro */
export function SoftShadow({ y, opacity, size = 1.9 }: { y: number; opacity: number; size?: number }) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,51,1)");
    g.addColorStop(0.45, "rgba(0,0,51,.8)");
    g.addColorStop(0.75, "rgba(0,0,51,.25)");
    g.addColorStop(1, "rgba(0,0,51,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
