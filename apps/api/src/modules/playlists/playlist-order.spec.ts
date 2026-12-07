import { describe, expect, it } from 'vitest';
import { isValidTrackOrder } from './playlist-order.js';

describe('Playlist track order', () => {
  it('accepts a valid reordered track list', () => {
    expect(
      isValidTrackOrder(['a', 'b', 'c'], ['c', 'a', 'b']),
    ).toBe(true);
  });

  it('accepts the existing order', () => {
    expect(
      isValidTrackOrder(['a', 'b'], ['a', 'b']),
    ).toBe(true);
  });

  it('accepts an empty playlist', () => {
    expect(isValidTrackOrder([], [])).toBe(true);
  });

  it('rejects missing tracks', () => {
    expect(
      isValidTrackOrder(['a', 'b'], ['a']),
    ).toBe(false);
  });

  it('rejects unexpected tracks', () => {
    expect(
      isValidTrackOrder(['a', 'b'], ['a', 'c']),
    ).toBe(false);
  });

  it('rejects duplicated tracks', () => {
    expect(
      isValidTrackOrder(['a', 'b'], ['a', 'a']),
    ).toBe(false);
  });

  it('rejects additional tracks', () => {
    expect(
      isValidTrackOrder(['a'], ['a', 'b']),
    ).toBe(false);
  });
});