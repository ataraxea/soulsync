'use client';

/* eslint-disable @next/next/no-img-element */

import { useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL
  ?? 'http://localhost:4000/api/v1';

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: number;
  color?: string;
}

export function resolveAvatarUrl(src?: string | null) {
  if (!src) return null;

  if (src.startsWith('/uploads/avatars/')) {
    return new URL(src, API_URL).toString();
  }

  if (src.startsWith('https://') || src.startsWith('blob:')) {
    return src;
  }

  return null;
}

export function Avatar({
  name,
  src,
  size = 48,
  color = '#7c5cff',
}: AvatarProps) {
  const url = resolveAvatarUrl(src);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  return (
    <div
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-full font-display font-bold text-white"
      style={{
        width: size,
        height: size,
        background: color,
        fontSize: size * .38,
      }}
    >
      {url && failedUrl !== url ? (
        <img
          src={url}
          alt={`${name}'s avatar`}
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailedUrl(url)}
        />
      ) : (
        name.trim().slice(0, 1).toUpperCase() || '?'
      )}
    </div>
  );
}