'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, AudioLines, LoaderCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { Logo } from '@/components/ui/logo';
import { useAuth } from '@/components/providers/auth-provider';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const registerMode = mode === 'register';
  const router = useRouter();
  const { login, register } = useAuth();

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPending(true);

    try {
      if (registerMode) {
        await register({ email, username, displayName, password });
      } else {
        await login(email, password);
      }

      router.replace('/dashboard');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Authentication failed');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="relative flex flex-col justify-between px-6 py-8 sm:px-12">
        <Logo />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto w-full max-w-[440px] py-14"
        >
          <div className="ss-eyebrow mb-4 text-lime">
            {registerMode ? 'Your story starts here' : 'Welcome back'}
          </div>

          <h1 className="text-5xl font-bold leading-tight">
            {registerMode ? 'Find your frequency.' : 'Back in sync.'}
          </h1>

          <p className="mt-4 text-muted">
            {registerMode
              ? 'Meet people who love music as much as you do.'
              : 'Your musical universe is waiting for you.'}
          </p>

          <form onSubmit={submit} className="mt-9 space-y-5">
            {registerMode && (
              <>
                <label className="block space-y-2 text-sm font-medium">
                  Display name
                  <input className="ss-input" value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    required minLength={2} maxLength={50}
                    placeholder="Your name" autoComplete="name" />
                </label>

                <label className="block space-y-2 text-sm font-medium">
                  Username
                  <input className="ss-input" value={username}
                    onChange={e => setUsername(e.target.value)}
                    required minLength={3} maxLength={30}
                    placeholder="your_frequency" autoComplete="username" />
                </label>
              </>
            )}

            <label className="block space-y-2 text-sm font-medium">
              Email address
              <input className="ss-input" type="email" value={email}
                onChange={e => setEmail(e.target.value)}
                required placeholder="you@example.com" autoComplete="email" />
            </label>

            <label className="block space-y-2 text-sm font-medium">
              Password
              <input className="ss-input" type="password" value={password}
                onChange={e => setPassword(e.target.value)}
                required minLength={8}
                placeholder="Your password"
                autoComplete={registerMode ? 'new-password' : 'current-password'} />
            </label>

            {error && (
              <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                {error}
              </div>
            )}

            <button type="submit" disabled={pending} className="ss-button w-full py-4">
              {pending
                ? <LoaderCircle className="animate-spin" size={20} />
                : <>{registerMode ? 'Create account' : 'Log in'} <ArrowUpRight size={19} /></>}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-muted">
            {registerMode ? 'Already in sync? ' : 'New to SoulSync? '}
            <Link href={registerMode ? '/login' : '/register'} className="font-semibold text-lime">
              {registerMode ? 'Log in' : 'Create an account'}
            </Link>
          </p>
        </motion.div>

        <p className="text-sm text-muted">SoulSync — Different souls. Same frequencies.</p>
      </div>

      <div className="relative m-4 hidden overflow-hidden rounded-[36px] bg-violet p-14 lg:flex lg:flex-col lg:justify-between">
        <div className="ss-eyebrow text-white/80">Music is a universal language.</div>

        <div className="absolute inset-0 grid place-items-center opacity-30">
          {Array.from({ length: 9 }, (_, i) => (
            <div
              key={i}
              className="absolute rounded-full border-2 border-white"
              style={{ width: `${18 + i * 11}%`, aspectRatio: 1 }}
            />
          ))}
        </div>

        <AudioLines size={160} strokeWidth={.9} className="relative mx-auto text-lime" />

        <h2 className="relative text-6xl font-bold leading-none xl:text-8xl">
          Your vibe.<br />Your people.<br /><span className="text-lime">Your universe.</span>
        </h2>
      </div>
    </main>
  );
}