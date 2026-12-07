import { describe, expect, it } from 'vitest';
import { createSpotifyRedirect } from './spotify-redirect.js';

describe('Spotify OAuth redirect', () => {
  const frontend = 'http://localhost:3000';
  const ticket = 'a'.repeat(43);

  it('redirects to the frontend callback', () => {
    const result = createSpotifyRedirect(frontend, { ticket });

    expect(result.statusCode).toBe(303);
    expect(new URL(result.url).pathname)
      .toBe('/spotify/callback');
  });

  it('passes the ticket through the URL fragment', () => {
    const result = createSpotifyRedirect(frontend, { ticket });
    const url = new URL(result.url);

    expect(url.search).toBe('');
    expect(url.hash).toBe(`#ticket=${ticket}`);
  });

  it('preserves the configured frontend origin', () => {
    const result = createSpotifyRedirect(
      'https://soulsync.example.com',
      { ticket },
    );

    expect(new URL(result.url).origin)
      .toBe('https://soulsync.example.com');
  });

  it('supports cancelled authorization', () => {
    const result = createSpotifyRedirect(frontend, {
      error: 'access_denied',
    });

    expect(new URL(result.url).hash)
      .toBe('#error=access_denied');
  });

  it('rejects invalid tickets', () => {
    expect(() =>
      createSpotifyRedirect(frontend, {
        ticket: 'invalid',
      }),
    ).toThrow();
  });

  it('rejects invalid frontend protocols', () => {
    expect(() =>
      createSpotifyRedirect('ftp://example.com', { ticket }),
    ).toThrow();
  });

  it('supports connection failures', () => {
    const result = createSpotifyRedirect(frontend, {
      error: 'connection_failed',
    });

    expect(new URL(result.url).hash)
      .toBe('#error=connection_failed');
  });
});