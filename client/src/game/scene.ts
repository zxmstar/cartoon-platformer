// 晴空绘本远征：以正交镜头构建明亮的二维画卷式舞台，画布负责世界，DOM 负责可读 HUD。

import { Engine } from "@babylonjs/core/Engines/engine";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import { GameWorld } from "./GameWorld";

export type GameHandle = {
  scene: Scene;
  dispose: () => void;
};

export async function createGameScene(engine: Engine, _canvas: HTMLCanvasElement): Promise<GameHandle> {
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.294, 0.659, 0.91, 1);
  scene.ambientColor.set(0.85, 0.9, 1);

  const camera = new FreeCamera("storybook-camera", new Vector3(7, 2.6, -10), scene);
  camera.mode = FreeCamera.ORTHOGRAPHIC_CAMERA;
  camera.setTarget(new Vector3(7, 2.5, 0));

  const light = new HemisphericLight("storybook-sun", new Vector3(0.2, 1, -0.35), scene);
  light.intensity = 1.25;

  const world = new GameWorld(scene, camera);
  scene.onBeforeRenderObservable.add(() => {
    world.update(scene.getEngine().getDeltaTime() / 1000);
  });

  return {
    scene,
    dispose: () => {
      world.dispose();
      scene.dispose();
    },
  };
}
