"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import clsx from "clsx";
import Projects from "@/components/projects";
import About from "@/components/about";
import Experience from "@/components/experience";
import { useActiveSectionContext } from "@/context/active-section-context";
import { useSectionInView } from "@/lib/hooks";
import { SEGMENT_VH, STOPS, DWELL } from "./stops";
import type { StageHandles } from "./desk-stage";

const MODEL_URL = "/models/workspace.glb";
import { AboutScreen, ExperienceScreen, NowScreen, ProjectsScreen, StackScreen } from "./screens";
import HeroCopy from "./hero-copy";

const DeskStage = dynamic(() => import("./desk-stage"), { ssr: false });

type Mode = "pending" | "tour" | "flight" | "still";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Catches a WebGL or model failure so the page falls back, not blanks. */
class StageBoundary extends React.Component<{ onError?: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const TOUR_QUERY = "(min-width: 1024px) and (min-height: 760px) and (pointer: fine)";

/** Fetches the model and the 3D code before the tour is allowed to start. */
function preloadDesk() {
  return Promise.all([
    import("./desk-stage"),
    fetch(MODEL_URL).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))),
  ]).then(
    () => true,
    () => false
  );
}

/**
 * Tour on roomy pointer screens, once the model is in; a still desk with the
 * normal sections everywhere else. Until the tour is ready the normal page is
 * shown, so a slow or failed download never leaves a pinned, empty hero.
 */
function useMode(): [Mode, () => void] {
  const [mode, setMode] = useState<Mode>("pending");
  useEffect(() => {
    const roomy = window.matchMedia(TOUR_QUERY);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let token = 0;
    const sync = () => {
      const mine = ++token;
      const saveData = (navigator as any).connection?.saveData === true;
      if (!hasWebGL() || reduce.matches || saveData) return setMode("still");
      // Roomy pointer screens get the full tour; phones, tablets and short
      // windows get the same flight between the sections.
      const want: Mode = roomy.matches ? "tour" : "flight";
      preloadDesk().then((ok) => {
        if (mine !== token) return;
        // Only take over while the visitor is still at the top; once they
        // are reading the sections, leave the page alone.
        setMode(ok && window.scrollY < window.innerHeight * 0.5 ? want : ok ? "still" : "pending");
      });
    };
    sync();
    roomy.addEventListener?.("change", sync);
    reduce.addEventListener?.("change", sync);
    return () => {
      token++;
      roomy.removeEventListener?.("change", sync);
      reduce.removeEventListener?.("change", sync);
    };
  }, []);
  return [mode, () => setMode("pending")];
}

export default function Workspace() {
  const [mode, fail] = useMode();
  if (mode === "tour") return <Tour onFail={fail} />;
  if (mode === "flight") return <Flight onFail={fail} />;
  return (
    <>
      <FlowHero still={mode === "still"} />
      <Projects />
      <About />
      <Experience />
    </>
  );
}

/** Hero before the tour loads, and on phones / reduced motion. On large
    screens the copy matches the tour's first frame, so the hand-over is
    seamless; in still mode the desk takes the right half. */
function FlowHero({ still }: { still: boolean }) {
  const { ref } = useSectionInView("Home", 0.5);
  return (
    <section ref={ref} id="home" aria-labelledby="intro-heading" className="relative scroll-mt-24 overflow-x-clip">
      <div className="relative z-10 lg:h-screen lg:pointer-events-none">
        <HeroCopy />
      </div>
      {still && (
        <div className="page pb-16 lg:absolute lg:inset-y-0 lg:right-0 lg:flex lg:w-[52%] lg:items-center lg:px-0 lg:pb-0">
          <DeskStill />
        </div>
      )}
    </section>
  );
}

/** The wide shot, drawn once it nears the viewport, for phones and reduced
    motion. */
function DeskStill() {
  const handles = useRef<StageHandles>({
    progress: { current: 0 },
    panels: { current: [] },
    hero: { current: null },
  }).current;
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={box}
      className={clsx("relative aspect-[4/3] w-full transition-opacity duration-slow", ready ? "opacity-100" : "opacity-0")}
      role="img"
      aria-label="Ali's desk in 3D: a MacBook, four monitors, a keyboard and a PC tower on a walnut desk"
    >
      {near && (
        <StageBoundary>
          <DeskStage handles={handles} mode="still" onReady={() => setReady(true)} />
        </StageBoundary>
      )}
    </div>
  );
}

/**
 * Phones and tablets: the same camera flight, scrubbed by scroll, with the
 * real sections sliding up over each docked screen. The live panels would
 * be unreadably small on a phone, so the screens carry painted pictures and
 * the sections stay normal, full-size text.
 *
 * The canvas is sticky behind the page; the hero and sections are opaque and
 * cover it, and the chapters between them are windows onto the desk.
 */
const CHAPTERS: { from: number; to: number }[] = [
  { from: -0.7, to: 1 }, // the desk comes into view, then the MacBook
  { from: 1, to: 2 }, // ultrawide
  { from: 2, to: 4 }, // left monitor on the way, then the vertical one
  { from: 4, to: 5 }, // top monitor, before Contact
];

function Flight({ onFail }: { onFail: () => void }) {
  const progress = useRef(CHAPTERS[0].from);
  const handles = useRef<StageHandles>({ progress, panels: { current: [] }, hero: { current: null } }).current;
  const [stop, setStop] = useState(0);
  const [ready, setReady] = useState(false);
  handles.onStop = setStop;
  const chapters = useRef<(HTMLDivElement | null)[]>([]);
  const probe = useRef<HTMLDivElement>(null);

  // Scroll → tour position. Heights come from svh boxes, not innerHeight,
  // so the collapsing URL bar on phones doesn't jolt the camera.
  useEffect(() => {
    const update = () => {
      const vh = probe.current?.offsetHeight || window.innerHeight;
      let p = CHAPTERS[0].from;
      CHAPTERS.forEach((c, i) => {
        const el = chapters.current[i];
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.top >= vh) return;
        // 0 as the chapter enters at the bottom, 1 as the next section
        // starts to cover it; the flight runs through the middle.
        const t = (vh - r.top) / r.height;
        const k = Math.min(1, Math.max(0, (t - 0.18) / 0.64));
        p = c.from + (c.to - c.from) * k;
      });
      progress.current = p;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // The chapters were added after first paint: re-land a #section link.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "auto" });
  }, []);

  const s = STOPS[stop];
  const chapter = (i: number) => (
    <div
      ref={(el) => {
        chapters.current[i] = el;
      }}
      className="relative"
      style={{ height: `${70 + 60 * (CHAPTERS[i].to - CHAPTERS[i].from)}svh` }}
    >
      <div className="sticky top-[calc(100svh-9.5rem)] bg-gradient-to-t from-bg from-40% via-bg/80 to-transparent pb-6 pt-12 [@media(max-height:499px)]:top-[calc(100svh-6.75rem)] [@media(max-height:499px)]:pb-4 [@media(max-height:499px)]:pt-8" aria-hidden>
        <div className="page">
        <p className="label tabular">
          <span className="text-accent">{String(stop).padStart(2, "0")}</span>
          <span className="mx-2 text-rule-strong">/</span>
          <span>{stop === 0 ? "The desk" : `On the ${s.device.toLowerCase()}`}</span>
        </p>
        <p className="display mt-2 text-3xl text-ink [@media(max-height:499px)]:mt-1 [@media(max-height:499px)]:text-2xl">{stop === 0 ? "Step inside." : s.label}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative">
      <div ref={probe} aria-hidden className="pointer-events-none absolute left-0 top-0 h-[100svh] w-px" />
      <div
        className={clsx(
          "pointer-events-none sticky top-0 -mb-[100svh] h-[100svh] transition-opacity duration-[900ms] ease-out-expo",
          ready ? "opacity-100" : "opacity-0"
        )}
        aria-hidden
      >
        <StageBoundary onError={onFail}>
          <DeskStage handles={handles} mode="flight" onReady={() => setReady(true)} />
        </StageBoundary>
      </div>
      <div className="relative z-10 bg-bg">
        <FlowHero still={false} />
      </div>
      {chapter(0)}
      <div className="relative z-10 bg-bg">
        <Projects />
      </div>
      {chapter(1)}
      <div className="relative z-10 bg-bg">
        <About />
      </div>
      {chapter(2)}
      <div className="relative z-10 bg-bg">
        <Experience />
      </div>
      {chapter(3)}
    </div>
  );
}

/** Marks a stop's scroll position: anchor target + header highlight. */
function StopMarker({ index }: { index: number }) {
  const stop = STOPS[index];
  const { ref } = useSectionInView(stop.section ?? "Home", 0.5);
  return (
    <div
      ref={stop.section ? ref : undefined}
      id={stop.anchor}
      aria-hidden
      className="pointer-events-none absolute left-0 w-px"
      style={{ top: `${index * SEGMENT_VH}vh`, height: `${SEGMENT_VH * DWELL * 2}vh` }}
    />
  );
}

function Tour({ onFail }: { onFail: () => void }) {
  const trackRef = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const hero = useRef<HTMLDivElement | null>(null);
  const [stop, setStop] = useState(0);
  const [ready, setReady] = useState(false);
  const { setActiveSection, setTimeOfLastClick } = useActiveSectionContext();
  const { ref: homeRef } = useSectionInView("Home", 0.5);

  const handles = useRef<StageHandles>({ progress, panels, hero }).current;
  handles.onStop = setStop;

  // Scroll → tour position.
  useEffect(() => {
    const update = () => {
      const el = trackRef.current;
      if (!el) return;
      const travel = el.offsetHeight - window.innerHeight;
      const y = Math.min(travel, Math.max(0, -el.getBoundingClientRect().top));
      progress.current = travel > 0 ? (y / travel) * (STOPS.length - 1) : 0;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Arriving with #about etc.: the tour replaced the sections after first
  // paint, so jump to the marker that now carries the id.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: "auto" });
  }, []);

  const goTo = useCallback((index: number) => {
    const el = trackRef.current;
    if (!el) return;
    const travel = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (travel * index) / (STOPS.length - 1), behavior: "smooth" });
  }, []);

  const label = useRef<HTMLDivElement>(null);
  const showLabel = useCallback((x: number, y: number, name: string) => {
    const el = label.current;
    if (!el) return;
    el.textContent = `Open ${name} →`;
    el.style.display = "flex";
    el.style.transform = `translate(${x + 16}px, ${y + 18}px)`;
  }, []);
  const hideLabel = useCallback(() => {
    if (label.current) label.current.style.display = "none";
  }, []);

  const toContact = useCallback(() => {
    setActiveSection("Contact");
    setTimeOfLastClick(Date.now());
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  }, [setActiveSection, setTimeOfLastClick]);

  const screens: Record<string, React.ReactNode> = {
    projects: <ProjectsScreen />,
    about: <AboutScreen />,
    stack: <StackScreen />,
    experience: <ExperienceScreen />,
    now: <NowScreen onContact={toContact} />,
  };

  return (
    <section
      ref={trackRef}
      aria-label="Ali's desk, a scroll tour of his work"
      className="relative"
      style={{ height: `${(STOPS.length - 1) * SEGMENT_VH + 100}vh` }}
    >
      <div id="home" ref={homeRef} className="pointer-events-none absolute inset-x-0 top-0 h-[60vh]" aria-hidden />
      {STOPS.map((_, i) => (i > 0 ? <StopMarker key={i} index={i} /> : null))}

      <div className="sticky top-0 h-screen overflow-clip">
        <div className={clsx("absolute inset-0 transition-opacity duration-[900ms] ease-out-expo", ready ? "opacity-100" : "opacity-0")}>
          {/* Live screens sit behind the canvas; the 3D screens are cut-outs,
              so the lid, bezels and stands in front still cover them. */}
          <div className="absolute inset-0">
            {STOPS.map((s, i) =>
              i === 0 ? null : (
                <div
                  key={s.key}
                  ref={(el) => {
                    panels.current[i] = el;
                  }}
                  data-live="false"
                  className="screen-ui absolute left-0 top-0 origin-top-left overflow-clip"
                  style={{ width: s.base[0], height: s.base[1], visibility: "hidden" }}
                  aria-label={`${s.label}, on the ${s.device}`}
                  role="region"
                  onClick={(e) => {
                    if (e.currentTarget.dataset.live === "true") return;
                    hideLabel();
                    goTo(i);
                  }}
                  onPointerMove={(e) => {
                    if (e.currentTarget.dataset.live === "true") return hideLabel();
                    showLabel(e.clientX, e.clientY, s.label);
                  }}
                  onPointerLeave={hideLabel}
                >
                  {screens[s.key]}
                </div>
              )
            )}
          </div>
          <StageBoundary onError={onFail}>
            <DeskStage handles={handles} mode="tour" onReady={() => setReady(true)} />
          </StageBoundary>
        </div>

        <div ref={hero} className="pointer-events-none absolute inset-0">
          <HeroCopy animate={false} />
        </div>

        {/* Follows the cursor over a far screen: says where a click goes. */}
        <div
          ref={label}
          aria-hidden
          className="label tabular pointer-events-none fixed left-0 top-0 z-30 hidden items-center gap-2 bg-ink px-3 py-1.5 text-bg"
        />

        {/* Tour index */}
        <nav aria-label="Desk tour" className="page absolute inset-x-0 bottom-5 flex items-center gap-5">
          <ol className="flex items-center gap-4 label tabular">
            {STOPS.map((s, i) => (
              <li key={s.key}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={stop === i ? "step" : undefined}
                  className={clsx(
                    "py-2 transition-colors duration-base",
                    stop === i ? "text-ink" : "text-ink-3 hover:text-ink-2"
                  )}
                >
                  <span className={clsx("mr-1.5", stop === i ? "text-accent" : "text-rule-strong")}>{String(i).padStart(2, "0")}</span>
                  {s.label}
                </button>
              </li>
            ))}
          </ol>
          {stop === 0 ? (
            <button
              type="button"
              onClick={() => goTo(1)}
              className="label tabular ml-auto inline-flex items-center gap-2 py-2 text-ink-3 transition-colors duration-base hover:text-ink"
            >
              Scroll to step inside the desk <span aria-hidden>↓</span>
            </button>
          ) : (
            <span className="label tabular ml-auto text-ink-3">On the {STOPS[stop].device.toLowerCase()}</span>
          )}
        </nav>
      </div>
    </section>
  );
}
