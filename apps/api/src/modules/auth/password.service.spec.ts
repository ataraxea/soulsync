import { describe, expect, it } from 'vitest';
import { PasswordService } from './password.service.js';

describe('PasswordService', () => {
  const service = new PasswordService();
  const password = 'SoulSyncTestPassword2026!';

  it('hashes passwords using Argon2id', async () => {
    const result = await service.hash(password);

    expect(result).toMatch(/^\$argon2id\$/);
    expect(result).not.toContain(password);
  });

  it('verifies a valid password', async () => {
    const result = await service.hash(password);

    await expect(
      service.verify(result, password),
    ).resolves.toBe(true);
  });

  it('rejects an incorrect password', async () => {
    const result = await service.hash(password);

    await expect(
      service.verify(result, 'IncorrectPassword!'),
    ).resolves.toBe(false);
  });

  it('generates different salts for identical passwords', async () => {
    const first = await service.hash(password);
    const second = await service.hash(password);

    expect(first).not.toBe(second);
  });
});