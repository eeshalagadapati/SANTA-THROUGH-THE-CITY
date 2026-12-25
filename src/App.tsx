import { GameScene } from './components/GameScene';
import { UI } from './components/UI';
import { useInputMode } from './state/inputState';

export default function App() {
  const inputMode = useInputMode();
  const isTouch = inputMode === 'touch';

  return (
    <main className={`app-root ${isTouch ? 'is-touch' : 'is-keyboard'}`}>
      <GameScene />
      <UI inputMode={inputMode} />

      {isTouch && (
        <div className="rotate-overlay" role="alert" aria-live="polite">
          <div className="rotate-card">
            <div className="rotate-icon" aria-hidden="true">↻</div>
            <h2 className="rotate-title">Rotate your phone</h2>
            <p className="rotate-sub">Play in landscape for the best flight view.</p>
          </div>
        </div>
      )}
    </main>
  );
}
