import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../database/prisma.service.js';
import { CompatibilityService } from './compatibility.service.js';

describe('CompatibilityService', () => {
  let service: CompatibilityService;

  const findFirst = vi.fn();
  const findMany = vi.fn();
  const queryRaw = vi.fn();

  beforeEach(async () => {
    vi.resetAllMocks();

    const transactionClient = {
      user: { findFirst },
      $queryRaw: queryRaw,
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        CompatibilityService,
        {
          provide: PrismaService,
          useValue: {
            $transaction: (
              callback: (tx: typeof transactionClient) => unknown,
            ) => callback(transactionClient),
            compatibility: { findMany },
            friendship: { findMany: vi.fn().mockResolvedValue([]) },
          },
        },
      ],
    }).compile();

    service = moduleRef.get(CompatibilityService);
  });

  it('rejects unavailable or private users', async () => {
    findFirst.mockResolvedValue(null);

    await expect(
      service.compare('current-user', 'private-user'),
    ).rejects.toMatchObject({ status: 404 });

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          username: 'private-user',
          isPublic: true,
        },
      }),
    );

    expect(queryRaw).not.toHaveBeenCalled();
  });

  it('rejects comparison with yourself', async () => {
    findFirst.mockResolvedValue({ id: 'current-user' });

    await expect(
      service.compare('current-user', 'myself'),
    ).rejects.toMatchObject({ status: 400 });

    expect(queryRaw).not.toHaveBeenCalled();
  });

  it('returns an empty match list for new users', async () => {
    findMany.mockResolvedValue([]);

    expect(
      await service.getMyMatches('current-user', 20),
    ).toEqual({ items: [] });
  });

  it('returns the other user in a saved match', async () => {
    findMany.mockResolvedValue([
      {
        firstUserId: 'current-user',
        firstUser: {
          id: 'current-user',
          username: 'me',
        },
        secondUser: {
          id: 'other-user',
          username: 'listener',
        },
        score: 85,
      },
    ]);

    const result = await service.getMyMatches(
      'current-user',
      20,
    );

    expect(result.items[0].user.username).toBe('listener');
    expect(result.items[0].score).toBe(85);
  });
});