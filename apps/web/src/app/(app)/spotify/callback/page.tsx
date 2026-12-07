'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  AudioLines,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  LoaderCircle,
} from 'lucide-react';
import Link from 'next/link';
import { api, jsonBody } from '@/lib/api';

type ConnectionState = 'connecting' | 'success' | 'error';

export default function SpotifyCallbackPage() {
  const router = useRouter();
  const client = useQueryClient();
  const started = useRef(false);

  const [state, setState] =
    useState<ConnectionState>('connecting');

  const [message, setMessage] = useState(
    'Completing your Spotify connection...',
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function confirmConnection() {
      const params = new URLSearchParams(
        window.location.hash.slice(1),
      );

      const ticket = params.get('ticket');
      const error = params.get('error');

      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname,
      );

      if (error) {
        throw new Error(
          error === 'access_denied'
            ? 'Spotify authorization was cancelled.'
            : 'Unable to authorize your Spotify account.',
        );
      }

      if (!ticket || !/^[A-Za-z0-9_-]{43}$/.test(ticket)) {
        throw new Error(
          'Invalid or missing connection ticket. Please reconnect Spotify.',
        );
      }

      await api('/integrations/spotify/confirm', {
        method: 'POST',
        body: jsonBody({ ticket }),
      });

      await Promise.all([
        client.invalidateQueries({
          queryKey: ['spotify-status'],
        }),
        client.invalidateQueries({
          queryKey: ['spotify-top-tracks'],
        }),
        client.invalidateQueries({
          queryKey: ['spotify-top-artists'],
        }),
        client.invalidateQueries({
          queryKey: ['spotify-search'],
        }),
      ]);

      setState('success');
      setMessage('Your Spotify account is now connected.');
    }

    void Promise.resolve()
      .then(confirmConnection)
      .catch(error => {
        setState('error');
        setMessage(
          error instanceof Error
            ? error.message
            : 'Connection failed. Please try again.',
        );
      });
  }, [client]);

  useEffect(() => {
    if (state !== 'success') return;

    const timer = window.setTimeout(() => {
      router.replace('/spotify');
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [state, router]);

  return (
    <div className="grid min-h-[65vh] place-items-center">
      <section className="ss-panel w-full max-w-xl p-8 text-center md:p-12">
        <div className="mx-auto grid size-24 place-items-center rounded-[28px] bg-lime/10">
          {state === 'connecting' && (
            <AudioLines size={48} className="text-lime" />
          )}

          {state === 'success' && (
            <CheckCircle2 size={48} className="text-lime" />
          )}

          {state === 'error' && (
            <AlertCircle size={48} className="text-pink" />
          )}
        </div>

        <div className="ss-eyebrow mt-7 text-muted">
          Spotify connection
        </div>

        <h1 className="mt-4 text-4xl font-bold md:text-5xl">
          {state === 'connecting'
            ? 'Finding your frequency.'
            : state === 'success'
              ? "You're in sync."
              : 'Connection interrupted.'}
        </h1>

        <p role="status" className="mt-5 text-muted">
          {message}
        </p>

        {state === 'connecting' ? (
          <LoaderCircle
            size={24}
            className="mx-auto mt-8 animate-spin text-lime"
          />
        ) : (
          <Link href="/spotify" className="ss-button mt-8">
            {state === 'success' ? 'Open Music' : 'Back to Music'}
            <ArrowRight size={19} />
          </Link>
        )}
      </section>
    </div>
  );
}