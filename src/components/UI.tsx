import { useEffect, useRef } from 'react';
import { LEVEL_CONFIG } from '../config/levelConfig';
import { flightRef } from '../state/flightRef';
import { useGameStore } from '../store/gameStore';
import { GiftInventory } from './GiftInventory';

function ProgressHUD() {
  const barRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);

  const flightState = useGameStore((s) => s.flightState);
  const deliveryState = useGameStore((s) => s.deliveryState);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const toggleCameraMode = useGameStore((s) => s.toggleCameraMode);
  const targetHouseIndex = useGameStore((s) => s.targetHouseIndex);
  const approachHouseNumber = useGameStore((s) => s.approachHouseNumber);
  const landedHouseNumber = useGameStore((s) => s.landedHouseNumber);
  const giftsLeft = useGameStore((s) => s.gifts.length);
  const giftPlacedInRoom = useGameStore((s) => s.giftPlacedInRoom);
  const roomPrompt = useGameStore((s) => s.roomPrompt);
  const isScreenFaded = useGameStore((s) => s.isScreenFaded);
  const missedNotice = useGameStore((s) => s.missedNotice);
  const clearMissedNotice = useGameStore((s) => s.clearMissedNotice);

  const nextHouse = LEVEL_CONFIG.houses[targetHouseIndex];
  const isChimneyOrIndoor =
    deliveryState === 'enteringChimney' ||
    deliveryState === 'insideRoom' ||
    deliveryState === 'exitingChimney';

  // Drive progress bar directly via DOM refs in rAF — zero React state updates per frame
  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      const p = flightRef.progress;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${p})`;
      }
      if (percentRef.current) {
        percentRef.current.textContent = `${Math.round(p * 100)}%`;
      }
      rafId = window.requestAnimationFrame(updateProgress);
    };

    rafId = window.requestAnimationFrame(updateProgress);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Auto-dismiss brief "Missed House #N" notification
  useEffect(() => {
    if (!missedNotice) return;
    const timer = window.setTimeout(() => {
      clearMissedNotice(missedNotice.id);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [missedNotice, clearMissedNotice]);

  return (
    <>
      <div className="hud-top" aria-label="Flight progress">
        <div className="progress-header">
          <span>Route Progress</span>
          <span className="hud-gifts-left">Gifts left: {giftsLeft}</span>
          <span ref={percentRef} className="progress-percent">
            0%
          </span>
        </div>
        <div className="progress-track">
          <div ref={barRef} className="progress-fill" />
        </div>
        {deliveryState === 'insideRoom' && landedHouseNumber !== null ? (
          <div className="hud-next-house">
            Inside House #{landedHouseNumber}
            {giftPlacedInRoom ? ' · Gift delivered! Return to fireplace' : ' · Deliver gift to the tree'}
          </div>
        ) : (
          flightState !== 'landed' &&
          nextHouse && (
            <div className="hud-next-house">
              Next: House #{nextHouse.houseNumber} – {nextHouse.residentName}
            </div>
          )
        )}
      </div>

      {!isChimneyOrIndoor && (
        <button
          type="button"
          className="camera-toggle-btn"
          onClick={toggleCameraMode}
          aria-label="Toggle camera view"
        >
          <span>{cameraMode === 'firstPerson' ? '3rd Person' : '1st Person'}</span>
          <span className="keycap keycap-inline">C</span>
        </button>
      )}

      {/* Contextual action prompts */}
      <div className="hud-prompts" aria-live="polite">
        {flightState === 'flying' && approachHouseNumber !== null && (
          <div className="prompt-pill prompt-land">
            <span className="prompt-eyebrow">House #{approachHouseNumber}</span>
            <span>
              Press <span className="keycap keycap-inline">SPACE</span> to land
            </span>
          </div>
        )}

        {deliveryState === 'readyToEnter' && landedHouseNumber !== null && (
          <div className="prompt-pill prompt-land">
            <span className="prompt-eyebrow">House #{landedHouseNumber}</span>
            <span>
              Press <span className="keycap keycap-inline">E</span> to enter chimney
            </span>
          </div>
        )}

        {deliveryState === 'insideRoom' && roomPrompt === 'placeGift' && (
          <div className="prompt-pill prompt-land">
            <span className="prompt-eyebrow">Tree</span>
            <span>
              Press <span className="keycap keycap-inline">E</span> to place gift
            </span>
          </div>
        )}

        {deliveryState === 'insideRoom' && roomPrompt === 'exitChimney' && (
          <div className="prompt-pill prompt-land">
            <span className="prompt-eyebrow">Fireplace</span>
            <span>
              Press <span className="keycap keycap-inline">E</span> to go up
            </span>
          </div>
        )}

        {deliveryState === 'readyToTakeOff' && landedHouseNumber !== null && (
          <div className="prompt-card">
            <div className="prompt-title">Gift Delivered to House #{landedHouseNumber}!</div>
            <div className="prompt-sub">
              Press <span className="keycap keycap-inline">SPACE</span> to take off
            </div>
          </div>
        )}

        {missedNotice && (
          <div className="prompt-pill prompt-missed">
            Missed House #{missedNotice.houseNumber}
          </div>
        )}
      </div>

      {flightState === 'landed' && deliveryState === 'pickingGift' && <GiftInventory />}

      <div className="hud-hint">
        {deliveryState === 'insideRoom' ? (
          <>
            WASD / Arrows Walk &nbsp;·&nbsp; E Interact
            {import.meta.env.DEV && <> &nbsp;·&nbsp; R Reroll Room (dev)</>}
          </>
        ) : (
          <>
            A / D Steer &nbsp;·&nbsp; W / S Climb / Descend &nbsp;·&nbsp; SPACE Land / Take Off &nbsp;·&nbsp; E Chimney &nbsp;·&nbsp; 1–5 Gift &nbsp;·&nbsp; C Camera
          </>
        )}
      </div>

      {/* Smooth screen fade for chimney transitions */}
      <div
        className={`screen-fade ${isScreenFaded ? 'screen-fade-active' : ''}`}
        aria-hidden="true"
      />
    </>
  );
}

export function UI() {
  const phase = useGameStore((s) => s.phase);
  const deliveredCount = useGameStore((s) => s.deliveredHouseNumbers.length);
  const startGame = useGameStore((s) => s.startGame);
  const replayGame = useGameStore((s) => s.replayGame);

  if (phase === 'playing') {
    return <ProgressHUD />;
  }

  if (phase === 'complete') {
    return (
      <div className="ui-overlay">
        <div className="ui-card">
          <span className="ui-badge">Flight Finished</span>
          <h1 className="ui-title">Level Complete!</h1>
          <div className="complete-stat">
            Delivered {deliveredCount} / {LEVEL_CONFIG.houseCount}
          </div>
          <p className="ui-subtitle">
            Santa delivered gifts down the chimneys and reached the winter finish arch.
          </p>
          <div style={{ marginTop: 26 }}>
            <button type="button" className="ui-button" onClick={replayGame}>
              Play Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ui-overlay">
      <div className="ui-card">
        <span className="ui-badge">Phase 5 · Random House Interiors</span>
        <h1 className="ui-title">Santa Through The City</h1>
        <p className="ui-subtitle">
          Land on each roof, pick the right gift, slide down the chimney to place it under the tree, and finish the route.
        </p>

        <div className="controls-grid">
          <div className="control-item">
            <div className="control-keys">
              <span className="keycap">WASD</span>
              <span className="key-sep">or</span>
              <span className="keycap">Arrows</span>
            </div>
            <div className="control-label">Fly &amp; Walk Inside</div>
          </div>

          <div className="control-item">
            <div className="control-keys">
              <span className="keycap">SPACE</span>
            </div>
            <div className="control-label">Land &amp; Take Off</div>
          </div>

          <div className="control-item">
            <div className="control-keys">
              <span className="keycap">1–5</span>
              <span className="key-sep">or</span>
              <span className="keycap">Click</span>
            </div>
            <div className="control-label">Choose Gift</div>
          </div>

          <div className="control-item">
            <div className="control-keys">
              <span className="keycap">E</span>
              <span className="key-sep">·</span>
              <span className="keycap">C</span>
            </div>
            <div className="control-label">Chimney / Gift · Camera</div>
          </div>
        </div>

        <button type="button" className="ui-button" onClick={startGame}>
          Start
        </button>
      </div>
    </div>
  );
}
