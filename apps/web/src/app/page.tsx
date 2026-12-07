'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  AudioLines,
  HeartHandshake,
  ListMusic,
  Radio,
  Sparkles,
  Users,
} from 'lucide-react';
import { Logo } from '@/components/ui/logo';
import { useAuth } from '@/components/providers/auth-provider';

const colors = ['#a8ff35', '#7c5cff', '#ff4fd8', '#19f0c1'];

function FrequencyArt() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[570px]">
      <div className="absolute inset-12 rounded-full bg-violet/20 blur-[100px]" />

      <motion.svg
        viewBox="0 0 500 500"
        className="relative h-full w-full"
        animate={{ rotate: 360 }}
        transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
        aria-hidden="true"
      >
        {Array.from({ length: 28 }, (_, i) => (
          <ellipse
            key={i}
            cx="250"
            cy="250"
            rx={55 + i * 6.7}
            ry={28 + i * 4}
            transform={`rotate(${i * 13} 250 250)`}
            stroke={colors[i % 4]}
            strokeWidth="1.7"
            fill="none"
            opacity={0.45 + i * 0.016}
          />
        ))}
      </motion.svg>

      <div className="absolute inset-0 grid place-items-center">
        <div className="ss-glow grid size-32 place-items-center rounded-full border border-white/10 bg-background sm:size-40">
          <div className="text-center">
            <div className="font-display text-5xl font-bold text-lime sm:text-6xl">98%</div>
            <div className="ss-eyebrow mt-2 text-muted">Soul match</div>
          </div>
        </div>
      </div>

      <motion.div
        animate={{ y: [0, -9, 0] }}
        transition={{ duration: 4, repeat: Infinity }}
        className="absolute left-0 top-[20%] rounded-2xl bg-pink px-5 py-3 font-bold text-background shadow-2xl"
      >
        <span className="flex items-center gap-2">
          <AudioLines size={19} /> Same energy
        </span>
      </motion.div>

      <motion.div
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 5, repeat: Infinity }}
        className="absolute bottom-[20%] right-0 rounded-2xl bg-lime px-5 py-3 font-bold text-background shadow-2xl"
      >
        <span className="flex items-center gap-2">
          <HeartHandshake size={19} /> Perfect sync
        </span>
      </motion.div>
    </div>
  );
}

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <main className="overflow-hidden">
      <header className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-6 md:px-12">
        <Logo />

        <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
          <a href="#features" className="hover:text-white">Features</a>
          <a href="#how-it-works" className="hover:text-white">How it works</a>
        </nav>

        <div className="flex items-center gap-4">
          {!user && (
            <Link href="/login" className="hidden text-sm font-medium hover:text-lime sm:block">
              Log in
            </Link>
          )}

          <Link href={user ? '/dashboard' : '/register'} className="ss-button text-sm">
            {user ? 'Dashboard' : 'Get started'} <ArrowUpRight size={17} />
          </Link>
        </div>
      </header>

      <section className="ss-grid-bg relative mx-auto grid min-h-[76vh] max-w-[1440px] items-center px-6 py-16 md:px-12 lg:grid-cols-[1.1fr_1fr]">
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .6 }}
          className="relative z-10"
        >
          <div className="ss-eyebrow mb-7 inline-flex items-center gap-2 rounded-full border border-lime/25 bg-lime/5 px-4 py-2 text-lime">
            <Sparkles size={14} /> The social side of music
          </div>

          <h1 className="text-[clamp(3.2rem,7vw,7.2rem)] font-bold leading-[.94]">
            Different<br />souls.<br />
            <span className="ss-gradient-text">Same<br />frequencies.</span>
          </h1>

          <p className="mt-8 max-w-lg text-lg leading-relaxed text-muted md:text-xl">
            Find the people who hear the world the way you do.
            Discover your musical compatibility, build friendships,
            and create playlists together.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={user ? '/dashboard' : '/register'} className="ss-button px-6 py-4">
              Find your frequency <ArrowUpRight size={21} />
            </Link>
            <a href="#how-it-works" className="ss-button-secondary">
              Explore SoulSync
            </a>
          </div>
        </motion.div>

        <FrequencyArt />
      </section>

      <section id="features" className="mx-auto max-w-[1440px] px-6 py-24 md:px-12">
        <div className="ss-eyebrow mb-4 text-lime">Beyond the playlist</div>
        <h2 className="mb-12 max-w-3xl text-5xl font-bold md:text-7xl">
          Music brings us together.
        </h2>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              title: 'Find your people.',
              text: 'Discover listeners who share your musical taste.',
              color: '#a8ff35',
              ink: '#0b0a12',
              Icon: HeartHandshake,
              number: '01',
            },
            {
              title: 'Mix your worlds.',
              text: 'Create collaborative playlists with friends.',
              color: '#7c5cff',
              ink: '#ffffff',
              Icon: ListMusic,
              number: '02',
            },
            {
              title: 'Discover your DNA.',
              text: 'Explore the music that makes you, you.',
              color: '#ff4fd8',
              ink: '#0b0a12',
              Icon: AudioLines,
              number: '03',
            },
          ].map(({ title, text, color, ink, Icon, number }) => (
            <motion.article
              key={number}
              whileHover={{ y: -7, rotate: -.5 }}
              className="relative flex min-h-80 flex-col justify-between overflow-hidden rounded-[30px] p-8"
              style={{ backgroundColor: color, color: ink }}
            >
              <div className="flex items-center justify-between">
                <Icon size={48} strokeWidth={1.6} />
                <span className="font-display text-5xl font-bold opacity-20">{number}</span>
              </div>

              <div>
                <h3 className="text-4xl font-bold leading-tight">{title}</h3>
                <p className="mt-3 opacity-80">{text}</p>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-[1440px] px-6 pb-24 md:px-12">
        <div className="ss-panel grid gap-10 p-8 md:p-14 lg:grid-cols-2">
          <div>
            <div className="ss-eyebrow text-mint">Your music. Your universe.</div>
            <h2 className="mt-5 text-5xl font-bold md:text-6xl">Three steps to your frequency.</h2>
          </div>

          <div className="space-y-7">
            {[
              [Radio, 'Build your profile', 'Choose the artists, tracks and genres you love.'],
              [HeartHandshake, 'Find your matches', 'Compare your taste using the SoulSync compatibility engine.'],
              [Users, 'Make a connection', 'Become friends and create music collections together.'],
            ].map(([Icon, title, text], i) => {
              const StepIcon = Icon as typeof Radio;

              return (
                <div key={i} className="flex items-start gap-5">
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-lime text-background">
                    <StepIcon size={24} />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">{title as string}</h3>
                    <p className="mt-2 text-muted">{text as string}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-5 border-t border-white/10 px-6 py-9 md:px-12">
        <Logo />
        <p className="text-sm text-muted">Different souls. Same frequencies.</p>
        <span className="text-sm text-muted">SoulSync © 2026</span>
      </footer>
    </main>
  );
}