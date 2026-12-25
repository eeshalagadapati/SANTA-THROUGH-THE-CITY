import { useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { startJingleBells, stopJingleBells } from '../audio/soundEffects';
import { useGameStore } from '../store/gameStore';
import { BirdsHazard } from './BirdsHazard';
import { Camera } from './Camera';
import { Environment } from './Environment';
import { Houses } from './Houses';
import { InteriorRoom } from './InteriorRoom';
import { RooftopChimneySequence } from './RooftopChimneySequence';
import { Sleigh } from './Sleigh';
import { SnowstormHazard } from './SnowstormHazard';

export function GameScene() {
  const phase = useGameStore((s) => s.phase);
  const isPaused = useGameStore((s) => s.isPaused);
  const isMuted = useGameStore((s) => s.isMuted);
  const deliveryState = useGameStore((s) => s.deliveryState);
  const isInsideRoom = deliveryState === 'insideRoom';
  const showChimneySanta =
    deliveryState === 'enteringChimney' || deliveryState === 'exitingChimney';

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

  return (
    <div className="scene-canvas">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 55, near: 0.2, far: 1000, position: [5.8, 15.6, 10.2] }}
      >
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
