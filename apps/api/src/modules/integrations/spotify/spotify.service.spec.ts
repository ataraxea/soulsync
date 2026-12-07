import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../../database/prisma.service.js';
import { RedisService } from '../../../cache/redis.service.js';
import { TokenCipherService } from '../token-cipher.service.js';
import { SpotifyClient } from './spotify.client.js';
import { SpotifyService } from './spotify.service.js';

describe('SpotifyService', () => {
  let service: SpotifyService;

  const get = vi.fn();
  const getdel = vi.fn();
  const set = vi.fn();
  const exchangeCode = vi.fn();
  const decrypt = vi.fn();
  const upsert = vi.fn();

  beforeEach(async () => {
    vi.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        SpotifyService,
        {
          provide: RedisService,
          useValue: {
            client: { get, getdel, set },
          },
        },
        {
          provide: PrismaService,
          useValue: {
            musicAccount: { upsert },
          },
        },
        {
          provide: SpotifyClient,
          useValue: {
            exchangeCode,
            authorizationUrl: vi.fn().mockReturnValue(
              'https://accounts.spotify.com/authorize',
            ),
          },
        },
        {
          provide: TokenCipherService,
          useValue: { decrypt },
        },
      ],
    }).compile();

    service = moduleRef.get(SpotifyService);
  });

  it('rejects invalid OAuth state', async () => {
    await expect(
      service.callback('invalid', 'code'),
    ).rejects.toMatchObject({ status: 400 });

    expect(exchangeCode).not.toHaveBeenCalled();
  });

  it('rejects expired or consumed OAuth state', async () => {
    getdel.mockResolvedValue(null);

    await expect(
      service.callback('a'.repeat(43), 'code'),
    ).rejects.toMatchObject({ status: 400 });

    expect(exchangeCode).not.toHaveBeenCalled();
  });

  it('rejects tickets belonging to another user', async () => {
    get.mockResolvedValue('encrypted-ticket');
    decrypt.mockReturnValue(
      JSON.stringify({ userId: 'other-user' }),
    );

    await expect(
      service.confirm('current-user', 'ticket'),
    ).rejects.toMatchObject({ status: 403 });

    expect(getdel).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
  });

  it('rejects already consumed confirmation tickets', async () => {
    get.mockResolvedValue('encrypted-ticket');

    decrypt.mockReturnValue(
      JSON.stringify({ userId: 'current-user' }),
    );

    getdel.mockResolvedValue(null);

    await expect(
      service.confirm('current-user', 'ticket'),
    ).rejects.toMatchObject({ status: 400 });

    expect(upsert).not.toHaveBeenCalled();
  });
});