import * as THREE from "three";
import type { ScreenKey } from "./stops";
import { experiencesData } from "@/lib/data";

// Screen palette (same values as .screen-ui in globals.css), as sRGB hex so
// the canvas and the DOM panels match when they cross-fade.
export const SCREEN = {
  bg: "#16110f",
  bg2: "#1f1916",
  ink: "#f1ece8",
  ink2: "#b9b0aa",
  ink3: "#857b75",
  rule: "#3a322e",
  accent: "#d9744f",
};

const DISPLAY = '"Bricolage Grotesque", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';

type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function lines(ctx: CanvasRenderingContext2D, x: number, y: number, widths: number[], gap: number, h: number, color: string) {
  ctx.fillStyle = color;
  widths.forEach((lw, i) => ctx.fillRect(x, y + i * gap, lw, h));
}

const painters: Record<ScreenKey, Painter> = {
  projects(ctx, w, h) {
    const g = ctx.createRadialGradient(w * 0.3, h * 0.2, 0, w * 0.4, h * 0.4, w * 0.9);
    g.addColorStop(0, "#4a2418");
    g.addColorStop(1, "#120d0b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, 0, w, h * 0.04);
    ctx.fillStyle = SCREEN.accent;
    ctx.font = `600 ${h * 0.024}px ${MONO}`;
    ctx.fillText("A/F", w * 0.015, h * 0.029);
    // Folder icon, top right, as on the docked panel
    const fx = w * 0.84, fy = h * 0.1, fw = w * 0.1, fh = fw * 0.78;
    ctx.fillStyle = "#c9633f";
    ctx.beginPath();
    ctx.roundRect(fx, fy, fw * 0.45, fh * 0.3, fw * 0.04);
    ctx.fill();
    ctx.fillStyle = SCREEN.accent;
    ctx.beginPath();
    ctx.roundRect(fx, fy + fh * 0.14, fw, fh * 0.86, fw * 0.06);
    ctx.fill();
    ctx.fillStyle = SCREEN.ink;
    ctx.font = `500 ${h * 0.032}px ${DISPLAY}`;
    ctx.textAlign = "center";
    ctx.fillText("My Projects", fx + fw / 2, fy + fh + h * 0.055);
    ctx.textAlign = "left";
    ctx.fillStyle = SCREEN.ink;
    ctx.font = `600 ${h * 0.09}px ${DISPLAY}`;
    ctx.fillText("Projects", w * 0.07, h * 0.78);
    ctx.fillStyle = SCREEN.ink2;
    ctx.font = `400 ${h * 0.035}px ${MONO}`;
    ctx.fillText("~/Desktop", w * 0.07, h * 0.86);
  },
  about(ctx, w, h) {
    ctx.fillStyle = SCREEN.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = SCREEN.accent;
    ctx.font = `500 ${h * 0.04}px ${MONO}`;
    ctx.fillText("02 — ABOUT", w * 0.05, h * 0.16);
    ctx.fillStyle = SCREEN.ink;
    ctx.font = `600 ${h * 0.095}px ${DISPLAY}`;
    ctx.fillText("A software engineer,", w * 0.05, h * 0.33);
    ctx.fillText("in the workshop sense.", w * 0.05, h * 0.45);
    lines(ctx, w * 0.05, h * 0.58, [w * 0.5, w * 0.46, w * 0.52, w * 0.4], h * 0.07, h * 0.022, SCREEN.ink3);
    ctx.fillStyle = SCREEN.rule;
    ctx.fillRect(w * 0.66, h * 0.12, 2, h * 0.76);
    lines(ctx, w * 0.69, h * 0.18, [w * 0.2, w * 0.16, w * 0.22, w * 0.14, w * 0.2], h * 0.13, h * 0.024, SCREEN.ink2);
  },
  stack(ctx, w, h) {
    ctx.fillStyle = SCREEN.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = SCREEN.bg2;
    ctx.fillRect(0, 0, w, h * 0.075);
    ctx.fillStyle = SCREEN.ink2;
    ctx.font = `400 ${h * 0.032}px ${MONO}`;
    ctx.fillText("ali.config.ts", w * 0.04, h * 0.05);
    const code = [
      ["// What I reach for, and why.", SCREEN.ink3],
      ["export const ali = {", SCREEN.accent],
      ['  role: "Software Engineer",', SCREEN.ink2],
      ['  mobile: ["Swift", "SwiftUI", "Flutter"],', SCREEN.ink2],
      ['  web: ["TypeScript", "React", "Next.js"],', SCREEN.ink2],
      ['  backend: ["NestJS", "Go", "FastAPI"],', SCREEN.ink2],
      ['  data: ["PostgreSQL", "Firebase"],', SCREEN.ink2],
      ["  shipped: { appStore: 6 },", SCREEN.ink2],
      ["} as const;", SCREEN.accent],
    ];
    ctx.font = `400 ${h * 0.045}px ${MONO}`;
    code.forEach(([t, c], i) => {
      ctx.fillStyle = SCREEN.ink3;
      ctx.fillText(String(i + 1).padStart(2, " "), w * 0.03, h * (0.18 + i * 0.085));
      ctx.fillStyle = c;
      ctx.fillText(t, w * 0.1, h * (0.18 + i * 0.085));
    });
  },
  experience(ctx, w, h) {
    ctx.fillStyle = SCREEN.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = SCREEN.accent;
    ctx.font = `500 ${w * 0.04}px ${MONO}`;
    ctx.fillText("03 — EXPERIENCE", w * 0.08, h * 0.07);
    const items = [...experiencesData].reverse();
    items.forEach((e, i) => {
      const y = h * (0.15 + i * 0.165);
      ctx.fillStyle = SCREEN.ink3;
      ctx.font = `400 ${w * 0.035}px ${MONO}`;
      ctx.fillText(e.date, w * 0.08, y);
      ctx.fillStyle = SCREEN.ink;
      ctx.font = `600 ${w * 0.05}px ${DISPLAY}`;
      ctx.fillText(e.title.length > 30 ? e.title.slice(0, 29) + "…" : e.title, w * 0.08, y + w * 0.07);
      lines(ctx, w * 0.08, y + w * 0.11, [w * 0.7, w * 0.6], w * 0.045, w * 0.014, SCREEN.ink3);
    });
  },
  now(ctx, w, h) {
    ctx.fillStyle = SCREEN.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = SCREEN.accent;
    ctx.font = `500 ${h * 0.045}px ${MONO}`;
    ctx.fillText("NOW", w * 0.07, h * 0.18);
    ctx.fillStyle = SCREEN.ink;
    ctx.font = `600 ${h * 0.1}px ${DISPLAY}`;
    ctx.fillText("Open for work.", w * 0.07, h * 0.4);
    lines(ctx, w * 0.07, h * 0.52, [w * 0.6, w * 0.5], h * 0.07, h * 0.028, SCREEN.ink3);
    ctx.fillStyle = SCREEN.ink;
    ctx.fillRect(w * 0.07, h * 0.72, w * 0.26, h * 0.11);
  },
};

const ASPECT: Record<ScreenKey, number> = {
  projects: 0.3456 / 0.2234,
  about: 0.8 / 0.335,
  stack: 0.597 / 0.336,
  experience: 0.336 / 0.597,
  now: 0.434 / 0.244,
};

/** Paints the far-view picture of a screen. Fonts must be loaded first. */
export function makeScreenTexture(key: ScreenKey) {
  const long = 1280;
  const a = ASPECT[key];
  const w = a >= 1 ? long : Math.round(long * a);
  const h = a >= 1 ? Math.round(long / a) : long;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  painters[key](ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false; // glTF UV convention
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
