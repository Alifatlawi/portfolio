"use client";

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { DWELL, STOPS, type ScreenKey } from "./stops";
import { makeScreenTexture } from "./screen-textures";

export const MODEL_URL = "/models/workspace.glb";

const FOV = 30;
// Wide hero shot, derived from the Blender camera's hero pose (Z-up → Y-up).
const OVERVIEW_POS = new THREE.Vector3(-0.95, 1.62, 3.05);
const OVERVIEW_TARGET = new THREE.Vector3(0.1, 1.0, -0.12);
// Room kept clear around a docked screen: header above, tour index (or,
// on phones, the chapter caption) below.
const DOCK_MARGIN = {
  tour: { x: 120, top: 104, bottom: 84 },
  flight: { x: 16, top: 76, bottom: 150 },
  still: { x: 0, top: 0, bottom: 0 },
};
// Within this distance of a stop the panel is live (clickable, focusable).
export const LIVE = DWELL * 0.6;
const INTRO_MS = 1800;

/**
 * tour: desktop, live DOM panels inside the screens, cursor lean.
 * flight: phones and tablets, same scroll-driven camera, painted screens.
 * still: the wide shot only, painted screens.
 */
export type StageMode = "tour" | "flight" | "still";

export type StageHandles = {
  /** Scroll-driven tour position, 0 … STOPS.length-1 (below 0 = still
      approaching the wide shot). Written by the page. */
  progress: React.MutableRefObject<number>;
  /** DOM panel wrapper per stop index (index 0 unused). */
  panels: React.MutableRefObject<(HTMLDivElement | null)[]>;
  /** Hero copy, faded out as the camera leaves the wide shot. */
  hero: React.MutableRefObject<HTMLDivElement | null>;
  /** Called with the stop nearest the camera when it changes. */
  onStop?: (index: number) => void;
};

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/** Lights the near-black model with a local studio room (no CDN HDRI). */
function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.85;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

// Writes transparent pixels wherever a screen is visible, so the live DOM
// panel placed *behind* the canvas shows through, and anything in front of
// the screen (a lid, a monitor edge) still covers it.
const PUNCH = new THREE.MeshBasicMaterial({
  color: 0x000000,
  transparent: true,
  opacity: 0,
  blending: THREE.NoBlending,
  depthWrite: true,
  toneMapped: false,
});

type Pose = { pos: THREE.Vector3; target: THREE.Vector3; film: number };

function useDesk(punch: boolean) {
  const { scene } = useGLTF(MODEL_URL);
  const invalidate = useThree((s) => s.invalidate);

  // Tour: screens become windows onto the live panels. Still: our own
  // painted pictures replace the placeholder images.
  useEffect(() => {
    let cancelled = false;
    const made: THREE.Texture[] = [];
    const mats: THREE.Material[] = [];
    const meshes = STOPS.map((s) => (s.mesh ? (scene.getObjectByName(s.mesh) as THREE.Mesh | undefined) : undefined));
    const originals = meshes.map((m) => m?.material);
    const restore = () => meshes.forEach((m, i) => m && originals[i] && (m.material = originals[i]!));

    if (punch) {
      meshes.forEach((m) => {
        if (!m) return;
        m.material = PUNCH;
        m.renderOrder = 10; // after opaque parts, so nothing behind repaints it
      });
      invalidate();
    } else {
      const fonts = (document as any).fonts;
      Promise.all([fonts?.load?.('600 40px "Bricolage Grotesque"'), fonts?.load?.('400 20px "JetBrains Mono"')])
        .catch(() => {})
        .then(() => {
          if (cancelled) return;
          meshes.forEach((m, i) => {
            if (!m) return;
            const tex = makeScreenTexture(STOPS[i].key as ScreenKey);
            made.push(tex);
            // Unlit, so a square-on view doesn't wash it out with the
            // studio reflection.
            const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
            mats.push(mat);
            m.material = mat;
          });
          invalidate();
        });
    }
    return () => {
      cancelled = true;
      restore();
      made.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    };
  }, [scene, invalidate, punch]);

  // Static by design: no spinning fans or cycling RGB.
  useLayoutEffect(() => {
    scene.updateMatrixWorld(true);
  }, [scene]);

  return scene;
}

/** World-space rectangle of each screen plane. */
function screenFrames(scene: THREE.Object3D) {
  return STOPS.map((s) => {
    if (!s.mesh) return null;
    const mesh = scene.getObjectByName(s.mesh) as THREE.Mesh | undefined;
    if (!mesh) return null;
    mesh.geometry.computeBoundingBox();
    const bb = mesh.geometry.boundingBox!;
    const w = bb.max.x - bb.min.x;
    const h = bb.max.y - bb.min.y;
    const m = mesh.matrixWorld;
    const center = new THREE.Vector3((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, 0).applyMatrix4(m);
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(m);
    if (normal.z < 0) normal.negate();
    // Top-left, top-right, bottom-right, bottom-left, as the panel sees them.
    const corners = [
      new THREE.Vector3(bb.min.x, bb.max.y, 0),
      new THREE.Vector3(bb.max.x, bb.max.y, 0),
      new THREE.Vector3(bb.max.x, bb.min.y, 0),
      new THREE.Vector3(bb.min.x, bb.min.y, 0),
    ].map((v) => v.applyMatrix4(m));
    return { w, h, center, normal, corners };
  });
}

/**
 * CSS matrix3d that maps a w×h box onto the quad p0..p3 (TL, TR, BR, BL):
 * the projective "unit square to quad" transform, scaled to the box.
 */
function quadMatrix(w: number, h: number, p: number[][]) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let g = 0, k = 0;
  const den = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) {
    g = (dx3 * dy2 - dx2 * dy3) / den;
    k = (dx1 * dy3 - dx3 * dy1) / den;
  }
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + k * y3, f = y0;
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${k / h},0,0,1,0,${c},${f},0,1)`;
}

function Rig({ handles, mode }: { handles: StageHandles; mode: StageMode }) {
  const tour = mode === "tour";
  const driven = mode !== "still";
  const scene = useDesk(tour);
  const { camera, size, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const shown = useRef(handles.progress.current);
  const lastStop = useRef(-1);
  const start = useRef<number | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const lean = useRef({ x: 0, y: 0 });
  const frames = useMemo(() => screenFrames(scene), [scene]);

  const poses: Pose[] = useMemo(() => {
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const aspect = size.width / size.height;
    // Wide shot: the desk centres in the free space right of the hero copy,
    // measured, so it holds from 1024 to ultrawide. At film 0 the desk sits
    // ~0.05h left of centre and spans ~0.86h; when the free space is
    // narrower than that, the camera backs off until it fits. A film unit
    // moves the image h / (2·tan(fov/2)·35) px.
    // Phones and tablets: far enough back that the whole desk fits the width.
    let back =
      mode === "flight"
        ? Math.max(1.38, 1.3 / aspect)
        : (tour ? 1.38 : 1) * (aspect < 1.3 ? 1 + (1.3 - aspect) * 1.1 : 1);
    let wideFilm = 0;
    const copy = tour ? handles.hero.current?.querySelector<HTMLElement>("[data-hero-copy]") : null;
    if (copy && aspect > 1.25) {
      const W = size.width;
      const H = size.height;
      const copyRight = copy.getBoundingClientRect().right;
      const free = W - copyRight - W * 0.04;
      const fit = Math.max(1, (0.86 * H) / free);
      back *= fit;
      const natural = W / 2 - (0.05 * H) / fit;
      const want = Math.min((copyRight + W) / 2, W - (0.43 * H) / fit - W * 0.02);
      wideFilm = -Math.max(0, want - natural) * ((2 * tanHalf * 35) / H);
    }
    // Short landscape phones get a smaller caption, so less room below.
    const margin = mode === "flight" && size.height < 500 ? { ...DOCK_MARGIN.flight, bottom: 108 } : DOCK_MARGIN[mode];
    // Centre on the free area between the margins, not the viewport.
    const centred = (target: THREE.Vector3, dist: number, normal: THREE.Vector3) => {
      const shiftPx = (margin.top - margin.bottom) / 2;
      const worldPerPx = (2 * dist * tanHalf) / size.height;
      const up = new THREE.Vector3(0, 1, 0).sub(normal.clone().multiplyScalar(normal.y)).normalize();
      return target.clone().add(up.multiplyScalar(shiftPx * worldPerPx));
    };
    const overviewDir = OVERVIEW_POS.clone().sub(OVERVIEW_TARGET);
    const overviewTarget =
      mode === "flight" ? centred(OVERVIEW_TARGET, overviewDir.length() * back, overviewDir.clone().normalize()) : OVERVIEW_TARGET.clone();
    const overview: Pose = {
      pos: overviewTarget.clone().add(overviewDir.multiplyScalar(back)),
      target: overviewTarget,
      film: wideFilm,
    };
    return STOPS.map((s, i) => {
      const f = frames[i];
      if (!f) return overview;
      const availW = size.width - margin.x * 2;
      const availH = size.height - margin.top - margin.bottom;
      const px = Math.min(availH, availW * (f.h / f.w)); // projected height in px
      const dist = (f.h / 2 / tanHalf) * (size.height / px);
      const target = centred(f.center, dist, f.normal);
      return { pos: target.clone().add(f.normal.clone().multiplyScalar(dist)), target, film: 0 };
    });
  }, [frames, size.width, size.height, tour, mode, handles]);

  useEffect(() => {
    // Redraw only when the tour position moves: on phones most scrolling
    // happens while a section covers the canvas.
    // Checked a frame later: the page's own scroll listener, which writes
    // the position, is registered after this one.
    let last = handles.progress.current;
    let queued = 0;
    const kick = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (handles.progress.current === last) return;
        last = handles.progress.current;
        invalidate();
      });
    };
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
      invalidate();
    };
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", invalidate as () => void);
    if (tour) window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", invalidate as () => void);
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(queued);
    };
  }, [invalidate, tour, handles]);

  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTarget = useMemo(() => new THREE.Vector3(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const toCam = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, dt) => {
    const step = Math.min(dt, 0.05);
    const goal = driven ? handles.progress.current : 0;
    shown.current += (goal - shown.current) * (1 - Math.exp(-step * 7));
    let moving = Math.abs(goal - shown.current) >= 0.0005;
    if (!moving) shown.current = goal;
    const p = shown.current;

    // Camera: hold still near each stop, travel between them.
    const i = Math.min(STOPS.length - 2, Math.max(0, Math.floor(p)));
    const u = p - i;
    const e = easeInOut(smoothstep(DWELL, 1 - DWELL, u));
    const a = poses[i];
    const b = poses[i + 1];
    tmpPos.lerpVectors(a.pos, b.pos, e);
    tmpTarget.lerpVectors(a.target, b.target, e);
    // Pull back mid-flight so the path clears the monitors between screens.
    const pull = Math.sin(Math.PI * e) * (i === 0 ? 0.15 : tour ? 0.4 : 0.22);
    tmpPos.lerp(poses[0].pos, pull);
    tmpTarget.lerp(poses[0].target, pull * 0.5);
    // Before the wide shot (phones): the camera dollies in from further out
    // and higher up as the desk scrolls into view.
    if (p < 0) {
      const back = -p;
      tmpPos.addScaledVector(v.copy(tmpPos).sub(tmpTarget), back * 0.55);
      tmpPos.y += back * 0.6;
    }

    if (tour) {
      // One settle on load: the camera drifts in from a little further out.
      if (start.current === null) start.current = state.clock.elapsedTime;
      const t = Math.min(1, ((state.clock.elapsedTime - start.current) * 1000) / INTRO_MS);
      const settle = 1 - easeOutExpo(t);
      if (t < 1) moving = true;
      // A slight lean toward the cursor in the wide shot only; it is exactly
      // zero before any panel becomes live, so click targets never drift.
      const heroWeight = 1 - smoothstep(0, LIVE, p);
      const kLean = 1 - Math.exp(-step * 4);
      lean.current.x += (pointer.current.x * heroWeight - lean.current.x) * kLean;
      lean.current.y += (pointer.current.y * heroWeight - lean.current.y) * kLean;
      if (Math.abs(pointer.current.x * heroWeight - lean.current.x) > 0.001 || Math.abs(pointer.current.y * heroWeight - lean.current.y) > 0.001) moving = true;
      const away = tmpPos.clone().sub(tmpTarget);
      tmpPos.addScaledVector(away, settle * 0.22 * heroWeight);
      tmpPos.y += settle * 0.18 * heroWeight;
      const side = new THREE.Vector3().crossVectors(away, cam.up).normalize();
      tmpPos.addScaledVector(side, -lean.current.x * 0.12 * heroWeight);
      tmpPos.y += lean.current.y * 0.06 * heroWeight;
    }

    cam.position.copy(tmpPos);
    cam.lookAt(tmpTarget);
    const film = THREE.MathUtils.lerp(a.film, b.film, e);
    if (cam.filmOffset !== film) {
      cam.filmOffset = film;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
    if (moving) invalidate();

    // Hero copy fades as the camera leaves the wide shot.
    if (handles.hero.current) {
      const o = 1 - smoothstep(0.06, DWELL, p);
      handles.hero.current.style.opacity = String(o);
      handles.hero.current.style.visibility = o < 0.01 ? "hidden" : "visible";
    }

    if (mode === "flight") {
      const nearest = Math.max(0, Math.round(p));
      if (nearest !== lastStop.current) {
        lastStop.current = nearest;
        handles.onStop?.(nearest);
      }
    }
    if (!tour) return;

    // Live panels: always mapped onto their screen. Docked, a plain
    // translate + scale keeps text crisp; otherwise a perspective map.
    const ranked: { el: HTMLDivElement; d: number }[] = [];
    STOPS.forEach((s, idx) => {
      const el = handles.panels.current[idx];
      const f = frames[idx];
      if (!el || !f) return;
      toCam.copy(cam.position).sub(f.center);
      let visible = toCam.dot(f.normal) > 0;
      const pts: number[][] = [];
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      if (visible) {
        for (const c of f.corners) {
          // Behind the camera, projection mirrors; hide instead.
          if (v.copy(c).applyMatrix4(cam.matrixWorldInverse).z > -cam.near) {
            visible = false;
            break;
          }
          v.copy(c).project(cam);
          const x = (v.x * 0.5 + 0.5) * size.width;
          const y = (-v.y * 0.5 + 0.5) * size.height;
          pts.push([x, y]);
          minX = Math.min(minX, x); maxX = Math.max(maxX, x);
          minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        }
      }
      if (visible && (maxX < 0 || minX > size.width || maxY < 0 || minY > size.height)) visible = false;
      if (!visible) {
        if (el.style.visibility !== "hidden") el.style.visibility = "hidden";
        el.dataset.live = "false";
        return;
      }
      const dist = Math.abs(p - idx);
      el.style.transform =
        dist < DWELL
          ? `translate3d(${minX}px, ${minY}px, 0) scale(${(maxX - minX) / s.base[0]})`
          : quadMatrix(s.base[0], s.base[1], pts);
      el.style.visibility = "visible";
      const live = dist < LIVE;
      if (el.dataset.live !== String(live)) {
        el.dataset.live = String(live);
        const content = el.firstElementChild as HTMLElement | null;
        if (live) content?.removeAttribute("inert");
        else content?.setAttribute("inert", "");
      }
      ranked.push({ el, d: toCam.length() });
    });
    // Nearer screens paint on top where panels overlap.
    ranked.sort((x, y) => y.d - x.d).forEach((r, n) => (r.el.style.zIndex = String(n + 1)));

    const nearest = Math.round(p);
    if (nearest !== lastStop.current) {
      lastStop.current = nearest;
      handles.onStop?.(nearest);
    }
  });

  return <primitive object={scene} />;
}

/** Soft ground shadow: a blurred footprint painted once onto a floor plane.
    Static and cheap, so the desk sits on the page instead of floating. */
function Ground() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d")!;
    ctx.filter = "blur(38px)";
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(150, 128, 724, 256); // under the desk top (x ±0.95, z ±0.35)
    ctx.filter = "blur(10px)";
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    // Under each leg (x ±0.91, z ±0.29), darker where it touches.
    [[153, 142], [153, 370], [871, 142], [871, 370]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.ellipse(x, y, 30, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, 0]} renderOrder={-1}>
      <planeGeometry args={[2.6, 1.3]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} color="#3a2216" />
    </mesh>
  );
}

export default function DeskStage({ handles, mode, onReady }: { handles: StageHandles; mode: StageMode; onReady?: () => void }) {
  return (
    <Canvas
      className="!absolute inset-0"
      style={{ pointerEvents: "none" }}
      frameloop="demand"
      dpr={mode === "tour" ? [1, 1.75] : [1, 1.5]}
      gl={{ antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" }}
      camera={{ position: OVERVIEW_POS.toArray(), fov: FOV, near: 0.03, far: 40 }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-hidden
    >
      <StudioEnvironment />
      {/* Warm key from the upper left, as if from a window. */}
      <directionalLight position={[-2.5, 4, 3]} intensity={1.1} color="#ffe6d2" />
      <Suspense fallback={null}>
        <Rig handles={handles} mode={mode} />
        <Ground />
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}

function Ready({ onReady }: { onReady?: () => void }) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);
  return null;
}

useGLTF.preload(MODEL_URL);
