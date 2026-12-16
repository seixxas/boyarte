"use client";

import { Outlines } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { isLite } from "@/lib/device";
import { loadPrintFonts, PRINT_H, PRINT_W, readFonts, type Fonts } from "@/lib/designs";

const R = 0.5;
const H = 1.1;
const WALL = 0.045;
const INK = "#0B0B2B";

let fontsReady = false;

/** Gera uma CanvasTexture e redesenha quando `deps` mudam (e quando as fontes carregam). */
export function usePrintTexture(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, f: Fonts) => void,
  deps: unknown[],
) {
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = PRINT_W;
    c.height = PRINT_H;
    return c;
  }, []);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = isLite() ? 4 : 8;
    return t;
  }, [canvas]);

  useEffect(() => {
    let alive = true;
    const paint = () => {
      if (!alive) return;
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      draw(ctx, canvas.width, canvas.height, readFonts());
      // three.js exige mutar a textura pra subir o canvas novo pra GPU
      // eslint-disable-next-line react-hooks/immutability
      texture.needsUpdate = true;
    };
    paint();
    if (!fontsReady)
      loadPrintFonts().then(() => {
        fontsReady = true;
        paint();
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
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
    // a alça fica em +x (θ = π/2); a arte centraliza do lado oposto (θ = 3π/2)
    const arc = wrap ? Math.PI * 2 * wrap : Math.PI * 2;
    const start = wrap ? Math.PI * 1.5 - arc / 2 : Math.PI;
    return {
      outer: new THREE.CylinderGeometry(R, R * 0.95, H, 96, 1, true),
      inner: new THREE.CylinderGeometry(R - WALL, R * 0.95 - WALL, H * 0.98, 96, 1, true),
      print: new THREE.CylinderGeometry(R + 0.004, R * 0.95 + 0.004 + (R * 0.05 * 0.07), printH, 128, 1, true, start, arc),
      cover: new THREE.CylinderGeometry(R + 0.007, R * 0.95 + 0.007 + (R * 0.05 * 0.07), printH + 0.01, 128, 1, true),
      rim: new THREE.TorusGeometry(R - WALL / 2, WALL / 2, 16, 96),
      disc: new THREE.CircleGeometry(R * 0.95, 64),
      innerDisc: new THREE.CircleGeometry(R * 0.95 - WALL, 64),
      handle: new THREE.TorusGeometry(0.27, 0.065, 24, 64, Math.PI * 1.15),
    };
  }, [wrap, printHeight]);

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

  // o verniz (clearcoat) calcula a luz duas vezes por pixel: no celular, um brilho simples resolve
  const Glaze = (lite ? "meshStandardMaterial" : "meshPhysicalMaterial") as "meshPhysicalMaterial";
  const ceramic = lite ? { roughness: 0.22 } : { roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 };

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
      {magic && (
        <mesh name="cover" geometry={geo.cover}>
          <Glaze ref={cover} color={body} transparent opacity={1} {...ceramic} depthWrite={false} />
        </mesh>
      )}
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
          rot.current += vel.current * dt;
          vel.current = THREE.MathUtils.damp(vel.current, base, 1.6, dt);
        }
        return rot.current;
      },
      kick(v: number) {
        vel.current += v;
      },
    }),
    [bind, base],
  );

  return { ...api, api, grabbing };
}
