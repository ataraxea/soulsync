import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SpotifySearchDto } from './spotify.dto.js';

describe('SpotifySearchDto', () => {
  it.each(['track', 'artist', 'album'])(
    'accepts %s search',
    async type => {
      const dto = plainToInstance(SpotifySearchDto, {
        q: 'Radiohead',
        type,
        limit: '10',
        offset: '0',
      });

      expect(await validate(dto)).toHaveLength(0);
    },
  );

  it('rejects unsupported search types', async () => {
    const dto = plainToInstance(SpotifySearchDto, {
      q: 'Radiohead',
      type: 'unknown',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('rejects search limits above 10', async () => {
    const dto = plainToInstance(SpotifySearchDto, {
      q: 'Radiohead',
      type: 'track',
      limit: '11',
    });

    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('converts pagination values into numbers', async () => {
    const dto = plainToInstance(SpotifySearchDto, {
      q: 'Radiohead',
      limit: '5',
      offset: '10',
    });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.limit).toBe(5);
    expect(dto.offset).toBe(10);
  });
});