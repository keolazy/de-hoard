"use client";

import Link from "next/link";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ShaderGradient, ShaderGradientCanvas } from "@shadergradient/react";
import { AmbientQuote } from "@/app/ambient-quote";

gsap.registerPlugin(useGSAP);

const flowCards = [
  {
    label: "save fast",
    title: "No folders. No tagging. No extra chore.",
  },
  {
    label: "read less",
    title: "Get the useful bit without rewatching.",
  },
  {
    label: "move next",
    title: "One small action turns ideas into momentum.",
  },
];

const principles = [
  "No folders to maintain.",
  "No streaks, guilt, or red badges.",
  "Starter cards so day one is not blank.",
  "Steps sized for 10-20 minutes.",
];

const heroBullets = [
  {
    lead: "Too long; didn't watch?",
    body: "Save videos now, get the summary and one clear next step.",
  },
  {
    lead: "Stop losing good ideas to the scroll.",
    body: "Every save lands in one calm home base for things you actually want to act on.",
  },
  {
    lead: "No folders, no guilt, no giant backlog.",
    body: "Just the next useful thing when you're ready.",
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

      gsap.from("[data-flow-card]", {
        y: 20,
        opacity: 0,
        duration: 0.5,
        stagger: 0.08,
        scrollTrigger: undefined,
      });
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
            <a href="#how">How it works</a>
            <a href="#principles">Why it helps</a>
            <Link href="/digest">Open app</Link>
          </nav>
        </header>

        <div className="landing-hero-grid">
          <div className="landing-copy">
            <p data-hero-reveal className="eyebrow text-teal-strong">
              from scroll to signal
            </p>
            <h1 data-hero-reveal className="river-hero-title">
              <span>Save Videos,</span>
              <span>Get Summary,</span>
              <span>Get Clear Next Steps.</span>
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
              <a href="#how" className="btn-secondary landing-secondary">
                See the flow
              </a>
            </div>
          </div>

          <div data-phone-reveal className="river-path-wrap" aria-label="De-Hoard flow preview">
            <div className="river-path" aria-hidden="true">
              <span className="river-flow" />
              <span className="river-bubble river-bubble-chaos">chaos</span>
              <span className="river-bubble river-bubble-summary">summary</span>
              <span className="river-bubble river-bubble-step">step</span>
              <span className="river-bubble river-bubble-clarity">clarity</span>
              <p>Turns chaotic digital hoarding into self-knowledge.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="landing-section">
        <div className="section-heading">
          <p className="eyebrow text-coral-ink">how it works</p>
          <h2>Save fast. Read less. Move next.</h2>
        </div>
        <div className="flow-grid">
          {flowCards.map((card, index) => (
            <article key={card.label} data-flow-card className="queue-card landing-flow-card">
              <span className="tag-chip">{String(index + 1).padStart(2, "0")}</span>
              <p className="eyebrow">{card.label}</p>
              <h3>{card.title}</h3>
            </article>
          ))}
        </div>
      </section>

      <section id="principles" className="landing-section landing-principles">
        <div className="section-heading">
          <p className="eyebrow text-teal-strong">neurodivergent-first</p>
          <h2>The interface stays quiet because the whole point is less managing.</h2>
          <AmbientQuote placement="landing" />
        </div>
        <div className="principle-list">
          {principles.map((principle) => (
            <div key={principle} className="principle-row">
              <span aria-hidden="true" />
              <p>{principle}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-cta">
        <div className="liquid-panel">
          <p className="eyebrow text-teal-strong">clear one thing</p>
          <h2>Your best saves should not send you back into the scroll. They should move you forward.</h2>
          <AmbientQuote placement="landing" offset={1} className="ambient-quote-panel" />
          <Link href="/onboarding" className="btn-primary landing-primary">
            Start De-Hoard
          </Link>
        </div>
      </section>
    </main>
  );
}
