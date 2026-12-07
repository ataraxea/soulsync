'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Disc3, Plus } from 'lucide-react';
import { api, jsonBody } from '@/lib/api';
import type { Page, Playlist } from '@/lib/types';

export default function PlaylistsPage() {
  const [name, setName] = useState('');
  const [discover, setDiscover] = useState(false);
  const client = useQueryClient();

  const playlists = useQuery({
    queryKey: ['playlists', discover],
    queryFn: () => api<Page<Playlist>>(discover ? '/playlists/discover' : '/playlists/me'),
  });

  const create = useMutation({
    mutationFn: () => api<Playlist>('/playlists', {
      method: 'POST',
      body: jsonBody({ name: name.trim(), visibility: 'PRIVATE' }),
    }),
    onSuccess: () => {
      setName('');
      setDiscover(false);
      void client.invalidateQueries({ queryKey: ['playlists'] });
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <div className="ss-eyebrow text-pink">Collaborative collections</div>
        <h1 className="mt-3 text-5xl font-bold md:text-7xl">Mix your worlds.</h1>
      </div>

      <form className="flex gap-3" onSubmit={e => { e.preventDefault(); create.mutate(); }}>
        <input className="ss-input" required maxLength={100}
          placeholder="Name your new playlist" value={name}
          onChange={e => setName(e.target.value)} />
        <button className="ss-button" disabled={create.isPending || !name.trim()}>
          <Plus size={20} /> Create
        </button>
      </form>

      <div className="flex gap-3">
        <button onClick={() => setDiscover(false)} className={!discover ? 'ss-button' : 'ss-button-secondary'}>My playlists</button>
        <button onClick={() => setDiscover(true)} className={discover ? 'ss-button' : 'ss-button-secondary'}>Discover</button>
      </div>

      {create.isError && <p className="text-red-300">{create.error.message}</p>}
      {playlists.isError && <p className="text-red-300">{playlists.error.message}</p>}
      {playlists.isPending && <p className="text-muted">Loading playlists...</p>}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {playlists.data?.items.map((playlist, i) => (
          <Link key={playlist.id} href={`/playlists/${playlist.id}`} className="ss-panel p-4 hover:border-white/20">
            <div className="grid aspect-square place-items-center rounded-[18px]"
              style={{ background: ['#7c5cff', '#ff4fd8', '#a8ff35'][i % 3] }}>
              <Disc3 size={140} strokeWidth={.9} className="text-background/80" />
            </div>
            <h2 className="mt-5 text-2xl font-bold">{playlist.name}</h2>
            <p className="mt-2 text-sm text-muted">{playlist._count.tracks} tracks · {playlist.visibility.toLowerCase()}</p>
          </Link>
        ))}
      </div>

      {playlists.data?.items.length === 0 && <div className="ss-panel p-12 text-center text-muted">No playlists yet.</div>}
    </div>
  );
}