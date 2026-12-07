'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { Avatar } from '@/components/ui/avatar';
import { usePathname, useRouter } from 'next/navigation';
import {
  AudioLines,
  Compass,
  House,
  ListMusic,
  LogOut,
  Radio,
  UserRound,
  Users,
  LoaderCircle,
} from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { Logo } from '@/components/ui/logo';

const navigation = [
  { href: '/dashboard', label: 'Home', Icon: House },
  { href: '/discover', label: 'Discover', Icon: Compass },
  { href: '/friends', label: 'Friends', Icon: Users },
  { href: '/playlists', label: 'Playlists', Icon: ListMusic },
  { href: '/music-dna', label: 'Music DNA', Icon: AudioLines },
  { href: '/profile', label: 'Profile', Icon: UserRound },
  { href: '/spotify', label: 'Music', Icon: Radio },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="text-center">
          <AudioLines size={48} className="mx-auto text-lime" />
          <LoaderCircle size={21} className="mx-auto mt-6 animate-spin text-muted" />
          <p className="mt-4 text-sm text-muted">Finding your frequency...</p>
        </div>
      </div>
    );
  }

  async function signOut() {
    try {
      await logout();
      router.replace('/');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Logout failed');
    }
  }

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-y-auto border-r border-white/[.07] bg-surface px-5 py-7 lg:flex">
        <div className="px-2"><Logo /></div>

        <div className="ss-eyebrow mb-4 mt-9 px-3 text-muted">Your universe</div>

        <nav className="space-y-2">
          {navigation.map(({ href, label, Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);

            return (
              <Link
                key={href}
                href={href}
                className={`flex shrink-0 items-center gap-4 rounded-xl px-4 py-3 text-sm font-semibold ${
                  active ? 'bg-lime text-background' : 'text-muted hover:bg-raised hover:text-white'
                }`}
              >
                <Icon size={20} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto shrink-0 pt-6">
          <div className="ss-sidebar-promo mb-4 overflow-hidden rounded-2xl border border-violet/20 bg-violet/10 p-5">
            <AudioLines size={26} className="text-lime" />
            <h3 className="mt-3 text-xl font-bold">Stay in sync.</h3>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Every song is a chance to find someone new.
            </p>
          </div>

          <button onClick={signOut} className="flex w-full items-center gap-3 px-4 py-3 text-sm text-muted hover:text-white">
            <LogOut size={18} /> Log out
          </button>
        </div>
      </aside>

      <div className="lg:ml-64">
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-white/[.06] bg-background/85 px-5 backdrop-blur-xl md:px-9">
          <div className="lg:hidden"><Logo /></div>

          <span className="hidden text-sm text-muted lg:block">
            Your music. Your universe.
          </span>

          <Link href="/profile" className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-sm font-semibold">{user.displayName}</div>
              <div className="text-xs text-muted">@{user.username}</div>
            </div>

            <Avatar name={user.displayName} src={user.avatarUrl} size={40} />
          </Link>
        </header>

        <main className="mx-auto max-w-[1600px] px-5 py-8 pb-32 md:px-9 lg:pb-10">
          {children}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-start overflow-x-auto border-t border-white/10 bg-surface/95 px-1 py-3 backdrop-blur-xl lg:hidden">
        {navigation.map(({ href, label, Icon }) => (
          <Link key={href} href={href}
            className={`flex min-w-[68px] flex-1 shrink-0 flex-col items-center gap-1 text-[10px] ${
              pathname === href ? 'text-lime' : 'text-muted'
            }`}>
            <Icon size={21} />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}