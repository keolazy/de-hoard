# Design & Agent Reference Stack

This is a compact reference list from Claude handoff notes. It is not sprint scope by
itself; use it when a landing page, brand site, or client automation offer needs polish
or a concrete implementation reference.

## Design / Frontend Visual Libraries

These are for making De-Hoard, p0 Gateway, AI agency, or similar brand/landing pages
feel premium and alive.

| Repo | What it does | Why we saved it |
| --- | --- | --- |
| `react-three-fiber` | React wrapper for Three.js; build 3D scenes as React components. | Standard choice for 3D/WebGL in React/Next hero sections or product showcases. |
| `liquid-glass-js` | Recreates Apple's frosted liquid-glass UI effect in CSS/SVG. | Cheap way to make cards, nav, and modals feel more premium/native without native code. |
| `shadergradient` | React component for animated WebGL gradient backgrounds. | Drop-in hero background when a page needs visual energy without hand-written shader code. |
| `liquid-logo` | Turns a static logo into an animated metaball/liquid effect. | Useful for branded loading screens or hero logo reveals. |

Pattern: these are "make the UI feel alive" tools. Reach for them when a landing page
needs visual polish to convert, but keep the core app quiet and task-focused.

Current De-Hoard note: `@shadergradient/react`, `@react-three/fiber`, `three`, and
`gsap` are already installed in `app/package.json`; the landing page already uses
`@shadergradient/react`.

## Automation / Agent Repos

These were flagged as potential building blocks for client automation and lead-gen work,
with pricing angles from the original source post.

| Repo | What it does | Angle from the post |
| --- | --- | --- |
| `browser-use/browser-use` | Lets Claude control a real browser to click through web tasks. | Framed as a "$1,200 automation" for repetitive browser workflows. |
| `gitroomhq/postiz-app` | Agentic social media scheduling tool. | Framed as a "$2,000 social client": write a month of posts, then schedule/distribute them. |
| `firecrawl/firecrawl` | Scrapes and structures websites into clean data for LLMs. | Framed as a "$5,000 lead machine"; note that this is scraping, not visitor-ID enrichment like Apollo/RB2B. |
| `crewAIInc/crewAI` | Multi-agent orchestration framework. | Framed as a "$5,000 retainer": split work across role-based agents so one person can cover more workflow. |

Use the pricing language as conversation framing, not as product truth. Validate scope,
inputs, compliance risk, and client value before quoting real work.
