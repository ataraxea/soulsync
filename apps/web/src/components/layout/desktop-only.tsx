import { AudioLines, Monitor } from 'lucide-react';

export function DesktopOnly() {
  return (
    <main className="ss-desktop-only">
      <div className="ss-desktop-only-content">

        <div className="flex items-center justify-center gap-3">
          <AudioLines size={32} className="text-lime" />
          <span className="font-display text-3xl font-bold">
            SoulSync.
          </span>
        </div>

        <div className="ss-desktop-orbit">
          <div className="ss-desktop-orbit-inner">
            <Monitor size={58} strokeWidth={1.5} />
          </div>
        </div>

        <div className="ss-eyebrow text-lime">
          Desktop experience
        </div>

        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight">
          Better on the
          <span className="block text-lime">big screen.</span>
        </h1>

        <p className="mt-6 text-sm leading-relaxed text-muted">
          SoulSync is designed for larger screens.
          Open the app on your computer to discover
          your musical soulmate.
        </p>

        <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2">
          <span className="size-2 rounded-full bg-lime" />
          <span className="text-xs text-muted">
            Desktop-first experience
          </span>
        </div>

        <div className="mt-12 text-xs tracking-widest text-muted">
          MUSIC CONNECTS US.
        </div>

      </div>
    </main>
  );
}