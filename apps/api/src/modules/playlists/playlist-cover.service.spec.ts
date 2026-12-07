import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../database/prisma.service.js';
import { PlaylistCoverService } from './playlist-cover.service.js';

describe('PlaylistCoverService', () => {
  let service: PlaylistCoverService;

  const findFirst = vi.fn();
  const updateMany = vi.fn();

  beforeEach(async () => {
    vi.resetAllMocks();

    findFirst.mockResolvedValue({ id: 'playlist' });
    updateMany.mockResolvedValue({ count: 1 });

    const moduleRef = await Test.createTestingModule({
      providers: [
        PlaylistCoverService,
        {
          provide: PrismaService,
          useValue: {
            playlist: {
              findFirst,
              updateMany,
            },
          },
        },
      ],
    }).compile();

    service = moduleRef.get(PlaylistCoverService);
  });

  it('rejects uploads from non-owners', async () => {
    findFirst.mockResolvedValue(null);

    await expect(
      service.upload('stranger', 'playlist'),
    ).rejects.toMatchObject({ status: 404 });

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('rejects missing image files', async () => {
    await expect(
      service.upload('owner', 'playlist'),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('rejects empty image files', async () => {
    await expect(
      service.upload('owner', 'playlist', {
        buffer: Buffer.alloc(0),
        size: 0,
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('rejects files exceeding five megabytes', async () => {
    const buffer = Buffer.alloc(5 * 1024 * 1024 + 1);

    await expect(
      service.upload('owner', 'playlist', {
        buffer,
        size: buffer.length,
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('rejects corrupted image content', async () => {
    const buffer = Buffer.from('not an image');

    await expect(
      service.upload('owner', 'playlist', {
        buffer,
        size: buffer.length,
      }),
    ).rejects.toMatchObject({ status: 400 });

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('allows the owner to remove a cover', async () => {
    expect(
      await service.remove('owner', 'playlist'),
    ).toEqual({ coverUrl: null });

    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: 'playlist',
        ownerId: 'owner',
      },
      data: { coverUrl: null },
    });
  });

  it('prevents unauthorized cover removal', async () => {
    updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.remove('stranger', 'playlist'),
    ).rejects.toMatchObject({ status: 404 });
  });
});