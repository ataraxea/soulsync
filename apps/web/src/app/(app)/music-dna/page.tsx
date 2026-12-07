import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, AudioLines } from 'lucide-react';
import { MusicDnaEditor } from '@/components/profile/music-dna-editor';

export default function MusicDnaPage() {
  return (
    <div className="space-y-8">
      <Link href="/profile" className="inline-flex items-center gap-2 text-sm text-muted hover:text-lime">
        <ArrowLeft size={17} /> Back to profile
      </Link>

      <section className="relative overflow-hidden rounded-[30px] bg-mint p-8 text-background md:p-12">
        <AudioLines
          size={270}
          strokeWidth={.7}
          className="absolute -bottom-12 -right-7 opacity-15"
        />

        <div className="relative">
          <div className="ss-eyebrow">Your musical identity</div>

          <h1 className="mt-4 text-5xl font-bold md:text-7xl">
            Your Music DNA.
          </h1>

          <p className="mt-4 max-w-xl font-medium opacity-70">
            From your favorite artists to the songs you never skip.
            Build a music profile that feels like you.
          </p>
        </div>
      </section>

      <MusicDnaEditor />

      <Link href="/discover" className="ss-button-secondary">
        Explore your matches <ArrowUpRight size={19} />
      </Link>
    </div>
  );
}