"use client";

import { useState, useEffect } from 'react';

export type PresentationMode = 'side-strip' | 'floating' | 'fullscreen';

export function useShareLayout() {
  const [mode, setMode] = useState<PresentationMode>('side-strip');

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('shareLayoutMode') as PresentationMode;
    if (saved && ['side-strip', 'floating', 'fullscreen'].includes(saved)) {
      setMode(saved);
    }
  }, []);

  const updateMode = (newMode: PresentationMode) => {
    setMode(newMode);
    localStorage.setItem('shareLayoutMode', newMode);
  };

  const cycleMode = () => {
    const modes: PresentationMode[] = ['side-strip', 'floating', 'fullscreen'];
    const next = modes[(modes.indexOf(mode) + 1) % modes.length];
    updateMode(next);
  };

  return { mode, setMode: updateMode, cycleMode };
}
