import { useEffect } from 'react';
import type { InputMode } from '../state/inputState';
import { useGameStore } from '../store/gameStore';

export function GiftInventory({ inputMode = 'keyboard' }: { inputMode?: InputMode }) {
  const isTouch = inputMode === 'touch';
  const landedHouseNumber = useGameStore((s) => s.landedHouseNumber);
  const gifts = useGameStore((s) => s.gifts);
  const correctGiftId = useGameStore((s) => s.correctGiftId);
  const wrongGiftId = useGameStore((s) => s.wrongGiftId);
  const wrongAttemptCount = useGameStore((s) => s.wrongAttemptCount);
  const deliveryFeedback = useGameStore((s) => s.deliveryFeedback);
  const selectGift = useGameStore((s) => s.selectGift);

  // Allow selecting gifts by pressing number keys (1..9 matching card order)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const store = useGameStore.getState();
      if (
        store.phase !== 'playing' ||
        store.isPaused ||
        store.flightState !== 'landed' ||
        store.deliveryState !== 'pickingGift'
      ) {
        return;
      }
      if (store.deliveryFeedback === 'correct') return;

      let digit = -1;
      if (e.code.startsWith('Digit')) {
        digit = Number(e.code.slice(5));
      } else if (e.code.startsWith('Numpad')) {
        digit = Number(e.code.slice(6));
      }

      if (digit >= 1 && digit <= store.gifts.length) {
        const gift = store.gifts[digit - 1];
        if (gift) {
          e.preventDefault();
          store.selectGift(gift.id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (landedHouseNumber === null) return null;

  const isLocked = deliveryFeedback === 'correct';

  return (
    <div className="inventory-panel" role="dialog" aria-label="Gift inventory">
      <div className="inventory-header">
        <div className="inventory-title">Landed at House #{landedHouseNumber}</div>
        <div className="inventory-subtitle">
          {deliveryFeedback === 'correct' ? (
            <span className="inventory-got-it">Got it! Head down the chimney...</span>
          ) : deliveryFeedback === 'wrong' ? (
            <span className="inventory-wrong">Check the house number!</span>
          ) : (
            <span>
              {isTouch
                ? `Tap the gift for House #${landedHouseNumber}`
                : `Pick the gift for House #${landedHouseNumber} (click or press 1–${gifts.length})`}
            </span>
          )}
        </div>
      </div>

      {gifts.length > 0 && (
        <div className="inventory-grid">
          {gifts.map((gift, index) => {
            const isCorrect = correctGiftId === gift.id;
            const isWrong = wrongGiftId === gift.id && deliveryFeedback === 'wrong';
            const classes = [
              'gift-card',
              isCorrect ? 'gift-card-correct' : '',
              isWrong ? 'gift-card-wrong' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <button
                key={isWrong ? `${gift.id}-w-${wrongAttemptCount}` : gift.id}
                type="button"
                className={classes}
                disabled={isLocked && !isCorrect}
                onClick={() => selectGift(gift.id)}
              >
                {!isTouch && <span className="gift-key-badge">{index + 1}</span>}

                <span
                  className={`gift-wrap-swatch gift-swatch-${gift.shape}`}
                  style={{ backgroundColor: gift.wrapColor }}
                  aria-hidden="true"
                >
                  <span className="gift-ribbon-v" />
                  <span className="gift-ribbon-h" />
                </span>

                <span className="gift-card-info">
                  <span className="gift-house-num">House #{gift.houseNumber}</span>
                  <span className="gift-resident">{gift.residentName}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
