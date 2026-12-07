import { describe, expect, it } from 'vitest';
import {
  canEditTracks,
  canManagePlaylist,
  resolvePlaylistRole,
} from './playlist-access.js';
import type {
  PlaylistAccessInput,
} from './playlist-access.js';

const defaults: PlaylistAccessInput = {
  isOwner: false,
  isMember: false,
  isFriend: false,
  isBlocked: false,
  visibility: 'PRIVATE',
};

describe('Playlist access control', () => {
  it('grants full access to the owner', () => {
    expect(
      resolvePlaylistRole({
        ...defaults,
        isOwner: true,
      }),
    ).toBe('OWNER');
  });

  it('rejects strangers from private playlists', () => {
    expect(resolvePlaylistRole(defaults)).toBe('NONE');
  });

  it('allows invited friends to edit private playlists', () => {
    expect(
      resolvePlaylistRole({
        ...defaults,
        isMember: true,
        isFriend: true,
      }),
    ).toBe('MEMBER');
  });

  it('rejects uninvited friends from private playlists', () => {
    expect(
      resolvePlaylistRole({
        ...defaults,
        isFriend: true,
      }),
    ).toBe('NONE');
  });

  it('allows friends to view friends-only playlists', () => {
    expect(
      resolvePlaylistRole({
        ...defaults,
        isFriend: true,
        visibility: 'FRIENDS',
      }),
    ).toBe('VIEWER');
  });

  it('rejects strangers from friends-only playlists', () => {
    expect(
      resolvePlaylistRole({
        ...defaults,
        visibility: 'FRIENDS',
      }),
    ).toBe('NONE');
  });

  it('allows public playlist viewers', () => {
    expect(
      resolvePlaylistRole({
        ...defaults,
        visibility: 'PUBLIC',
      }),
    ).toBe('VIEWER');
  });

  it('denies access to blocked public viewers', () => {
    expect(
      resolvePlaylistRole({
        ...defaults,
        isBlocked: true,
        visibility: 'PUBLIC',
      }),
    ).toBe('NONE');
  });

  it('denies access to blocked collaborators', () => {
    expect(
      resolvePlaylistRole({
        ...defaults,
        isMember: true,
        isFriend: true,
        isBlocked: true,
      }),
    ).toBe('NONE');
  });

  it('revokes edit access when friendship ends', () => {
    expect(
      resolvePlaylistRole({
        ...defaults,
        isMember: true,
        isFriend: false,
        visibility: 'PUBLIC',
      }),
    ).toBe('VIEWER');
  });

  it('allows owners and members to edit tracks', () => {
    expect(canEditTracks('OWNER')).toBe(true);
    expect(canEditTracks('MEMBER')).toBe(true);
  });

  it('prevents viewers and strangers from editing', () => {
    expect(canEditTracks('VIEWER')).toBe(false);
    expect(canEditTracks('NONE')).toBe(false);
  });

  it('only allows owners to manage playlists', () => {
    expect(canManagePlaylist('OWNER')).toBe(true);
    expect(canManagePlaylist('MEMBER')).toBe(false);
    expect(canManagePlaylist('VIEWER')).toBe(false);
    expect(canManagePlaylist('NONE')).toBe(false);
  });
});