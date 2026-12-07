export type PlaylistRole =
  | 'OWNER'
  | 'MEMBER'
  | 'VIEWER'
  | 'NONE';

export interface PlaylistAccessInput {
  isOwner: boolean;
  isMember: boolean;
  isFriend: boolean;
  isBlocked: boolean;
  visibility: 'PRIVATE' | 'FRIENDS' | 'PUBLIC';
}

export function resolvePlaylistRole(
  input: PlaylistAccessInput,
): PlaylistRole {
  if (input.isOwner) return 'OWNER';
  if (input.isBlocked) return 'NONE';

  if (input.isMember && input.isFriend) {
    return 'MEMBER';
  }

  if (input.visibility === 'PUBLIC') {
    return 'VIEWER';
  }

  if (
    input.visibility === 'FRIENDS' &&
    input.isFriend
  ) {
    return 'VIEWER';
  }

  return 'NONE';
}

export function canEditTracks(role: PlaylistRole): boolean {
  return role === 'OWNER' || role === 'MEMBER';
}

export function canManagePlaylist(
  role: PlaylistRole,
): boolean {
  return role === 'OWNER';
}