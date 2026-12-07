import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'node:crypto';

@Injectable()
export class TokenCipherService {
  constructor(private readonly config: ConfigService) {}

  private getKey(): Buffer {
    const key = Buffer.from(
      this.config.getOrThrow<string>('MUSIC_TOKEN_ENCRYPTION_KEY'),
      'base64',
    );

    if (key.length !== 32) {
      throw new Error('Invalid music token encryption key');
    }

    return key;
  }

  encrypt(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.getKey(), iv);

    const encrypted = Buffer.concat([
      cipher.update(value, 'utf8'),
      cipher.final(),
    ]);

    return [
      'v1',
      iv.toString('base64url'),
      cipher.getAuthTag().toString('base64url'),
      encrypted.toString('base64url'),
    ].join('.');
  }

  decrypt(value: string): string {
    const parts = value.split('.');

    if (parts.length !== 4) {
      throw new Error('Invalid encrypted token');
    }

    const [version, iv, tag, encrypted] = parts;

    if (version !== 'v1' || !iv || !tag || encrypted === undefined) {
      throw new Error('Invalid encrypted token');
    }

    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.getKey(),
      Buffer.from(iv, 'base64url'),
    );

    decipher.setAuthTag(Buffer.from(tag, 'base64url'));

    return Buffer.concat([
      decipher.update(Buffer.from(encrypted, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  }
}