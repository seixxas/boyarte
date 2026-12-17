"use client";

import { Outlines } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { loadPrintFonts, PRINT_H, PRINT_W, readFonts, type MugDesign } from "@/lib/designs";

const R = 0.5;
const H = 1.1;
const WALL = 0.045;
const INK = "#0B0B2B";

/** tamanho da arte na caneca do topo; no celular ela aparece pequena e metade já basta */
const artScale = (lite: boolean) => (lite ? 0.625 : 1);

/**
 * Artes prontas na placa de vídeo. Desenhar e enviar uma arte trava a tela por um instante,
 * então cada uma é feita uma vez só, com folga, antes de a caneca precisar dela.
 */
export function useDesignTextures(designs: MugDesign[], lite: boolean) {
  const { gl, scene, camera } = useThree();
  const kit = useMemo(() => {
    const made = new Map<number, THREE.CanvasTexture>();
    const paint = (i: number) => {
      let t = made.get(i);
      if (!t) {
        const c = document.createElement("canvas");
        c.width = PRINT_W * artScale(lite);
        c.height = PRINT_H * artScale(lite);
        t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = lite ? 2 : 8;
        if (lite) {
          t.generateMipmaps = false;
          t.minFilter = THREE.LinearFilter;
        }
        made.set(i, t);
      }
      const c = t.image as HTMLCanvasElement;
      const ctx = c.getContext("2d")!;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.scale(artScale(lite), artScale(lite));
      designs[i].draw(ctx, PRINT_W, PRINT_H, readFonts());
      t.needsUpdate = true;
      gl.initTexture(t);
      return t;
    };
    return { made, paint, get: (i: number) => made.get(i) ?? paint(i) };
  }, [designs, lite, gl]);

  useEffect(() => {
    let alive = true;
    const rest = () => new Promise((r) => setTimeout(r, 120));
    (async () => {
      await loadPrintFonts();
      for (let i = 0; i < designs.length; i++) {
        if (!alive) return;
        kit.paint(i);
        await rest();
      }
      // a tampa da caneca mágica usa outro programa na placa: compila já, e não no meio do pulo
      if (alive) await gl.compileAsync(scene, camera);
    })();
    return () => {
      alive = false;
      kit.made.forEach((t) => t.dispose());
    };
  }, [kit, designs, gl, scene, camera]);

  return kit;
}

type MugProps = {
  body: string;
  handle: string;
  inside: string;
  texture: THREE.Texture;
  magic?: boolean;
  revealed?: boolean;
  /** fração da volta coberta pela arte (centrada no lado oposto à alça). Sem isso: volta inteira. */
  wrap?: number;
  /** altura da arte em fração da altura da caneca */
  printHeight?: number;
  /** contorno pulsando por cima da arte (item em edição no estúdio) */
  highlight?: THREE.Texture;
  /** clique na arte, em fração da largura / altura */
  onPick?: (x: number, y: number) => void;
  /** versão leve: verniz mais simples e contorno sem pulsar */
  lite?: boolean;
};

export function MugModel({ body, handle, inside, texture, magic, revealed, wrap, printHeight = 0.86, highlight, onPick, lite }: MugProps) {
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const cover = useRef<THREE.MeshPhysicalMaterial>(null);

  const geo = useMemo(() => {
    const printH = H * printHeight;
    const seg = lite ? 64 : 128;
    // a alça fica em +x (θ = π/2); a arte centraliza do lado oposto (θ = 3π/2)
    const arc = wrap ? Math.PI * 2 * wrap : Math.PI * 2;
    const start = wrap ? Math.PI * 1.5 - arc / 2 : Math.PI;
    return {
      outer: new THREE.CylinderGeometry(R, R * 0.95, H, seg, 1, true),
      inner: new THREE.CylinderGeometry(R - WALL, R * 0.95 - WALL, H * 0.98, seg, 1, true),
      print: new THREE.CylinderGeometry(R + 0.004, R * 0.95 + 0.004 + (R * 0.05 * 0.07), printH, seg, 1, true, start, arc),
      cover: new THREE.CylinderGeometry(R + 0.007, R * 0.95 + 0.007 + (R * 0.05 * 0.07), printH + 0.01, seg, 1, true),
      rim: new THREE.TorusGeometry(R - WALL / 2, WALL / 2, lite ? 8 : 16, seg),
      disc: new THREE.CircleGeometry(R * 0.95, 64),
      innerDisc: new THREE.CircleGeometry(R * 0.95 - WALL, 64),
      handle: new THREE.TorusGeometry(0.27, 0.065, lite ? 12 : 24, lite ? 32 : 64, Math.PI * 1.15),
    };
  }, [wrap, printHeight, lite]);

  useFrame((state, dt) => {
    if (glow.current && !lite) glow.current.opacity = 0.7 + Math.sin(state.clock.elapsedTime * 5) * 0.3;
    if (glow.current && !lite) state.invalidate();
    if (!magic || !cover.current) return;
    state.invalidate(); // a mágica aparece e some sozinha
    const t = state.clock.elapsedTime;
    const auto = Math.sin(t * 0.9) > 0.35 ? 0 : 1;
    const target = revealed ? 0 : auto;
    cover.current.opacity = THREE.MathUtils.damp(cover.current.opacity, target, 3, dt);
  });

  // verniz e reflexo do ambiente pesam em cada pixel: no celular, um brilho simples resolve
  const Glaze = (lite ? "meshPhongMaterial" : "meshPhysicalMaterial") as "meshPhysicalMaterial";
  const ceramic = lite ? ({ shininess: 70, specular: "#4a4a4a" } as object) : { roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 };

  return (
    <group>
      <mesh geometry={geo.outer}>
        <Glaze color={body} {...ceramic} side={THREE.FrontSide} />
        <Outlines thickness={0.018} color={INK} />
      </mesh>
      <mesh geometry={geo.inner}>
        <Glaze color={inside} {...ceramic} side={THREE.BackSide} />
      </mesh>
      <mesh geometry={geo.rim} position={[0, H / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <Glaze color={body} {...ceramic} />
      </mesh>
      <mesh geometry={geo.disc} position={[0, -H / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <Glaze color={body} {...ceramic} />
      </mesh>
      <mesh geometry={geo.innerDisc} position={[0, -H / 2 + 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <Glaze color={inside} {...ceramic} />
      </mesh>
      <mesh
        geometry={geo.print}
        onClick={
          onPick &&
          ((e) => {
            // arrastou pra girar: não é clique
            if (e.delta > 6 || !e.uv) return;
            e.stopPropagation();
            onPick(e.uv.x, 1 - e.uv.y);
          })
        }
      >
        <Glaze map={texture} transparent {...ceramic} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {/* sempre montada: assim já chega compilada quando a mágica aparece */}
      <mesh name="cover" geometry={geo.cover} visible={!!magic}>
        <Glaze ref={cover} color={body} transparent opacity={1} {...ceramic} depthWrite={false} />
      </mesh>
      {highlight && (
        <mesh name="highlight" geometry={geo.print} scale={[1.012, 1, 1.012]} renderOrder={3}>
          <meshBasicMaterial ref={glow} map={highlight} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      <mesh geometry={geo.handle} position={[R - 0.04, 0.02, 0]} rotation={[0, 0, -Math.PI * 0.575]}>
        <Glaze color={handle} {...ceramic} />
        <Outlines thickness={0.018} color={INK} />
      </mesh>
    </group>
  );
}

/** Estado de rotação com inércia, controlado por arrastar. */
export function useSpin(base = 0.45, start = 0) {
  const vel = useRef(base);
  const rot = useRef(start);
  const dragging = useRef(false);
  const [grabbing, setGrabbing] = useState(false);

  const bind = useMemo(() => {
    let lastX = 0;
    let lastT = 0;
    const move = (e: PointerEvent) => {
      if (!dragging.current) return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dtm = Math.max(now - lastT, 1);
      rot.current += dx * 0.012;
      vel.current = (dx * 0.012 * 1000) / dtm;
      lastX = e.clientX;
      lastT = now;
    };
    const up = () => {
      dragging.current = false;
      setGrabbing(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    return {
      onPointerDown: (e: React.PointerEvent) => {
        dragging.current = true;
        setGrabbing(true);
        // estado local do arraste, roda só no evento (não no render)
        // eslint-disable-next-line react-hooks/immutability
        lastX = e.clientX;
        lastT = performance.now();
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
      },
    };
  }, []);

  const api = useMemo(
    () => ({
      bind,
      step(dt: number) {
        if (!dragging.current) {
          rot.current += vel.current * Math.min(dt, 0.05); // quadro atrasado não vira tranco
          vel.current = THREE.MathUtils.damp(vel.current, base, 1.6, dt);
        }
        return rot.current;
      },
      /** giro do pulo: perto de `v`, acertado pra arte estar de frente (rotação 0) quando a caneca assenta */
      kick(v: number) {
        const t = 1.2;
        const reach = (1 - Math.exp(-1.6 * t)) / 1.6;
        const end = rot.current + base * t + (vel.current - base + v) * reach;
        const front = Math.round((end + 0.7) / (Math.PI * 2)) * Math.PI * 2 - 0.7; // um pouco antes: ela segue girando devagar
        vel.current += v + (front - end) / reach;
      },
    }),
    [bind, base],
  );

  return { ...api, api, grabbing };
}
