import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { RedisService } from '../../../cache/redis.service.js';
import { PrismaService } from '../../../database/prisma.service.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { TokenCipherService } from '../token-cipher.service.js';
import {
  SpotifyClient,
  SpotifyReconnectRequired,
} from './spotify.client.js';
import type {
  SpotifySearchDto,
  SpotifyTopDto,
} from './spotify.dto.js';

interface PendingConnection {
  userId: string;
  providerUserId: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

const PROVIDER = 'SPOTIFY' as const;

@Injectable()
export class SpotifyService {
  private readonly refreshes = new Map<string, Promise<string>>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly client: SpotifyClient,
    private readonly cipher: TokenCipherService,
  ) {}

  private randomToken(): string {
    return randomBytes(32).toString('base64url');
  }

  private accountWhere(userId: string) {
    return {
      userId_provider: {
        userId,
        provider: PROVIDER,
      },
    };
  }

  async connect(userId: string) {
    const state = this.randomToken();
    const authorizationUrl = this.client.authorizationUrl(state);

    await this.redis.client.set(
      `soulsync:spotify:state:${state}`,
      userId,
      'EX',
      600,
    );

    return { authorizationUrl, expiresIn: 600 };
  }

  async callback(
    state: string,
    code?: string,
    error?: string,
  ) {
    if (
      typeof state !== 'string' ||
      !/^[A-Za-z0-9_-]{43}$/.test(state)
    ) {
      throw new BadRequestException('Invalid OAuth state');
    }

    const userId = await this.redis.client.getdel(
      `soulsync:spotify:state:${state}`,
    );

    if (!userId) {
      throw new BadRequestException('OAuth state expired or already used');
    }

    if (error) {
      throw new BadRequestException('Spotify authorization declined');
    }

    if (
      typeof code !== 'string' ||
      !code ||
      code.length > 4096
    ) {
      throw new BadRequestException('Invalid authorization code');
    }

    const tokens = await this.client.exchangeCode(code);

    if (!tokens.refresh_token) {
      throw new BadRequestException('Spotify refresh token is missing');
    }

    const account = await this.client.getAccount(tokens.access_token);

    const pending: PendingConnection = {
      userId,
      providerUserId: account.account_id,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: new Date(
        Date.now() + tokens.expires_in * 1000,
      ).toISOString(),
    };

    const ticket = this.randomToken();

    await this.redis.client.set(
      `soulsync:spotify:confirm:${ticket}`,
      this.cipher.encrypt(JSON.stringify(pending)),
      'EX',
      300,
    );

    return {
      ticket,
      accountName: account.display_name ?? null,
      expiresIn: 300,
    };
  }

  async confirm(userId: string, ticket: string) {
    const key = `soulsync:spotify:confirm:${ticket}`;
    const encrypted = await this.redis.client.get(key);

    if (!encrypted) {
      throw new BadRequestException('Connection ticket expired or already used');
    }

    const pending = JSON.parse(
      this.cipher.decrypt(encrypted),
    ) as PendingConnection;

    if (pending.userId !== userId) {
      throw new ForbiddenException('Connection belongs to another user');
    }

    const consumed = await this.redis.client.getdel(key);

    if (consumed !== encrypted) {
      throw new BadRequestException('Connection ticket already used');
    }

    const data = {
      providerUserId: pending.providerUserId,
      accessToken: this.cipher.encrypt(pending.accessToken),
      refreshToken: this.cipher.encrypt(pending.refreshToken),
      expiresAt: new Date(pending.expiresAt),
    };

    try {
      await this.prisma.musicAccount.upsert({
        where: this.accountWhere(userId),
        create: {
          userId,
          provider: PROVIDER,
          ...data,
        },
        update: data,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'This Spotify account is already connected',
        );
      }

      throw error;
    }

    return this.status(userId);
  }

  async status(userId: string) {
    const account = await this.prisma.musicAccount.findUnique({
      where: this.accountWhere(userId),
      select: {
        id: true,
        expiresAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      provider: PROVIDER,
      configured: this.client.isConfigured(),
      connected: Boolean(account),
      account: account ?? null,
    };
  }

  async disconnect(userId: string): Promise<void> {
    await this.prisma.musicAccount.deleteMany({
      where: {
        userId,
        provider: PROVIDER,
      },
    });
  }

  private async resolveAccessToken(userId: string): Promise<string> {
    if (!this.client.isConfigured()) {
      throw new ServiceUnavailableException(
        'Spotify integration is not configured',
      );
    }

    for (let attempt = 0; attempt < 3; attempt++) {
      const account = await this.prisma.musicAccount.findUnique({
        where: this.accountWhere(userId),
      });

      if (!account?.accessToken || !account.refreshToken) {
        throw new UnauthorizedException(
          'Connect your Spotify account first',
        );
      }

      if (
        account.expiresAt &&
        account.expiresAt.getTime() > Date.now() + 60000
      ) {
        return this.cipher.decrypt(account.accessToken);
      }

      let tokens;

      try {
        tokens = await this.client.refreshToken(
          this.cipher.decrypt(account.refreshToken),
        );
      } catch (error) {
        if (error instanceof SpotifyReconnectRequired) {
          const removed = await this.prisma.musicAccount.deleteMany({
            where: {
              id: account.id,
              accessToken: account.accessToken,
            },
          });

          if (removed.count === 0) {
            continue;
          }
        }

        throw error;
      }

      const updated = await this.prisma.musicAccount.updateMany({
        where: {
          id: account.id,
          accessToken: account.accessToken,
        },
        data: {
          accessToken: this.cipher.encrypt(tokens.access_token),
          refreshToken: tokens.refresh_token
            ? this.cipher.encrypt(tokens.refresh_token)
            : account.refreshToken,
          expiresAt: new Date(
            Date.now() + tokens.expires_in * 1000,
          ),
        },
      });

      if (updated.count === 1) {
        return tokens.access_token;
      }
    }

    throw new ServiceUnavailableException(
      'Spotify connection changed. Try again.',
    );
  }

  private async getAccessToken(userId: string): Promise<string> {
    const active = this.refreshes.get(userId);

    if (active) {
      return active;
    }

    const pending = this.resolveAccessToken(userId);
    this.refreshes.set(userId, pending);

    try {
      return await pending;
    } finally {
      if (this.refreshes.get(userId) === pending) {
        this.refreshes.delete(userId);
      }
    }
  }

  async playback(userId: string, trackId: string) {
    if (!/^[A-Za-z0-9]{22}$/.test(trackId)) {
      throw new BadRequestException('Invalid Spotify track ID');
    }

    const token = await this.getAccessToken(userId);

    const track = await this.client.get<unknown>(
      `tracks/${trackId}`,
      token,
    );

    return {
      track,
      spotifyUrl: `https://open.spotify.com/track/${trackId}`,
      embedUrl: `https://open.spotify.com/embed/track/${trackId}`,
      provider: 'SPOTIFY',
    };
  }

  async search(userId: string, query: SpotifySearchDto) {
    const token = await this.getAccessToken(userId);

    return this.client.get<unknown>('search', token, {
      q: query.q,
      type: query.type,
      limit: String(query.limit),
      offset: String(query.offset),
    });
  }

  async top(
    userId: string,
    type: 'artists' | 'tracks',
    query: SpotifyTopDto,
  ) {
    const token = await this.getAccessToken(userId);

    return this.client.get<unknown>(`me/top/${type}`, token, {
      time_range: query.timeRange,
      limit: String(query.limit),
    });
  }
}