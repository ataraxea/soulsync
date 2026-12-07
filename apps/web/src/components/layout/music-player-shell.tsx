'use client';

import { ToastViewport } from '@/components/ui/toast-viewport';

import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/components/providers/auth-provider';
import {
  MusicPlayerProvider,
  useMusicPlayer,
} from '@/components/providers/music-player-provider';
import { GlobalMusicPlayer } from '@/components/music/global-music-player';
import { api } from '@/lib/api';
import type { SpotifyStatus } from '@/lib/types';

function PlayerContent({
  children,
}: {
  children: ReactNode;
}) {
  const { user, loading } = useAuth();
  const { item, close } = useMusicPlayer();

  const spotify = useQuery({
    queryKey: ['spotify-status'],
    queryFn: () =>
      api<SpotifyStatus>('/integrations/spotify/status'),
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (!loading && !user) {
      close();
    }
  }, [loading, user, close]);

  useEffect(() => {
    if (spotify.isSuccess && !spotify.data.connected) {
      close();
    }
  }, [spotify.isSuccess, spotify.data, close]);

  return (
    <>
      <div className={item ? 'ss-player-active' : undefined}>
        {children}
      </div>

      {user && <GlobalMusicPlayer />}
      {user && <ToastViewport />}
    </>
  );
}

export function MusicPlayerShell({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <MusicPlayerProvider>
      <PlayerContent>{children}</PlayerContent>
    </MusicPlayerProvider>
  );
}