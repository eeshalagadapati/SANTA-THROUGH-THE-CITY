import { useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { setMusicMuffled, startJingleBells, stopJingleBells } from '../audio/soundEffects';
import { useGameStore } from '../store/gameStore';
import { BirdsHazard } from './BirdsHazard';
import { Camera } from './Camera';
import { Environment } from './Environment';
import { Houses } from './Houses';
import { InteriorRoom } from './InteriorRoom';
import { Neighbourhood } from './Neighbourhood';
import { RooftopChimneySequence } from './RooftopChimneySequence';
import { Sleigh } from './Sleigh';
import { SnowstormHazard } from './SnowstormHazard';

export function GameScene() {
  const phase = useGameStore((s) => s.phase);
  const runId = useGameStore((s) => s.runId);
  const currentLevelId = useGameStore((s) => s.currentLevelId);
  const isPaused = useGameStore((s) => s.isPaused);
  const isMuted = useGameStore((s) => s.isMuted);
  const deliveryState = useGameStore((s) => s.deliveryState);
  const isInsideRoom = deliveryState === 'insideRoom';
  const showChimneySanta =
    deliveryState === 'enteringChimney' || deliveryState === 'exitingChimney';

  // Pause automatically whenever the browser tab is hidden (especially on mobile app switching)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        const store = useGameStore.getState();
        if (store.phase === 'playing' && !store.isPaused) {
          store.setPaused(true);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Soft looping Jingle Bells during active play (stops cleanly on pause / mute / menu)
  useEffect(() => {
    if (phase === 'playing' && !isPaused && !isMuted) {
      startJingleBells();
    } else {
      stopJingleBells();
    }
    return () => {
      stopJingleBells();
    };
  }, [phase, isPaused, isMuted]);

  // Smoothly muffle music when inside a house; always clear on exit, replay, menu, or complete
  useEffect(() => {
    setMusicMuffled(phase === 'playing' && isInsideRoom);
  }, [phase, isInsideRoom, runId]);

  return (
    <div className="scene-canvas">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 55, near: 0.2, far: 1600, position: [5.8, 15.6, 10.2] }}
      >
        {/* Keep neighbourhood mounted for the entire level; only toggle visibility indoors */}
        <Neighbourhood key={currentLevelId} visible={!isInsideRoom} />
        {isInsideRoom ? (
          <InteriorRoom />
        ) : (
          <>
            <Environment />
            <Houses />
            <Sleigh />
            <BirdsHazard />
            <SnowstormHazard />
            {showChimneySanta && <RooftopChimneySequence />}
          </>
        )}
        <Camera />
      </Canvas>
    </div>
  );
}
