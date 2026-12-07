import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { SpotifyController } from './spotify.controller.js';
import { SpotifyService } from './spotify.service.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';

describe('SpotifyController OAuth callback', () => {
  let controller: SpotifyController;

  const callback = vi.fn();
  const ticket = 'a'.repeat(43);
  const state = 'b'.repeat(43);

  beforeEach(async () => {
    vi.resetAllMocks();

    callback.mockResolvedValue({
      ticket,
      accountName: 'Test listener',
      expiresIn: 300,
    });

    const moduleRef = await Test.createTestingModule({
      controllers: [SpotifyController],
      providers: [
        {
          provide: SpotifyService,
          useValue: { callback },
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: () => 'http://localhost:3000',
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = moduleRef.get(SpotifyController);
  });

  it('redirects successful connections to the frontend', async () => {
    const result = await controller.callback(
      state,
      'authorization-code',
    );

    expect(result.statusCode).toBe(303);

    const url = new URL(result.url);

    expect(url.origin).toBe('http://localhost:3000');
    expect(url.pathname).toBe('/spotify/callback');
    expect(url.hash).toBe(`#ticket=${ticket}`);
    expect(url.search).toBe('');
  });

  it('delegates OAuth validation to SpotifyService', async () => {
    await controller.callback(state, 'authorization-code');

    expect(callback).toHaveBeenCalledWith(
      state,
      'authorization-code',
      undefined,
    );
  });

  it('handles cancelled Spotify authorization', async () => {
    callback.mockRejectedValue(
      new Error('Authorization declined'),
    );

    const result = await controller.callback(
      state,
      undefined,
      'access_denied',
    );

    expect(new URL(result.url).hash)
      .toBe('#error=access_denied');
  });

  it('redirects failed connections without exposing details', async () => {
    callback.mockRejectedValue(
      new Error('Internal provider error'),
    );

    const result = await controller.callback(
      state,
      'authorization-code',
    );

    expect(new URL(result.url).hash)
      .toBe('#error=connection_failed');

    expect(result.url).not.toContain('Internal provider error');
  });

  it('does not expose account metadata in the redirect', async () => {
    const result = await controller.callback(
      state,
      'authorization-code',
    );

    expect(result.url).not.toContain('Test listener');
    expect(result.url).not.toContain('expiresIn');
  });
});