'use client';

/* eslint-disable @next/next/no-img-element */

import { useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL
  ?? 'http://localhost:4000/api/v1';

const colors = [
  '#7c5cff',
  '#ff4fd8',
  '#19f0c1',
  '#a8ff35',
  '#ff8a3d',
];

export function PlaylistCover({
  name,
  src,
  className = '',
}: {
  name: string;
  src?: string | null;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const url = src?.startsWith('/uploads/covers/')
    ? new URL(src, API_URL).toString()
    : src?.startsWith('https://') || src?.startsWith('blob:')
      ? src
      : null;

  const seed = Array.from(name).reduce(
    (sum, character) => sum + character.charCodeAt(0),
    0,
  );

  const color = colors[seed % colors.length];

  return (
    <div
      className={`relative aspect-square shrink-0 overflow-hidden rounded-2xl ${className}`}
      style={{ backgroundColor: '#171222' }}
    >
      {url && url !== failedUrl ? (
        <img
          src={url}
          alt={`${name} cover`}
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailedUrl(url)}
        />
      ) : (
        <svg
          viewBox="0 0 240 240"
          className="h-full w-full"
          aria-hidden="true"
        >
          <rect width="240" height="240" fill="#171222" />

          {Array.from({ length: 19 }, (_, i) => (
            <ellipse
              key={i}
              cx="120"
              cy="120"
              rx={20 + i * 5}
              ry={10 + i * 2.8}
              transform={`rotate(${i * 13 + seed % 90} 120 120)`}
              fill="none"
              stroke={i % 3 === 0 ? '#a8ff35' : color}
              strokeWidth="1.5"
              opacity={.45 + i * .025}
            />
          ))}

          <circle cx="120" cy="120" r="14" fill={color} />
          <circle cx="120" cy="120" r="5" fill="#171222" />

          <text x="14" y="21" fontSize="8" fill="#ffffff"
            letterSpacing="2">
            SOULSYNC MIXTAPE
          </text>
        </svg>
      )}
    </div>
  );
}