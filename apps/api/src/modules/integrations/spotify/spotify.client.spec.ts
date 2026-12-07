import { ConfigService } from '@nestjs/config';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import {
  SpotifyClient,
  SpotifyReconnectRequired,
} from './spotify.client.js';

describe('SpotifyClient', () => {
  const config = new ConfigService({
    SPOTIFY_CLIENT_ID: 'test-client-id',
    SPOTIFY_CLIENT_SECRET: 'test-client-secret',
    SPOTIFY_REDIRECT_URI: 'http://127.0.0.1:4000/callback',
    MUSIC_TOKEN_ENCRYPTION_KEY: 'test-key',
  });

  const service = new SpotifyClient(config);
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('generates an OAuth authorization URL with state', () => {
    const url = new URL(service.authorizationUrl('test-state'));

    expect(url.hostname).toBe('accounts.spotify.com');
    expect(url.searchParams.get('state')).toBe('test-state');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('scope')).toContain('user-top-read');
    expect(url.toString()).not.toContain('test-client-secret');
  });

  it('exchanges authorization codes for tokens', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({
        access_token: 'access',
        refresh_token: 'refresh',
        expires_in: 3600,
        token_type: 'Bearer',
      })),
    );

    const tokens = await service.exchangeCode('test-code');

    expect(tokens.access_token).toBe('access');
    expect(tokens.refresh_token).toBe('refresh');
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('refreshes an expired access token', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({
        access_token: 'new-access',
        expires_in: 3600,
        token_type: 'Bearer',
      })),
    );

    const tokens = await service.refreshToken('old-refresh');

    expect(tokens.access_token).toBe('new-access');
    expect(tokens.refresh_token).toBeUndefined();
  });

  it('requires reconnecting after invalid_grant', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ error: 'invalid_grant' }),
        { status: 400 },
      ),
    );

    await expect(
      service.refreshToken('expired-refresh'),
    ).rejects.toBeInstanceOf(SpotifyReconnectRequired);
  });

  it('uses the stable Spotify account identifier', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({
        account_id: 'stable-account-id',
        display_name: 'Listener',
      })),
    );

    const account = await service.getAccount('test-token');

    expect(account.account_id).toBe('stable-account-id');
  });

  it('handles Spotify rate limiting', async () => {
    fetchMock.mockResolvedValue(
      new Response('', { status: 429 }),
    );

    await expect(
      service.get('search', 'test-token'),
    ).rejects.toMatchObject({ status: 429 });
  });
});