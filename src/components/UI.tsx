import { useEffect, useRef, useState } from 'react';
import { getLevelConfig, LEVEL_LIST, type LevelId } from '../config/levelConfig';
import { calculateStarRating, REWARDS_CONFIG } from '../config/rewardsConfig';
import { flightRef } from '../state/flightRef';
import type { InputMode } from '../state/inputState';
import { useGameStore } from '../store/gameStore';
import { GiftInventory } from './GiftInventory';
import { TouchControls } from './TouchControls';

function ControlsHelpGrid({ inputMode }: { inputMode: InputMode }) {
  if (inputMode === 'touch') {
    return (
      <div className="controls-grid controls-grid-compact">
        <div className="control-item">
          <div className="control-keys">
            <span className="keycap">Joystick</span>
          </div>
          <div className="control-label">Fly &amp; Walk Inside</div>
        </div>

        <div className="control-item">
          <div className="control-keys">
            <span className="keycap">▼</span>
            <span className="key-sep">·</span>
            <span className="keycap">▲</span>
          </div>
          <div className="control-label">Hold Down to Land · Up to Take Off</div>
        </div>

        <div className="control-item">
          <div className="control-keys">
            <span className="keycap">Tap Button</span>
          </div>
          <div className="control-label">Enter · Place Gift · Go Up</div>
        </div>

        <div className="control-item">
          <div className="control-keys">
            <span className="keycap">Honk</span>
            <span className="key-sep">·</span>
            <span className="keycap">Light</span>
          </div>
          <div className="control-label">Tap Bottom-Right Buttons</div>
        </div>

        <div className="control-item control-item-wide">
          <div className="control-keys">
            <span className="keycap">Tap Card</span>
            <span className="key-sep">·</span>
            <span className="keycap">Top Bar</span>
          </div>
          <div className="control-label">Pick Gift · Camera, Mute &amp; Pause</div>
        </div>
      </div>
    );
  }

  return (
    <div className="controls-grid controls-grid-compact">
      <div className="control-item">
        <div className="control-keys">
          <span className="keycap">WASD</span>
          <span className="key-sep">/</span>
          <span className="keycap">Arrows</span>
        </div>
        <div className="control-label">Fly &amp; Walk Inside</div>
      </div>

      <div className="control-item">
        <div className="control-keys">
          <span className="keycap">S</span>
          <span className="key-sep">·</span>
          <span className="keycap">W</span>
        </div>
        <div className="control-label">Hold to Land · Take Off</div>
      </div>

      <div className="control-item">
        <div className="control-keys">
          <span className="keycap">E</span>
          <span className="key-sep">·</span>
          <span className="keycap">1–8</span>
        </div>
        <div className="control-label">Chimney / Gift</div>
      </div>

      <div className="control-item">
        <div className="control-keys">
          <span className="keycap">H</span>
          <span className="key-sep">·</span>
          <span className="keycap">L</span>
        </div>
        <div className="control-label">Honk · Headlight</div>
      </div>

      <div className="control-item control-item-wide">
        <div className="control-keys">
          <span className="keycap">C</span>
          <span className="key-sep">·</span>
          <span className="keycap">Esc</span>
          <span className="key-sep">·</span>
          <span className="keycap">M</span>
        </div>
        <div className="control-label">Camera · Pause · Mute</div>
      </div>
    </div>
  );
}

function ProgressHUD({ inputMode }: { inputMode: InputMode }) {
  const isTouch = inputMode === 'touch';
  const barRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);

  const currentLevelId = useGameStore((s) => s.currentLevelId);
  const level = getLevelConfig(currentLevelId);

  const flightState = useGameStore((s) => s.flightState);
  const deliveryState = useGameStore((s) => s.deliveryState);
  const isPaused = useGameStore((s) => s.isPaused);
  const isMuted = useGameStore((s) => s.isMuted);
  const headlightOn = useGameStore((s) => s.headlightOn);
  const snowState = useGameStore((s) => s.snowState);
  const cameraMode = useGameStore((s) => s.cameraMode);

  const togglePause = useGameStore((s) => s.togglePause);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const toggleHeadlight = useGameStore((s) => s.toggleHeadlight);
  const toggleCameraMode = useGameStore((s) => s.toggleCameraMode);
  const replayGame = useGameStore((s) => s.replayGame);
  const goToMenu = useGameStore((s) => s.goToMenu);
  const beginEnterChimney = useGameStore((s) => s.beginEnterChimney);
  const placeGiftUnderTree = useGameStore((s) => s.placeGiftUnderTree);
  const beginExitChimney = useGameStore((s) => s.beginExitChimney);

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

  const nextHouse = level.houses[targetHouseIndex];
  const isChimneyOrIndoor =
    deliveryState === 'enteringChimney' ||
    deliveryState === 'insideRoom' ||
    deliveryState === 'exitingChimney';
  const hiddenBySnow = snowState === 'active' && !headlightOn;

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

  useEffect(() => {
    if (!missedNotice) return;
    const timer = window.setTimeout(() => {
      clearMissedNotice(missedNotice.id);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [missedNotice, clearMissedNotice]);

  useEffect(() => {
    if (!rewardPopup) return;
    const timer = window.setTimeout(() => {
      clearRewardPopup(rewardPopup.id);
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [rewardPopup, clearRewardPopup]);

  useEffect(() => {
    if (!hazardNotice) return;
    const timer = window.setTimeout(() => {
      clearHazardNotice(hazardNotice.id);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [hazardNotice, clearHazardNotice]);

  // Trigger takeoff cleanly when clicking the on-screen takeoff button
  const triggerTakeoff = () => {
    window.dispatchEvent(new Event('santa-takeoff-request'));
  };

  return (
    <>
      {/* Top-left compact stats */}
      <div className="hud-stats" aria-label="Score and coins">
        <div className="hud-stat-row hud-level-row">
          <span className="hud-level-pill">L{level.id}</span>
          <span className="hud-level-name">{level.name}</span>
        </div>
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
            {deliveredCount} / {level.houseCount}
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
              {hiddenBySnow
                ? isTouch
                  ? 'Fog ahead · Tap Light!'
                  : 'Fog ahead · Turn on Headlight [L]!'
                : `Next: House #${nextHouse.houseNumber} – ${nextHouse.residentName}`}
            </div>
          )
        )}
      </div>

      {/* Top-right action buttons */}
      <div className="hud-right-buttons">
        <div className="hud-icon-row">
          {!isChimneyOrIndoor && isTouch && (
            <button
              type="button"
              className="small-hud-btn touch-top-btn"
              onClick={toggleCameraMode}
              aria-label="Toggle camera view"
            >
              {cameraMode === 'firstPerson' ? '3rd' : '1st'}
            </button>
          )}
          <button
            type="button"
            className={`small-hud-btn ${isTouch ? 'touch-top-btn' : ''}`}
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {isMuted ? 'Muted' : 'Sound'}{' '}
            {!isTouch && <span className="keycap keycap-inline">M</span>}
          </button>
          <button
            type="button"
            className={`small-hud-btn ${isTouch ? 'touch-top-btn' : ''}`}
            onClick={togglePause}
            aria-label="Pause game"
          >
            Pause {!isTouch && <span className="keycap keycap-inline">Esc</span>}
          </button>
        </div>

        {!isChimneyOrIndoor && !isTouch && (
          <>
            <button
              type="button"
              className="camera-toggle-btn"
              onClick={toggleCameraMode}
              aria-label="Toggle camera view"
            >
              <span>{cameraMode === 'firstPerson' ? '3rd Person' : '1st Person'}</span>
              <span className="keycap keycap-inline">C</span>
            </button>

            <button
              type="button"
              className={`light-btn ${headlightOn ? 'light-btn-on' : ''} ${
                (snowState === 'warning' || snowState === 'active') && !headlightOn
                  ? 'honk-btn-alert'
                  : ''
              }`}
              onClick={toggleHeadlight}
              aria-label="Toggle headlight beam"
            >
              <span>{headlightOn ? 'Light: ON' : 'Light: OFF'}</span>
              <span className="keycap keycap-inline">L</span>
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
          </>
        )}
      </div>

      {/* Floating "+100" / "+10" reward popup */}
      {rewardPopup && (
        <div key={rewardPopup.id} className="reward-popup-layer" aria-live="polite">
          <span className="reward-float reward-float-score">+{rewardPopup.score}</span>
          <span className="reward-float reward-float-coins">● +{rewardPopup.coins}</span>
        </div>
      )}

      {/* HOHOHO! burst */}
      {hohohoNoticeId !== null && (
        <div key={hohohoNoticeId} className="hohoho-popup" aria-live="polite">
          HOHOHO!
        </div>
      )}

      {/* Contextual clickable action prompts */}
      <div className="hud-prompts" aria-live="polite">
        {flightState === 'flying' && snowState === 'warning' && (
          <button
            type="button"
            className="prompt-pill prompt-snow prompt-clickable"
            onClick={toggleHeadlight}
          >
            {isTouch ? (
              <span>Snowstorm in 2s! Tap Light</span>
            ) : (
              <>
                <span>Snowstorm in 2s! Press</span>
                <span className="keycap keycap-inline">L</span>
                <span>for headlight</span>
              </>
            )}
          </button>
        )}

        {flightState === 'flying' && snowState === 'active' && !headlightOn && (
          <button
            type="button"
            className="prompt-pill prompt-snow prompt-clickable"
            onClick={toggleHeadlight}
          >
            {isTouch ? (
              <span>Heavy Snow! Tap Light to see roofs</span>
            ) : (
              <>
                <span>Heavy Snow! Press</span>
                <span className="keycap keycap-inline">L</span>
                <span>to see roofs</span>
              </>
            )}
          </button>
        )}

        {flightState === 'flying' && birdWarning && (
          <button
            type="button"
            className="prompt-pill prompt-bird prompt-clickable"
            onClick={triggerHonk}
          >
            <span className="bird-arrow" aria-hidden="true">
              {birdWarning.side === -1 ? '←' : '→'}
            </span>
            <span className="prompt-eyebrow">{birdWarning.label}</span>
            <span>
              {isTouch ? (
                'HONK! Tap Honk'
              ) : (
                <>
                  HONK! Press <span className="keycap keycap-inline">H</span>
                </>
              )}
            </span>
            <span className="bird-arrow" aria-hidden="true">
              {birdWarning.side === -1 ? '←' : '→'}
            </span>
          </button>
        )}

        {flightState === 'flying' && approachHouseNumber !== null && !hiddenBySnow && (
          <div className="prompt-pill prompt-land">
            <span className="prompt-eyebrow">House #{approachHouseNumber}</span>
            <span>
              {isTouch ? (
                'Hold joystick down to land'
              ) : (
                <>
                  Hold <span className="keycap keycap-inline">S</span> to land
                </>
              )}
            </span>
          </div>
        )}

        {deliveryState === 'noGift' && landedHouseNumber !== null && (
          <button
            type="button"
            className="prompt-card prompt-clickable"
            onClick={triggerTakeoff}
          >
            <div className="prompt-title">No gift for this house</div>
            <div className="prompt-sub">
              {isTouch ? (
                'Tap Take off or push joystick up'
              ) : (
                <>
                  Hold <span className="keycap keycap-inline">W</span> to take off
                </>
              )}
            </div>
          </button>
        )}

        {deliveryState === 'readyToEnter' && landedHouseNumber !== null && (
          <button
            type="button"
            className="prompt-pill prompt-land prompt-clickable"
            onClick={beginEnterChimney}
          >
            <span className="prompt-eyebrow">House #{landedHouseNumber}</span>
            <span>
              {isTouch ? (
                'Tap Enter to go down chimney'
              ) : (
                <>
                  Press <span className="keycap keycap-inline">E</span> to enter chimney
                </>
              )}
            </span>
          </button>
        )}

        {deliveryState === 'insideRoom' && roomPrompt === 'placeGift' && (
          <button
            type="button"
            className="prompt-pill prompt-land prompt-clickable"
            onClick={placeGiftUnderTree}
          >
            <span className="prompt-eyebrow">Tree</span>
            <span>
              {isTouch ? (
                'Tap Place gift'
              ) : (
                <>
                  Press <span className="keycap keycap-inline">E</span> to place gift
                </>
              )}
            </span>
          </button>
        )}

        {deliveryState === 'insideRoom' && roomPrompt === 'exitChimney' && (
          <button
            type="button"
            className="prompt-pill prompt-land prompt-clickable"
            onClick={beginExitChimney}
          >
            <span className="prompt-eyebrow">Fireplace</span>
            <span>
              {isTouch ? (
                'Tap Go up'
              ) : (
                <>
                  Press <span className="keycap keycap-inline">E</span> to go up
                </>
              )}
            </span>
          </button>
        )}

        {deliveryState === 'readyToTakeOff' && landedHouseNumber !== null && (
          <button
            type="button"
            className="prompt-card prompt-clickable"
            onClick={triggerTakeoff}
          >
            <div className="prompt-title">Gift Delivered to House #{landedHouseNumber}!</div>
            <div className="prompt-sub">
              {isTouch ? (
                'Tap Take off or push joystick up'
              ) : (
                <>
                  Hold <span className="keycap keycap-inline">W</span> to take off
                </>
              )}
            </div>
          </button>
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

      {flightState === 'landed' && deliveryState === 'pickingGift' && !isPaused && (
        <GiftInventory inputMode={inputMode} />
      )}

      {/* Touch joystick + bottom-right action buttons (hidden on desktop/keyboard mode) */}
      {isTouch && !isPaused && <TouchControls />}

      {/* Pause Overlay */}
      {isPaused && (
        <div className="ui-overlay ui-overlay-pause">
          <div className="ui-card ui-card-pause">
            <span className="ui-badge">Game Paused</span>
            <h2 className="ui-title">Level {level.id}: {level.name}</h2>
            <ControlsHelpGrid inputMode={inputMode} />
            <div className="pause-actions">
              <button type="button" className="ui-button" onClick={togglePause}>
                Resume
              </button>
              <div className="secondary-btn-row">
                <button type="button" className="ui-button-secondary" onClick={replayGame}>
                  Restart Level
                </button>
                <button type="button" className="ui-button-secondary" onClick={toggleMute}>
                  {isMuted ? 'Unmute Sound' : 'Mute Sound'}
                </button>
                <button type="button" className="ui-button-secondary" onClick={goToMenu}>
                  Levels
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {!isTouch && (
        <div className="hud-hint">
          {deliveryState === 'insideRoom' ? (
            <>WASD / Arrows Walk &nbsp;·&nbsp; E Interact &nbsp;·&nbsp; Esc Pause</>
          ) : (
            <>
              WASD Fly &nbsp;·&nbsp; Hold S Land &nbsp;·&nbsp; Hold W Take Off &nbsp;·&nbsp; H Honk &nbsp;·&nbsp; L Light &nbsp;·&nbsp; C Camera &nbsp;·&nbsp; Esc Pause
            </>
          )}
        </div>
      )}

      <div
        className={`screen-fade ${isScreenFaded ? 'screen-fade-active' : ''}`}
        aria-hidden="true"
      />
    </>
  );
}

export function UI({ inputMode = 'keyboard' }: { inputMode?: InputMode }) {
  const [showControls, setShowControls] = useState(false);

  const phase = useGameStore((s) => s.phase);
  const currentLevelId = useGameStore((s) => s.currentLevelId);
  const unlockedLevel = useGameStore((s) => s.unlockedLevel);
  const levelBestStars = useGameStore((s) => s.levelBestStars);
  const deliveredCount = useGameStore((s) => s.deliveredHouseNumbers.length);
  const lostCount = useGameStore((s) => s.lostHouseNumbers.length);
  const levelScore = useGameStore((s) => s.levelScore);
  const levelCoins = useGameStore((s) => s.levelCoins);
  const totalCoins = useGameStore((s) => s.totalCoins);
  const bestScore = useGameStore((s) => s.bestScore);
  const isNewBest = useGameStore((s) => s.isNewBest);
  const isMuted = useGameStore((s) => s.isMuted);
  const perfectBonusAwarded = useGameStore((s) => s.perfectBonusAwarded);

  const startGame = useGameStore((s) => s.startGame);
  const replayGame = useGameStore((s) => s.replayGame);
  const goToNextLevel = useGameStore((s) => s.goToNextLevel);
  const goToMenu = useGameStore((s) => s.goToMenu);
  const toggleMute = useGameStore((s) => s.toggleMute);

  if (phase === 'playing') {
    return <ProgressHUD inputMode={inputMode} />;
  }

  if (phase === 'complete') {
    const level = getLevelConfig(currentLevelId);
    const totalHouses = level.houseCount;
    const missedCount = Math.max(0, totalHouses - deliveredCount - lostCount);
    const stars = calculateStarRating(deliveredCount, totalHouses);
    const canGoNext = currentLevelId < 3 && unlockedLevel > currentLevelId;

    return (
      <div className="ui-overlay">
        <div className="ui-card ui-card-complete">
          <span className="ui-badge">Level {level.id} Complete</span>
          <h1 className="ui-title">{level.name}</h1>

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

          {canGoNext && stars >= 1 && currentLevelId < 3 && (
            <div className="unlock-pill">Level {currentLevelId + 1} Unlocked!</div>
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
              <span className="complete-stat-label">Missed / Lost</span>
              <span className="complete-stat-val">
                <span className="stat-missed">{missedCount}</span>
                {' / '}
                <span className={lostCount > 0 ? 'stat-lost' : ''}>{lostCount}</span>
              </span>
            </div>
          </div>

          <div className="complete-actions">
            {canGoNext && (
              <button type="button" className="ui-button" onClick={goToNextLevel}>
                Next Level
              </button>
            )}
            <div className="secondary-btn-row">
              <button
                type="button"
                className={canGoNext ? 'ui-button-secondary' : 'ui-button'}
                onClick={replayGame}
              >
                Play Again
              </button>
              <button type="button" className="ui-button-secondary" onClick={goToMenu}>
                Level Select
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ui-overlay">
      <div className="ui-card ui-card-menu">
        <div className="menu-top-bar">
          <span className="ui-badge">Phase 1</span>
          <button
            type="button"
            className="small-hud-btn"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {isMuted ? 'Muted' : 'Sound ON'}
          </button>
        </div>

        <h1 className="ui-title">Santa Through The City</h1>
        <p className="ui-subtitle">
          Choose a route, deliver every gift down the chimney, and watch out for birds &amp; snowstorms.
        </p>

        {(totalCoins > 0 || bestScore > 0) && (
          <div className="menu-saved-row">
            <span>Best Score: {bestScore}</span>
            <span>·</span>
            <span>Total Coins: {totalCoins}</span>
          </div>
        )}

        {/* 3-Level Select Grid */}
        <div className="level-select-grid" role="list" aria-label="Select level">
          {LEVEL_LIST.map((lvl) => {
            const isUnlocked = lvl.id <= unlockedLevel;
            const stars = levelBestStars[lvl.id as LevelId] ?? 0;

            return (
              <button
                key={lvl.id}
                type="button"
                className={`level-card ${isUnlocked ? '' : 'level-card-locked'}`}
                disabled={!isUnlocked}
                onClick={() => startGame(lvl.id)}
              >
                <div className="level-card-top">
                  <span className="level-card-num">Level {lvl.id}</span>
                  <span className="level-card-stars" aria-label={`${stars} stars`}>
                    {[1, 2, 3].map((n) => (
                      <span
                        key={n}
                        className={n <= stars ? 'star-mini-on' : 'star-mini-off'}
                      >
                        ★
                      </span>
                    ))}
                  </span>
                </div>
                <div className="level-card-title">{lvl.name}</div>
                <div className="level-card-desc">
                  {isUnlocked ? lvl.description : `Earn 1★ on Level ${lvl.id - 1} to unlock`}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="controls-toggle-link"
          onClick={() => setShowControls((v) => !v)}
        >
          {showControls ? 'Hide Controls' : 'Show Controls'}
        </button>

        {showControls && <ControlsHelpGrid inputMode={inputMode} />}
        <div
          style={{
            marginTop: '10px',
            fontSize: '11px',
            opacity: 0.72,
            letterSpacing: '0.02em',
          }}
        >
          Sounds: elevenlabs.io
        </div>
      </div>
    </div>
  );
}
