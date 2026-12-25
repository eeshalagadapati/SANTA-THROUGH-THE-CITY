import { useEffect, useRef } from 'react';
import { resetTouchInput, touchInputRef } from '../state/inputState';
import { useGameStore } from '../store/gameStore';

const MAX_RADIUS = 44;
const DEADZONE = 0.14;

/**
 * Multi-touch virtual joystick (bottom-left) + Honk / Light / contextual action
 * buttons (bottom-right). Uses pointer events with pointer capture so steering
 * and tapping buttons work simultaneously, and releases cleanly on cancel/blur.
 */
export function TouchControls() {
  const flightState = useGameStore((s) => s.flightState);
  const deliveryState = useGameStore((s) => s.deliveryState);
  const roomPrompt = useGameStore((s) => s.roomPrompt);
  const birdWarning = useGameStore((s) => s.birdWarning);
  const honkCooldownActive = useGameStore((s) => s.honkCooldownActive);
  const headlightOn = useGameStore((s) => s.headlightOn);
  const snowState = useGameStore((s) => s.snowState);
  const isPaused = useGameStore((s) => s.isPaused);
  const phase = useGameStore((s) => s.phase);

  const triggerHonk = useGameStore((s) => s.triggerHonk);
  const toggleHeadlight = useGameStore((s) => s.toggleHeadlight);
  const beginEnterChimney = useGameStore((s) => s.beginEnterChimney);
  const placeGiftUnderTree = useGameStore((s) => s.placeGiftUnderTree);
  const beginExitChimney = useGameStore((s) => s.beginExitChimney);

  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const centerRef = useRef({ x: 0, y: 0 });

  const releaseJoystick = () => {
    pointerIdRef.current = null;
    resetTouchInput();
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    }
  };

  useEffect(() => {
    const handleBlur = () => releaseJoystick();
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
      releaseJoystick();
    };
  }, []);

  useEffect(() => {
    if (isPaused || phase !== 'playing') {
      releaseJoystick();
    }
  }, [isPaused, phase]);

  const updateKnob = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_RADIUS);
    const angle = dist > 0.0001 ? Math.atan2(dy, dx) : 0;

    const knobX = Math.cos(angle) * clamped;
    const knobY = Math.sin(angle) * clamped;

    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${knobX}px, ${knobY}px, 0px)`;
    }

    const norm = clamped / MAX_RADIUS;
    if (norm < DEADZONE) {
      touchInputRef.x = 0;
      touchInputRef.y = 0;
    } else {
      const scaled = (norm - DEADZONE) / (1 - DEADZONE);
      touchInputRef.x = Math.cos(angle) * scaled;
      // Screen Y goes down, game Y goes up (positive = climb / take off / walk forward)
      touchInputRef.y = -Math.sin(angle) * scaled;
    }
    touchInputRef.active = true;
  };

  const handleJoystickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.preventDefault();
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerIdRef.current = e.pointerId;
    centerRef.current = {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on unsupported browsers
    }
    updateKnob(e.clientX, e.clientY);
  };

  const handleJoystickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointerIdRef.current) return;
    e.preventDefault();
    updateKnob(e.clientX, e.clientY);
  };

  const handleJoystickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointerIdRef.current) return;
    e.preventDefault();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    releaseJoystick();
  };

  const isIndoor = deliveryState === 'insideRoom';
  const isChimneyAnim =
    deliveryState === 'enteringChimney' || deliveryState === 'exitingChimney';

  // Single contextual action button matching the current delivery moment
  let contextualAction: { label: string; onAction: () => void; accent?: boolean } | null = null;
  if (deliveryState === 'readyToEnter') {
    contextualAction = { label: 'Enter', onAction: beginEnterChimney, accent: true };
  } else if (isIndoor && roomPrompt === 'placeGift') {
    contextualAction = { label: 'Place gift', onAction: placeGiftUnderTree, accent: true };
  } else if (isIndoor && roomPrompt === 'exitChimney') {
    contextualAction = { label: 'Go up', onAction: beginExitChimney, accent: true };
  } else if (deliveryState === 'readyToTakeOff' || deliveryState === 'noGift') {
    contextualAction = {
      label: 'Take off',
      onAction: () => window.dispatchEvent(new Event('santa-takeoff-request')),
      accent: true,
    };
  }

  return (
    <div className="touch-controls-layer" aria-label="Touch controls">
      {/* Bottom-left virtual joystick */}
      {!isChimneyAnim && (
        <div
          ref={baseRef}
          className="touch-joystick-base"
          role="slider"
          aria-label={isIndoor ? 'Walk joystick' : 'Flight joystick'}
          aria-valuetext="Directional joystick"
          onPointerDown={handleJoystickDown}
          onPointerMove={handleJoystickMove}
          onPointerUp={handleJoystickUp}
          onPointerCancel={handleJoystickUp}
          onLostPointerCapture={releaseJoystick}
        >
          <span className="joy-arrow joy-up" aria-hidden="true">▲</span>
          <span className="joy-arrow joy-down" aria-hidden="true">▼</span>
          <span className="joy-arrow joy-left" aria-hidden="true">◀</span>
          <span className="joy-arrow joy-right" aria-hidden="true">▶</span>
          <div ref={knobRef} className="touch-joystick-knob" />
        </div>
      )}

      {/* Bottom-right action buttons (multi-touch ready via pointer events) */}
      {!isChimneyAnim && (
        <div className="touch-action-cluster">
          {contextualAction && (
            <button
              type="button"
              className="touch-btn touch-btn-context"
              onPointerDown={(e) => {
                e.preventDefault();
                contextualAction!.onAction();
              }}
            >
              {contextualAction.label}
            </button>
          )}

          {!isIndoor && (
            <div className="touch-secondary-row">
              <button
                type="button"
                className={`touch-btn touch-btn-light ${headlightOn ? 'touch-btn-active' : ''} ${
                  (snowState === 'warning' || snowState === 'active') && !headlightOn
                    ? 'honk-btn-alert'
                    : ''
                }`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  toggleHeadlight();
                }}
              >
                {headlightOn ? 'Light ON' : 'Light'}
              </button>

              {flightState === 'flying' && (
                <button
                  type="button"
                  className={`touch-btn touch-btn-honk ${birdWarning ? 'honk-btn-alert' : ''}`}
                  disabled={honkCooldownActive}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    if (!honkCooldownActive) triggerHonk();
                  }}
                >
                  {honkCooldownActive ? 'Bell...' : 'Honk'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
