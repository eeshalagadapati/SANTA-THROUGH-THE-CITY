import { GameScene } from './components/GameScene';
import { UI } from './components/UI';

export default function App() {
  return (
    <main className="app-root">
      <GameScene />
      <UI />
    </main>
  );
}
