export const ACCESS_TOKEN_TTL = 15 * 60;

export const REFRESH_TOKEN_TTL_MS =
  7 * 24 * 60 * 60 * 1000;

export const REFRESH_COOKIE_NAME = 'soulsync_refresh';

export const REFRESH_COOKIE_PATH = '/api/v1/auth';

export const JWT_ISSUER = 'soulsync-api';

export const JWT_AUDIENCE = 'soulsync-client';

export const PASSWORD_HASH_OPTIONS = {
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};