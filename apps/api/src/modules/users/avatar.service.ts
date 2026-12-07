import type { UploadedAvatar } from './avatar.types.js';
import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { PrismaService } from '../../database/prisma.service.js';

const UPLOAD_DIR = resolve(process.cwd(), 'uploads', 'avatars');

@Injectable()
export class AvatarService {
  constructor(private readonly prisma: PrismaService) {}

  private async deleteLocalAvatar(url: string | null) {
    if (!url) return;

    const match = url.match(
      /^\/uploads\/avatars\/([a-f0-9-]{36}\.webp)$/,
    );

    if (!match) return;

    await unlink(resolve(UPLOAD_DIR, match[1])).catch(() => undefined);
  }

  async upload(userId: string, file?: UploadedAvatar) {
    if (!file?.buffer) {
      throw new BadRequestException('Image file is required');
    }

    if (file.size > 5 * 1024 * 1024) {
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

    await mkdir(UPLOAD_DIR, { recursive: true });

    const filename = `${randomUUID()}.webp`;
    const path = resolve(UPLOAD_DIR, filename);
    const avatarUrl = `/uploads/avatars/${filename}`;

    try {
      await image
        .rotate()
        .resize(256, 256, { fit: 'cover' })
        .webp({ quality: 85 })
        .toFile(path);
    } catch {
      await unlink(path).catch(() => undefined);
      throw new BadRequestException('Unable to process image');
    }

    let previous: string | null;

    try {
      previous = await this.prisma.$transaction(async tx => {
        await tx.$queryRaw`
          SELECT id FROM "User"
          WHERE id = ${userId}::uuid
          FOR UPDATE
        `;

        const user = await tx.user.findUniqueOrThrow({
          where: { id: userId },
          select: { avatarUrl: true },
        });

        await tx.user.update({
          where: { id: userId },
          data: { avatarUrl },
        });

        return user.avatarUrl;
      });
    } catch (error) {
      await unlink(path).catch(() => undefined);
      throw error;
    }

    await this.deleteLocalAvatar(previous);

    return { avatarUrl };
  }

  async remove(userId: string) {
    const previous = await this.prisma.$transaction(async tx => {
      await tx.$queryRaw`
        SELECT id FROM "User"
        WHERE id = ${userId}::uuid
        FOR UPDATE
      `;

      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { avatarUrl: true },
      });

      await tx.user.update({
        where: { id: userId },
        data: { avatarUrl: null },
      });

      return user.avatarUrl;
    });

    await this.deleteLocalAvatar(previous);

    return { avatarUrl: null };
  }
}