'use client';

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, Check, Trash2, X } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { Avatar } from '@/components/ui/avatar';
import { api } from '@/lib/api';

export function AvatarEditor() {
  const { user, reloadUser } = useAuth();
  const client = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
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
      setError('Image must be smaller than 5 MB.');
      return;
    }

    setFile(value);
    setPreview(URL.createObjectURL(value));
  }

  function cancel() {
    setFile(null);
    setPreview(null);
    setError('');

    if (inputRef.current) inputRef.current.value = '';
  }

  async function synchronize() {
    await reloadUser();
    await client.invalidateQueries();
    cancel();
  }

  const upload = useMutation({
    meta: { successToast: 'Profile photo updated.' },
    mutationFn: async () => {
      if (!file) throw new Error('Choose an image first');

      const form = new FormData();
      form.append('avatar', file);

      return api('/users/me/avatar', {
        method: 'POST',
        body: form,
      });
    },
    onSuccess: synchronize,
  });

  const remove = useMutation({
    mutationFn: () => api('/users/me/avatar', {
      method: 'DELETE',
    }),
    onSuccess: synchronize,
  });

  const pending = upload.isPending || remove.isPending;

  if (!user) return null;

  return (
    <section className="ss-panel max-w-2xl p-7">
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative">
          <Avatar
            name={user.displayName}
            src={preview ?? user.avatarUrl}
            size={120}
          />

          <button
            type="button"
            aria-label="Choose profile photo"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
            className="absolute -bottom-1 -right-1 grid size-10 place-items-center rounded-full border-4 border-raised bg-lime text-background"
          >
            <Camera size={19} />
          </button>
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="ss-eyebrow text-lime">Your identity</div>
          <h2 className="mt-2 text-3xl font-bold">{user.displayName}</h2>
          <p className="mt-1 text-sm text-muted">@{user.username}</p>

          <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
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

            {file ? (
              <>
                <button className="ss-button"
                  disabled={pending}
                  onClick={() => upload.mutate()}>
                  <Check size={18} />
                  {upload.isPending ? 'Saving...' : 'Save photo'}
                </button>

                <button className="ss-button-secondary"
                  disabled={pending} onClick={cancel}>
                  <X size={18} /> Cancel
                </button>
              </>
            ) : (
              <>
                <button className="ss-button-secondary"
                  disabled={pending}
                  onClick={() => inputRef.current?.click()}>
                  <Camera size={17} /> Change photo
                </button>

                {user.avatarUrl && (
                  <button className="ss-button-secondary text-pink"
                    disabled={pending}
                    aria-label="Remove avatar"
                    onClick={() => remove.mutate()}>
                    <Trash2 size={17} />
                  </button>
                )}
              </>
            )}
          </div>

          <p className="mt-3 text-xs text-muted">
            JPG, PNG or WebP. Maximum 5 MB.
          </p>
        </div>
      </div>

      {(error || upload.isError || remove.isError) && (
        <p role="alert" className="mt-4 text-sm text-red-300">
          {error || upload.error?.message || remove.error?.message}
        </p>
      )}
    </section>
  );
}