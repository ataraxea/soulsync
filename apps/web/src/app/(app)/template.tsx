'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export default function AppTemplate({
  children,
}: {
  children: ReactNode;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className="min-w-0"
      initial={reduced ? false : {
        opacity: 0,
        y: 7,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: reduced ? 0 : .22,
        ease: 'easeOut',
      }}
    >
      {children}
    </motion.div>
  );
}