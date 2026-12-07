'use client';

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, Check, Globe, Lock, Trash2, Users, X } from 'lucide-react';
import { api, jsonBody } from '@/lib/api';
import type { Playlist } from '@/lib/types';
import { PlaylistCover } from './playlist-cover';

const visibilityOptions = [
  {
    value: 'PRIVATE',
    label: 'Private',
    description: 'Only you and your collaborators.',
    Icon: Lock,
  },
  {
    value: 'FRIENDS',
    label: 'Friends',
    description: 'Your friends can view this playlist.',
    Icon: Users,
  },
  {
    value: 'PUBLIC',
    label: 'Public',
    description: 'Other SoulSync listeners can view it.',
    Icon: Globe,
  },
] as const;

export function PlaylistSettings({
  playlist,
  onClose,
}: {
  playlist: Playlist;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(playlist.name);
  const [description, setDescription] = useState(
    playlist.description ?? '',
  );
  const [visibility, setVisibility] = useState(
    playlist.visibility,
  );
  const [cover, setCover] = useState(playlist.coverUrl);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function chooseFile(value?: File) {
    if (!value) return;

    setError('');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(value.type)) {
      setError('Choose a JPG, PNG or WebP image.');
      return;
    }

    if (value.size > 5 * 1024 * 1024) {
      setError('Maximum image size is 5 MB.');
      return;
    }

    setFile(value);
    setRemoveCover(false);
    setPreview(URL.createObjectURL(value));
  }

  const save = useMutation({
    meta: { successToast: 'Playlist settings updated.' },
    mutationFn: async () => {
      if (!name.trim()) {
        throw new Error('Playlist name is required');
      }

      await api(`/playlists/${playlist.id}`, {
        method: 'PATCH',
        body: jsonBody({
          name: name.trim(),
          description: description.trim() || null,
          visibility,
        }),
      });

      if (file) {
        const form = new FormData();
        form.append('cover', file);

        const result = await api<{ coverUrl: string }>(
          `/playlists/${playlist.id}/cover`,
          {
            method: 'POST',
            body: form,
          },
        );

        setCover(result.coverUrl);
      } else if (removeCover) {
        await api(`/playlists/${playlist.id}/cover`, {
          method: 'DELETE',
        });

        setCover(null);
      }
    },
    onSettled: async () => {
      await client.invalidateQueries({
        queryKey: ['playlists'],
      });
    },
    onSuccess: () => onClose(),
  });

  return (
    <section className="ss-panel border-lime/20 p-6 md:p-8">
      <div className="mb-7 flex items-center justify-between gap-4">
        <div>
          <div className="ss-eyebrow text-lime">Make it yours</div>
          <h2 className="mt-2 text-3xl font-bold">Playlist settings</h2>
        </div>

        <button
          type="button"
          disabled={save.isPending}
          onClick={onClose}
          aria-label="Close settings"
          className="p-2 text-muted hover:text-white"
        >
          <X size={24} />
        </button>
      </div>

      <form
        className="space-y-6"
        onSubmit={event => {
          event.preventDefault();
          setError('');
          save.mutate();
        }}
      >
        <fieldset disabled={save.isPending} className="space-y-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <PlaylistCover
              name={name}
              src={preview ?? (removeCover ? null : cover)}
              className="w-40"
            />

            <div className="space-y-3">
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={event => {
                  chooseFile(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />

              <button
                type="button"
                className="ss-button-secondary"
                onClick={() => inputRef.current?.click()}
              >
                <Camera size={18} /> Change cover
              </button>

              {(cover || preview) && !removeCover && (
                <button
                  type="button"
                  className="ml-2 p-3 text-pink"
                  aria-label="Remove cover"
                  onClick={() => {
                    setFile(null);
                    setPreview(null);
                    setRemoveCover(true);
                  }}
                >
                  <Trash2 size={19} />
                </button>
              )}

              <p className="text-xs text-muted">
                JPG, PNG or WebP. Maximum 5 MB.
              </p>
            </div>
          </div>

          <label className="block space-y-2 text-sm font-medium">
            Playlist name
            <input
              className="ss-input"
              required
              maxLength={100}
              value={name}
              onChange={event => setName(event.target.value)}
            />
          </label>

          <label className="block space-y-2 text-sm font-medium">
            Description
            <textarea
              className="ss-input min-h-28 resize-y"
              maxLength={500}
              value={description}
              onChange={event => setDescription(event.target.value)}
              placeholder="Tell us what this playlist feels like..."
            />
          </label>

          <div>
            <h3 className="mb-4 text-xl font-bold">Who can listen?</h3>

            <div className="grid gap-3 md:grid-cols-3">
              {visibilityOptions.map(({ value, label, description, Icon }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={visibility === value}
                  onClick={() => setVisibility(value)}
                  className={`rounded-2xl border p-5 text-left ${
                    visibility === value
                      ? 'border-lime bg-lime/10'
                      : 'border-white/10 bg-background/50'
                  }`}
                >
                  <Icon
                    size={25}
                    className={visibility === value ? 'text-lime' : 'text-muted'}
                  />

                  <span className="mt-3 block font-semibold">{label}</span>
                  <span className="mt-2 block text-xs text-muted">
                    {description}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </fieldset>

        {(error || save.isError) && (
          <p role="alert" className="text-sm text-red-300">
            {error || save.error?.message}
          </p>
        )}

        {save.isError && (
          <p className="text-xs text-muted">
            Some settings may already have been saved.
            You can retry the failed operation.
          </p>
        )}

        <button
          type="submit"
          disabled={save.isPending || !name.trim()}
          className="ss-button"
        >
          <Check size={18} />
          {save.isPending ? 'Saving...' : 'Save changes'}
        </button>
      </form>
    </section>
  );
}