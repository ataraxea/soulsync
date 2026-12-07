'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Disc3, Plus, Search, X } from 'lucide-react';
import { api } from '@/lib/api';
import type { Page } from '@/lib/types';

interface CatalogTrack {
  id: string;
  title: string;
  artist: { name: string };
}

export function PlaylistTrackPicker({
  selectedIds,
  pending,
  onAdd,
  onClose,
}: {
  selectedIds: string[];
  pending: boolean;
  onAdd: (id: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const catalog = useQuery({
    queryKey: ['playlist-catalog', query, page],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
      });

      if (query) params.set('q', query);

      return api<Page<CatalogTrack>>(`/music/tracks?${params}`);
    },
  });

  return (
    <section className="ss-panel p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-3xl font-bold">Add tracks</h2>

        <button
          onClick={onClose}
          aria-label="Close track search"
          className="p-2 text-muted hover:text-white"
        >
          <X size={24} />
        </button>
      </div>

      <form
        className="my-5 flex gap-2"
        onSubmit={event => {
          event.preventDefault();
          setQuery(search.trim());
          setPage(1);
        }}
      >
        <input
          className="ss-input"
          aria-label="Search tracks"
          placeholder="Search songs or artists..."
          value={search}
          maxLength={100}
          onChange={event => setSearch(event.target.value)}
        />

        <button
          type="submit"
          className="ss-button"
          aria-label="Search"
        >
          <Search size={20} />
        </button>
      </form>

      {catalog.isPending && (
        <p className="text-muted">Loading songs...</p>
      )}

      {catalog.isError && (
        <p role="alert" className="text-red-300">
          {catalog.error.message}
        </p>
      )}

      <div className="space-y-2">
        {catalog.data?.items.map(track => {
          const selected = selectedIds.includes(track.id);

          return (
            <div
              key={track.id}
              className="flex items-center gap-3 rounded-xl bg-background/50 p-3"
            >
              <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-violet/20">
                <Disc3 className="text-violet" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{track.title}</p>
                <p className="truncate text-sm text-muted">
                  {track.artist.name}
                </p>
              </div>

              <button
                disabled={selected || pending || selectedIds.length >= 200}
                onClick={() => onAdd(track.id)}
                aria-label={`Add ${track.title}`}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-lime/10 text-lime"
              >
                {selected ? <Check size={19} /> : <Plus size={19} />}
              </button>
            </div>
          );
        })}

        {catalog.data?.items.length === 0 && (
          <p className="py-8 text-center text-muted">No tracks found.</p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between">
        <button
          className="ss-button-secondary"
          disabled={page === 1}
          onClick={() => setPage(value => value - 1)}
        >
          Previous
        </button>

        <span className="text-sm text-muted">Page {page}</span>

        <button
          className="ss-button-secondary"
          disabled={!catalog.data?.meta?.hasNextPage}
          onClick={() => setPage(value => value + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}