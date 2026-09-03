import Link from "next/link";

// Just a dev jump-off point so you can preview either flow without going
// through onboarding every time. Not the real landing page -- that's
// Day 5 (docs/tasks.md), ported from the Claude Artifact landing page.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 text-center">
      <div>
        <div className="font-mono text-xs uppercase tracking-[0.08em] text-coral-ink">
          dev preview
        </div>
        <h1 className="mt-2 font-display text-3xl font-extrabold">De-Hoard</h1>
        <p className="mt-2 max-w-sm text-ink-soft">
          Mock-data preview of the onboarding and digest screens. Nothing here
          is wired to Supabase yet.
        </p>
      </div>
      <div className="flex gap-4">
        <Link
          href="/onboarding"
          className="rounded-full bg-coral px-6 py-3 font-medium text-white shadow-sm transition-transform hover:-translate-y-0.5"
        >
          View onboarding →
        </Link>
        <Link
          href="/digest"
          className="rounded-full border border-mist-line px-6 py-3 font-medium transition-colors hover:bg-mist"
        >
          Skip to digest
        </Link>
      </div>
    </main>
  );
}
