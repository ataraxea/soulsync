import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../database/prisma.service.js';
import { SessionService } from './session.service.js';

describe('SessionService', () => {
  let service: SessionService;

  const create = vi.fn();
  const updateMany = vi.fn();
  const findUnique = vi.fn();

  const prisma = {
    refreshSession: {
      create,
      updateMany,
      findUnique,
    },
    $transaction: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    prisma.$transaction.mockImplementation(
      async (callback: (tx: typeof prisma) => unknown) =>
        callback(prisma),
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        SessionService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = moduleRef.get(SessionService);
  });

  it('stores only a SHA-256 hash of the token', async () => {
    const token = await service.create('user-id');

    expect(token).toHaveLength(64);

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tokenHash: createHash('sha256')
          .update(token)
          .digest('hex'),
      }),
    });
  });

  it('rejects an unknown refresh token', async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      service.rotate('invalid-token'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a revoked refresh token', async () => {
    findUnique.mockResolvedValue({
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60000),
    });

    await expect(
      service.rotate('revoked-token'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an expired refresh token', async () => {
    findUnique.mockResolvedValue({
      revokedAt: null,
      expiresAt: new Date(Date.now() - 60000),
    });

    await expect(
      service.rotate('expired-token'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a concurrent attempt to consume a token', async () => {
    findUnique.mockResolvedValue({
      id: 'session-id',
      userId: 'user-id',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60000),
    });

    updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.rotate('used-token'),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(create).not.toHaveBeenCalled();
  });

  it('rotates a valid refresh token', async () => {
    findUnique.mockResolvedValue({
      id: 'session-id',
      userId: 'user-id',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60000),
    });

    updateMany.mockResolvedValue({ count: 1 });

    const result = await service.rotate('old-token');

    expect(result.userId).toBe('user-id');
    expect(result.refreshToken).not.toBe('old-token');
    expect(create).toHaveBeenCalledOnce();
  });
});