import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../database/prisma.service.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;

  const findFirst = vi.fn();
  const findUnique = vi.fn();
  const update = vi.fn();

  beforeEach(async () => {
    vi.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findFirst,
              findUnique,
              update,
            },
          },
        },
      ],
    }).compile();

    service = moduleRef.get(UsersService);
  });

  it('does not expose private profiles', async () => {
    findFirst.mockResolvedValue(null);

    await expect(
      service.getPublicProfile('private_user'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('only queries public profiles', async () => {
    findFirst.mockResolvedValue({
      username: 'listener',
    });

    await service.getPublicProfile('LISTENER');

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          username: 'listener',
          isPublic: true,
        },
        select: expect.not.objectContaining({
          passwordHash: true,
          email: true,
        }),
      }),
    );
  });

  it('updates the current user only', async () => {
    update.mockResolvedValue({
      id: 'user-id',
      displayName: 'New Name',
    });

    await service.updateMe('user-id', {
      displayName: 'New Name',
    });

    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-id' },
        data: { displayName: 'New Name' },
      }),
    );
  });
});