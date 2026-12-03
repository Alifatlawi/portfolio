"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useActiveSectionContext } from "@/context/active-section-context";
import MorphingWord from "@/components/morphing-word";

/**
 * The hero text. On large screens it sits in the left half of a full-height
 * stage so the 3D desk can take the right half; the same markup is used
 * before the desk loads, inside the tour, and in the still fallback, so
 * nothing jumps when the tour takes over.
 */
export default function HeroCopy({ onScrollCue, animate = true }: { onScrollCue?: () => void; animate?: boolean }) {
  const { setActiveSection, setTimeOfLastClick } = useActiveSectionContext();
  // The tour mounts this a second time in the same place; replaying the
  // entrance there would flash, so it only plays on first paint.
  const r = (n?: number) => (animate ? `reveal${n ? ` reveal-delay-${n}` : ""}` : "");

  return (
    <div className="page flex h-full flex-col justify-center pt-28 pb-12 lg:pt-20 lg:pb-16">
      <div data-hero-copy className="pointer-events-auto max-w-[36rem] xl:max-w-[38rem]">
        <p className={`label tabular ${r()}`}>
          <span className="text-accent">Portfolio</span>
          <span className="mx-2 text-rule-strong">/</span>
          <span>2021 — present</span>
        </p>

        <h1
          id="intro-heading"
          className={`display mt-6 text-ink text-[clamp(2.75rem,9vw,4.25rem)] lg:text-[clamp(3rem,4.6vw,5rem)] ${r(1)}`}
        >
          <span className="text-ink-3">Ali Al-Fatlawi</span>
          <br aria-hidden />
          builds{" "}
          <MorphingWord words={["apps", "systems", "tools", "interfaces", "products"]} ariaWord="apps" />
          <br aria-hidden />
          that ship<span className="text-accent">.</span>
        </h1>

        <p className={`measure mt-7 text-lg md:text-xl leading-snug text-ink-2 ${r(2)}`}>
          I design and build across iOS, web, and the infrastructure underneath. Six apps are live on the App Store;
          more are in the quiet part of the workshop.
        </p>

        <div className={`mt-8 flex flex-wrap items-center gap-x-8 gap-y-4 ${r(3)}`}>
          <Link
            href="#contact"
            onClick={() => {
              setActiveSection("Contact");
              setTimeOfLastClick(Date.now());
            }}
            className="group inline-flex items-center gap-3 bg-ink text-bg px-5 py-3 min-h-[44px] text-sm tracking-tight transition-colors duration-base ease-out-quart hover:bg-accent hover:text-bg"
          >
            <span>Start a conversation</span>
            <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" className="transition-transform duration-base ease-out-quart group-hover:translate-x-0.5">
              <path d="M5 12h14M13 5l7 7-7 7" />
            </svg>
          </Link>
          <div className="flex items-center gap-6 label tabular">
            <a href="https://github.com/Alifatlawi" target="_blank" rel="noopener noreferrer" className="link-reveal py-2 -my-2 inline-flex items-center">
              GitHub <span aria-hidden="true">↗</span>
            </a>
            <a href="https://www.linkedin.com/in/alfatlawi/" target="_blank" rel="noopener noreferrer" className="link-reveal py-2 -my-2 inline-flex items-center">
              LinkedIn <span aria-hidden="true">↗</span>
            </a>
            <a href="/CV.pdf" target="_blank" rel="noopener noreferrer" className="link-reveal py-2 -my-2 inline-flex items-center">
              CV <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        <div className={`mt-10 flex items-center gap-4 rule-top pt-6 ${r(4)}`}>
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-sm ring-1 ring-rule">
            <Image src="/IMG_8819.JPG" alt="Ali Al-Fatlawi" fill sizes="48px" className="object-cover" priority />
          </div>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 label tabular">
            <dt className="text-ink-3">Based</dt>
            <dd className="text-ink-2">Ankara, TR</dd>
            <dt className="text-ink-3">Open</dt>
            <dd className="flex items-center gap-2 text-ink-2">
              <span className="dot" aria-hidden />
              <span>For work</span>
            </dd>
          </dl>
          {onScrollCue && (
            <button
              type="button"
              onClick={onScrollCue}
              className="label tabular ml-auto inline-flex items-center gap-2 text-ink-3 transition-colors duration-base hover:text-ink"
            >
              Step inside the desk <span aria-hidden>↓</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
