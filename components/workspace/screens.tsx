"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import clsx from "clsx";
import { experiencesData, projectsData } from "@/lib/data";

/* The real content shown on each desk screen once the camera docks.
   Every panel is laid out at its stop's `base` size (see stops.ts) and scaled
   to the screen, so sizes below are in design pixels. */

// ── MacBook: a small desktop with a "My Projects" folder ──────────────────

const SHOTS: Record<string, string> = {
  "Atilim Schedule": "/hero/atilim-schedule-4.jpg",
  "TAD iOS": "/hero/tad-ios-1.jpg",
  "Murafa’a": "/hero/murafa.jpg",
  Khatwa: "/hero/khatwa-1.jpg",
  Warqa: "/hero/warqa.jpg",
  SosoSketch: "/hero/sososketch-1.jpg",
};

type Project = (typeof projectsData)[number];
const GROUPS = ["All", ...Array.from(new Set(projectsData.map((p) => p.group)))] as const;

function FolderGlyph({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.8} viewBox="0 0 90 72" aria-hidden>
      <path d="M4 10a6 6 0 0 1 6-6h22l8 8h40a6 6 0 0 1 6 6v6H4z" fill="#b8573a" />
      <rect x="4" y="18" width="82" height="50" rx="6" fill="var(--s-accent)" />
      <rect x="4" y="18" width="82" height="3" fill="#000" opacity=".12" />
    </svg>
  );
}

function initials(title: string) {
  return title
    .replace(/[’']/g, "")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function Clock() {
  const [now, setNow] = useState<string>("");
  useEffect(() => {
    const fmt = () =>
      new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(new Date());
    setNow(fmt());
    const id = window.setInterval(() => setNow(fmt()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="tabular">{now}</span>;
}

export function ProjectsScreen() {
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("All");
  const [selected, setSelected] = useState<Project | null>(null);
  const list = useMemo(() => projectsData.filter((p) => group === "All" || p.group === group), [group]);

  return (
    <div className="relative h-full w-full overflow-clip text-[15px]" style={{ background: "radial-gradient(120% 120% at 25% 15%, #4a2418 0%, #120d0b 70%)" }}>
      {/* Menu bar */}
      <div className="flex h-[30px] items-center gap-5 bg-black/45 px-4 font-mono text-[13px] text-s-ink">
        <span className="font-semibold text-s-accent">A/F</span>
        <span className="font-semibold">Finder</span>
        <span className="text-s-ink-2">File</span>
        <span className="text-s-ink-2">View</span>
        <span className="ml-auto text-s-ink-2">Ankara</span>
        <Clock />
      </div>

      {/* Desktop icons */}
      <div className="absolute right-6 top-12 flex flex-col items-center gap-7">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="finder-window"
          className="group flex w-[120px] flex-col items-center gap-2 rounded-md p-2 outline-none transition-colors hover:bg-white/10 focus-visible:bg-white/10 focus-visible:ring-2 focus-visible:ring-s-accent"
        >
          <FolderGlyph size={84} />
          <span className={clsx("rounded px-1.5 text-[14px] font-medium text-s-ink", open && "bg-s-accent/80")}>My Projects</span>
        </button>
        <a
          href="/CV.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-[120px] flex-col items-center gap-2 rounded-md p-2 outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-s-accent"
        >
          <svg width="52" height="66" viewBox="0 0 52 66" aria-hidden>
            <path d="M2 4a4 4 0 0 1 4-4h28l16 16v46a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z" fill="#efe9e4" />
            <path d="M34 0v12a4 4 0 0 0 4 4h12" fill="#cfc6bf" />
            <text x="26" y="48" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="11" fill="#b8573a" fontWeight="600">PDF</text>
          </svg>
          <span className="text-[14px] text-s-ink">CV.pdf</span>
        </a>
      </div>

      {/* Desktop caption when the folder is closed */}
      {!open && (
        <div className="absolute bottom-12 left-12 max-w-[520px]">
          <p className="font-mono text-[13px] uppercase tracking-[0.14em] text-s-accent">01 — Projects</p>
          <p className="mt-3 text-[44px] font-semibold leading-[1.02] tracking-tight text-s-ink">
            {projectsData.length} things I built.<br />Six are on the App Store.
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-6 inline-flex items-center gap-3 bg-s-ink px-4 py-2.5 text-[14px] text-s-bg transition-colors hover:bg-s-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-s-accent"
          >
            Open My Projects <span aria-hidden>→</span>
          </button>
        </div>
      )}

      {/* Finder window */}
      {open && (
        <div
          id="finder-window"
          role="dialog"
          aria-label="My Projects"
          className="absolute left-[44px] top-[52px] flex h-[600px] w-[860px] flex-col overflow-hidden rounded-[10px] border border-white/10 bg-s-bg shadow-[0_30px_80px_rgba(0,0,0,0.55)]"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              selected ? setSelected(null) : setOpen(false);
            }
          }}
        >
          <div className="flex h-[40px] shrink-0 items-center gap-2 border-b border-s-rule bg-s-bg-2 px-4">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close My Projects"
              className="h-3 w-3 rounded-full bg-s-accent outline-none focus-visible:ring-2 focus-visible:ring-s-ink"
            />
            <span className="h-3 w-3 rounded-full bg-s-rule" aria-hidden />
            <span className="h-3 w-3 rounded-full bg-s-rule" aria-hidden />
            <span className="ml-4 text-[14px] font-medium text-s-ink">
              My Projects{selected ? <span className="text-s-ink-3"> / {selected.title}</span> : null}
            </span>
            <span className="ml-auto font-mono text-[13px] text-s-ink-3">{list.length} items</span>
          </div>

          <div className="flex min-h-0 flex-1">
            {/* Sidebar */}
            <nav aria-label="Project groups" className="w-[150px] shrink-0 border-r border-s-rule bg-s-bg-2/60 p-3">
              <p className="px-2 pb-2 font-mono text-[12px] uppercase tracking-[0.12em] text-s-ink-3">Groups</p>
              <ul className="space-y-0.5">
                {GROUPS.map((g) => (
                  <li key={g}>
                    <button
                      type="button"
                      onClick={() => {
                        setGroup(g);
                        setSelected(null);
                      }}
                      aria-pressed={group === g}
                      className={clsx(
                        "flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-[14px] outline-none focus-visible:ring-2 focus-visible:ring-s-accent",
                        group === g ? "bg-white/10 text-s-ink" : "text-s-ink-2 hover:bg-white/5"
                      )}
                    >
                      <span>{g}</span>
                      <span className="font-mono text-[12px] text-s-ink-3">
                        {g === "All" ? projectsData.length : projectsData.filter((p) => p.group === g).length}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Icon grid or detail */}
            {selected ? (
              <ProjectDetail project={selected} onBack={() => setSelected(null)} />
            ) : (
              <ul className="grid flex-1 grid-cols-5 content-start gap-x-1 gap-y-3 overflow-clip px-4 py-4">
                {list.map((p) => (
                  <li key={p.title}>
                    <button
                      type="button"
                      onClick={() => setSelected(p)}
                      className="group flex w-full flex-col items-center gap-2 rounded-md p-2 text-center outline-none hover:bg-white/5 focus-visible:bg-white/10 focus-visible:ring-2 focus-visible:ring-s-accent"
                    >
                      <span className="relative flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-[18px] border border-white/10 bg-s-bg-2">
                        {SHOTS[p.title] ? (
                          <Image src={SHOTS[p.title]} alt="" fill sizes="68px" className="object-cover object-top" />
                        ) : (
                          <span className="font-mono text-[20px] font-medium text-s-ink-2">{initials(p.title)}</span>
                        )}
                      </span>
                      <span className="text-[14px] leading-tight text-s-ink">{p.title}</span>
                      <span className="font-mono text-[12px] text-s-ink-3">
                        {p.year} · {p.status.split(" · ")[0]}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ProjectDetail({ project: p, onBack }: { project: Project; onBack: () => void }) {
  const shot = SHOTS[p.title];
  return (
    <div className="flex min-h-0 flex-1 gap-6 overflow-clip p-6">
      {shot && (
        <div className="relative h-[470px] w-[218px] shrink-0 overflow-hidden rounded-[26px] border-[5px] border-[#2a2421]">
          <Image src={shot} alt={`${p.title} screen`} fill sizes="218px" className="object-cover object-top" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <button type="button" onClick={onBack} className="font-mono text-[13px] text-s-ink-3 outline-none hover:text-s-ink focus-visible:text-s-ink">
          ← All projects
        </button>
        <p className="mt-5 font-mono text-[12.5px] uppercase tracking-[0.12em] text-s-accent">{p.category}</p>
        <h3 className="mt-2 text-[34px] font-semibold leading-none tracking-tight text-s-ink">{p.title}</h3>
        <p className="mt-2 font-mono text-[13px] text-s-ink-3">
          {p.year} · {p.status}
        </p>
        <p className="mt-5 text-[15.5px] leading-relaxed text-s-ink-2">{p.description}</p>
        <ul className="mt-5 flex flex-wrap gap-1.5">
          {p.tags.map((t) => (
            <li key={t} className="rounded border border-s-rule px-2 py-0.5 font-mono text-[12px] text-s-ink-2">
              {t}
            </li>
          ))}
        </ul>
        {p.url && p.linkLabel && (
          <a
            href={p.url}
            target={p.url.startsWith("/") ? undefined : "_blank"}
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 bg-s-ink px-4 py-2.5 text-[14px] text-s-bg transition-colors hover:bg-s-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-s-accent"
          >
            {p.linkLabel} <span aria-hidden>↗</span>
          </a>
        )}
      </div>
    </div>
  );
}

// ── Ultrawide: About ──────────────────────────────────────────────────────

export function AboutScreen() {
  return (
    <div className="grid h-full w-full grid-cols-[1fr_330px] gap-14 bg-s-bg px-14 py-11">
      <div>
        <p className="font-mono text-[13px] uppercase tracking-[0.14em] text-s-accent">02 — About</p>
        <h2 className="mt-4 text-[46px] font-semibold leading-[1.02] tracking-tight text-s-ink">
          A software engineer, in the workshop sense of the word.
        </h2>
        <div className="mt-6 max-w-[64ch] space-y-3.5 text-[15.5px] leading-relaxed text-s-ink-2">
          <p>
            I studied Software Engineering at Atılım University in Ankara, graduating in 2026, and I&apos;ve spent the past
            three years shipping real things to real people: mostly iOS apps in Swift and SwiftUI, sometimes the server
            that keeps them honest, and a web front-end when a project asks for one.
          </p>
          <p>
            I care about the small stuff: empty states, error copy, motion that means something, the shape of an API.
            I&apos;d rather publish a v1 that reads your reviews than polish a v0 that never leaves TestFlight.
          </p>
        </div>
      </div>
      <dl className="self-center border-l border-s-rule pl-8 font-mono text-[13.5px]">
        {[
          ["Based", "Ankara, TR"],
          ["Studied", "Software Eng., Atılım ’26"],
          ["Shipped", "6 apps on the App Store"],
          ["Biggest", "7,000+ students on Atilim Schedule"],
          ["Open", "For work"],
        ].map(([k, v]) => (
          <div key={k} className="grid grid-cols-[76px_1fr] gap-3 border-t border-s-rule py-3 first:border-t-0">
            <dt className="text-s-ink-3">{k}</dt>
            <dd className="text-s-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// ── Left monitor: the stack, as a config file ─────────────────────────────

type Tok = [string, "k" | "s" | "p" | "c" | "n" | "i"];
const CODE: Tok[][] = [
  [["// What I reach for, and why it ships.", "c"]],
  [["export const ", "k"], ["ali", "i"], [" = {", "p"]],
  [["  role", "n"], [": ", "p"], ['"Software Engineer"', "s"], [",", "p"]],
  [["  based", "n"], [": ", "p"], ['"Ankara, TR"', "s"], [",", "p"]],
  [],
  [["  mobile", "n"], [":   [", "p"], ['"Swift"', "s"], [", ", "p"], ['"SwiftUI"', "s"], [", ", "p"], ['"UIKit"', "s"], [", ", "p"], ['"Flutter"', "s"], ["],", "p"]],
  [["  web", "n"], [":      [", "p"], ['"TypeScript"', "s"], [", ", "p"], ['"React"', "s"], [", ", "p"], ['"Next.js"', "s"], ["],", "p"]],
  [["  backend", "n"], [":  [", "p"], ['"NestJS"', "s"], [", ", "p"], ['"Go"', "s"], [", ", "p"], ['"FastAPI"', "s"], [", ", "p"], ['"Node.js"', "s"], ["],", "p"]],
  [["  data", "n"], [":     [", "p"], ['"PostgreSQL"', "s"], [", ", "p"], ['"Prisma"', "s"], [", ", "p"], ['"Firebase"', "s"], [", ", "p"], ['"MongoDB"', "s"], ["],", "p"]],
  [["  practice", "n"], [": [", "p"], ['"SOLID"', "s"], [", ", "p"], ['"MVVM"', "s"], [", ", "p"], ['"Testing"', "s"], [", ", "p"], ['"Design reviews"', "s"], ["],", "p"]],
  [],
  [["  shipped", "n"], [": { ", "p"], ["appStore", "n"], [": ", "p"], ["6", "k"], [", ", "p"], ["students", "n"], [": ", "p"], ['"7,000+"', "s"], [" },", "p"]],
  [["} ", "p"], ["as const", "k"], [";", "p"]],
];
const TOK_CLASS: Record<Tok[1], string> = {
  k: "text-s-accent",
  s: "text-s-ink",
  p: "text-s-ink-3",
  c: "text-s-ink-3 italic",
  n: "text-s-ink-2",
  i: "text-s-ink font-semibold",
};

export function StackScreen() {
  return (
    <div className="flex h-full w-full flex-col bg-s-bg font-mono">
      <div className="flex h-[38px] shrink-0 items-center gap-6 border-b border-s-rule bg-s-bg-2 px-5 text-[13.5px]">
        <span className="text-s-accent">Stack</span>
        <span className="border-b border-s-accent py-2.5 text-s-ink">ali.config.ts</span>
        <span className="text-s-ink-3">projects.ts</span>
      </div>
      <pre className="flex-1 overflow-hidden px-2 pt-6 text-[17px] leading-[1.75]" aria-label="Ali's stack, written as a TypeScript object">
        {CODE.map((line, i) => (
          <div key={i} className="flex">
            <span className="w-12 shrink-0 select-none pr-5 text-right text-s-ink-3/60" aria-hidden>
              {i + 1}
            </span>
            <code>
              {line.map(([t, k], j) => (
                <span key={j} className={TOK_CLASS[k]}>
                  {t}
                </span>
              ))}
            </code>
          </div>
        ))}
      </pre>
      <div className="flex h-[30px] shrink-0 items-center gap-6 border-t border-s-rule px-5 text-[12.5px] text-s-ink-3">
        <span>main</span>
        <span>TypeScript</span>
        <span className="ml-auto">Ln 13, Col 12</span>
      </div>
    </div>
  );
}

// ── Vertical monitor: Experience ──────────────────────────────────────────

const firstSentence = (s: string) => {
  const m = s.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : s).trim();
};

export function ExperienceScreen() {
  const items = [...experiencesData].reverse();
  return (
    <div className="flex h-full w-full flex-col bg-s-bg px-8 py-8">
      <p className="font-mono text-[13px] uppercase tracking-[0.14em] text-s-accent">03 — Experience</p>
      <h2 className="mt-3 text-[30px] font-semibold leading-tight tracking-tight text-s-ink">Where the work happened.</h2>
      <ol className="mt-6 flex-1 space-y-[18px] border-l border-s-rule pl-5">
        {items.map((e) => (
          <li key={e.title + e.date} className="relative">
            <span className="absolute -left-[25px] top-[7px] h-[9px] w-[9px] rounded-full border border-s-accent bg-s-bg" aria-hidden />
            <p className="font-mono text-[12.5px] text-s-ink-3">{e.date}</p>
            <h3 className="mt-1 text-[17px] font-semibold leading-snug text-s-ink">{e.title}</h3>
            <p className="text-[14.5px] text-s-ink-2">{e.location}</p>
            <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-s-ink-3">{firstSentence(e.description)}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ── Top monitor: Now ──────────────────────────────────────────────────────

export function NowScreen({ onContact }: { onContact: () => void }) {
  return (
    <div className="flex h-full w-full flex-col justify-between bg-s-bg px-14 py-12">
      <div>
        <p className="flex items-center gap-3 font-mono text-[13px] uppercase tracking-[0.14em] text-s-accent">
          <span className="h-2 w-2 rounded-full bg-s-accent" aria-hidden /> Now
        </p>
        <h2 className="mt-4 text-[52px] font-semibold leading-[1.02] tracking-tight text-s-ink">Open for work.</h2>
        <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-s-ink-2">
          Currently building the control app for a TÜBİTAK-funded electric micro-vehicle with OSTİM Technical University,
          and taking on iOS and full-stack projects.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <button
          type="button"
          onClick={onContact}
          className="inline-flex items-center gap-3 bg-s-ink px-5 py-3 text-[15px] text-s-bg transition-colors hover:bg-s-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-s-accent"
        >
          Start a conversation <span aria-hidden>→</span>
        </button>
        {[
          ["GitHub", "https://github.com/Alifatlawi"],
          ["LinkedIn", "https://www.linkedin.com/in/alfatlawi/"],
          ["CV", "/CV.pdf"],
        ].map(([label, href]) => (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="font-mono text-[14px] uppercase tracking-[0.1em] text-s-ink-2 hover:text-s-ink focus-visible:text-s-ink">
            {label} <span aria-hidden>↗</span>
          </a>
        ))}
      </div>
    </div>
  );
}
