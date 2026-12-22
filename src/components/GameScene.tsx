import { Canvas } from '@react-three/fiber';
import { Camera } from './Camera';
import { Environment } from './Environment';
import { Houses } from './Houses';
import { Sleigh } from './Sleigh';

export function GameScene() {
  return (
    <div className="scene-canvas">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 55, near: 0.2, far: 1000, position: [5.8, 15.6, 10.2] }}
      >
        <Environment />
        <Houses />
        <Sleigh />
        <Camera />
      </Canvas>
    </div>
  );
}
