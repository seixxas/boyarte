"use client";

import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { SIDE, type MugConfig } from "@/lib/editor/model";
import type { Box } from "@/lib/editor/render";
import { MUG_CM, PRINT_CM, WRAP_FRACTION } from "@/lib/print";
import { MugModel } from "./Mug";
import { useInView } from "./useInView";

const PRINT_HEIGHT = PRINT_CM.h / MUG_CM.height;
const TURN = Math.PI * 2;
const ARC = TURN * WRAP_FRACTION;
/** giro em que o meio da arte (oposto à alça) fica de frente pra câmera */
const FRONT = Math.PI / 2;
/** giro que põe de frente o ponto x (0..1) da arte */
const angleOf = (x: number) => FRONT - (x - 0.5) * ARC;
/** descanso: desenho de frente e alça à direita, igual à caneca do topo do site */
const REST = angleOf(SIDE);
/** mesmo ângulo, pela volta mais curta a partir de `from` */
const nearest = (angle: number, from: number) => angle + Math.round((from - angle) / TURN) * TURN;

/** tira a foto da caneca de frente, mesmo se ela estiver girando ou fora da tela */
export type MugShot = () => HTMLCanvasElement | null;

/** de longe, com folga em volta: é o enquadramento que a prévia do pedido recorta */
const SHOT_CAMERA = new THREE.Vector3(0, 0.6, 3.7);

function mugColors(m: MugConfig) {
  if (m.type === "magica") return { body: "#17171F", handle: "#17171F", inside: "#17171F", magic: true };
  if (m.type === "colorida") return { body: "#FFFFFF", handle: m.color, inside: m.color, magic: false };
  return { body: "#FFFFFF", handle: "#FFFFFF", inside: "#FFFFFF", magic: false };
}

/** Caneca que descansa de frente, gira ao arrastar e vai sozinha até um ponto da arte. */
function createTurntable(setGrabbing: (on: boolean) => void) {
  let rot = REST - 0.9;
  let goal = REST;
  let sway = true;
  let drag: { x: number; t: number; v: number } | null = null;

  const move = (e: PointerEvent) => {
    if (!drag) return;
    const now = performance.now();
    const d = (e.clientX - drag.x) * 0.012;
    rot += d;
    goal = rot;
    drag = { x: e.clientX, t: now, v: (d * 1000) / Math.max(now - drag.t, 1) };
  };
  const up = () => {
    if (drag) goal = rot + THREE.MathUtils.clamp(drag.v * 0.18, -1.2, 1.2);
    drag = null;
    setGrabbing(false);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
  };
  return {
    down(e: React.PointerEvent) {
      drag = { x: e.clientX, t: performance.now(), v: 0 };
      sway = false;
      setGrabbing(true);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    },
    /** vira pra mostrar o ponto x da arte */
    focus(x: number) {
      sway = false;
      goal = nearest(angleOf(x), goal);
    },
    front() {
      sway = true;
      goal = nearest(REST, goal);
    },
    nudge(d: number) {
      sway = false;
      goal += d;
    },
    step(dt: number, time: number) {
      if (!drag) rot = THREE.MathUtils.damp(rot, goal + (sway ? Math.sin(time * 0.9) * 0.14 : 0), 5, dt);
      return rot;
    },
  };
}

/** contorno do item que está sendo editado, desenhado por cima da arte */
function drawHighlight(c: HTMLCanvasElement, b: Box | null) {
  const ctx = c.getContext("2d")!;
  const { width: W, height: H } = c;
  ctx.clearRect(0, 0, W, H);
  if (!b) return;
  const whole = b.w > W * 0.9;
  ctx.save();
  ctx.translate(whole ? W / 2 : b.cx, whole ? H / 2 : b.cy);
  if (!whole) ctx.rotate(b.rot);
  // só os cantos, pra não passar por cima do que está em volta
  const x = (whole ? W - 24 : b.w + 22) / 2;
  const y = (whole ? H - 24 : b.h + 10) / 2;
  const arm = Math.min(46, x * 0.6, y * 0.6);
  ctx.beginPath();
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ctx.moveTo(i * (x - arm), j * y);
    ctx.lineTo(i * x, j * y);
    ctx.lineTo(i * x, j * (y - arm));
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#0B0B2B";
  ctx.lineWidth = 18;
  ctx.stroke();
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.restore();
}

function StudioMug({
  art,
  version,
  mug,
  revealed,
  table,
  highlight,
  onPick,
  onShot,
  onAngle,
}: {
  art: HTMLCanvasElement;
  version: number;
  mug: MugConfig;
  revealed: boolean;
  table: ReturnType<typeof createTurntable>;
  highlight: Box | null;
  onPick?: (x: number, y: number) => void;
  onShot?: (shot: MugShot) => void;
  onAngle?: (x: number) => void;
}) {
  const turn = useRef<THREE.Group>(null);
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    onShot?.(() => {
      const g = turn.current;
      if (!g) return null;
      const keep = { rot: g.rotation.y, pos: camera.position.clone(), quat: camera.quaternion.clone() };
      const mark = g.getObjectByName("highlight");
      const cover = g.getObjectByName("cover") as THREE.Mesh | undefined;
      g.rotation.y = REST;
      if (mark) mark.visible = false;
      if (cover) cover.visible = false;
      camera.position.copy(SHOT_CAMERA);
      camera.lookAt(0, 0, 0);
      gl.render(scene, camera);
      const out = document.createElement("canvas");
      out.width = gl.domElement.width;
      out.height = gl.domElement.height;
      out.getContext("2d")!.drawImage(gl.domElement, 0, 0);
      g.rotation.y = keep.rot;
      if (mark) mark.visible = true;
      if (cover) cover.visible = true;
      camera.position.copy(keep.pos);
      camera.quaternion.copy(keep.quat);
      return out;
    });
  }, [gl, scene, camera, onShot]);

  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(art);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
  }, [art]);
  useEffect(() => {
    // three.js exige mutar a textura pra subir o canvas novo pra GPU
    // eslint-disable-next-line react-hooks/immutability
    texture.needsUpdate = true;
  }, [texture, version]);
  useEffect(() => () => texture.dispose(), [texture]);

  const mark = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = art.width;
    c.height = art.height;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    return { canvas: c, texture: t };
  }, [art]);
  useEffect(() => {
    drawHighlight(mark.canvas, highlight);
    // eslint-disable-next-line react-hooks/immutability
    mark.texture.needsUpdate = true;
  }, [mark, highlight]);
  useEffect(() => () => mark.texture.dispose(), [mark]);

  useFrame(({ clock }, dt) => {
    if (!turn.current) return;
    const r = table.step(Math.min(dt, 0.1), clock.elapsedTime);
    turn.current.rotation.y = r;
    onAngle?.(0.5 + (FRONT - nearest(r, FRONT)) / ARC);
  });
  const c = mugColors(mug);
  return (
    <group ref={turn} position={[-0.07, 0, 0]} rotation={[0.13, 0, 0]}>
      <MugModel
        {...c}
        texture={texture}
        highlight={mark.texture}
        revealed={revealed}
        wrap={WRAP_FRACTION}
        printHeight={PRINT_HEIGHT}
        onPick={onPick}
      />
    </group>
  );
}

const Chevron = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

export default function StudioScene({
  art,
  version,
  mug,
  highlight,
  focusX,
  onPick,
  onShot,
  onAngle,
}: {
  art: HTMLCanvasElement | null;
  version: number;
  mug: MugConfig;
  /** caixa do item selecionado (em px da arte): ganha contorno na caneca */
  highlight: Box | null;
  /** ponto da arte (0..1) que deve ficar de frente; null = frente da caneca */
  focusX: number | null;
  /** tocou num ponto da arte (0..1) direto na caneca; -1 = fora da arte */
  onPick?: (x: number, y: number) => void;
  /** entrega a função que fotografa a caneca de frente (prévia do pedido) */
  onShot?: (shot: MugShot) => void;
  /** ponto da arte que está de frente agora, a cada quadro */
  onAngle?: (x: number) => void;
}) {
  const [grabbing, setGrabbing] = useState(false);
  const [table] = useState(() => createTurntable(setGrabbing));
  const { ref: viewRef, inView } = useInView<HTMLDivElement>();
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (focusX === null) table.front();
    else table.focus(focusX);
  }, [table, focusX]);

  return (
    <>
      <div
        ref={viewRef}
        className="scene"
        data-grabbing={grabbing || undefined}
        onPointerDown={table.down}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
      >
        <Canvas
          flat
          frameloop={inView ? "always" : "never"}
          camera={{ position: [0, 0.48, 2.8], fov: 34 }}
          dpr={[1, 2]}
          gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
        >
          <ambientLight intensity={2.4} />
          <directionalLight position={[2.5, 4, 4]} intensity={1.1} />
          <Environment resolution={256}>
            <Lightformer form="rect" intensity={1.6} position={[0, 4, 2]} scale={[6, 1.5, 1]} />
            <Lightformer form="rect" intensity={1.4} position={[-4, 1, 1]} scale={[0.6, 4, 1]} />
          </Environment>
          {art && (
            <StudioMug
              art={art}
              version={version}
              mug={mug}
              revealed={hover || highlight !== null}
              table={table}
              highlight={highlight}
              onPick={onPick}
              onShot={onShot}
              onAngle={onAngle}
            />
          )}
          <ContactShadows position={[0, -0.58, 0]} opacity={0.4} scale={4} blur={2.2} far={2} color="#000033" />
        </Canvas>
      </div>
      <button type="button" className="turn turn--l" onClick={() => table.nudge(Math.PI / 4)} aria-label="Virar a caneca pra ver o lado esquerdo">
        <Chevron d="M15 5l-7 7 7 7" />
      </button>
      <button type="button" className="turn turn--r" onClick={() => table.nudge(-Math.PI / 4)} aria-label="Virar a caneca pra ver o lado direito">
        <Chevron d="M9 5l7 7-7 7" />
      </button>
      <button type="button" className="turn turn--front" onClick={() => table.front()}>
        Ver de frente
      </button>
    </>
  );
}
