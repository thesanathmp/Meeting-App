"use client";

import { useDragControls } from "framer-motion";

/**
 * Reusable drag configuration for Framer Motion.
 * We could expand this with persistence or bounds logic if needed.
 */
export function useDraggable() {
  const controls = useDragControls();

  return {
    controls,
    dragProps: {
      drag: true,
      dragMomentum: false,
      dragElastic: 0.1,
      whileDrag: { cursor: 'grabbing', scale: 1.05, zIndex: 100 },
    } as const
  };
}
