'use client';

import { useEffect, useRef } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';

export function ConfirmDialog({
  title,
  description,
  actionLabel = 'Delete',
  pending,
  error,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  pending: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;

    if (!dialog?.open) dialog?.showModal();

    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      onCancel={event => {
        event.preventDefault();

        if (!pending) onCancel();
      }}
      className="fixed inset-0 m-auto w-[calc(100%-32px)] max-w-md rounded-[28px] border border-white/10 bg-raised p-7 text-foreground backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <div className="grid size-14 place-items-center rounded-2xl bg-pink/10 text-pink">
        <AlertTriangle size={28} />
      </div>

      <h2 id="confirm-title" className="mt-5 text-3xl font-bold">
        {title}
      </h2>

      <p className="mt-4 leading-relaxed text-muted">
        {description}
      </p>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-300">
          {error}
        </p>
      )}

      <div className="mt-7 flex justify-end gap-3">
        <button
          autoFocus
          disabled={pending}
          className="ss-button-secondary"
          onClick={onCancel}
        >
          Cancel
        </button>

        <button
          disabled={pending}
          onClick={onConfirm}
          className="inline-flex items-center gap-2 rounded-xl bg-pink px-5 py-3 font-bold text-background"
        >
          <Trash2 size={17} />
          {pending ? 'Processing...' : actionLabel}
        </button>
      </div>
    </dialog>
  );
}