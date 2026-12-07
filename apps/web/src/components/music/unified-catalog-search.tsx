'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Disc3,
  Headphones,
  LoaderCircle,
  Music2,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { api, jsonBody } from '@/lib/api';
import type { Page } from '@/lib/types';

export type CatalogCategory = 'artists' | 'tracks' | 'genres';

export interface CatalogItem {
  id: string;
  name?: string;
  title?: string;
  musicbrainzId?: string | null;
  artist?: {
    id?: string;
    name: string;
  };
}

interface ExternalItem {
  mbid: string;
  name?: string;
  title?: string;
  description?: string | null;
  artist?: {
    mbid: string;
    name: string;
  };
}

interface SearchResult {
  key: string;
  name: string;
  subtitle?: string;
  local?: CatalogItem;
  external?: ExternalItem;
}

export function UnifiedCatalogSearch({
  category,
  selectedIds,
  disabled = false,
  onAdd,
  onBusyChange,
}: {
  category: CatalogCategory;
  selectedIds: string[];
  disabled?: boolean;
  onAdd: (item: CatalogItem) => void | Promise<void>;
  onBusyChange?: (busy: boolean) => void;
}) {
  const client = useQueryClient();
  const mounted = useRef(true);
  const importing = useRef(false);

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [imported, setImported] = useState<Record<string, string>>({});

  const busy = disabled || pendingId !== null;

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const globalEnabled =
    category !== 'genres' && query.length >= 2;

  const Icon = category === 'artists'
    ? Headphones
    : category === 'tracks'
      ? Music2
      : Disc3;

  const color = category === 'artists'
    ? '#a8ff35'
    : category === 'tracks'
      ? '#ff4fd8'
      : '#19f0c1';

  const local = useQuery({
    queryKey: ['unified-catalog', category, query, page],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
      });

      if (query) params.set('q', query);

      return api<Page<CatalogItem>>(
        `/music/${category}?${params}`,
      );
    },
  });

  const external = useQuery({
    queryKey: ['external-catalog', category, query, page],
    queryFn: () => {
      const params = new URLSearchParams({
        type: category === 'artists' ? 'artist' : 'track',
        q: query,
        page: String(page),
      });

      return api<Page<ExternalItem>>(
        `/music/external/search?${params}`,
      );
    },
    enabled: globalEnabled,
    staleTime: 300000,
    refetchOnWindowFocus: false,
  });

  const localItems = local.data?.items ?? [];
  const externalItems = globalEnabled
    ? external.data?.items ?? []
    : [];

  const results: SearchResult[] = localItems.map(item => ({
    key: `local:${item.id}`,
    name: item.name ?? item.title ?? 'Unknown',
    subtitle: item.artist?.name,
    local: item,
  }));

  for (const item of externalItems) {
    const existing = localItems.find(localItem =>
      localItem.musicbrainzId === item.mbid ||
      localItem.id === imported[item.mbid],
    );

    if (existing) continue;

    results.push({
      key: `external:${item.mbid}`,
      name: item.name ?? item.title ?? 'Unknown',
      subtitle: [
        item.artist?.name,
        item.description,
      ].filter(Boolean).join(' | '),
      external: item,
    });
  }

  const loading =
    local.isFetching ||
    (globalEnabled && external.isFetching);

  const hasNext =
    page < 100 &&
    (
      local.data?.meta?.hasNextPage ||
      (globalEnabled && external.data?.meta?.hasNextPage)
    );

  function isSelected(result: SearchResult) {
    const id = result.local?.id ??
      (result.external
        ? imported[result.external.mbid]
        : undefined);

    return Boolean(id && selectedIds.includes(id));
  }

  async function addResult(result: SearchResult) {
    if (busy || importing.current || isSelected(result)) return;

    importing.current = true;
    setPendingId(result.key);
    setError('');
    onBusyChange?.(true);

    try {
      let item = result.local;

      if (!item && result.external) {
        const mbid = result.external.mbid;

        item = await api<CatalogItem>(
          '/music/external/import',
          {
            method: 'POST',
            body: jsonBody({
              type: category === 'artists' ? 'artist' : 'track',
              mbid,
            }),
          },
        );

        if (mounted.current) {
          setImported(previous => ({
            ...previous,
            [mbid]: item!.id,
          }));
        }
      }

      if (!item || !mounted.current) return;

      await onAdd(item);

      await Promise.all([
        client.invalidateQueries({
          queryKey: ['unified-catalog'],
        }),
        client.invalidateQueries({
          queryKey: ['dna-catalog'],
        }),
        client.invalidateQueries({
          queryKey: ['playlist-catalog'],
        }),
      ]);
    } catch (failure) {
      if (mounted.current) {
        setError(
          failure instanceof Error
            ? failure.message
            : 'Unable to add music. Please try again.',
        );
      }
    } finally {
      importing.current = false;

      if (mounted.current) {
        setPendingId(null);
      }

      onBusyChange?.(false);
    }
  }

  return (
    <div className="space-y-5">
      <form
        className="flex items-center gap-2"
        onSubmit={event => {
          event.preventDefault();

          if (busy) return;

          setQuery(search.trim());
          setPage(1);
          setError('');
        }}
      >
        <input
          className="ss-input min-w-0 flex-1"
          aria-label={`Search ${category}`}
          placeholder={
            category === 'artists'
              ? 'Search any artist...'
              : category === 'tracks'
                ? 'Search songs or artists...'
                : 'Search genres...'
          }
          value={search}
          maxLength={100}
          disabled={busy}
          onChange={event => setSearch(event.target.value)}
        />

        <button
          type="submit"
          className="ss-button shrink-0"
          disabled={
            busy ||
            (search.trim().length === 1 &&
              category !== 'genres')
          }
          aria-label="Search music"
        >
          <Search size={20} />
        </button>

        {query && (
          <button
            type="button"
            className="ss-button-secondary shrink-0"
            disabled={busy}
            aria-label="Clear search"
            onClick={() => {
              setSearch('');
              setQuery('');
              setPage(1);
              setError('');
            }}
          >
            <X size={18} />
          </button>
        )}
      </form>

      {query && (
        <p className="text-sm text-muted">
          Results for <span className="font-semibold text-foreground">
            {query}
          </span>
        </p>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted">
          <LoaderCircle
            size={18}
            className="animate-spin"
            style={{ color }}
          />
          Searching music...
        </div>
      )}

      {local.isError && (
        <p role="alert" className="text-sm text-red-300">
          {local.error.message}
        </p>
      )}

      {globalEnabled && external.isError && (
        <div className="rounded-xl border border-pink/20 p-4">
          <p role="alert" className="text-sm text-muted">
            Global search is temporarily unavailable.
            Local results are still available.
          </p>

          <button
            type="button"
            disabled={busy || external.isFetching}
            onClick={() => void external.refetch()}
            className="mt-3 text-sm font-semibold text-mint"
          >
            Try again
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}

      <div className="space-y-2">
        {results.map(result => {
          const selected = isSelected(result);

          return (
            <button
              type="button"
              key={result.key}
              disabled={busy || selected}
              aria-label={`Add ${result.name}`}
              onClick={() => void addResult(result)}
              className="group flex w-full items-center gap-3 rounded-xl bg-background/50 p-3 text-left transition hover:bg-white/5"
            >
              <span
                className="grid size-11 shrink-0 place-items-center rounded-lg"
                style={{
                  color,
                  backgroundColor: `${color}15`,
                }}
              >
                <Icon size={21} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">
                  {result.name}
                </span>

                {result.subtitle && (
                  <span className="block truncate text-xs text-muted">
                    {result.subtitle}
                  </span>
                )}
              </span>

              {pendingId === result.key ? (
                <LoaderCircle
                  size={19}
                  className="animate-spin text-mint"
                />
              ) : selected ? (
                <Check size={19} className="text-lime" />
              ) : (
                <Plus
                  size={19}
                  className="text-muted group-hover:text-lime"
                />
              )}
            </button>
          );
        })}
      </div>

      {!loading &&
        !local.isError &&
        !(globalEnabled && external.isError) &&
        results.length === 0 && (
          <div className="py-10 text-center">
            <Search size={32} className="mx-auto mb-4 text-muted" />
            <p className="font-semibold">No results found.</p>
            <p className="mt-2 text-sm text-muted">
              Try a different name or song title.
            </p>
          </div>
        )}

      {(page > 1 || hasNext) && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="ss-button-secondary"
            disabled={busy || loading || page === 1}
            onClick={() => setPage(value => value - 1)}
          >
            Previous
          </button>

          <span className="text-xs text-muted">
            Page {page}
          </span>

          <button
            type="button"
            className="ss-button-secondary"
            disabled={busy || loading || !hasNext}
            onClick={() => setPage(value => value + 1)}
          >
            Next
          </button>
        </div>
      )}

      {category !== 'genres' && (
        <p className="text-[11px] text-muted">
          Global music metadata by{' '}
          <a
            href="https://musicbrainz.org"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-mint"
          >
            MusicBrainz
          </a>.
        </p>
      )}
    </div>
  );
}