import { Canvas } from '@react-three/fiber';
import { useGameStore } from '../store/gameStore';
import { BirdsHazard } from './BirdsHazard';
import { Camera } from './Camera';
import { Environment } from './Environment';
import { Houses } from './Houses';
import { InteriorRoom } from './InteriorRoom';
import { RooftopChimneySequence } from './RooftopChimneySequence';
import { Sleigh } from './Sleigh';

export function GameScene() {
  const deliveryState = useGameStore((s) => s.deliveryState);
  const isInsideRoom = deliveryState === 'insideRoom';
  const showChimneySanta =
    deliveryState === 'enteringChimney' || deliveryState === 'exitingChimney';

  return (
    <div className="scene-canvas">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 55, near: 0.2, far: 1000, position: [5.8, 15.6, 10.2] }}
      >
        {/* Only render the interior while Santa is inside; hide outdoor world during indoor play */}
        {isInsideRoom ? (
          <InteriorRoom />
        ) : (
          <>
            <Environment />
            <Houses />
            <Sleigh />
            <BirdsHazard />
            {showChimneySanta && <RooftopChimneySequence />}
          </>
        )}
        <Camera />
      </Canvas>
    </div>
  );
}
