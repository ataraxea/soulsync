'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Disc3, Plus, Trash2 } from 'lucide-react';
import { api, jsonBody } from '@/lib/api';
import type { Page, Playlist } from '@/lib/types';

interface Track {
  id: string;
  title: string;
  artist: { name: string };
}

interface Details extends Playlist {
  tracks: { trackId: string; position: number; track: Track }[];
  permissions: { role: string; canEditTracks: boolean; canManage: boolean };
}

export default function PlaylistDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const client = useQueryClient();
  const [selected, setSelected] = useState('');

  const playlist = useQuery({
    queryKey: ['playlists', id],
    queryFn: () => api<Details>(`/playlists/${id}`),
  });

  const catalog = useQuery({
    queryKey: ['music-catalog', 'tracks'],
    queryFn: () => api<Page<Track>>('/music/tracks?limit=100'),
    enabled: playlist.data?.permissions.canEditTracks === true,
  });

  const edit = useMutation({
    mutationFn: ({ path, method, body }: { path: string; method: string; body?: unknown }) =>
      api(path, { method, body: body === undefined ? undefined : jsonBody(body) }),
    onSuccess: () => {
      setSelected('');
      void client.invalidateQueries({ queryKey: ['playlists'] });
    },
  });

  if (playlist.isPending) return <p className="text-muted">Loading playlist...</p>;
  if (playlist.isError) return <p className="text-red-300">{playlist.error.message}</p>;

  const data = playlist.data;

  return (
    <div className="space-y-7">
      <section className="flex flex-wrap items-end gap-8 rounded-[30px] bg-violet p-8">
        <div className="grid size-48 place-items-center rounded-2xl bg-background/25">
          <Disc3 size={125} strokeWidth={1} className="text-lime" />
        </div>
        <div>
          <div className="ss-eyebrow">Collaborative playlist</div>
          <h1 className="mt-3 text-5xl font-bold">{data.name}</h1>
          <p className="mt-4 text-white/80">{data.description}</p>
          <p className="mt-3 text-sm">{data.tracks.length} tracks · {data.permissions.role}</p>
        </div>
      </section>

      {data.permissions.canEditTracks && (
        <div className="flex gap-3">
          <select className="ss-input" value={selected} onChange={e => setSelected(e.target.value)}>
            <option value="">Choose a track</option>
            {catalog.data?.items.filter(t => !data.tracks.some(item => item.trackId === t.id)).map(track => (
              <option key={track.id} value={track.id}>{track.title} — {track.artist.name}</option>
            ))}
          </select>
          <button disabled={!selected || edit.isPending} className="ss-button"
            onClick={() => edit.mutate({
              path: `/playlists/${id}/tracks`,
              method: 'POST',
              body: { trackId: selected },
            })}>
            <Plus size={18} /> Add
          </button>
        </div>
      )}

      {edit.isError && <p className="text-red-300">{edit.error.message}</p>}

      <section className="ss-panel p-5">
        {data.tracks.map((item, i) => (
          <div key={item.trackId} className="flex items-center gap-4 border-b border-white/5 py-4">
            <span className="w-5 text-sm text-muted">{i + 1}</span>
            <div className="grid size-12 place-items-center rounded-xl bg-violet/25"><Disc3 className="text-violet" /></div>
            <div className="flex-1">
              <p className="font-semibold">{item.track.title}</p>
              <p className="text-sm text-muted">{item.track.artist.name}</p>
            </div>
            {data.permissions.canEditTracks && (
              <button disabled={edit.isPending} aria-label={`Remove ${item.track.title}`} className="p-3 text-muted hover:text-pink"
                onClick={() => edit.mutate({ path: `/playlists/${id}/tracks/${item.trackId}`, method: 'DELETE' })}>
                <Trash2 size={18} />
              </button>
            )}
          </div>
        ))}
        {data.tracks.length === 0 && <p className="p-8 text-center text-muted">Your playlist is empty.</p>}
      </section>
    </div>
  );
}