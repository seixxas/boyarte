"use client";

import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { MugConfig } from "@/lib/editor/model";
import { MUG_CM, PRINT_CM, WRAP_FRACTION } from "@/lib/print";
import { MugModel, useSpin } from "./Mug";
import { useInView } from "./useInView";

const PRINT_HEIGHT = PRINT_CM.h / MUG_CM.height;
/** giro em que o centro da arte fica de frente pra câmera */
const FRONT = Math.PI / 2 - 0.18;

/** tira a foto da caneca de frente, mesmo se ela estiver girando ou fora da tela */
export type MugShot = () => HTMLCanvasElement | null;

function mugColors(m: MugConfig) {
  if (m.type === "magica") return { body: "#17171F", handle: "#17171F", inside: "#17171F", magic: true };
  if (m.type === "colorida") return { body: "#FFFFFF", handle: m.color, inside: m.color, magic: false };
  return { body: "#FFFFFF", handle: "#FFFFFF", inside: "#FFFFFF", magic: false };
}

function StudioMug({
  art,
  version,
  mug,
  revealed,
  spin,
  onShot,
}: {
  art: HTMLCanvasElement;
  version: number;
  mug: MugConfig;
  revealed: boolean;
  spin: ReturnType<typeof useSpin>["api"];
  onShot?: (shot: MugShot) => void;
}) {
  const turn = useRef<THREE.Group>(null);
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    onShot?.(() => {
      const g = turn.current;
      if (!g) return null;
      const keep = g.rotation.y;
      g.rotation.y = FRONT;
      gl.render(scene, camera);
      const out = document.createElement("canvas");
      out.width = gl.domElement.width;
      out.height = gl.domElement.height;
      out.getContext("2d")!.drawImage(gl.domElement, 0, 0);
      g.rotation.y = keep;
      return out;
    });
  }, [gl, scene, camera, onShot]);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(art);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [art]);
  useEffect(() => {
    // three.js exige mutar a textura pra subir o canvas novo pra GPU
    // eslint-disable-next-line react-hooks/immutability
    texture.needsUpdate = true;
  }, [texture, version]);
  useEffect(() => () => texture.dispose(), [texture]);

  useFrame((_, dt) => {
    if (turn.current) turn.current.rotation.y = spin.step(dt);
  });
  const c = mugColors(mug);
  return (
    <group ref={turn} rotation={[0.1, 0, 0]}>
      <MugModel {...c} texture={texture} revealed={revealed} wrap={WRAP_FRACTION} printHeight={PRINT_HEIGHT} />
    </group>
  );
}

export default function StudioScene({
  art,
  version,
  mug,
  onShot,
}: {
  art: HTMLCanvasElement | null;
  version: number;
  mug: MugConfig;
  /** entrega a função que fotografa a caneca de frente (prévia do pedido) */
  onShot?: (shot: MugShot) => void;
}) {
  // começa de frente, girando devagar
  const spin = useSpin(0.3, FRONT - 0.5);
  const { ref: viewRef, inView } = useInView<HTMLDivElement>();
  const [hover, setHover] = useState(false);
  return (
    <div
      ref={viewRef}
      className="scene"
      data-grabbing={spin.grabbing || undefined}
      onPointerDown={spin.bind.onPointerDown}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <Canvas
        frameloop={inView ? "always" : "never"}
        camera={{ position: [0, 0.4, 3.7], fov: 34 }}
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[3, 4, 3]} intensity={1.5} />
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={3} position={[0, 3, 3]} scale={[6, 2, 1]} />
          <Lightformer form="ring" intensity={2} color="#FC3B7F" position={[-3, 1, 2]} scale={2} />
        </Environment>
        {art && <StudioMug art={art} version={version} mug={mug} revealed={hover} spin={spin.api} onShot={onShot} />}
        <ContactShadows position={[0, -0.6, 0]} opacity={0.35} scale={4} blur={2.4} far={2} color="#000033" />
      </Canvas>
    </div>
  );
}
