import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { retryUniqueConflict } from './retry-unique-conflict.js';

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError(
    'Test database error',
    {
      code,
      clientVersion: '7.10.1',
    },
  );
}

describe('retryUniqueConflict', () => {
  it('returns a successful operation immediately', async () => {
    const operation = vi.fn().mockResolvedValue('artist-id');

    expect(await retryUniqueConflict(operation))
      .toBe('artist-id');

    expect(operation).toHaveBeenCalledTimes(1);
  });

  it('retries a unique constraint conflict once', async () => {
    const operation = vi.fn()
      .mockRejectedValueOnce(prismaError('P2002'))
      .mockResolvedValueOnce('existing-artist');

    expect(await retryUniqueConflict(operation))
      .toBe('existing-artist');

    expect(operation).toHaveBeenCalledTimes(2);
  });

  it('does not retry unrelated database errors', async () => {
    const error = prismaError('P2025');
    const operation = vi.fn().mockRejectedValue(error);

    await expect(retryUniqueConflict(operation))
      .rejects.toBe(error);

    expect(operation).toHaveBeenCalledTimes(1);
  });

  it('does not retry indefinitely', async () => {
    const operation = vi.fn()
      .mockRejectedValue(prismaError('P2002'));

    await expect(retryUniqueConflict(operation))
      .rejects.toMatchObject({ code: 'P2002' });

    expect(operation).toHaveBeenCalledTimes(2);
  });

  it('preserves unexpected errors', async () => {
    const error = new Error('Unexpected error');
    const operation = vi.fn().mockRejectedValue(error);

    await expect(retryUniqueConflict(operation))
      .rejects.toBe(error);

    expect(operation).toHaveBeenCalledTimes(1);
  });
});