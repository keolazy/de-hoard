"use client";

import Link from "next/link";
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

          <div data-phone-reveal className="river-path-wrap" aria-label="De-Hoard flow preview">
            <div className="river-path" aria-hidden="true">
              <span className="river-flow" />
              <span className="river-bubble river-bubble-chaos">save</span>
              <span className="river-bubble river-bubble-step">summary</span>
              <span className="river-bubble river-bubble-clarity">action</span>
              <p>Turns chaotic digital hoarding into self-knowledge.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
