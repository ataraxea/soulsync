import Link from 'next/link';
import { AudioLines } from 'lucide-react';

export function Logo() {
  return (
    <Link href="/" className="inline-flex items-center gap-3">
      <span className="grid size-10 place-items-center rounded-xl bg-lime text-background">
        <AudioLines size={25} strokeWidth={2.6} />
      </span>

      <span className="font-display text-2xl font-bold tracking-[-.07em]">
        SoulSync<span className="text-lime">.</span>
      </span>
    </Link>
  );
}