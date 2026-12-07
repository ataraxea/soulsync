import { Test } from '@nestjs/testing';
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { PrismaService } from '../../database/prisma.service.js';
import { PlaylistsService } from './playlists.service.js';

describe('PlaylistsService', () => {
  let service: PlaylistsService;

  const playlist = {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  const friendship = {
    findFirst: vi.fn(),
  };

  const playlistMember = {
    findFirst: vi.fn(),
  };

  const playlistTrack = {
    findFirst: vi.fn(),
    count: vi.fn(),
    aggregate: vi.fn(),
    create: vi.fn(),
  };

  const track = {
    findUnique: vi.fn(),
  };

  const tx = {
    playlist,
    friendship,
    playlistMember,
    playlistTrack,
    track,
    $queryRaw: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    playlist.findUnique.mockResolvedValue({
      id: 'playlist-id',
      ownerId: 'owner',
      visibility: 'PRIVATE',
    });

    friendship.findFirst.mockResolvedValue(null);
    playlistMember.findFirst.mockResolvedValue(null);

    track.findUnique.mockResolvedValue({
      id: 'track-id',
    });

    playlistTrack.findFirst.mockResolvedValue(null);
    playlistTrack.count.mockResolvedValue(0);
    playlistTrack.aggregate.mockResolvedValue({
      _max: { position: null },
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        PlaylistsService,
        {
          provide: PrismaService,
          useValue: {
            playlist,
            $transaction: (
              callback: (client: typeof tx) => unknown,
            ) => callback(tx),
          },
        },
      ],
    }).compile();

    service = moduleRef.get(PlaylistsService);
  });

  it('creates private playlists by default', async () => {
    await service.create('owner', {
      name: 'Midnight Frequencies',
    });

    expect(playlist.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ownerId: 'owner',
          visibility: 'PRIVATE',
        }),
      }),
    );
  });

  it('rejects private playlist access for strangers', async () => {
    await expect(
      service.getOne('stranger', 'playlist-id'),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('allows the owner to add a first track', async () => {
    await service.addTrack(
      'owner',
      'playlist-id',
      'track-id',
    );

    expect(playlistTrack.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          playlistId: 'playlist-id',
          trackId: 'track-id',
          position: 0,
        },
      }),
    );
  });

  it('prevents duplicate playlist tracks', async () => {
    playlistTrack.findFirst.mockResolvedValue({
      trackId: 'track-id',
    });

    await expect(
      service.addTrack('owner', 'playlist-id', 'track-id'),
    ).rejects.toMatchObject({ status: 409 });

    expect(playlistTrack.create).not.toHaveBeenCalled();
  });

  it('enforces the playlist track limit', async () => {
    playlistTrack.count.mockResolvedValue(200);

    await expect(
      service.addTrack('owner', 'playlist-id', 'track-id'),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('prevents public viewers from editing', async () => {
    playlist.findUnique.mockResolvedValue({
      ownerId: 'owner',
      visibility: 'PUBLIC',
    });

    await expect(
      service.addTrack('viewer', 'playlist-id', 'track-id'),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('allows an active collaborator to add tracks', async () => {
    friendship.findFirst.mockResolvedValue({
      status: 'ACCEPTED',
    });

    playlistMember.findFirst.mockResolvedValue({
      userId: 'member',
    });

    await service.addTrack(
      'member',
      'playlist-id',
      'track-id',
    );

    expect(playlistTrack.create).toHaveBeenCalledOnce();
  });

  it('prevents members from deleting a playlist', async () => {
    friendship.findFirst.mockResolvedValue({
      status: 'ACCEPTED',
    });

    playlistMember.findFirst.mockResolvedValue({
      userId: 'member',
    });

    await expect(
      service.remove('member', 'playlist-id'),
    ).rejects.toMatchObject({ status: 403 });

    expect(playlist.delete).not.toHaveBeenCalled();
  });

  it('rejects blocked collaborators', async () => {
    friendship.findFirst.mockResolvedValue({
      status: 'BLOCKED',
    });

    playlistMember.findFirst.mockResolvedValue({
      userId: 'member',
    });

    await expect(
      service.addTrack('member', 'playlist-id', 'track-id'),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('prevents adding strangers as collaborators', async () => {
    await expect(
      service.addMember('owner', 'playlist-id', 'stranger'),
    ).rejects.toMatchObject({ status: 403 });
  });
});