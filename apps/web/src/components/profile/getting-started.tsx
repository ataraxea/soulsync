'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  AudioLines,
  CheckCircle2,
  Compass,
  Radio,
  Users,
} from 'lucide-react';

interface GettingStartedProps {
  completion: number;
  connected: boolean;
  isPublic: boolean;
}

export function GettingStarted({
  completion,
  connected,
  isPublic,
}: GettingStartedProps) {
  const tasks = [
    {
      title: 'Build your Music DNA',
      description: 'Choose your favorite artists, tracks and genres.',
      href: '/music-dna',
      Icon: AudioLines,
      done: completion >= 100,
      color: '#19f0c1',
    },
    {
      title: 'Make yourself discoverable',
      description: 'Allow other listeners to find your profile.',
      href: '/profile',
      Icon: Users,
      done: isPublic,
      color: '#ff4fd8',
    },
    {
      title: 'Connect Spotify',
      description: 'Explore your favorite Spotify music. Optional.',
      href: '/spotify',
      Icon: Radio,
      done: connected,
      color: '#1ed760',
    },
  ];

  const completed = tasks.filter(task => task.done).length;

  if (completed === tasks.length) return null;

  return (
    <section className="ss-panel p-6 md:p-8">
      <div className="ss-eyebrow text-lime">Getting started</div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-bold">
          Your journey starts here.
        </h2>
        <span className="font-display text-xl font-bold text-lime">
          {completed}/{tasks.length}
        </span>
      </div>

      <p className="mt-3 text-sm text-muted">
        Make SoulSync yours, one step at a time.
      </p>

      <div className="my-6 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-lime transition-all"
          style={{ width: `${completed / tasks.length * 100}%` }}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {tasks.map(({ title, description, href, Icon, done, color }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-4 rounded-2xl bg-background/60 p-4 hover:bg-white/5"
          >
            <span
              className="grid size-12 shrink-0 place-items-center rounded-xl"
              style={{ backgroundColor: `${color}20`, color }}
            >
              {done ? <CheckCircle2 size={23} /> : <Icon size={23} />}
            </span>

            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{title}</span>
              <span className="mt-1 block text-xs text-muted">
                {description}
              </span>
            </span>

            {done
              ? <CheckCircle2 size={18} className="shrink-0 text-lime" />
              : <ArrowUpRight size={18} className="shrink-0 text-muted" />}
          </Link>
        ))}

        <Link
          href="/discover"
          className="flex items-center gap-4 rounded-2xl bg-lime p-4 text-background"
        >
          <Compass size={30} className="shrink-0" />
          <span className="flex-1">
            <span className="block font-bold">Find your people</span>
            <span className="block text-xs opacity-70">
              Explore your musical matches.
            </span>
          </span>
          <ArrowUpRight size={20} />
        </Link>
      </div>
    </section>
  );
}