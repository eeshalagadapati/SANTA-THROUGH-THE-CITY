import { useEffect, useRef } from 'react';
import { flightRef } from '../state/flightRef';
import { useGameStore } from '../store/gameStore';

function ProgressHUD() {
  const barRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);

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

  return (
    <>
      <div className="hud-top" aria-label="Flight progress">
        <div className="progress-header">
          <span>Route Progress</span>
          <span ref={percentRef} className="progress-percent">
            0%
          </span>
        </div>
        <div className="progress-track">
          <div ref={barRef} className="progress-fill" />
        </div>
      </div>

      <div className="hud-hint">
        A / D or ← / → Steer &nbsp;·&nbsp; W / S or ↑ / ↓ Climb / Descend
      </div>
    </>
  );
}

export function UI() {
  const phase = useGameStore((s) => s.phase);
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
        <span className="ui-badge">Phase 1 · Basic Flight</span>
        <h1 className="ui-title">Santa Through The City</h1>
        <p className="ui-subtitle">
          Guide the sleigh smoothly above the snowy rooftops to the glowing finish arch.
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
        </div>

        <button type="button" className="ui-button" onClick={startGame}>
          Start
        </button>
      </div>
    </div>
  );
}
