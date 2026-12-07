'use client';

/* eslint-disable @next/next/no-img-element */

import { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface ArtworkProps {
  src?: string | null;
  name: string;
  className?: string;
}

export function Artwork({
  src,
  name,
  className = '',
}: ArtworkProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const valid = src?.startsWith('https://') && failedUrl !== src;

  return (
    <div className={`relative grid aspect-square shrink-0 place-items-center overflow-hidden bg-violet/15 ${className}`}>
      {valid ? (
        <img
          src={src ?? undefined}
          alt={`${name} artwork`}
          loading="lazy"
          className="h-full w-full object-contain"
          onError={() => setFailedUrl(src ?? null)}
        />
      ) : (
        <Disc3
          size={36}
          strokeWidth={1.4}
          className="text-violet"
        />
      )}
    </div>
  );
}