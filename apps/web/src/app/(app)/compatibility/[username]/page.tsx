'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { api } from '@/lib/api';
import type { Recommendation } from '@/lib/types';

interface Details extends Recommendation {
  available: boolean;
  shared: {
    artists: { id: string; name: string }[];
    tracks: { id: string; title: string; artist: string }[];
    genres: { id: string; name: string }[];
  };
}

export default function CompatibilityPage() {
  const params = useParams<{ username: string }>();

  const result = useQuery({
    queryKey: ['compatibility', params.username],
    queryFn: () => api<Details>(`/compatibility/${encodeURIComponent(params.username)}/details`),
  });

  if (result.isPending) return <p className="text-muted">Calculating your frequency...</p>;
  if (result.isError) return <p className="text-red-300">{result.error.message}</p>;

  const match = result.data;

  if (!match.available) {
    return <div className="ss-panel p-8">Not enough comparable music preferences yet.</div>;
  }

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-[32px] bg-violet p-8 text-center md:p-14">
        <div className="ss-eyebrow text-white/70">Your frequencies align</div>

        <h1 className="mt-4 text-4xl font-bold">You & {match.user.displayName}</h1>

        <div className="relative mx-auto my-9 size-64 md:size-80">
          <svg viewBox="0 0 220 220" className="h-full w-full" aria-hidden="true">
            <circle cx="110" cy="110" r="94" fill="none" stroke="#ffffff25" strokeWidth="13" />
            <motion.circle cx="110" cy="110" r="94" fill="none" stroke="#a8ff35"
              strokeWidth="13" strokeLinecap="round" transform="rotate(-90 110 110)"
              initial={{ pathLength: 0 }} animate={{ pathLength: match.score / 100 }}
              transition={{ duration: 1.4 }} />
          </svg>
          <div className="absolute inset-0 grid place-items-center">
            <div>
              <div className="font-display text-6xl font-bold text-lime">{match.score}%</div>
              <div className="ss-eyebrow mt-2">Soul match</div>
            </div>
          </div>
        </div>

        <h2 className="text-4xl font-bold">{match.label}</h2>
        <p className="mt-3 text-white/80">{match.confidence}% preference coverage</p>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { title: 'Artists', score: match.artistScore, color: '#a8ff35' },
          { title: 'Genres', score: match.genreScore, color: '#7c5cff' },
          { title: 'Tracks', score: match.trackScore, color: '#ff4fd8' },
        ].map(item => (
          <article key={item.title} className="ss-panel p-6">
            <h3 className="text-xl">{item.title}</h3>
            <div className="my-4 font-display text-5xl font-bold" style={{ color: item.color }}>{item.score}%</div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full" style={{ width: `${item.score}%`, background: item.color }} />
            </div>
          </article>
        ))}
      </div>

      <section className="ss-panel p-7">
        <h2 className="text-3xl font-bold">Your shared music</h2>

        <div className="mt-6 grid gap-7 md:grid-cols-3">
          <div>
            <h3 className="mb-4 text-lime">Artists</h3>
            {match.shared.artists.map(item => <p key={item.id} className="border-b border-white/5 py-3">{item.name}</p>)}
          </div>
          <div>
            <h3 className="mb-4 text-pink">Tracks</h3>
            {match.shared.tracks.map(item => <p key={item.id} className="border-b border-white/5 py-3">{item.title}<span className="block text-xs text-muted">{item.artist}</span></p>)}
          </div>
          <div>
            <h3 className="mb-4 text-mint">Genres</h3>
            {match.shared.genres.map(item => <p key={item.id} className="border-b border-white/5 py-3">{item.name}</p>)}
          </div>
        </div>
      </section>
    </div>
  );
}