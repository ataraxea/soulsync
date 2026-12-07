import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import {
  lockUserPair,
  revokeSharedPlaylistMemberships,
  userPair,
} from '../../common/social/social.utils.js';
import {
  paginate,
  type PaginationDto,
} from '../../common/social/pagination.dto.js';

const publicUser = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
} as const;

const relationInclude = {
  sender: { select: publicUser },
  receiver: { select: publicUser },
} as const;

type ListKind =
  | 'friends'
  | 'incoming'
  | 'outgoing'
  | 'blocked';

@Injectable()
export class FriendsService {
  constructor(private readonly prisma: PrismaService) {}

  private assertDifferentUsers(first: string, second: string) {
    if (first === second) {
      throw new BadRequestException(
        'Cannot perform this action on yourself',
      );
    }
  }

  async request(userId: string, targetId: string) {
    this.assertDifferentUsers(userId, targetId);

    return this.prisma.$transaction(async (tx) => {
      await lockUserPair(tx, userId, targetId);

      const target = await tx.user.findFirst({
        where: {
          id: targetId,
          isPublic: true,
        },
        select: { id: true },
      });

      if (!target) {
        throw new NotFoundException('User not found');
      }

      const existing = await tx.friendship.findFirst({
        where: userPair(userId, targetId),
      });

      if (existing?.status === 'BLOCKED') {
        throw new NotFoundException('User not found');
      }

      if (existing?.status === 'ACCEPTED') {
        throw new ConflictException('Already friends');
      }

      if (existing?.status === 'PENDING') {
        throw new ConflictException(
          'A friendship request already exists',
        );
      }

      if (existing) {
        await tx.friendship.delete({
          where: { id: existing.id },
        });
      }

      return tx.friendship.create({
        data: {
          senderId: userId,
          receiverId: targetId,
          status: 'PENDING',
        },
        include: relationInclude,
      });
    });
  }

  async respond(
    userId: string,
    requestId: string,
    action: 'ACCEPTED' | 'DECLINED',
  ) {
    return this.prisma.$transaction(async (tx) => {
      const initial = await tx.friendship.findUnique({
        where: { id: requestId },
      });

      if (!initial || initial.receiverId !== userId) {
        throw new NotFoundException('Request not found');
      }

      await lockUserPair(
        tx,
        initial.senderId,
        initial.receiverId,
      );

      const request = await tx.friendship.findUnique({
        where: { id: requestId },
      });

      if (!request || request.receiverId !== userId) {
        throw new NotFoundException('Request not found');
      }

      if (request.status !== 'PENDING') {
        throw new ConflictException(
          'Request is no longer pending',
        );
      }

      return tx.friendship.update({
        where: { id: request.id },
        data: { status: action },
        include: relationInclude,
      });
    });
  }

  async remove(userId: string, targetId: string): Promise<void> {
    this.assertDifferentUsers(userId, targetId);

    await this.prisma.$transaction(async (tx) => {
      await lockUserPair(tx, userId, targetId);

      const relation = await tx.friendship.findFirst({
        where: userPair(userId, targetId),
      });

      if (!relation || relation.status === 'BLOCKED') {
        throw new NotFoundException('Relationship not found');
      }

      if (
        relation.status === 'PENDING' &&
        relation.senderId !== userId
      ) {
        throw new ForbiddenException(
          'Decline incoming requests instead',
        );
      }

      await tx.friendship.delete({
        where: { id: relation.id },
      });

      await revokeSharedPlaylistMemberships(
        tx,
        userId,
        targetId,
      );
    });
  }

  async block(userId: string, targetId: string): Promise<void> {
    this.assertDifferentUsers(userId, targetId);

    await this.prisma.$transaction(async (tx) => {
      await lockUserPair(tx, userId, targetId);

      const target = await tx.user.findUnique({
        where: { id: targetId },
        select: { id: true },
      });

      if (!target) {
        throw new NotFoundException('User not found');
      }

      const existing = await tx.friendship.findFirst({
        where: userPair(userId, targetId),
      });

      if (existing?.status === 'BLOCKED') {
        if (existing.senderId !== userId) {
          throw new ConflictException(
            'Relationship is unavailable',
          );
        }

        return;
      }

      const data = {
        senderId: userId,
        receiverId: targetId,
        status: 'BLOCKED' as const,
      };

      if (existing) {
        await tx.friendship.update({
          where: { id: existing.id },
          data,
        });
      } else {
        await tx.friendship.create({ data });
      }

      const [firstUserId, secondUserId] =
        [userId, targetId].sort();

      await tx.compatibility.deleteMany({
        where: { firstUserId, secondUserId },
      });

      await revokeSharedPlaylistMemberships(
        tx,
        userId,
        targetId,
      );
    });
  }

  async unblock(
    userId: string,
    targetId: string,
  ): Promise<void> {
    this.assertDifferentUsers(userId, targetId);

    await this.prisma.$transaction(async (tx) => {
      await lockUserPair(tx, userId, targetId);

      const removed = await tx.friendship.deleteMany({
        where: {
          senderId: userId,
          receiverId: targetId,
          status: 'BLOCKED',
        },
      });

      if (removed.count === 0) {
        throw new NotFoundException('Block not found');
      }
    });
  }

  async list(
    userId: string,
    kind: ListKind,
    query: PaginationDto,
  ) {
    const filters: Record<ListKind, Prisma.FriendshipWhereInput> = {
      friends: {
        status: 'ACCEPTED',
        OR: [
          { senderId: userId },
          { receiverId: userId },
        ],
      },
      incoming: {
        status: 'PENDING',
        receiverId: userId,
      },
      outgoing: {
        status: 'PENDING',
        senderId: userId,
      },
      blocked: {
        status: 'BLOCKED',
        senderId: userId,
      },
    };

    const where = filters[kind];

    const [relations, total] = await this.prisma.$transaction([
      this.prisma.friendship.findMany({
        where,
        include: relationInclude,
        orderBy: [
          { updatedAt: 'desc' },
          { id: 'asc' },
        ],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.friendship.count({ where }),
    ]);

    const items = relations.map((relation) => ({
      id: relation.id,
      status: relation.status,
      direction:
        relation.senderId === userId
          ? 'outgoing'
          : 'incoming',
      user:
        relation.senderId === userId
          ? relation.receiver
          : relation.sender,
      createdAt: relation.createdAt,
      updatedAt: relation.updatedAt,
    }));

    return paginate(
      items,
      total,
      query.page,
      query.limit,
    );
  }
}