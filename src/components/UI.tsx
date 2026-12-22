import { useEffect, useRef } from 'react';
import { LEVEL_CONFIG } from '../config/levelConfig';
import { flightRef } from '../state/flightRef';
import { useGameStore } from '../store/gameStore';
import { GiftInventory } from './GiftInventory';

function ProgressHUD() {
  const barRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);

  const flightState = useGameStore((s) => s.flightState);
  const targetHouseIndex = useGameStore((s) => s.targetHouseIndex);
  const approachHouseNumber = useGameStore((s) => s.approachHouseNumber);
  const giftsLeft = useGameStore((s) => s.gifts.length);
  const missedNotice = useGameStore((s) => s.missedNotice);
  const clearMissedNotice = useGameStore((s) => s.clearMissedNotice);

  const nextHouse = LEVEL_CONFIG.houses[targetHouseIndex];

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
        {flightState !== 'landed' && nextHouse && (
          <div className="hud-next-house">
            Next: House #{nextHouse.houseNumber} – {nextHouse.residentName}
          </div>
        )}
      </div>

      {/* Approach / Missed prompts & Landed Gift Inventory */}
      <div className="hud-prompts" aria-live="polite">
        {flightState === 'flying' && approachHouseNumber !== null && (
          <div className="prompt-pill prompt-land">
            <span className="prompt-eyebrow">House #{approachHouseNumber}</span>
            <span>
              Press <span className="keycap keycap-inline">SPACE</span> to land
            </span>
          </div>
        )}

        {missedNotice && (
          <div className="prompt-pill prompt-missed">
            Missed House #{missedNotice.houseNumber}
          </div>
        )}
      </div>

      {flightState === 'landed' && <GiftInventory />}

      <div className="hud-hint">
        A / D or ← / → Steer &nbsp;·&nbsp; W / S or ↑ / ↓ Climb / Descend &nbsp;·&nbsp; SPACE Land / Take Off &nbsp;·&nbsp; 1–5 Pick Gift
      </div>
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
            Santa cleared the neighborhood rooftops and reached the winter finish arch.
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
        <span className="ui-badge">Phase 3 · Gift Inventory</span>
        <h1 className="ui-title">Santa Through The City</h1>
        <p className="ui-subtitle">
          Land on each glowing rooftop, pick the matching gift for the house, and reach the finish arch.
        </p>

        <div className="controls-grid">
          <div className="control-item">
            <div className="control-keys">
              <span className="keycap">A</span>
              <span className="keycap">D</span>
              <span className="key-sep">or</span>
              <span className="keycap">←</span>
              <span className="keycap">→</span>
            </div>
            <div className="control-label">Steer Sideways</div>
          </div>

          <div className="control-item">
            <div className="control-keys">
              <span className="keycap">W</span>
              <span className="keycap">S</span>
              <span className="key-sep">or</span>
              <span className="keycap">↑</span>
              <span className="keycap">↓</span>
            </div>
            <div className="control-label">Climb &amp; Descend</div>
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
        </div>

        <button type="button" className="ui-button" onClick={startGame}>
          Start
        </button>
      </div>
    </div>
  );
}
