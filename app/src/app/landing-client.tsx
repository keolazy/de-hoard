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
    label: "saved post",
    title: "A recipe, routine, idea, or tutorial you meant to revisit.",
  },
  {
    label: "de-hoard reads it",
    title: "The caption becomes a plain summary with the reason it mattered.",
  },
  {
    label: "one next step",
    title: "You get a small action sized for right now, not someday.",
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
              color1="#f6f4ec"
              color2="#ef5d3f"
              color3="#1f6259"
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
              for the someday pile
            </p>
            <h1 data-hero-reveal>Save videos now. Get the summary and one clear next step.</h1>
            <p data-hero-reveal className="landing-lede">
              Share or paste the video you meant to revisit. De-Hoard pulls out the useful
              bit, gives you one clear next step, and keeps your best ideas in one calm queue.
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

          <div data-phone-reveal className="landing-phone-wrap" aria-label="De-Hoard app preview">
            <div className="glass-halo" aria-hidden="true" />
            <div className="phone-shell landing-phone">
              <div className="screen-pad">
                <div className="flex items-center justify-between">
                  <div className="brand-lockup">
                    <span className="brand-mark">DH</span>
                    <span>de-hoard</span>
                  </div>
                  <span className="tag-chip">3 pending</span>
                </div>

                <div className="mt-8">
                  <span className="eyebrow text-teal-strong">today&apos;s queue</span>
                  <h2>One useful thing, pulled from the pile.</h2>
                  <p>
                    “Make the 3-line grocery list from that meal-prep video before opening the app
                    again.”
                  </p>
                </div>

                <div className="landing-save-stack" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>

                <div className="landing-phone-actions">
                  <button className="btn-primary" type="button">
                    Mark done
                  </button>
                  <button className="btn-secondary" type="button">
                    Snooze
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="landing-section">
        <div className="section-heading">
          <p className="eyebrow text-coral-ink">how it works</p>
          <h2>From “I should come back to this” to a card you can act on.</h2>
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
          <h2>Your saved posts do not need a better filing system. They need a next step.</h2>
          <AmbientQuote placement="landing" offset={1} className="ambient-quote-panel" />
          <Link href="/onboarding" className="btn-primary landing-primary">
            Start De-Hoard
          </Link>
        </div>
      </section>
    </main>
  );
}
