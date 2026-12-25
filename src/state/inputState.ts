import { useEffect, useState } from 'react';

export type InputMode = 'touch' | 'keyboard';

/**
 * Shared mutable virtual joystick input vector read inside useFrame
 * with zero React re-renders.
 *   x: -1 (left) .. +1 (right)
 *   y: -1 (down / land / walk toward camera) .. +1 (up / climb / take off / walk away)
 */
export const touchInputRef = {
  x: 0,
  y: 0,
  active: false,
};

export function resetTouchInput(): void {
  touchInputRef.x = 0;
  touchInputRef.y = 0;
  touchInputRef.active = false;
}

/**
 * Detects touch-primary devices using pointer capability (never screen width).
 */
export function isCoarsePointerDevice(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(pointer: coarse)').matches;
}

/**
 * Tracks whether the user last interacted via touch or keyboard, seeded from
 * matchMedia("(pointer: coarse)"). Switches dynamically on touchscreen laptops
 * or tablets with an attached keyboard.
 */
export function useInputMode(): InputMode {
  const [mode, setMode] = useState<InputMode>(() =>
    isCoarsePointerDevice() ? 'touch' : 'keyboard'
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setMode('touch');
      } else if (e.pointerType === 'mouse') {
        // Mouse pointer indicates desktop precision pointing (don't fight pen/touch)
        if (!isCoarsePointerDevice()) {
          setMode('keyboard');
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore standalone modifier keys so OS shortcuts don't flicker UI mode
      if (
        e.key === 'Shift' ||
        e.key === 'Control' ||
        e.key === 'Alt' ||
        e.key === 'Meta'
      ) {
        return;
      }
      setMode('keyboard');
    };

    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setMode(e.matches ? 'touch' : 'keyboard');
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('keydown', handleKeyDown, { passive: true });
    if (mql && typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleMediaChange);
    }

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      if (mql && typeof mql.removeEventListener === 'function') {
        mql.removeEventListener('change', handleMediaChange);
      }
    };
  }, []);

  return mode;
}
