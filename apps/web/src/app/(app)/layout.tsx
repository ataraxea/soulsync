import { Suspense } from 'react';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { MusicPlayerShell } from '@/components/layout/music-player-shell';

export default function AuthenticatedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center">
          <div className="size-10 animate-spin rounded-full border-2 border-lime border-t-transparent" />
        </div>
      }
    >
      <MusicPlayerShell>
        <AppShell>{children}</AppShell>
      </MusicPlayerShell>
    </Suspense>
  );
}