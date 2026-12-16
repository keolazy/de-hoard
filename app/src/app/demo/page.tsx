import Link from "next/link";
import { DemoPreview } from "@/app/onboarding/demo-preview";

export default function Demo() {
  return <main className="app-stage"><section className="phone-shell"><div className="screen-pad">
    <header className="brand-lockup"><span className="brand-mark">DH</span><span>de-hoard</span></header>
    <span className="eyebrow mt-8 block text-teal-strong">a look inside</span>
    <h1 className="mt-3 font-display text-[32px] font-extrabold leading-tight">Ten saves. A few shared threads. A place to start.</h1>
    <p className="mt-4 text-base leading-7 text-ink-soft">Explore an example of what your saved videos could become.</p>
    <DemoPreview />
    <Link href="/onboarding" className="btn-primary mt-6 w-full">Start with your own saves</Link>
  </div></section></main>;
}
