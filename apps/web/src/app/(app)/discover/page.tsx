'use client';

import { Avatar } from '@/components/ui/avatar';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Search, UserPlus } from 'lucide-react';
import { api } from '@/lib/api';
import type { Page, Recommendation, User } from '@/lib/types';

export default function DiscoverPage() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const client = useQueryClient();

  const recommendations = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => api<Page<Recommendation>>('/discovery/recommendations?limit=50'),
  });

  const users = useQuery({
    queryKey: ['user-search', query],
    queryFn: () => api<Page<User>>(`/discovery/search?q=${encodeURIComponent(query)}`),
    enabled: query.length > 0,
  });

  const request = useMutation({
    mutationFn: (id: string) => api(`/friends/request/${id}`, { method: 'POST' }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['recommendations'] });
      void client.invalidateQueries({ queryKey: ['friends'] });
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <div className="ss-eyebrow text-lime">Your musical universe</div>
        <h1 className="mt-3 text-5xl font-bold md:text-7xl">Find your people.</h1>
        <p className="mt-4 text-muted">Different lives. Same frequencies.</p>
      </div>

      <form className="flex gap-3" onSubmit={e => { e.preventDefault(); setQuery(search.trim()); }}>
        <input className="ss-input" placeholder="Search listeners..." value={search}
          onChange={e => setSearch(e.target.value)} />
        <button className="ss-button" type="submit"><Search size={20} /></button>
        {query && <button className="ss-button-secondary" type="button" onClick={() => { setQuery(''); setSearch(''); }}>Clear</button>}
      </form>

      {request.isError && <p className="text-red-300">{request.error.message}</p>}
      {request.isSuccess && <p className="text-lime">Friend request sent.</p>}

      {query ? (
        <div className="grid gap-4 md:grid-cols-2">
          {users.isPending && <p className="text-muted">Searching...</p>}
          {users.isError && <p className="text-red-300">{users.error.message}</p>}
          {users.data?.items.map(user => (
            <article key={user.id} className="ss-panel p-6">
              <h2 className="text-2xl font-bold">{user.displayName}</h2>
              <p className="mt-2 text-muted">@{user.username}</p>
              <div className="mt-5 flex gap-3">
                <Link className="ss-button-secondary" href={`/compatibility/${user.username}`}>Compare</Link>
                <button className="ss-button" disabled={request.isPending} onClick={() => request.mutate(user.id)}>
                  <UserPlus size={18} /> Connect
                </button>
              </div>
            </article>
          ))}
          {users.data?.items.length === 0 && <p className="text-muted">No users found.</p>}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {recommendations.isPending && <p className="text-muted">Finding your matches...</p>}
          {recommendations.isError && <p className="text-red-300">{recommendations.error.message}</p>}
          {recommendations.data?.items.map((match, i) => {
            const color = ['#a8ff35', '#7c5cff', '#ff4fd8', '#19f0c1'][i % 4];

            return (
              <article key={match.user.id} className="ss-panel overflow-hidden p-6">
                <div className="flex items-center justify-between gap-4">
                  <Avatar name={match.user.displayName} src={match.user.avatarUrl} size={64} color={color} />
                  <div className="text-right">
                    <div className="font-display text-5xl font-bold" style={{ color }}>{match.score}%</div>
                    <div className="ss-eyebrow text-muted">Match</div>
                  </div>
                </div>

                <h2 className="mt-6 text-2xl font-bold">{match.user.displayName}</h2>
                <p className="text-sm text-muted">@{match.user.username}</p>
                <p className="mt-4 text-sm" style={{ color }}>{match.label}</p>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full" style={{ width: `${match.score}%`, background: color }} />
                </div>

                <p className="mt-3 text-xs text-muted">
                  {match.confidence}% profile coverage Â· {match.sharedCounts.artists} shared artists
                </p>

                <div className="mt-6 flex flex-wrap gap-2">
                  <button className="ss-button flex-1" disabled={request.isPending} onClick={() => request.mutate(match.user.id)}>
                    <UserPlus size={17} /> Connect
                  </button>
                  <Link href={`/compatibility/${match.user.username}`} className="ss-button-secondary" aria-label="View compatibility">
                    <ArrowUpRight size={20} />
                  </Link>
                </div>
              </article>
            );
          })}
          {recommendations.data?.items.length === 0 && <p className="text-muted">No compatible listeners found yet.</p>}
        </div>
      )}
    </div>
  );
}