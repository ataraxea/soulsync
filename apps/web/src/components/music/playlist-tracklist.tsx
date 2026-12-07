'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Disc3,
  GripVertical,
  Trash2,
} from 'lucide-react';

export interface PlaylistTrackItem {
  trackId: string;
  position: number;
  track: {
    id: string;
    title: string;
    artist: { name: string };
    durationMs?: number | null;
  };
}

function formatDuration(ms?: number | null) {
  if (typeof ms !== 'number') return '';

  const seconds = Math.floor(ms / 1000);

  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function PlaylistTracklist({
  tracks,
  editable,
  pending,
  onReorder,
  onRemove,
}: {
  tracks: PlaylistTrackItem[];
  editable: boolean;
  pending: boolean;
  onReorder: (ids: string[]) => void;
  onRemove: (id: string) => void;
}) {
  const [dragging, setDragging] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  function move(from: number, to: number) {
    if (
      pending ||
      !editable ||
      from < 0 ||
      to < 0 ||
      to >= tracks.length ||
      from >= tracks.length ||
      from === to
    ) return;

    const ids = tracks.map(track => track.trackId);
    const [item] = ids.splice(from, 1);

    ids.splice(to, 0, item);
    onReorder(ids);
  }

  return (
    <section className="ss-panel p-4 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-bold">Tracklist</h2>

        {editable && (
          <p className="text-xs text-muted">
            Drag tracks or use the arrows to reorder.
          </p>
        )}
      </div>

      <div className="space-y-1">
        {tracks.map((item, index) => (
          <article
            key={item.trackId}
            onDragOver={event => {
              if (!editable || pending || !dragging) return;

              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
              setHovered(item.trackId);
            }}
            onDrop={event => {
              event.preventDefault();

              if (!dragging || !editable || pending) return;

              const from = tracks.findIndex(
                track => track.trackId === dragging,
              );

              move(from, index);
              setDragging(null);
              setHovered(null);
            }}
            className={`flex items-center gap-2 rounded-xl border p-3 transition md:gap-4 ${
              hovered === item.trackId && dragging !== item.trackId
                ? 'border-lime bg-lime/10'
                : 'border-transparent bg-background/40'
            } ${dragging === item.trackId ? 'opacity-40' : ''}`}
          >
            {editable ? (
              <span
                draggable={!pending}
                title="Drag to reorder"
                className="hidden shrink-0 cursor-grab text-muted md:block"
                onDragStart={event => {
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('text/plain', item.trackId);
                  setDragging(item.trackId);
                }}
                onDragEnd={() => {
                  setDragging(null);
                  setHovered(null);
                }}
              >
                <GripVertical size={20} />
              </span>
            ) : (
              <span className="w-5 text-xs text-muted">{index + 1}</span>
            )}

            <div
              className="grid size-11 shrink-0 place-items-center rounded-lg"
              style={{
                backgroundColor: ['#7c5cff25', '#ff4fd825', '#19f0c125'][index % 3],
              }}
            >
              <Disc3 size={23} className="text-muted" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{item.track.title}</p>
              <p className="truncate text-xs text-muted">
                {item.track.artist.name}
              </p>
            </div>

            <span className="hidden text-xs text-muted lg:block">
              {formatDuration(item.track.durationMs)}
            </span>

            {editable && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  disabled={pending || index === 0}
                  aria-label={`Move ${item.track.title} up`}
                  onClick={() => move(index, index - 1)}
                  className="p-1.5 text-muted hover:text-lime"
                >
                  <ArrowUp size={17} />
                </button>

                <button
                  disabled={pending || index === tracks.length - 1}
                  aria-label={`Move ${item.track.title} down`}
                  onClick={() => move(index, index + 1)}
                  className="p-1.5 text-muted hover:text-lime"
                >
                  <ArrowDown size={17} />
                </button>

                <button
                  disabled={pending}
                  aria-label={`Remove ${item.track.title}`}
                  onClick={() => onRemove(item.trackId)}
                  className="p-1.5 text-muted hover:text-pink"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            )}
          </article>
        ))}

        {tracks.length === 0 && (
          <div className="py-14 text-center">
            <Disc3 size={42} className="mx-auto mb-4 text-muted" />
            <p className="font-semibold">Every mix starts somewhere.</p>
            <p className="mt-2 text-sm text-muted">
              This playlist has no tracks yet.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}