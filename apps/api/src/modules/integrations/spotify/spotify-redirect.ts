type OAuthResult =
  | { ticket: string }
  | { error: 'access_denied' | 'connection_failed' };

export function createSpotifyRedirect(
  frontendUrl: string,
  result: OAuthResult,
) {
  const url = new URL('/spotify/callback', frontendUrl);

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Invalid frontend URL');
  }

  const params = new URLSearchParams();

  if ('ticket' in result) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(result.ticket)) {
      throw new Error('Invalid Spotify connection ticket');
    }

    params.set('ticket', result.ticket);
  } else {
    params.set('error', result.error);
  }

  url.hash = params.toString();

  return {
    url: url.toString(),
    statusCode: 303,
  };
}