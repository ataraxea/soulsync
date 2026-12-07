import { Test } from '@nestjs/testing';
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { PrismaService } from '../../database/prisma.service.js';
import { DiscoveryService } from './discovery.service.js';

const taste = {
  artists: [{ artistId: 'artist-a', weight: 1 }],
  tracks: [],
  genres: [],
};

describe('DiscoveryService', () => {
  let service: DiscoveryService;

  const findUsers = vi.fn();
  const countUsers = vi.fn();
  const findRelations = vi.fn();
  const findProfile = vi.fn();

  beforeEach(async () => {
    vi.resetAllMocks();

    findUsers.mockResolvedValue([]);
    countUsers.mockResolvedValue(0);
    findRelations.mockResolvedValue([]);
    findProfile.mockResolvedValue(taste);

    const moduleRef = await Test.createTestingModule({
      providers: [
        DiscoveryService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findMany: findUsers,
              count: countUsers,
            },
            friendship: {
              findMany: findRelations,
            },
            musicProfile: {
              findUnique: findProfile,
            },
            $transaction: (queries: Promise<unknown>[]) =>
              Promise.all(queries),
          },
        },
      ],
    }).compile();

    service = moduleRef.get(DiscoveryService);
  });

  it('searches public users and excludes the requester', async () => {
    await service.search('me', {
      q: 'listener',
      page: 1,
      limit: 20,
    });

    expect(findUsers).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isPublic: true,
          id: { notIn: ['me'] },
        }),
      }),
    );
  });

  it('excludes blocks in both directions', async () => {
    findRelations.mockResolvedValue([
      { senderId: 'me', receiverId: 'blocked-a' },
      { senderId: 'blocked-b', receiverId: 'me' },
    ]);

    await service.search('me', {
      page: 1,
      limit: 20,
    });

    expect(findUsers).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: {
            notIn: ['me', 'blocked-a', 'blocked-b'],
          },
        }),
      }),
    );
  });

  it('calculates recommendation similarity and coverage', async () => {
    findUsers.mockResolvedValue([
      {
        id: 'listener',
        username: 'listener',
        displayName: 'Listener',
        musicProfile: taste,
      },
    ]);

    const result = await service.recommendations('me', {
      page: 1,
      limit: 20,
      minScore: 0,
      minConfidence: 0,
    });

    expect(result.items[0].score).toBe(100);
    expect(result.items[0].confidence).toBe(9);
    expect(result.items[0].recommendationScore).toBe(54.5);
    expect(result.items[0].user).not.toHaveProperty('musicProfile');
  });

  it('applies minimum confidence filters', async () => {
    findUsers.mockResolvedValue([
      {
        id: 'listener',
        musicProfile: taste,
      },
    ]);

    const result = await service.recommendations('me', {
      page: 1,
      limit: 20,
      minScore: 0,
      minConfidence: 50,
    });

    expect(result.items).toEqual([]);
  });

  it('returns no matches without comparable preferences', async () => {
    findProfile.mockResolvedValue({
      artists: [],
      tracks: [],
      genres: [],
    });

    findUsers.mockResolvedValue([
      {
        id: 'listener',
        musicProfile: taste,
      },
    ]);

    const result = await service.recommendations('me', {
      page: 1,
      limit: 20,
      minScore: 0,
      minConfidence: 0,
    });

    expect(result.items).toEqual([]);
  });
});