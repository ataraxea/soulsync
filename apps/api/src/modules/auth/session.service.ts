import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service.js';
import { REFRESH_TOKEN_TTL_MS } from './auth.constants.js';

@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  private generateToken(): string {
    return randomBytes(48).toString('base64url');
  }

  private hashToken(token: string): string {
    return createHash('sha256')
      .update(token)
      .digest('hex');
  }

  async create(userId: string, userAgent?: string): Promise<string> {
    const token = this.generateToken();

    await this.prisma.refreshSession.create({
      data: {
        userId,
        tokenHash: this.hashToken(token),
        userAgent: userAgent?.slice(0, 512),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      },
    });

    return token;
  }

  async rotate(token: string, userAgent?: string) {
    const tokenHash = this.hashToken(token);
    const nextToken = this.generateToken();
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const session = await tx.refreshSession.findUnique({
        where: { tokenHash },
      });

      if (
        !session ||
        session.revokedAt ||
        session.expiresAt <= now
      ) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const consumed = await tx.refreshSession.updateMany({
        where: {
          id: session.id,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: {
          revokedAt: now,
        },
      });

      if (consumed.count !== 1) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      await tx.refreshSession.create({
        data: {
          userId: session.userId,
          tokenHash: this.hashToken(nextToken),
          userAgent: userAgent?.slice(0, 512),
          expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
        },
      });

      return {
        userId: session.userId,
        refreshToken: nextToken,
      };
    });
  }

  async revoke(token: string): Promise<void> {
    await this.prisma.refreshSession.updateMany({
      where: {
        tokenHash: this.hashToken(token),
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  async revokeAll(userId: string): Promise<void> {
    await this.prisma.refreshSession.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }
}