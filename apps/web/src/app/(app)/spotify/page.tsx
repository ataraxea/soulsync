'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Disc3, ExternalLink, Play, Radio } from 'lucide-react';
import { api, jsonBody } from '@/lib/api';
import type { SpotifyStatus, SpotifyTrack } from '@/lib/types';

export default function SpotifyPage() {
  const client = useQueryClient();
  const [ticket, setTicket] = useState('');
  const [playing, setPlaying] = useState<string | null>(null);

  const status = useQuery({
    queryKey: ['spotify-status'],
    queryFn: () => api<SpotifyStatus>('/integrations/spotify/status'),
  });

  const tracks = useQuery({
    queryKey: ['spotify-top-tracks'],
    queryFn: () => api<{ items: SpotifyTrack[] }>('/integrations/spotify/top/tracks?limit=10'),
    enabled: status.data?.connected === true,
  });

  const connect = useMutation({
    mutationFn: () => api<{ authorizationUrl: string }>('/integrations/spotify/connect', { method: 'POST' }),
    onSuccess: result => {
      window.location.assign(result.authorizationUrl);
    },
  });

  const confirm = useMutation({
    mutationFn: () => api('/integrations/spotify/confirm', {
      method: 'POST',
      body: jsonBody({ ticket: ticket.trim() }),
    }),
    onSuccess: () => {
      setTicket('');
      void client.invalidateQueries({ queryKey: ['spotify-status'] });
      void client.invalidateQueries({ queryKey: ['spotify-top-tracks'] });
    },
  });

  const disconnect = useMutation({
    mutationFn: () => api('/integrations/spotify/disconnect', { method: 'DELETE' }),
    onSuccess: () => {
      setPlaying(null);
      client.removeQueries({ queryKey: ['spotify-top-tracks'] });
      void client.invalidateQueries({ queryKey: ['spotify-status'] });
    },
  });

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[30px] bg-[#1ed760] p-8 text-background md:p-12">
        <Radio size={220} strokeWidth={.7} className="absolute -bottom-10 -right-8 opacity-20" />
        <div className="relative">
          <div className="ss-eyebrow">Spotify integration</div>
          <h1 className="mt-5 text-5xl font-bold md:text-7xl">Your sound.<br />Connected.</h1>
          <p className="mt-4 font-medium">
            {status.data?.connected ? 'Your Spotify account is connected.' : 'Bring your favorite music into SoulSync.'}
          </p>
          {!status.data?.connected && (
            <button className="mt-7 rounded-xl bg-background px-6 py-4 font-bold text-white"
              disabled={connect.isPending || !status.data?.configured}
              onClick={() => connect.mutate()}>
              Connect Spotify
            </button>
          )}
        </div>
      </section>

      {status.isError && <p className="text-red-300">{status.error.message}</p>}
      {connect.isError && <p className="text-red-300">{connect.error.message}</p>}

      {!status.data?.connected && (
        <section className="ss-panel p-6">
          <h2 className="text-2xl font-bold">Confirm connection</h2>
          <p className="my-4 text-sm text-muted">After Spotify authorization, copy the connection ticket from the callback page and return here.</p>
          <div className="flex gap-3">
            <input className="ss-input" type="password" placeholder="Connection ticket" value={ticket} onChange={e => setTicket(e.target.value)} />
            <button className="ss-button" disabled={confirm.isPending || ticket.trim().length !== 43} onClick={() => confirm.mutate()}>Confirm</button>
          </div>
          {confirm.isError && <p className="mt-4 text-red-300">{confirm.error.message}</p>}
        </section>
      )}

      {status.data?.connected && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-bold">Your top tracks</h2>
            <button className="ss-button-secondary" disabled={disconnect.isPending}
              onClick={() => disconnect.mutate()}>Disconnect</button>
          </div>

          {tracks.isPending && <p className="text-muted">Loading your music...</p>}
          {tracks.isError && <p className="text-red-300">{tracks.error.message}</p>}
          {disconnect.isError && <p className="text-red-300">{disconnect.error.message}</p>}

          {tracks.data?.items.map(track => (
            <article key={track.id} className="ss-panel flex items-center gap-4 p-4">
              <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-violet/25">
                <Disc3 size={30} className="text-violet" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{track.name}</div>
                <p className="truncate text-sm text-muted">{track.artists.map(a => a.name).join(', ')}</p>
                <p className="text-xs text-muted">Spotify · {track.album.name}</p>
              </div>
              <a href={`https://open.spotify.com/track/${track.id}`} target="_blank" rel="noreferrer" aria-label="Open in Spotify" className="p-2 text-muted"><ExternalLink size={19} /></a>
              <button className="grid size-11 shrink-0 place-items-center rounded-full bg-lime text-background"
                aria-label={`Play ${track.name}`} onClick={() => setPlaying(track.id)}>
                <Play size={20} />
              </button>
            </article>
          ))}

          {tracks.data?.items.length === 0 && <p className="text-muted">No top tracks available yet.</p>}
        </section>
      )}

      {playing && (
        <section className="ss-panel p-5">
          <div className="mb-4 flex justify-between">
            <h2 className="text-xl font-bold">Now playing on Spotify</h2>
            <button onClick={() => setPlaying(null)} className="text-sm text-muted">Close</button>
          </div>
          <iframe
            title="Spotify player"
            src={`https://open.spotify.com/embed/track/${playing}`}
            width="100%" height="152"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="rounded-xl"
          />
        </section>
      )}
    </div>
  );
}