"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type MotionRevealProps = {
  children: ReactNode;
  className?: string;
  /** Seconds to wait before the reveal starts. */
  delay?: number;
  /** Pixels the content rises from. Opacity is deliberately left alone so the
   * content stays visible when JavaScript is blocked or still hydrating. */
  distance?: number;
};

/**
 * A restrained entrance animation for a section of content.
 *
 * Only the transform is animated: text is never rendered at `opacity: 0`, so a
 * failed hydration or a reduced-motion preference still shows the page.
 */
export function MotionReveal({ children, className, delay = 0, distance = 14 }: MotionRevealProps) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={cn(className)}
      initial={{ y: distance }}
      animate={{ y: 0 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
