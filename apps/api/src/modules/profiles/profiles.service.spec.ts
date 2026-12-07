import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../database/prisma.service.js';
import { ProfilesService } from './profiles.service.js';

describe('ProfilesService', () => {
  let service: ProfilesService;

  const findUnique = vi.fn();
  const findFirst = vi.fn();

  beforeEach(async () => {
    vi.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProfilesService,
        {
          provide: PrismaService,
          useValue: {
            musicProfile: {
              findUnique,
              findFirst,
            },
          },
        },
      ],
    }).compile();

    service = moduleRef.get(ProfilesService);
  });

  it('rejects unavailable public profiles', async () => {
    findFirst.mockResolvedValue(null);

    await expect(
      service.getPublicProfile('private_user'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns zero completion for an empty profile', async () => {
    findUnique.mockResolvedValue({
      user: { id: 'user-id' },
      artists: [],
      tracks: [],
      genres: [],
      updatedAt: new Date(),
    });

    const result = await service.getStats('user-id');

    expect(result.profileCompletion).toBe(0);
    expect(result.topArtist).toBeNull();
    expect(result.topGenre).toBeNull();
    expect(result.genreDistribution).toEqual([]);
  });

  it('calculates weighted genre distribution', async () => {
    findUnique.mockResolvedValue({
      user: { id: 'user-id' },
      artists: [],
      tracks: [],
      genres: [
        {
          weight: 0.75,
          genre: { id: 'g1', name: 'Rock' },
        },
        {
          weight: 0.25,
          genre: { id: 'g2', name: 'Pop' },
        },
      ],
      updatedAt: new Date(),
    });

    const result = await service.getStats('user-id');

    expect(result.genreDistribution[0].percentage).toBe(75);
    expect(result.genreDistribution[1].percentage).toBe(25);
    expect(result.profileCompletion).toBe(33);
  });

  it('handles zero genre weights without division by zero', async () => {
    findUnique.mockResolvedValue({
      user: { id: 'user-id' },
      artists: [],
      tracks: [],
      genres: [
        {
          weight: 0,
          genre: { id: 'g1', name: 'Rock' },
        },
      ],
      updatedAt: new Date(),
    });

    const result = await service.getStats('user-id');

    expect(result.genreDistribution[0].percentage).toBe(0);
    expect(result.topGenre).toBeNull();
  });
});