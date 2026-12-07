'use client';

import { GettingStarted } from '@/components/profile/getting-started';

import { Avatar } from '@/components/ui/avatar';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  AudioLines,
  Compass,
  Disc3,
  Headphones,
  ListMusic,
  Music2,
  Users,
} from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { api } from '@/lib/api';
import type {
  MusicStats,
  Page,
  Playlist,
  Recommendation,
  SpotifyStatus,
} from '@/lib/types';

const colors = ['#a8ff35', '#7c5cff', '#ff4fd8'];

export default function DashboardPage() {
  const { user } = useAuth();

  const stats = useQuery({
    queryKey: ['profile-stats'],
    queryFn: () => api<MusicStats>('/profiles/me/stats'),
  });

  const recommendations = useQuery({
    queryKey: ['recommendations', 'dashboard'],
    queryFn: () => api<Page<Recommendation>>('/discovery/recommendations?limit=3'),
  });

  const playlists = useQuery({
    queryKey: ['playlists', 'dashboard'],
    queryFn: () => api<Page<Playlist>>('/playlists/me?limit=3'),
  });

  const spotify = useQuery({
    queryKey: ['spotify-status'],
    queryFn: () => api<SpotifyStatus>('/integrations/spotify/status'),
  });

  const musicProfile = useQuery({
    queryKey: ['music-profile'],
    queryFn: () => api<{
      artists: unknown[];
      tracks: unknown[];
      genres: unknown[];
    }>('/profiles/me'),
  });

  const completion = stats.data?.profileCompletion;

  return (
    <div className="space-y-9">
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[30px] bg-lime p-7 text-background md:p-12"
      >
        <div className="absolute -right-24 -top-32 hidden size-[540px] rounded-full border-[55px] border-background/10 md:block" />
        <div className="absolute -bottom-48 right-16 hidden size-[470px] rounded-full border-[42px] border-background/10 md:block" />

        <div className="relative z-10 max-w-2xl">
          <div className="ss-eyebrow mb-6 flex items-center gap-2">
            <AudioLines size={18} /> Your musical universe
          </div>

          <h1 className="text-5xl font-bold leading-[.98] md:text-7xl">
            Hey, {user?.displayName.split(' ')[0]}.
            <br />Stay in sync.
          </h1>

          <p className="mt-5 max-w-lg text-base font-medium opacity-70">
            Your next favorite person might be listening to the same song right now.
          </p>

          <Link href="/discover" className="mt-7 inline-flex items-center gap-3 rounded-xl bg-background px-6 py-4 font-bold text-white">
            Discover your matches <ArrowUpRight size={20} />
          </Link>
        </div>
      </motion.section>

      {stats.isSuccess && spotify.isSuccess && (
        <GettingStarted
          completion={stats.data.profileCompletion}
          connected={spotify.data.connected}
          isPublic={user?.isPublic === true}
        />
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { label: 'Profile completion', value: completion === undefined ? '-' : `${completion}%`, Icon: AudioLines, color: '#a8ff35' },
          { label: 'Favorite artists', value: musicProfile.data?.artists.length ?? '-', Icon: Headphones, color: '#7c5cff' },
          { label: 'Favorite tracks', value: musicProfile.data?.tracks.length ?? '-', Icon: Music2, color: '#ff4fd8' },
          { label: 'Your genres', value: musicProfile.data?.genres.length ?? '-', Icon: Disc3, color: '#19f0c1' },
        ].map(({ label, value, Icon, color }) => (
          <article key={label} className="ss-panel p-5">
            <div className="flex items-center justify-between">
              <Icon size={23} style={{ color }} />
              <span className="text-xs text-muted">{label}</span>
            </div>
            <div className="mt-5 font-display text-4xl font-bold" style={{ color }}>
              {value}
            </div>
          </article>
        ))}
      </div>

      {stats.isError && <p className="text-sm text-red-300">Unable to load your profile statistics.</p>}

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <section className="ss-panel p-6 md:p-7">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <div className="ss-eyebrow text-pink">Find your people</div>
              <h2 className="mt-2 text-3xl font-bold">Your top matches</h2>
            </div>
            <Link href="/discover" className="text-lime"><ArrowUpRight /></Link>
          </div>

          <div className="space-y-3">
            {recommendations.isPending && <p className="text-muted">Finding your matches...</p>}
            {recommendations.isError && <p className="text-red-300">Unable to load recommendations.</p>}

            {recommendations.data?.items.map((match, i) => (
              <Link key={match.user.id}
                href={`/compatibility/${encodeURIComponent(match.user.username)}`}
                className="flex items-center gap-4 rounded-2xl bg-background/50 p-4 hover:bg-white/5">
                <Avatar name={match.user.displayName} src={match.user.avatarUrl} size={48} color={colors[i % 3]} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{match.user.displayName}</div>
                  <p className="text-xs text-muted">{match.sharedCounts.artists} shared artists</p>
                </div>
                <div className="text-right">
                  <div className="font-display text-2xl font-bold" style={{ color: colors[i % 3] }}>
                    {match.score}%
                  </div>
                  <div className="text-[10px] text-muted">MATCH</div>
                </div>
              </Link>
            ))}

            {recommendations.data?.items.length === 0 && (
              <div className="rounded-2xl bg-background/50 p-6 text-center">
                <Compass className="mx-auto mb-4 text-muted" />
                <p className="text-sm text-muted">No recommendations yet.</p>
                <Link href="/profile" className="mt-3 inline-block text-sm font-semibold text-lime">
                  Build your music profile
                </Link>
              </div>
            )}
          </div>
        </section>

        <section className="relative overflow-hidden rounded-[24px] bg-violet p-7 text-white">
          <Disc3 size={210} strokeWidth={.6} className="absolute -bottom-12 -right-14 opacity-20" />
          <div className="relative">
            <div className="ss-eyebrow text-white/70">Your sound, connected</div>
            <h2 className="mt-5 text-4xl font-bold">Bring Spotify into your universe.</h2>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/80">
              {spotify.data?.connected
                ? 'Your Spotify account is connected. Explore your favorite tracks and artists.'
                : 'Connect your Spotify account to explore your favorite music.'}
            </p>
            <Link href="/spotify" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-background">
              {spotify.data?.connected ? 'Explore Spotify' : 'Connect Spotify'} <ArrowUpRight size={17} />
            </Link>
          </div>
        </section>
      </div>

      <section>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-3xl font-bold">Your playlists</h2>
          <Link href="/playlists" className="text-sm font-semibold text-lime">View all</Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {playlists.data?.items.map((playlist, i) => (
            <Link key={playlist.id} href={`/playlists/${playlist.id}`} className="ss-panel overflow-hidden p-4 hover:border-white/20">
              <div className="grid aspect-[2/1] place-items-center rounded-2xl"
                style={{ background: `linear-gradient(135deg, ${colors[i % 3]}, #1a1628)` }}>
                <Disc3 size={86} strokeWidth={1} className="text-white/70" />
              </div>
              <h3 className="mt-4 text-xl font-bold">{playlist.name}</h3>
              <div className="mt-2 flex items-center gap-3 text-xs text-muted">
                <span className="flex items-center gap-1"><ListMusic size={14} /> {playlist._count.tracks} tracks</span>
                <span className="flex items-center gap-1"><Users size={14} /> {playlist._count.members + 1} people</span>
              </div>
            </Link>
          ))}

          {playlists.isPending && <p className="text-muted">Loading playlists...</p>}
          {playlists.isError && <p className="text-red-300">Unable to load playlists.</p>}
          {playlists.data?.items.length === 0 && (
            <Link href="/playlists" className="ss-panel grid min-h-48 place-items-center text-muted hover:text-lime">
              Create your first playlist
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}