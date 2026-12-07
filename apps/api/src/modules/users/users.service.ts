import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

const publicSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
  isPublic: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

const privateSelect = {
  ...publicSelect,
  email: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: privateSelect,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateMe(userId: string, dto: UpdateUserDto) {
    const data: Prisma.UserUpdateInput = {};

    if (dto.displayName !== undefined) {
      data.displayName = dto.displayName;
    }

    if (dto.bio !== undefined) {
      data.bio = dto.bio;
    }

    if (dto.avatarUrl !== undefined) {
      data.avatarUrl = dto.avatarUrl;
    }

    if (dto.isPublic !== undefined) {
      data.isPublic = dto.isPublic;
    }

    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: privateSelect,
    });
  }

  async getPublicProfile(username: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        username: username.toLowerCase(),
        isPublic: true,
      },
      select: publicSelect,
    });

    if (!user) {
      throw new NotFoundException('Profile not found');
    }

    return user;
  }
}