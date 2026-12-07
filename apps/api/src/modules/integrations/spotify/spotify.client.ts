import {
  BadGatewayException,
  ForbiddenException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface SpotifyTokens {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
}

export class SpotifyReconnectRequired extends UnauthorizedException {
  constructor() {
    super('Spotify connection expired. Reconnect your account.');
  }
}

@Injectable()
export class SpotifyClient {
  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    return Boolean(
      this.config.get('SPOTIFY_CLIENT_ID') &&
      this.config.get('SPOTIFY_CLIENT_SECRET') &&
      this.config.get('SPOTIFY_REDIRECT_URI') &&
      this.config.get('MUSIC_TOKEN_ENCRYPTION_KEY'),
    );
  }

  private assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException(
        'Spotify integration is not configured',
      );
    }
  }

  authorizationUrl(state: string): string {
    this.assertConfigured();

    const url = new URL('https://accounts.spotify.com/authorize');

    url.search = new URLSearchParams({
      client_id: this.config.getOrThrow<string>('SPOTIFY_CLIENT_ID'),
      response_type: 'code',
      redirect_uri: this.config.getOrThrow<string>('SPOTIFY_REDIRECT_URI'),
      scope: 'user-read-private user-top-read',
      state,
    }).toString();

    return url.toString();
  }

  private async requestTokens(
    params: Record<string, string>,
  ): Promise<SpotifyTokens> {
    this.assertConfigured();

    const id = this.config.getOrThrow<string>('SPOTIFY_CLIENT_ID');
    const secret = this.config.getOrThrow<string>('SPOTIFY_CLIENT_SECRET');

    const credentials = Buffer.from(`${id}:${secret}`).toString('base64');

    const response = await fetch(
      'https://accounts.spotify.com/api/token',
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams(params),
        signal: AbortSignal.timeout(10000),
      },
    ).catch(() => {
      throw new BadGatewayException('Spotify is unavailable');
    });

    if (response.status === 429) {
      throw new HttpException('Spotify rate limit reached', 429);
    }

    if (!response.ok) {
      const error = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (
        params.grant_type === 'refresh_token' &&
        error.error === 'invalid_grant'
      ) {
        throw new SpotifyReconnectRequired();
      }

      throw new BadGatewayException('Spotify token exchange failed');
    }

    const tokens = (await response.json()) as SpotifyTokens;

    if (
      typeof tokens.access_token !== 'string' ||
      !tokens.access_token ||
      typeof tokens.expires_in !== 'number' ||
      !Number.isFinite(tokens.expires_in) ||
      tokens.expires_in <= 0 ||
      tokens.token_type?.toLowerCase() !== 'bearer' ||
      (
        tokens.refresh_token !== undefined &&
        typeof tokens.refresh_token !== 'string'
      )
    ) {
      throw new BadGatewayException('Invalid Spotify token response');
    }

    return tokens;
  }

  exchangeCode(code: string): Promise<SpotifyTokens> {
    return this.requestTokens({
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.config.getOrThrow<string>('SPOTIFY_REDIRECT_URI'),
    });
  }

  refreshToken(token: string): Promise<SpotifyTokens> {
    return this.requestTokens({
      grant_type: 'refresh_token',
      refresh_token: token,
    });
  }

  async get<T>(
    path: string,
    token: string,
    params: Record<string, string> = {},
  ): Promise<T> {
    this.assertConfigured();

    const url = new URL(`https://api.spotify.com/v1/${path}`);
    url.search = new URLSearchParams(params).toString();

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(10000),
    }).catch(() => {
      throw new BadGatewayException('Spotify is unavailable');
    });

    if (response.status === 401) {
      throw new UnauthorizedException('Spotify authorization is invalid');
    }

    if (response.status === 403) {
      throw new ForbiddenException('Spotify access denied');
    }

    if (response.status === 429) {
      throw new HttpException('Spotify quota or rate limit reached', 429);
    }

    if (!response.ok) {
      throw new BadGatewayException('Spotify API request failed');
    }

    return (await response.json()) as T;
  }

  async getAccount(token: string) {
    const account = await this.get<{
      account_id: string;
      display_name?: string;
    }>('me', token);

    if (typeof account.account_id !== 'string' || !account.account_id) {
      throw new BadGatewayException('Spotify account identifier is missing');
    }

    return account;
  }
}