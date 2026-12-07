import { Suspense } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { AudioLines, LoaderCircle } from 'lucide-react';

export default function ApplicationLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <Suspense fallback={
      <div className="grid min-h-screen place-items-center">
        <div className="text-center">
          <AudioLines size={48} className="mx-auto text-lime" />
          <LoaderCircle
            size={24}
            className="mx-auto mt-5 animate-spin text-muted"
          />
          <p className="mt-4 text-sm text-muted">
            Finding your frequency...
          </p>
        </div>
      </div>
    }>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}