'use client';

import {
  createContext,
  useCallback,
  useContext,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import type { PlaybackItem } from '@/lib/spotify-types';

interface MusicPlayerContextValue {
  item: PlaybackItem | null;
  expanded: boolean;
  play: (item: PlaybackItem) => void;
  close: () => void;
  toggleExpanded: () => void;
}

const MusicPlayerContext =
  createContext<MusicPlayerContextValue | null>(null);

export function MusicPlayerProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [item, setItem] = useState<PlaybackItem | null>(null);
  const [expanded, setExpanded] = useState(true);

  const play = useCallback((next: PlaybackItem) => {
    if (!/^[A-Za-z0-9]{22}$/.test(next.id)) return;

    if (next.type !== 'track' && next.type !== 'album') return;

    setItem(next);
    setExpanded(true);
  }, []);

  const close = useCallback(() => {
    setItem(null);
    setExpanded(true);
  }, []);

  const toggleExpanded = useCallback(() => {
    setExpanded(value => !value);
  }, []);

  return (
    <MusicPlayerContext.Provider
      value={{
        item,
        expanded,
        play,
        close,
        toggleExpanded,
      }}
    >
      {children}
    </MusicPlayerContext.Provider>
  );
}

export function useMusicPlayer() {
  const context = useContext(MusicPlayerContext);

  if (!context) {
    throw new Error(
      'useMusicPlayer must be used within MusicPlayerProvider',
    );
  }

  return context;
}