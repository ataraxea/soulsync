'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  ArrowLeft,
  Globe,
  Lock,
  LogOut,
  Plus,
  Settings2,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { api, jsonBody } from '@/lib/api';
import type { Playlist } from '@/lib/types';
import { PlaylistCover } from '@/components/music/playlist-cover';
import { PlaylistSettings } from '@/components/music/playlist-settings';
import { PlaylistTrackPicker } from '@/components/music/playlist-track-picker';
import { PlaylistMembers } from '@/components/music/playlist-members';
import type { PlaylistMember } from '@/components/music/playlist-members';
import { PlaylistTracklist } from '@/components/music/playlist-tracklist';
import type { PlaylistTrackItem } from '@/components/music/playlist-tracklist';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

interface PlaylistDetails extends Playlist {
  tracks: PlaylistTrackItem[];
  members: PlaylistMember[];
  permissions: {
    role: 'OWNER' | 'MEMBER' | 'VIEWER';
    canEditTracks: boolean;
    canManage: boolean;
  };
}

interface EditAction {
  path: string;
  method: string;
  body?: unknown;
}

export default function PlaylistDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const client = useQueryClient();
  const { user } = useAuth();

  const [panel, setPanel] = useState<'settings' | 'tracks' | null>(null);
  const [confirmation, setConfirmation] =
    useState<'delete' | 'leave' | null>(null);

  const playlist = useQuery({
    queryKey: ['playlists', id],
    queryFn: () => api<PlaylistDetails>(`/playlists/${id}`),
  });

  const edit = useMutation({
    meta: { successToast: 'Playlist updated.' },
    mutationFn: ({ path, method, body }: EditAction) =>
      api(`/playlists/${id}${path}`, {
        method,
        body: body === undefined ? undefined : jsonBody(body),
      }),
    onSettled: async () => {
      await client.invalidateQueries({
        queryKey: ['playlists'],
      });
    },
  });

  const destroy = useMutation({
    mutationFn: () => {
      if (confirmation === 'leave') {
        if (!user) throw new Error('Authentication required');

        return api(`/playlists/${id}/members/${user.id}`, {
          method: 'DELETE',
        });
      }

      return api(`/playlists/${id}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      client.removeQueries({
        queryKey: ['playlists', id],
        exact: true,
      });

      void client.invalidateQueries({
        queryKey: ['playlists'],
      });

      router.replace('/playlists');
    },
  });

  if (playlist.isPending) {
    return (
      <div className="space-y-5">
        <div className="h-64 animate-pulse rounded-3xl bg-raised" />
        <div className="h-40 animate-pulse rounded-3xl bg-raised" />
      </div>
    );
  }

  if (playlist.isError) {
    return (
      <section className="ss-panel p-8">
        <h1 className="text-3xl font-bold">Playlist unavailable.</h1>
        <p className="mt-3 text-muted">{playlist.error.message}</p>
        <Link href="/playlists" className="ss-button mt-6">
          Back to playlists
        </Link>
      </section>
    );
  }

  const data = playlist.data;
  const { canManage, canEditTracks, role } = data.permissions;
  const busy = edit.isPending || destroy.isPending;

  const VisibilityIcon = data.visibility === 'PUBLIC'
    ? Globe
    : data.visibility === 'FRIENDS'
      ? Users
      : Lock;

  function openPanel(value: 'settings' | 'tracks') {
    setPanel(previous => previous === value ? null : value);
  }

  return (
    <div className="space-y-7">
      <Link
        href="/playlists"
        className="inline-flex items-center gap-2 text-sm text-muted hover:text-lime"
      >
        <ArrowLeft size={18} /> All playlists
      </Link>

      <section className="relative overflow-hidden rounded-[30px] border border-white/10 bg-gradient-to-br from-violet/35 via-raised to-background p-6 md:p-9">
        <div className="flex flex-col gap-7 md:flex-row md:items-end">
          <PlaylistCover
            name={data.name}
            src={data.coverUrl}
            className="w-44 shadow-2xl md:w-56"
          />

          <div className="min-w-0 flex-1">
            <div className="ss-eyebrow text-mint">
              SoulSync collaborative collection
            </div>

            <h1 className="mt-4 break-words text-5xl font-bold leading-none xl:text-7xl">
              {data.name}
            </h1>

            {data.description && (
              <p className="mt-4 whitespace-pre-wrap break-words text-muted">
                {data.description}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-muted">
              <span className="flex items-center gap-2">
                <VisibilityIcon size={16} className="text-mint" />
                {data.visibility.toLowerCase()}
              </span>

              <span>|</span>
              <span>{data.tracks.length} tracks</span>
              <span>|</span>
              <span>{data.members.length + 1} visible people</span>

              <span className="rounded-full bg-lime/10 px-3 py-1 text-xs font-semibold text-lime">
                {role === 'OWNER'
                  ? 'Owner'
                  : role === 'MEMBER'
                    ? 'Collaborator'
                    : 'Read only'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          {canEditTracks && (
            <button
              disabled={busy}
              className="ss-button"
              onClick={() => openPanel('tracks')}
            >
              <Plus size={19} /> Add tracks
            </button>
          )}

          {canManage && (
            <button
              disabled={busy}
              className="ss-button-secondary"
              onClick={() => openPanel('settings')}
            >
              <Settings2 size={18} /> Edit playlist
            </button>
          )}

          {role === 'MEMBER' && (
            <button
              disabled={busy}
              className="ss-button-secondary"
              onClick={() => {
                destroy.reset();
                setConfirmation('leave');
              }}
            >
              <LogOut size={18} /> Leave playlist
            </button>
          )}
        </div>
      </section>

      {edit.isError && (
        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {edit.error.message}
        </div>
      )}

      {panel === 'settings' && canManage && (
        <PlaylistSettings
          playlist={data}
          onClose={() => setPanel(null)}
        />
      )}

      {panel === 'tracks' && canEditTracks && (
        <PlaylistTrackPicker
          selectedIds={data.tracks.map(item => item.trackId)}
          pending={busy}
          onClose={() => setPanel(null)}
          onAdd={trackId => edit.mutate({
            path: '/tracks',
            method: 'POST',
            body: { trackId },
          })}
        />
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <PlaylistTracklist
          tracks={data.tracks}
          editable={canEditTracks}
          pending={busy}
          onReorder={trackIds => edit.mutate({
            path: '/tracks/order',
            method: 'PUT',
            body: { trackIds },
          })}
          onRemove={trackId => edit.mutate({
            path: `/tracks/${trackId}`,
            method: 'DELETE',
          })}
        />

        <PlaylistMembers
          owner={data.owner}
          members={data.members}
          canManage={canManage}
          pending={busy}
          onAdd={userId => edit.mutate({
            path: `/members/${userId}`,
            method: 'POST',
          })}
          onRemove={userId => edit.mutate({
            path: `/members/${userId}`,
            method: 'DELETE',
          })}
        />
      </div>

      {canManage && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-pink/15 p-5">
          <div>
            <h3 className="font-semibold text-pink">Delete playlist</h3>
            <p className="mt-1 text-xs text-muted">
              Permanently remove this collection for everyone.
            </p>
          </div>

          <button
            disabled={busy}
            onClick={() => {
              destroy.reset();
              setConfirmation('delete');
            }}
            className="ss-button-secondary text-pink"
          >
            <Trash2 size={17} /> Delete
          </button>
        </section>
      )}

      {confirmation && (
        <ConfirmDialog
          title={confirmation === 'delete'
            ? 'Delete this playlist?'
            : 'Leave this playlist?'}
          description={confirmation === 'delete'
            ? `"${data.name}" will be permanently removed for all collaborators.`
            : `You will lose your editing access to "${data.name}".`}
          actionLabel={confirmation === 'delete' ? 'Delete' : 'Leave'}
          pending={destroy.isPending}
          error={destroy.error?.message}
          onCancel={() => setConfirmation(null)}
          onConfirm={() => destroy.mutate()}
        />
      )}
    </div>
  );
}