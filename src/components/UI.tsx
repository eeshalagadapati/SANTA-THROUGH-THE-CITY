import { useEffect, useRef } from 'react';
import { LEVEL_CONFIG } from '../config/levelConfig';
import { calculateStarRating, REWARDS_CONFIG } from '../config/rewardsConfig';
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
  const showCatchDebug = useGameStore((s) => s.showCatchDebug);
  const toggleCatchDebug = useGameStore((s) => s.toggleCatchDebug);
  const targetHouseIndex = useGameStore((s) => s.targetHouseIndex);
  const approachHouseNumber = useGameStore((s) => s.approachHouseNumber);
  const landedHouseNumber = useGameStore((s) => s.landedHouseNumber);
  const giftsLeft = useGameStore((s) => s.gifts.length);
  const deliveredCount = useGameStore((s) => s.deliveredHouseNumbers.length);
  const levelScore = useGameStore((s) => s.levelScore);
  const totalCoins = useGameStore((s) => s.totalCoins);
  const rewardPopup = useGameStore((s) => s.rewardPopup);
  const clearRewardPopup = useGameStore((s) => s.clearRewardPopup);
  const giftPlacedInRoom = useGameStore((s) => s.giftPlacedInRoom);
  const roomPrompt = useGameStore((s) => s.roomPrompt);
  const isScreenFaded = useGameStore((s) => s.isScreenFaded);
  const missedNotice = useGameStore((s) => s.missedNotice);
  const clearMissedNotice = useGameStore((s) => s.clearMissedNotice);
  const birdWarning = useGameStore((s) => s.birdWarning);
  const honkCooldownActive = useGameStore((s) => s.honkCooldownActive);
  const hohohoNoticeId = useGameStore((s) => s.hohohoNoticeId);
  const hazardNotice = useGameStore((s) => s.hazardNotice);
  const clearHazardNotice = useGameStore((s) => s.clearHazardNotice);
  const triggerHonk = useGameStore((s) => s.triggerHonk);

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

  // Auto-dismiss floating "+100" / "+10" reward popup after animation finishes
  useEffect(() => {
    if (!rewardPopup) return;
    const timer = window.setTimeout(() => {
      clearRewardPopup(rewardPopup.id);
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [rewardPopup, clearRewardPopup]);

  // Auto-dismiss gift lost / caught notices
  useEffect(() => {
    if (!hazardNotice) return;
    const timer = window.setTimeout(() => {
      clearHazardNotice(hazardNotice.id);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [hazardNotice, clearHazardNotice]);

  return (
    <>
      {/* Top-left score, coins, and delivered counter */}
      <div className="hud-stats" aria-label="Score and coins">
        <div className="hud-stat-row">
          <span className="hud-stat-label">Score</span>
          <span className="hud-stat-value hud-score-value">{levelScore}</span>
        </div>
        <div className="hud-stat-row">
          <span className="hud-stat-label">Coins</span>
          <span className="hud-stat-value hud-coins-value">{totalCoins}</span>
        </div>
        <div className="hud-stat-row">
          <span className="hud-stat-label">Delivered</span>
          <span className="hud-stat-value">
            {deliveredCount} / {LEVEL_CONFIG.houseCount}
          </span>
        </div>
      </div>

      {/* Top-center route progress bar */}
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
            {giftPlacedInRoom
              ? ' · Gift delivered! Return to fireplace'
              : ' · Deliver gift to the tree'}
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
        <div className="hud-right-buttons">
          <button
            type="button"
            className="camera-toggle-btn"
            onClick={toggleCameraMode}
            aria-label="Toggle camera view"
          >
            <span>{cameraMode === 'firstPerson' ? '3rd Person' : '1st Person'}</span>
            <span className="keycap keycap-inline">C</span>
          </button>

          {flightState === 'flying' && (
            <button
              type="button"
              className={`honk-btn ${birdWarning ? 'honk-btn-alert' : ''}`}
              disabled={honkCooldownActive}
              onClick={triggerHonk}
              aria-label="Ring bell to scare birds"
            >
              <span>{honkCooldownActive ? 'Bell...' : 'Honk'}</span>
              <span className="keycap keycap-inline">H</span>
            </button>
          )}

          {import.meta.env.DEV && (
            <button
              type="button"
              className={`debug-toggle-btn ${showCatchDebug ? 'debug-toggle-active' : ''}`}
              onClick={toggleCatchDebug}
              aria-label="Toggle catch radius debug spheres"
            >
              {showCatchDebug ? 'Spheres: ON' : 'Spheres: OFF'}
            </button>
          )}
        </div>
      )}

      {/* HOHOHO! burst when honking */}
      {hohohoNoticeId !== null && (
        <div key={hohohoNoticeId} className="hohoho-popup" aria-live="polite">
          HOHOHO!
        </div>
      )}

      {/* Floating "+100" / "+10" reward animation after placing a gift */}
      {rewardPopup && (
        <div key={rewardPopup.id} className="reward-popup-layer" aria-live="polite">
          <span className="reward-float reward-float-score">+{rewardPopup.score}</span>
          <span className="reward-float reward-float-coins">● +{rewardPopup.coins}</span>
        </div>
      )}

      {/* Contextual action prompts */}
      <div className="hud-prompts" aria-live="polite">
        {flightState === 'flying' && birdWarning && (
          <div className="prompt-pill prompt-bird">
            <span className="bird-arrow" aria-hidden="true">
              {birdWarning.side === -1 ? '←' : '→'}
            </span>
            <span>
              HONK! Press <span className="keycap keycap-inline">H</span>
            </span>
            <span className="bird-arrow" aria-hidden="true">
              {birdWarning.side === -1 ? '←' : '→'}
            </span>
          </div>
        )}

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

        {hazardNotice && (
          <div
            className={`prompt-pill ${
              hazardNotice.kind === 'caught' ? 'prompt-caught' : 'prompt-lost'
            }`}
          >
            {hazardNotice.text}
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
            WASD Fly &nbsp;·&nbsp; H Honk &nbsp;·&nbsp; SPACE Land / Take Off &nbsp;·&nbsp; E Chimney &nbsp;·&nbsp; 1–5 Gift &nbsp;·&nbsp; C Camera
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
  const lostCount = useGameStore((s) => s.lostHouseNumbers.length);
  const levelScore = useGameStore((s) => s.levelScore);
  const levelCoins = useGameStore((s) => s.levelCoins);
  const totalCoins = useGameStore((s) => s.totalCoins);
  const bestScore = useGameStore((s) => s.bestScore);
  const isNewBest = useGameStore((s) => s.isNewBest);
  const perfectBonusAwarded = useGameStore((s) => s.perfectBonusAwarded);
  const startGame = useGameStore((s) => s.startGame);
  const replayGame = useGameStore((s) => s.replayGame);

  if (phase === 'playing') {
    return <ProgressHUD />;
  }

  if (phase === 'complete') {
    const totalHouses = LEVEL_CONFIG.houseCount;
    const missedCount = Math.max(0, totalHouses - deliveredCount - lostCount);
    const stars = calculateStarRating(deliveredCount, totalHouses);

    return (
      <div className="ui-overlay">
        <div className="ui-card ui-card-complete">
          <span className="ui-badge">Flight Finished</span>
          <h1 className="ui-title">Level Complete!</h1>

          {/* 1–3 Star Rating */}
          <div className="stars-row" aria-label={`${stars} out of 3 stars`}>
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`star-icon ${n <= stars ? 'star-filled' : 'star-empty'}`}
                aria-hidden="true"
              >
                ★
              </span>
            ))}
          </div>

          {perfectBonusAwarded && (
            <div className="perfect-bonus-pill">
              Perfect Delivery Bonus! +{REWARDS_CONFIG.perfectBonusScore} score · +
              {REWARDS_CONFIG.perfectBonusCoins} coins
            </div>
          )}

          <div className="complete-stats-grid">
            <div className="complete-stat-box">
              <span className="complete-stat-label">Score</span>
              <span className="complete-stat-val hud-score-value">{levelScore}</span>
            </div>
            <div className="complete-stat-box">
              <span className="complete-stat-label">
                Best Score {isNewBest && <span className="new-best-tag">NEW</span>}
              </span>
              <span className="complete-stat-val">{bestScore}</span>
            </div>
            <div className="complete-stat-box">
              <span className="complete-stat-label">Coins Earned</span>
              <span className="complete-stat-val hud-coins-value">+{levelCoins}</span>
            </div>
            <div className="complete-stat-box">
              <span className="complete-stat-label">Total Coins</span>
              <span className="complete-stat-val hud-coins-value">{totalCoins}</span>
            </div>
            <div className="complete-stat-box">
              <span className="complete-stat-label">Delivered</span>
              <span className="complete-stat-val stat-delivered">
                {deliveredCount} / {totalHouses}
              </span>
            </div>
            <div className="complete-stat-box">
              <span className="complete-stat-label">Missed</span>
              <span className="complete-stat-val stat-missed">{missedCount}</span>
            </div>
            <div className="complete-stat-box complete-stat-wide">
              <span className="complete-stat-label">Gifts Lost</span>
              <span className={`complete-stat-val ${lostCount > 0 ? 'stat-lost' : ''}`}>
                {lostCount}
              </span>
            </div>
          </div>

          <div style={{ marginTop: 22 }}>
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
        <span className="ui-badge">Phase 7 · Birds &amp; Honking</span>
        <h1 className="ui-title">Santa Through The City</h1>
        <p className="ui-subtitle">
          Land on each roof, pick the right gift, slide down the chimney to place it under the tree, and finish the route.
        </p>

        {(totalCoins > 0 || bestScore > 0) && (
          <div className="menu-saved-row">
            <span>Best Score: {bestScore}</span>
            <span>·</span>
            <span>Total Coins: {totalCoins}</span>
          </div>
        )}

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
              <span className="keycap">H</span>
              <span className="key-sep">·</span>
              <span className="keycap">C</span>
            </div>
            <div className="control-label">Chimney · Honk · Camera</div>
          </div>
        </div>

        <button type="button" className="ui-button" onClick={startGame}>
          Start
        </button>
      </div>
    </div>
  );
}
