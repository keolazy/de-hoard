"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ShaderGradient, ShaderGradientCanvas } from "@shadergradient/react";

gsap.registerPlugin(useGSAP);

const heroBullets = [
  {
    lead: "Stop losing good ideas to the scroll.",
    body: "Every TikTok or Reel becomes a calm summary and one next action.",
  },
];

export function LandingClient() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) return;

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from("[data-hero-reveal]", {
        y: 18,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
      }).from(
        "[data-phone-reveal]",
        {
          y: 28,
          opacity: 0,
          rotate: -1.5,
          duration: 0.75,
        },
        "-=0.45"
      );

    },
    { scope: root }
  );

  return (
    <main ref={root} className="landing-shell">
      <section className="landing-hero">
        <div className="shader-field" aria-hidden="true">
          <ShaderGradientCanvas pixelDensity={1.2} style={{ position: "absolute", inset: 0 }}>
            <ShaderGradient
              type="plane"
              animate="on"
              color1="#f8faf8"
              color2="#00a88f"
              color3="#4267ff"
              brightness={1.05}
              grain="on"
              grainBlending={0.14}
              uSpeed={0.12}
              uStrength={1.2}
              uDensity={1}
              uFrequency={3.2}
              cDistance={4.2}
              cPolarAngle={88}
              cAzimuthAngle={160}
            />
          </ShaderGradientCanvas>
        </div>

        <header className="landing-nav">
          <Link href="/" className="brand-lockup" aria-label="De-Hoard home">
            <span className="brand-mark liquid-mark">DH</span>
            <span>de-hoard</span>
          </Link>
          <nav aria-label="Primary navigation" className="landing-nav-links">
            <Link href="/digest">Open app</Link>
          </nav>
        </header>

        <div className="landing-hero-grid">
          <div className="landing-copy">
            <p data-hero-reveal className="eyebrow text-teal-strong">
              From Doomscroll to Action
            </p>
            <h1 data-hero-reveal className="river-hero-title">
              <span>inspiration.</span>
              <span>summarized.</span>
              <span>made real.</span>
            </h1>
            <p data-hero-reveal className="river-spark-line">
              Save the spark. Get the summary. Take action.
            </p>
            <p data-hero-reveal className="landing-lede">
              De-Hoard pulls out the useful bits,
              <br />
              keeps your best ideas in one calm queue.
            </p>
            <div data-hero-reveal className="hero-bullet-list">
              {heroBullets.map((bullet) => (
                <p key={bullet.lead}>
                  <strong>{bullet.lead}</strong> {bullet.body}
                </p>
              ))}
            </div>
            <div data-hero-reveal className="landing-actions">
              <Link href="/onboarding" className="btn-primary landing-primary">
                Start with one save
              </Link>
            </div>
          </div>

          <div data-phone-reveal className="saved-reels-preview" aria-label="Saved videos become summaries and action">
            <svg className="saved-reels-lines" viewBox="0 0 560 600" aria-hidden="true">
              <defs>
                <marker
                  id="saved-reels-arrow"
                  markerWidth="9"
                  markerHeight="9"
                  refX="7"
                  refY="4.5"
                  orient="auto"
                  markerUnits="strokeWidth"
                >
                  <path d="M0 0 L8 4.5 L0 9 Z" />
                </marker>
              </defs>
              <path className="saved-reels-line saved-reels-line-one" d="M118 360 C150 400 210 424 286 438" />
              <path className="saved-reels-line saved-reels-line-two" d="M278 348 C276 390 282 418 286 438" />
              <path className="saved-reels-line saved-reels-line-three" d="M438 362 C410 402 356 426 286 438" />
              <path className="saved-reels-line saved-reels-line-final" d="M286 438 C326 454 350 462 374 476" />
            </svg>
            <div className="saved-reels-phone-cluster" aria-hidden="true">
              <Image
                className="saved-reel-phone saved-reel-phone-one"
                src="/hero-assets/reel-save-1.svg"
                width={878}
                height={1832}
                alt=""
              />
              <Image
                className="saved-reel-phone saved-reel-phone-two"
                src="/hero-assets/reel-save-2.svg"
                width={878}
                height={1832}
                alt=""
              />
              <Image
                className="saved-reel-phone saved-reel-phone-three"
                src="/hero-assets/reel-save-3.svg"
                width={878}
                height={1832}
                alt=""
              />
            </div>
            <div className="saved-reels-output" aria-hidden="true">
              <span>summary + action</span>
              <strong>Useful parts, no feed.</strong>
              <ul>
                <li>3 ideas captured</li>
                <li>1 calm summary</li>
                <li>1 next action</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
