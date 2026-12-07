'use client';

import Link from 'next/link';
import { AudioLines, RefreshCw, ArrowLeft } from 'lucide-react';

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="grid min-h-[65vh] place-items-center">
      <section className="ss-panel w-full max-w-xl p-8 text-center md:p-12">
        <div className="mx-auto grid size-24 place-items-center rounded-[28px] bg-pink/10">
          <AudioLines size={48} className="text-pink" />
        </div>

        <div className="ss-eyebrow mt-7 text-pink">
          Signal interrupted
        </div>

        <h1 className="mt-4 text-4xl font-bold md:text-5xl">
          Out of sync.
        </h1>

        <p className="mt-5 leading-relaxed text-muted">
          Something interrupted your session.
          Try again or return to your dashboard.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            onClick={reset}
            className="ss-button"
          >
            <RefreshCw size={18} />
            Try again
          </button>

          <Link
            href="/dashboard"
            className="ss-button-secondary"
          >
            <ArrowLeft size={18} />
            Dashboard
          </Link>
        </div>
      </section>
    </div>
  );
}