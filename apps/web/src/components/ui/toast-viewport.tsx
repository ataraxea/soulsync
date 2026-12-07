'use client';

import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

interface Toast {
  id: number;
  type: 'success' | 'error';
  title: string;
}

export function ToastViewport() {
  const client = useQueryClient();
  const nextId = useRef(0);

  const timers = useRef(
    new Map<number, ReturnType<typeof setTimeout>>(),
  );

  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const activeTimers = timers.current;

    const unsubscribe = client
      .getMutationCache()
      .subscribe(event => {
        if (event.type !== 'updated') return;

        const action = event.action.type;

        if (action !== 'success' && action !== 'error') return;

        const meta = event.mutation.options.meta;

        if (meta?.silent === true) return;

        const title = action === 'success'
          ? meta?.successToast
          : meta?.errorToast ?? 'Something went wrong. Please try again.';

        if (typeof title !== 'string' || !title) return;

        const id = ++nextId.current;

        setToasts(previous => [
          ...previous.slice(-3),
          { id, type: action, title },
        ]);

        const timer = setTimeout(() => {
          setToasts(previous =>
            previous.filter(toast => toast.id !== id),
          );

          activeTimers.delete(id);
        }, 5000);

        activeTimers.set(id, timer);
      });

    return () => {
      unsubscribe();

      for (const timer of activeTimers.values()) {
        clearTimeout(timer);
      }

      activeTimers.clear();
    };
  }, [client]);

  function dismiss(id: number) {
    const timer = timers.current.get(id);

    if (timer) clearTimeout(timer);

    timers.current.delete(id);

    setToasts(previous =>
      previous.filter(toast => toast.id !== id),
    );
  }

  return (
    <div
      className="ss-toast-viewport"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map(toast => {
        const success = toast.type === 'success';
        const Icon = success ? CheckCircle2 : AlertCircle;

        return (
          <div
            key={toast.id}
            role={success ? 'status' : 'alert'}
            className={`ss-toast ${
              success ? 'ss-toast-success' : 'ss-toast-error'
            }`}
          >
            <div className={`grid size-10 shrink-0 place-items-center rounded-xl ${
              success
                ? 'bg-lime/10 text-lime'
                : 'bg-pink/10 text-pink'
            }`}>
              <Icon size={22} />
            </div>

            <p className="min-w-0 flex-1 text-sm font-medium">
              {toast.title}
            </p>

            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-2 text-muted hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        );
      })}
    </div>
  );
}