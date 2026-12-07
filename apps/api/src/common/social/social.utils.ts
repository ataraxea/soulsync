import type { Prisma } from '../../generated/prisma/client.js';

export function userPair(first: string, second: string) {
  return {
    OR: [
      { senderId: first, receiverId: second },
      { senderId: second, receiverId: first },
    ],
  };
}

export async function lockUserPair(
  tx: Prisma.TransactionClient,
  first: string,
  second: string,
): Promise<void> {
  const key = [first, second].sort().join(':');

  await tx.$queryRaw`
    SELECT 1::int AS locked
    FROM pg_advisory_xact_lock(
      hashtextextended(${key}, 0)
    )
  `;
}

export async function isBlocked(
  tx: Prisma.TransactionClient,
  first: string,
  second: string,
): Promise<boolean> {
  const relation = await tx.friendship.findFirst({
    where: {
      ...userPair(first, second),
      status: 'BLOCKED',
    },
    select: { id: true },
  });

  return Boolean(relation);
}

export async function getBlockedUserIds(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<string[]> {
  const relations = await tx.friendship.findMany({
    where: {
      status: 'BLOCKED',
      OR: [
        { senderId: userId },
        { receiverId: userId },
      ],
    },
    select: {
      senderId: true,
      receiverId: true,
    },
  });

  return relations.map((relation) =>
    relation.senderId === userId
      ? relation.receiverId
      : relation.senderId,
  );
}

export async function revokeSharedPlaylistMemberships(
  tx: Prisma.TransactionClient,
  first: string,
  second: string,
): Promise<void> {
  await tx.playlistMember.deleteMany({
    where: {
      OR: [
        {
          userId: first,
          playlist: { ownerId: second },
        },
        {
          userId: second,
          playlist: { ownerId: first },
        },
      ],
    },
  });
}