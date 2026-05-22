"use client";

import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Hook to manage intersection observer for strip tiles.
 * Triggers callback with the list of UIDs currently in view.
 */
export function useStripVirtualization(
  onVisibilityChange?: (visibleUids: (string | number)[]) => void
) {
  const [visibleUids, setVisibleUids] = useState<Set<string | number>>(new Set());
  const observerRef = useRef<IntersectionObserver | null>(null);
  const elementsRef = useRef<Map<string | number, HTMLElement>>(new Map());

  const registerElement = useCallback((uid: string | number, el: HTMLElement | null) => {
    if (el) {
      elementsRef.current.set(uid, el);
      observerRef.current?.observe(el);
    } else {
      const existing = elementsRef.current.get(uid);
      if (existing) {
        observerRef.current?.unobserve(existing);
      }
      elementsRef.current.delete(uid);
    }
  }, []);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        setVisibleUids((prev) => {
          const next = new Set(prev);
          entries.forEach((entry) => {
            const uid = entry.target.getAttribute('data-uid');
            if (!uid) return;
            
            // Convert to number if it looks like one (Agora UIDs are often numeric)
            const normalizedUid = isNaN(Number(uid)) ? uid : Number(uid);

            if (entry.isIntersecting) {
              next.add(normalizedUid);
            } else {
              next.delete(normalizedUid);
            }
          });
          
          if (onVisibilityChange) {
            onVisibilityChange(Array.from(next));
          }
          return next;
        });
      },
      {
        threshold: 0.1,
        rootMargin: '100px'
      }
    );

    return () => {
      observerRef.current?.disconnect();
    };
  }, [onVisibilityChange]);

  const isVisible = (uid: string | number) => visibleUids.has(uid);

  return { registerElement, isVisible, visibleUids: Array.from(visibleUids) };
}
