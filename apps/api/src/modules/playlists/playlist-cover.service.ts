import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { PrismaService } from '../../database/prisma.service.js';
import type { UploadedAvatar } from '../users/avatar.types.js';

const DIRECTORY = resolve(
  process.cwd(),
  'uploads',
  'covers',
);

@Injectable()
export class PlaylistCoverService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertOwner(userId: string, playlistId: string) {
    const playlist = await this.prisma.playlist.findFirst({
      where: {
        id: playlistId,
        ownerId: userId,
      },
      select: { id: true },
    });

    if (!playlist) {
      throw new NotFoundException('Playlist not found');
    }
  }

  async upload(
    userId: string,
    playlistId: string,
    file?: UploadedAvatar,
  ) {
    await this.assertOwner(userId, playlistId);

    if (!file?.buffer?.length) {
      throw new BadRequestException('Image file is required');
    }

    if (file.buffer.length > 5 * 1024 * 1024) {
      throw new BadRequestException('Maximum image size is 5 MB');
    }

    const image = sharp(file.buffer, {
      limitInputPixels: 25000000,
    });

    const metadata = await image.metadata().catch(() => null);

    if (
      !metadata?.format ||
      !['jpeg', 'png', 'webp'].includes(metadata.format)
    ) {
      throw new BadRequestException('Invalid image format');
    }

    await mkdir(DIRECTORY, { recursive: true });

    const filename = `${randomUUID()}.webp`;
    const path = resolve(DIRECTORY, filename);
    const coverUrl = `/uploads/covers/${filename}`;

    try {
      await image
        .rotate()
        .resize(512, 512, { fit: 'cover' })
        .webp({ quality: 85 })
        .toFile(path);
    } catch {
      await unlink(path).catch(() => undefined);

      throw new BadRequestException(
        'Unable to process cover image',
      );
    }

    try {
      const updated = await this.prisma.playlist.updateMany({
        where: {
          id: playlistId,
          ownerId: userId,
        },
        data: { coverUrl },
      });

      if (updated.count !== 1) {
        throw new NotFoundException('Playlist not found');
      }
    } catch (error) {
      await unlink(path).catch(() => undefined);
      throw error;
    }

    return { coverUrl };
  }

  async remove(userId: string, playlistId: string) {
    const updated = await this.prisma.playlist.updateMany({
      where: {
        id: playlistId,
        ownerId: userId,
      },
      data: { coverUrl: null },
    });

    if (updated.count !== 1) {
      throw new NotFoundException('Playlist not found');
    }

    return { coverUrl: null };
  }
}