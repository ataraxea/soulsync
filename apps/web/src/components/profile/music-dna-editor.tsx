'use client';

import { PageSkeleton } from '@/components/ui/page-skeleton';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Disc3,
  Headphones,
  Music2,
  X,
  LoaderCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { UnifiedCatalogSearch } from '@/components/music/unified-catalog-search';
import { api, jsonBody } from '@/lib/api';


type Category = 'artists' | 'tracks' | 'genres';

interface CatalogItem {
  id: string;
  name?: string;
  title?: string;
  artist?: { name: string };
}

interface Preference {
  id: string;
  name: string;
  subtitle?: string;
  weight: number;
}

interface MusicProfile {
  artists: { artist: CatalogItem; weight: number }[];
  tracks: { track: CatalogItem; weight: number }[];
  genres: { genre: CatalogItem; weight: number }[];
}

const categories = [
  { id: 'artists', name: 'Artists', Icon: Headphones, color: '#a8ff35' },
  { id: 'tracks', name: 'Tracks', Icon: Music2, color: '#ff4fd8' },
  { id: 'genres', name: 'Genres', Icon: Disc3, color: '#19f0c1' },
] as const;

function toPreference(
  item: CatalogItem,
  weight = 1,
): Preference {
  return {
    id: item.id,
    name: item.name ?? item.title ?? 'Unknown',
    subtitle: item.artist?.name,
    weight,
  };
}

function weightLabel(weight: number) {
  if (weight >= .95) return 'All-time favorite';
  if (weight >= .75) return 'Love it';
  if (weight >= .5) return 'Really like it';
  if (weight >= .25) return 'Sometimes';
  return 'A little';
}

function fromProfile(profile: MusicProfile) {
  return {
    artists: profile.artists.map(item =>
      toPreference(item.artist, item.weight)),
    tracks: profile.tracks.map(item =>
      toPreference(item.track, item.weight)),
    genres: profile.genres.map(item =>
      toPreference(item.genre, item.weight)),
  };
}

export function MusicDnaEditor() {
  const profile = useQuery({
    queryKey: ['music-profile'],
    queryFn: () => api<MusicProfile>('/profiles/me'),
  });

  if (profile.isPending) {
    return <PageSkeleton />;
  }

  if (profile.isError) {
    return <p role="alert" className="text-red-300">{profile.error.message}</p>;
  }

  return <Editor initialProfile={profile.data} />;
}

function Editor({ initialProfile }: { initialProfile: MusicProfile }) {
  const client = useQueryClient();

  const [category, setCategory] = useState<Category>('artists');
  const [draft, setDraft] = useState(() => fromProfile(initialProfile));
  const [dirty, setDirty] = useState<Category[]>([]);
  const [catalogBusy, setCatalogBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [resetOpen, setResetOpen] = useState(false);

  const active = categories.find(item => item.id === category)!;
  const selected = draft[category];

  const completion = Math.round(
    categories.filter(item =>
      draft[item.id].some(pref => pref.weight > 0),
    ).length / 3 * 100,
  );



  function change(items: Preference[]) {
    setDraft(previous => ({
      ...previous,
      [category]: items,
    }));

    setDirty(previous =>
      previous.includes(category)
        ? previous
        : [...previous, category],
    );

    setMessage('');
  }

  function add(item: CatalogItem) {
    setDraft(previous => {
      const items = previous[category];

      if (
        items.length >= 100 ||
        items.some(pref => pref.id === item.id)
      ) return previous;

      return {
        ...previous,
        [category]: [...items, toPreference(item)],
      };
    });

    setDirty(previous =>
      previous.includes(category)
        ? previous
        : [...previous, category],
    );

    setMessage('');
  }

  function remove(id: string) {
    change(selected.filter(item => item.id !== id));
  }

  function updateWeight(id: string, weight: number) {
    change(selected.map(item =>
      item.id === id ? { ...item, weight } : item,
    ));
  }

  const save = useMutation({
    meta: { successToast: 'Your Music DNA has been saved.' },
    mutationFn: async () => {
      const saved: Category[] = [];

      for (const kind of dirty) {
        try {
          await api(`/profiles/me/${kind}`, {
            method: 'PUT',
            body: jsonBody({
              items: draft[kind].map(item => ({
                id: item.id,
                weight: item.weight,
              })),
            }),
          });

          saved.push(kind);

          setDirty(previous =>
            previous.filter(item => item !== kind),
          );
        } catch (error) {
          const reason = error instanceof Error
            ? error.message
            : 'Unknown error';

          throw new Error(
            `Unable to save ${kind}: ${reason}. ` +
            `${saved.length} categories saved successfully.`,
          );
        }
      }
    },
    onSuccess: () => setMessage('Your Music DNA has been saved.'),
    onSettled: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['music-profile'] }),
        client.invalidateQueries({ queryKey: ['profile-stats'] }),
        client.invalidateQueries({ queryKey: ['recommendations'] }),
        client.invalidateQueries({ queryKey: ['compatibility'] }),
      ]);
    },
  });

  return (
    <div className="space-y-7">
      <section className="ss-panel p-6 md:p-8">
        <div className="flex items-center justify-between">
          <div>
            <div className="ss-eyebrow text-muted">
              Music DNA coverage
            </div>
            <p className="mt-2 text-sm text-muted">
              Fill all three categories for better matches.
            </p>
          </div>
          <div className="font-display text-4xl font-bold text-lime">
            {completion}%
          </div>
        </div>

        <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-lime"
            initial={false}
            animate={{ width: `${completion}%` }}
          />
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {categories.map(({ id, name, Icon, color }) => (
          <button
            key={id}
            disabled={save.isPending || catalogBusy}
            onClick={() => {
              setCategory(id);
            }}
            className="flex flex-col items-center gap-2 rounded-2xl border p-4 sm:flex-row sm:justify-center"
            style={{
              background: category === id ? color : '#1a1628',
              color: category === id ? '#0b0a12' : color,
              borderColor: category === id ? color : '#ffffff10',
            }}
          >
            <Icon size={20} />
            <span className="font-semibold">{name}</span>
            <span className="text-xs opacity-70">
              {draft[id].length}
            </span>
          </button>
        ))}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <section className="ss-panel p-5 md:p-7">
          <h2 className="text-3xl font-bold">
            Explore {category}
          </h2>

          <p className="mb-6 mt-2 text-sm text-muted">
            {category === 'artists'
              ? 'Find the artists you love.'
              : category === 'tracks'
                ? 'Find the songs that define you.'
                : 'Explore your favorite music genres.'}
          </p>

          <UnifiedCatalogSearch
            key={category}
            category={category}
            selectedIds={selected.map(item => item.id)}
            disabled={save.isPending || selected.length >= 100}
            onBusyChange={setCatalogBusy}
            onAdd={add}
          />
        </section>

        <section className="ss-panel p-5 md:p-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-3xl font-bold">Your {category}</h2>
            <span className="font-semibold" style={{ color: active.color }}>
              {selected.length}/100
            </span>
          </div>

          <p className="mt-2 text-sm text-muted">
            Set how much each selection means to you.
          </p>

          <div className="mt-6 space-y-3">
            {selected.map(item => (
              <div key={item.id} className="rounded-2xl bg-background/60 p-4">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{item.name}</p>
                    <p className="text-xs text-muted">
                      {item.subtitle ? `${item.subtitle} · ` : ''}
                      {weightLabel(item.weight)}
                    </p>
                  </div>

                  <span
                    className="font-display text-xl font-bold"
                    style={{ color: active.color }}
                  >
                    {Math.round(item.weight * 100)}%
                  </span>

                  <button
                    disabled={save.isPending || catalogBusy}
                    aria-label={`Remove ${item.name}`}
                    className="p-2 text-muted hover:text-pink"
                    onClick={() => remove(item.id)}
                  >
                    <X size={18} />
                  </button>
                </div>

                <input
                  aria-label={`Preference weight for ${item.name}`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  disabled={save.isPending || catalogBusy}
                  value={Math.round(item.weight * 100)}
                  onChange={event =>
                    updateWeight(item.id, Number(event.target.value) / 100)
                  }
                  className="mt-4 w-full"
                  style={{ accentColor: active.color }}
                />
              </div>
            ))}

            {selected.length === 0 && (
              <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
                <Headphones size={38} className="mx-auto mb-4 text-muted" />
                <p className="font-semibold">Make it yours.</p>
                <p className="mt-2 text-sm text-muted">
                  Add your favorites from the catalog.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="ss-panel flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="font-semibold">
            {dirty.length
              ? `${dirty.length} unsaved categories`
              : 'All preferences are saved'}
          </p>
          <p className="mt-1 text-sm text-muted">
            Your choices power your music compatibility.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="ss-button-secondary text-pink"
            disabled={save.isPending || catalogBusy}
            onClick={() => setResetOpen(true)}
          >
            Reset Music DNA
          </button>
        <button
          className="ss-button"
          disabled={!dirty.length || save.isPending || catalogBusy}
          onClick={() => save.mutate()}
        >
          {save.isPending
            ? <LoaderCircle size={19} className="animate-spin" />
            : <Check size={19} />}
          Save my Music DNA
        </button>
        </div>
      </section>

      {resetOpen && (
        <ConfirmDialog
          title="Reset your Music DNA?"
          description="All selected artists, tracks and genres will be cleared from your draft. Save your changes to apply the reset."
          actionLabel="Reset"
          pending={false}
          onCancel={() => setResetOpen(false)}
          onConfirm={() => {
            setDraft({
              artists: [],
              tracks: [],
              genres: [],
            });
            setDirty(['artists', 'tracks', 'genres']);
            setMessage('');
            setResetOpen(false);
          }}
        />
      )}

      {message && <p role="status" className="text-lime">{message}</p>}
      {save.isError && (
        <p role="alert" className="text-red-300">{save.error.message}</p>
      )}
    </div>
  );
}