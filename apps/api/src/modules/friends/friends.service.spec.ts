import { Test } from '@nestjs/testing';
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { PrismaService } from '../../database/prisma.service.js';
import { FriendsService } from './friends.service.js';

describe('FriendsService', () => {
  let service: FriendsService;

  const friendship = {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  };

  const user = {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
  };

  const compatibility = {
    deleteMany: vi.fn(),
  };

  const tx = {
    friendship,
    user,
    compatibility,
    playlistMember: { deleteMany: vi.fn() },
    $queryRaw: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    user.findFirst.mockResolvedValue({ id: 'user-b' });
    user.findUnique.mockResolvedValue({ id: 'user-b' });

    friendship.findFirst.mockResolvedValue(null);
    tx.$queryRaw.mockResolvedValue([{ locked: 1 }]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        FriendsService,
        {
          provide: PrismaService,
          useValue: {
            $transaction: (
              callback: (client: typeof tx) => unknown,
            ) => callback(tx),
          },
        },
      ],
    }).compile();

    service = moduleRef.get(FriendsService);
  });

  it('rejects self requests', async () => {
    await expect(
      service.request('user-a', 'user-a'),
    ).rejects.toMatchObject({ status: 400 });

    expect(friendship.create).not.toHaveBeenCalled();
  });

  it('creates pending requests', async () => {
    await service.request('user-a', 'user-b');

    expect(friendship.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          senderId: 'user-a',
          receiverId: 'user-b',
          status: 'PENDING',
        },
      }),
    );
  });

  it('rejects private or unavailable targets', async () => {
    user.findFirst.mockResolvedValue(null);

    await expect(
      service.request('user-a', 'user-b'),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('rejects duplicate pending requests', async () => {
    friendship.findFirst.mockResolvedValue({
      status: 'PENDING',
    });

    await expect(
      service.request('user-a', 'user-b'),
    ).rejects.toMatchObject({ status: 409 });

    expect(friendship.create).not.toHaveBeenCalled();
  });

  it('rejects requests between existing friends', async () => {
    friendship.findFirst.mockResolvedValue({
      status: 'ACCEPTED',
    });

    await expect(
      service.request('user-a', 'user-b'),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('rejects requests involving blocked users', async () => {
    friendship.findFirst.mockResolvedValue({
      status: 'BLOCKED',
    });

    await expect(
      service.request('user-a', 'user-b'),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('allows the recipient to accept a request', async () => {
    friendship.findUnique.mockResolvedValue({
      id: 'request-id',
      senderId: 'user-a',
      receiverId: 'user-b',
      status: 'PENDING',
    });

    await service.respond(
      'user-b',
      'request-id',
      'ACCEPTED',
    );

    expect(friendship.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'request-id' },
        data: { status: 'ACCEPTED' },
      }),
    );
  });

  it('prevents senders from accepting their own requests', async () => {
    friendship.findUnique.mockResolvedValue({
      senderId: 'user-a',
      receiverId: 'user-b',
      status: 'PENDING',
    });

    await expect(
      service.respond('user-a', 'request-id', 'ACCEPTED'),
    ).rejects.toMatchObject({ status: 404 });

    expect(friendship.update).not.toHaveBeenCalled();
  });

  it('allows the recipient to decline', async () => {
    friendship.findUnique.mockResolvedValue({
      id: 'request-id',
      senderId: 'user-a',
      receiverId: 'user-b',
      status: 'PENDING',
    });

    await service.respond(
      'user-b',
      'request-id',
      'DECLINED',
    );

    expect(friendship.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { status: 'DECLINED' },
      }),
    );
  });

  it('replaces declined requests with new identifiers', async () => {
    friendship.findFirst.mockResolvedValue({
      id: 'old-request',
      status: 'DECLINED',
    });

    await service.request('user-a', 'user-b');

    expect(friendship.delete).toHaveBeenCalledWith({
      where: { id: 'old-request' },
    });

    expect(friendship.create).toHaveBeenCalledOnce();
  });

  it('replaces friendship with a block', async () => {
    friendship.findFirst.mockResolvedValue({
      id: 'relation-id',
      status: 'ACCEPTED',
    });

    await service.block('user-a', 'user-b');

    expect(friendship.update).toHaveBeenCalledWith({
      where: { id: 'relation-id' },
      data: {
        senderId: 'user-a',
        receiverId: 'user-b',
        status: 'BLOCKED',
      },
    });

    expect(compatibility.deleteMany).toHaveBeenCalledOnce();
  });

  it('only removes blocks owned by the current user', async () => {
    friendship.deleteMany.mockResolvedValue({ count: 0 });

    await expect(
      service.unblock('user-b', 'user-a'),
    ).rejects.toMatchObject({ status: 404 });

    expect(friendship.deleteMany).toHaveBeenCalledWith({
      where: {
        senderId: 'user-b',
        receiverId: 'user-a',
        status: 'BLOCKED',
      },
    });
  });
});