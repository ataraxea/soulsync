'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { UnifiedCatalogSearch } from './unified-catalog-search';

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
  const [importing, setImporting] = useState(false);

  return (
    <section className="ss-panel p-5 md:p-7">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <div className="ss-eyebrow text-mint">
            Expand your collection
          </div>

          <h2 className="mt-2 text-3xl font-bold">
            Add tracks
          </h2>

          <p className="mt-2 text-sm text-muted">
            Find any song and add it to your mix.
          </p>
        </div>

        <button
          type="button"
          disabled={pending || importing}
          onClick={onClose}
          aria-label="Close track search"
          className="p-2 text-muted hover:text-white"
        >
          <X size={24} />
        </button>
      </div>

      <UnifiedCatalogSearch
        category="tracks"
        selectedIds={selectedIds}
        disabled={pending || selectedIds.length >= 200}
        onBusyChange={setImporting}
        onAdd={item => onAdd(item.id)}
      />

      {selectedIds.length >= 200 && (
        <p className="mt-4 text-sm text-muted">
          This playlist has reached its 200 track limit.
        </p>
      )}
    </section>
  );
}