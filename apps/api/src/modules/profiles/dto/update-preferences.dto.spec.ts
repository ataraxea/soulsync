import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UpdatePreferencesDto } from './update-preferences.dto.js';

describe('UpdatePreferencesDto', () => {
  const id = '8a7c2c68-2192-4a3f-a812-67751d053394';

  async function check(value: unknown) {
    const dto = plainToInstance(UpdatePreferencesDto, value);
    return validate(dto);
  }

  it('accepts valid preferences', async () => {
    const errors = await check({
      items: [{ id, weight: 0.85 }],
    });

    expect(errors).toHaveLength(0);
  });

  it('accepts an empty preference list', async () => {
    const errors = await check({ items: [] });

    expect(errors).toHaveLength(0);
  });

  it('rejects weights above one', async () => {
    const errors = await check({
      items: [{ id, weight: 1.5 }],
    });

    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects negative weights', async () => {
    const errors = await check({
      items: [{ id, weight: -0.5 }],
    });

    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects invalid UUIDs', async () => {
    const errors = await check({
      items: [{ id: 'invalid', weight: 0.5 }],
    });

    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects duplicate items', async () => {
    const errors = await check({
      items: [
        { id, weight: 0.5 },
        { id, weight: 0.9 },
      ],
    });

    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects lists containing more than 100 items', async () => {
    const errors = await check({
      items: Array.from({ length: 101 }, () => ({
        id,
        weight: 0.5,
      })),
    });

    expect(errors.length).toBeGreaterThan(0);
  });
});