'use client';

import { Avatar } from '@/components/ui/avatar';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Users, X } from 'lucide-react';
import { api } from '@/lib/api';
import type { Friendship, Page } from '@/lib/types';

const tabs = [
  { label: 'Friends', path: '/friends' },
  { label: 'Incoming', path: '/friends/requests/incoming' },
  { label: 'Outgoing', path: '/friends/requests/outgoing' },
  { label: 'Blocked', path: '/friends/blocked' },
];

export default function FriendsPage() {
  const [tab, setTab] = useState(0);
  const client = useQueryClient();

  const friends = useQuery({
    queryKey: ['friends', tab],
    queryFn: () => api<Page<Friendship>>(tabs[tab].path),
  });

  const action = useMutation({
    mutationFn: ({ path, method }: { path: string; method: string }) =>
      api(path, { method }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['friends'] });
      void client.invalidateQueries({ queryKey: ['recommendations'] });
    },
  });

  return (
    <div className="space-y-7">
      <div className="ss-eyebrow text-pink">Your circle</div>
      <h1 className="text-5xl font-bold md:text-7xl">Better together.</h1>

      <div className="flex flex-wrap gap-2">
        {tabs.map((item, index) => (
          <button key={item.path} onClick={() => setTab(index)}
            className={index === tab ? 'ss-button' : 'ss-button-secondary'}>
            {item.label}
          </button>
        ))}
      </div>

      {action.isError && <p className="text-red-300">{action.error.message}</p>}
      {friends.isPending && <p className="text-muted">Loading...</p>}
      {friends.isError && <p className="text-red-300">{friends.error.message}</p>}

      <div className="space-y-3">
        {friends.data?.items.map(friend => (
          <article key={friend.id} className="ss-panel flex flex-wrap items-center gap-4 p-5">
            <Avatar name={friend.user.displayName} src={friend.user.avatarUrl} size={48} />
            <div className="flex-1">
              <div className="font-semibold">{friend.user.displayName}</div>
              <div className="text-sm text-muted">@{friend.user.username}</div>
            </div>

            {tab === 1 ? (
              <>
                <button disabled={action.isPending} className="ss-button"
                  onClick={() => action.mutate({ path: `/friends/requests/${friend.id}/accept`, method: 'PATCH' })}>
                  <Check size={18} /> Accept
                </button>
                <button disabled={action.isPending} className="ss-button-secondary"
                  onClick={() => action.mutate({ path: `/friends/requests/${friend.id}/decline`, method: 'PATCH' })}>
                  <X size={18} /> Decline
                </button>
              </>
            ) : (
              <button disabled={action.isPending} className="ss-button-secondary"
                onClick={() => action.mutate({
                  path: tab === 3 ? `/friends/block/${friend.user.id}` : `/friends/${friend.user.id}`,
                  method: 'DELETE',
                })}>
                {tab === 3 ? 'Unblock' : tab === 2 ? 'Cancel' : 'Remove'}
              </button>
            )}
          </article>
        ))}

        {friends.data?.items.length === 0 && (
          <div className="ss-panel p-14 text-center text-muted">
            <Users size={42} className="mx-auto mb-5" />
            Nothing here yet.
          </div>
        )}
      </div>
    </div>
  );
}