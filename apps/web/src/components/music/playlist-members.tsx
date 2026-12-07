'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Crown, UserPlus, UserMinus } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { api } from '@/lib/api';
import type { Friendship, Page, User } from '@/lib/types';

export interface PlaylistMember {
  userId: string;
  user: User;
  joinedAt: string;
}

export function PlaylistMembers({
  owner,
  members,
  canManage,
  pending,
  onAdd,
  onRemove,
}: {
  owner: User;
  members: PlaylistMember[];
  canManage: boolean;
  pending: boolean;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [page, setPage] = useState(1);

  const friends = useQuery({
    queryKey: ['friends', 'playlist', page],
    queryFn: () => api<Page<Friendship>>(
      `/friends?page=${page}&limit=20`,
    ),
    enabled: canManage && expanded,
  });

  const available = friends.data?.items.filter(friend =>
    friend.user.id !== owner.id &&
    !members.some(member => member.userId === friend.user.id),
  ) ?? [];

  return (
    <section className="ss-panel p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Collaborators</h2>

        {canManage && (
          <button
            className="ss-button-secondary text-sm"
            onClick={() => setExpanded(value => !value)}
          >
            <UserPlus size={17} />
            {expanded ? 'Close' : 'Add friends'}
          </button>
        )}
      </div>

      <div className="mt-5 space-y-3">
        <div className="flex items-center gap-3">
          <Avatar name={owner.displayName} src={owner.avatarUrl} size={44} />

          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{owner.displayName}</p>
            <p className="text-xs text-muted">Owner</p>
          </div>

          <Crown size={19} className="text-lime" />
        </div>

        {members.map(member => (
          <div key={member.userId} className="flex items-center gap-3">
            <Avatar
              name={member.user.displayName}
              src={member.user.avatarUrl}
              size={44}
            />

            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {member.user.displayName}
              </p>
              <p className="text-xs text-muted">Collaborator</p>
            </div>

            {canManage && (
              <button
                disabled={pending}
                onClick={() => onRemove(member.userId)}
                aria-label={`Remove ${member.user.displayName}`}
                className="p-2 text-muted hover:text-pink"
              >
                <UserMinus size={19} />
              </button>
            )}
          </div>
        ))}
      </div>

      {canManage && expanded && (
        <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
          <h3 className="text-lg font-bold">Invite your friends</h3>

          {friends.isPending && <p className="text-muted">Loading...</p>}

          {friends.isError && (
            <p role="alert" className="text-red-300">
              {friends.error.message}
            </p>
          )}

          {available.map(friend => (
            <div
              key={friend.user.id}
              className="flex items-center gap-3 rounded-xl bg-background/50 p-3"
            >
              <Avatar
                name={friend.user.displayName}
                src={friend.user.avatarUrl}
                size={38}
              />

              <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                {friend.user.displayName}
              </span>

              <button
                disabled={pending || members.length >= 20}
                className="p-2 text-lime"
                aria-label={`Invite ${friend.user.displayName}`}
                onClick={() => onAdd(friend.user.id)}
              >
                <UserPlus size={21} />
              </button>
            </div>
          ))}

          {friends.isSuccess && available.length === 0 && (
            <p className="text-sm text-muted">
              No available friends on this page.
            </p>
          )}

          <div className="flex items-center justify-between">
            <button
              className="ss-button-secondary text-xs"
              disabled={page === 1}
              onClick={() => setPage(value => value - 1)}
            >
              Previous
            </button>
            <span className="text-xs text-muted">{page}</span>
            <button
              className="ss-button-secondary text-xs"
              disabled={!friends.data?.meta?.hasNextPage}
              onClick={() => setPage(value => value + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}