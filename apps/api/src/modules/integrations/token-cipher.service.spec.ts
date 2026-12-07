import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { TokenCipherService } from './token-cipher.service.js';

describe('TokenCipherService', () => {
  const config = new ConfigService({
    MUSIC_TOKEN_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  });

  const service = new TokenCipherService(config);
  const token = 'example-spotify-token';

  it('encrypts tokens without exposing plaintext', () => {
    const encrypted = service.encrypt(token);

    expect(encrypted).toMatch(/^v1\./);
    expect(encrypted).not.toContain(token);
  });

  it('decrypts encrypted tokens', () => {
    expect(
      service.decrypt(service.encrypt(token)),
    ).toBe(token);
  });

  it('uses a unique IV for every encryption', () => {
    expect(service.encrypt(token)).not.toBe(service.encrypt(token));
  });

  it('rejects tampered encrypted tokens', () => {
    const parts = service.encrypt(token).split('.');
    parts[2] = Buffer.alloc(16).toString('base64url');

    expect(() => service.decrypt(parts.join('.'))).toThrow();
  });

  it('rejects invalid ciphertext formats', () => {
    expect(() => service.decrypt('invalid')).toThrow();
  });

  it('rejects invalid encryption keys', () => {
    const invalid = new TokenCipherService(
      new ConfigService({
        MUSIC_TOKEN_ENCRYPTION_KEY: 'invalid',
      }),
    );

    expect(() => invalid.encrypt(token)).toThrow();
  });
});