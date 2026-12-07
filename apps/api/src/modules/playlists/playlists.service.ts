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
  getBlockedUserIds,
  lockUserPair,
  userPair,
} from '../../common/social/social.utils.js';
import {
  paginate,
  type PaginationDto,
} from '../../common/social/pagination.dto.js';
import type {
  CreatePlaylistDto,
  UpdatePlaylistDto,
} from './dto/playlist.dto.js';
import {
  canEditTracks,
  canManagePlaylist,
  resolvePlaylistRole,
} from './playlist-access.js';
import { isValidTrackOrder } from './playlist-order.js';

const MAX_TRACKS = 200;
const MAX_MEMBERS = 20;

const publicUser = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
} as const;

const playlistSummary = {
  owner: { select: publicUser },
  _count: {
    select: {
      tracks: true,
      members: true,
    },
  },
} as const;

@Injectable()
export class PlaylistsService {
  constructor(private readonly prisma: PrismaService) {}

  private async lockPlaylist(
    tx: Prisma.TransactionClient,
    playlistId: string,
  ): Promise<void> {
    await tx.$queryRaw`
      SELECT id
      FROM "Playlist"
      WHERE id = ${playlistId}::uuid
      FOR UPDATE
    `;
  }

  private async access(
    tx: Prisma.TransactionClient,
    userId: string,
    playlistId: string,
    mode: 'read' | 'edit' | 'manage',
  ) {
    const playlist = await tx.playlist.findUnique({
      where: { id: playlistId },
    });

    if (!playlist) {
      throw new NotFoundException('Playlist not found');
    }

    const isOwner = playlist.ownerId === userId;

    if (!isOwner) {
      await lockUserPair(
        tx,
        userId,
        playlist.ownerId,
      );
    }

    const relation = isOwner
      ? null
      : await tx.friendship.findFirst({
          where: userPair(userId, playlist.ownerId),
        });

    const membership = isOwner
      ? null
      : await tx.playlistMember.findFirst({
          where: { playlistId, userId },
          select: { userId: true },
        });

    const role = resolvePlaylistRole({
      isOwner,
      isMember: Boolean(membership),
      isFriend: relation?.status === 'ACCEPTED',
      isBlocked: relation?.status === 'BLOCKED',
      visibility: playlist.visibility,
    });

    if (role === 'NONE') {
      throw new NotFoundException('Playlist not found');
    }

    if (mode === 'edit' && !canEditTracks(role)) {
      throw new ForbiddenException(
        'You cannot edit this playlist',
      );
    }

    if (mode === 'manage' && !canManagePlaylist(role)) {
      throw new ForbiddenException(
        'Only the owner can manage this playlist',
      );
    }

    return { playlist, role };
  }

  async create(userId: string, dto: CreatePlaylistDto) {
    return this.prisma.playlist.create({
      data: {
        ownerId: userId,
        name: dto.name,
        description: dto.description ?? null,
        coverUrl: dto.coverUrl ?? null,
        visibility: dto.visibility ?? 'PRIVATE',
      },
      include: playlistSummary,
    });
  }

  async getOne(userId: string, playlistId: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockPlaylist(tx, playlistId);

      const { role } = await this.access(
        tx,
        userId,
        playlistId,
        'read',
      );

      const blockedIds = await getBlockedUserIds(
        tx,
        userId,
      );

      const playlist = await tx.playlist.findUniqueOrThrow({
        where: { id: playlistId },
        include: {
          owner: { select: publicUser },
          tracks: {
            orderBy: { position: 'asc' },
            include: {
              track: {
                include: {
                  artist: {
                    select: {
                      id: true,
                      name: true,
                      imageUrl: true,
                    },
                  },
                },
              },
            },
          },
          members: {
            where: {
              userId: { notIn: blockedIds },
            },
            include: {
              user: { select: publicUser },
            },
            orderBy: { joinedAt: 'asc' },
          },
        },
      });

      return {
        ...playlist,
        permissions: {
          role,
          canEditTracks: canEditTracks(role),
          canManage: canManagePlaylist(role),
        },
      };
    });
  }

  private async acceptedFriendIds(userId: string) {
    const relations = await this.prisma.friendship.findMany({
      where: {
        ...userPairForSingleUser(userId),
        status: 'ACCEPTED',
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

  async listMine(userId: string, query: PaginationDto) {
    const friendIds = await this.acceptedFriendIds(userId);

    const where: Prisma.PlaylistWhereInput = {
      OR: [
        { ownerId: userId },
        {
          ownerId: { in: friendIds },
          members: {
            some: { userId },
          },
        },
      ],
    };

    return this.list(where, query);
  }

  async discover(userId: string, query: PaginationDto) {
    const blockedIds = await getBlockedUserIds(
      this.prisma,
      userId,
    );

    const where: Prisma.PlaylistWhereInput = {
      visibility: 'PUBLIC',
      ownerId: {
        notIn: [userId, ...blockedIds],
      },
      owner: { isPublic: true },
    };

    return this.list(where, query);
  }

  private async list(
    where: Prisma.PlaylistWhereInput,
    query: PaginationDto,
  ) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.playlist.findMany({
        where,
        include: playlistSummary,
        orderBy: [
          { updatedAt: 'desc' },
          { id: 'asc' },
        ],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.playlist.count({ where }),
    ]);

    return paginate(
      items,
      total,
      query.page,
      query.limit,
    );
  }

  async update(
    userId: string,
    playlistId: string,
    dto: UpdatePlaylistDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockPlaylist(tx, playlistId);
      await this.access(tx, userId, playlistId, 'manage');

      if (dto.visibility === null) {
        throw new BadRequestException('Invalid visibility');
      }

      return tx.playlist.update({
        where: { id: playlistId },
        data: {
          name: dto.name,
          description: dto.description,
          coverUrl: dto.coverUrl,
          visibility: dto.visibility,
        },
        include: playlistSummary,
      });
    });
  }

  async remove(
    userId: string,
    playlistId: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.lockPlaylist(tx, playlistId);
      await this.access(tx, userId, playlistId, 'manage');

      await tx.playlist.delete({
        where: { id: playlistId },
      });
    });
  }

  async addTrack(
    userId: string,
    playlistId: string,
    trackId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockPlaylist(tx, playlistId);
      await this.access(tx, userId, playlistId, 'edit');

      const track = await tx.track.findUnique({
        where: { id: trackId },
        select: { id: true },
      });

      if (!track) {
        throw new NotFoundException('Track not found');
      }

      const existing = await tx.playlistTrack.findFirst({
        where: { playlistId, trackId },
      });

      if (existing) {
        throw new ConflictException(
          'Track already exists in playlist',
        );
      }

      const total = await tx.playlistTrack.count({
        where: { playlistId },
      });

      if (total >= MAX_TRACKS) {
        throw new BadRequestException(
          'Playlist track limit reached',
        );
      }

      const last = await tx.playlistTrack.aggregate({
        where: { playlistId },
        _max: { position: true },
      });

      const item = await tx.playlistTrack.create({
        data: {
          playlistId,
          trackId,
          position: (last._max.position ?? -1) + 1,
        },
        include: {
          track: {
            include: { artist: true },
          },
        },
      });

      await this.touch(tx, playlistId);

      return item;
    });
  }

  async removeTrack(
    userId: string,
    playlistId: string,
    trackId: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.lockPlaylist(tx, playlistId);
      await this.access(tx, userId, playlistId, 'edit');

      const removed = await tx.playlistTrack.deleteMany({
        where: { playlistId, trackId },
      });

      if (removed.count === 0) {
        throw new NotFoundException(
          'Track not found in playlist',
        );
      }

      const remaining = await tx.playlistTrack.findMany({
        where: { playlistId },
        orderBy: { position: 'asc' },
        select: { trackId: true },
      });

      await this.applyOrder(
        tx,
        playlistId,
        remaining.map((item) => item.trackId),
      );

      await this.touch(tx, playlistId);
    });
  }

  async reorder(
    userId: string,
    playlistId: string,
    trackIds: string[],
  ) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockPlaylist(tx, playlistId);
      await this.access(tx, userId, playlistId, 'edit');

      const current = await tx.playlistTrack.findMany({
        where: { playlistId },
        select: { trackId: true },
      });

      const requested = trackIds.map((id) =>
        id.toLowerCase(),
      );

      if (!isValidTrackOrder(
        current.map((item) => item.trackId),
        requested,
      )) {
        throw new BadRequestException(
          'Track order must contain every playlist track exactly once',
        );
      }

      await this.applyOrder(
        tx,
        playlistId,
        requested,
      );

      await this.touch(tx, playlistId);

      return { trackIds: requested };
    });
  }

  private async applyOrder(
    tx: Prisma.TransactionClient,
    playlistId: string,
    trackIds: string[],
  ) {
    if (trackIds.length === 0) {
      return;
    }

    const last = await tx.playlistTrack.aggregate({
      where: { playlistId },
      _max: { position: true },
    });

    const offset =
      (last._max.position ?? 0) + trackIds.length + 1;

    await tx.playlistTrack.updateMany({
      where: { playlistId },
      data: {
        position: { increment: offset },
      },
    });

    for (const [position, trackId] of trackIds.entries()) {
      await tx.playlistTrack.updateMany({
        where: { playlistId, trackId },
        data: { position },
      });
    }
  }

  private async touch(
    tx: Prisma.TransactionClient,
    playlistId: string,
  ) {
    await tx.playlist.update({
      where: { id: playlistId },
      data: { updatedAt: new Date() },
    });
  }

  async addMember(
    userId: string,
    playlistId: string,
    targetId: string,
  ) {
    if (userId === targetId) {
      throw new BadRequestException(
        'The owner is already a playlist collaborator',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      await this.lockPlaylist(tx, playlistId);
      await this.access(tx, userId, playlistId, 'manage');

      await lockUserPair(tx, userId, targetId);

      const friendship = await tx.friendship.findFirst({
        where: {
          ...userPair(userId, targetId),
          status: 'ACCEPTED',
        },
      });

      if (!friendship) {
        throw new ForbiddenException(
          'Only friends can be added as collaborators',
        );
      }

      const existing = await tx.playlistMember.findFirst({
        where: {
          playlistId,
          userId: targetId,
        },
        include: {
          user: { select: publicUser },
        },
      });

      if (existing) {
        return existing;
      }

      const total = await tx.playlistMember.count({
        where: { playlistId },
      });

      if (total >= MAX_MEMBERS) {
        throw new BadRequestException(
          'Playlist member limit reached',
        );
      }

      const member = await tx.playlistMember.create({
        data: {
          playlistId,
          userId: targetId,
        },
        include: {
          user: { select: publicUser },
        },
      });

      await this.touch(tx, playlistId);

      return member;
    });
  }

  async removeMember(
    userId: string,
    playlistId: string,
    targetId: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.lockPlaylist(tx, playlistId);

      const playlist = await tx.playlist.findUnique({
        where: { id: playlistId },
        select: { ownerId: true },
      });

      if (!playlist) {
        throw new NotFoundException('Playlist not found');
      }

      if (
        playlist.ownerId !== userId &&
        targetId !== userId
      ) {
        throw new ForbiddenException(
          'Only owners can remove other members',
        );
      }

      const removed = await tx.playlistMember.deleteMany({
        where: {
          playlistId,
          userId: targetId,
        },
      });

      if (removed.count === 0) {
        throw new NotFoundException('Member not found');
      }

      await this.touch(tx, playlistId);
    });
  }
}

function userPairForSingleUser(userId: string) {
  return {
    OR: [
      { senderId: userId },
      { receiverId: userId },
    ],
  };
}