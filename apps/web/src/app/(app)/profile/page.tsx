'use client';

import Link from 'next/link';

import { AvatarEditor } from '@/components/profile/avatar-editor';
import { useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuth } from '@/components/providers/auth-provider';
import { api, jsonBody } from '@/lib/api';

interface MusicProfile {
  artists: { artist: { id: string; name: string }; weight: number }[];
  tracks: { track: { id: string; title: string }; weight: number }[];
  genres: { genre: { id: string; name: string }; weight: number }[];
}

export default function ProfilePage() {
  const { user, reloadUser, logout } = useAuth();
  const [name, setName] = useState(user?.displayName ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [isPublic, setIsPublic] = useState(user?.isPublic ?? false);

  const music = useQuery({
    queryKey: ['music-profile'],
    queryFn: () => api<MusicProfile>('/profiles/me'),
  });

  const save = useMutation({
    mutationFn: () => api('/users/me', {
      method: 'PATCH',
      body: jsonBody({ displayName: name, bio, isPublic }),
    }),
    onSuccess: () => reloadUser(),
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <div className="space-y-8">
      <div className="ss-eyebrow text-mint">Your musical identity</div>
      <h1 className="text-5xl font-bold md:text-7xl">This is you.</h1>

      <AvatarEditor />

      <form className="ss-panel max-w-2xl space-y-5 p-7" onSubmit={submit}>
        <label className="block space-y-2 text-sm">
          Display name
          <input className="ss-input" value={name} onChange={e => setName(e.target.value)} required minLength={2} maxLength={50} />
        </label>

        <label className="block space-y-2 text-sm">
          Bio
          <textarea className="ss-input min-h-28" value={bio} onChange={e => setBio(e.target.value)} maxLength={500} />
        </label>

        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} className="size-5 accent-lime" />
          Make my profile public
        </label>

        <button disabled={save.isPending} className="ss-button">Save profile</button>

        {save.isSuccess && <p className="text-lime">Profile saved.</p>}
        {save.isError && <p className="text-red-300">{save.error.message}</p>}
      </form>

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-mint p-7 text-background">
        <div>
          <div className="ss-eyebrow">Your sound signature</div>
          <h2 className="mt-3 text-3xl font-bold">Your Music DNA.</h2>
          <p className="mt-2 text-sm opacity-70">
            Customize your favorite artists, tracks and genres.
          </p>
        </div>

        <Link href="/music-dna" className="rounded-xl bg-background px-6 py-4 font-bold text-white">
          Edit Music DNA
        </Link>
      </section>

      <div className="grid gap-5 md:grid-cols-3">
        <section className="ss-panel p-6">
          <h2 className="mb-5 text-2xl font-bold text-lime">Artists</h2>
          {music.data?.artists.map(item => <p key={item.artist.id} className="border-b border-white/5 py-3">{item.artist.name}</p>)}
        </section>
        <section className="ss-panel p-6">
          <h2 className="mb-5 text-2xl font-bold text-pink">Tracks</h2>
          {music.data?.tracks.map(item => <p key={item.track.id} className="border-b border-white/5 py-3">{item.track.title}</p>)}
        </section>
        <section className="ss-panel p-6">
          <h2 className="mb-5 text-2xl font-bold text-mint">Genres</h2>
          {music.data?.genres.map(item => <p key={item.genre.id} className="border-b border-white/5 py-3">{item.genre.name}</p>)}
        </section>
      </div>

      {music.isError && <p className="text-red-300">{music.error.message}</p>}

      <button className="ss-button-secondary" onClick={() => {
        void logout().catch(error => alert(error.message));
      }}>Log out</button>
    </div>
  );
}