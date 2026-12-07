import Link from 'next/link';
import { AudioLines, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="ss-grid-bg grid min-h-screen place-items-center p-6">
      <div className="max-w-xl text-center">
        <AudioLines size={64} className="mx-auto text-lime" />

        <p className="mt-7 font-display text-8xl font-bold text-lime md:text-9xl">
          404
        </p>

        <h1 className="mt-5 text-4xl font-bold">
          Lost in the frequency.
        </h1>

        <p className="mt-5 text-muted">
          This page is no longer on our playlist.
        </p>

        <Link href="/" className="ss-button mt-8">
          <ArrowLeft size={18} />
          Back to SoulSync
        </Link>
      </div>
    </main>
  );
}