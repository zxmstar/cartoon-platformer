// 晴空绘本远征：轻量二维关卡将明亮色块、深墨线稿和可读平台轮廓放在移动端优先的物理与反馈之上。

import { Camera } from "@babylonjs/core/Cameras/camera";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { InputManager } from "./InputManager";

type Phase = "ready" | "active" | "paused" | "won" | "lost";

type Platform = { x: number; y: number; width: number; height: number };
type Star = { x: number; y: number; root: TransformNode; collected: boolean; spin: number };
type Enemy = { x: number; y: number; left: number; right: number; direction: number; root: TransformNode; alive: boolean };
type Burst = { mesh: Mesh; vx: number; vy: number; ttl: number };

const PLAYER_WIDTH = 0.7;
const PLAYER_HEIGHT = 1.04;
const ENEMY_WIDTH = 0.78;
const ENEMY_HEIGHT = 0.72;
const LEVEL_WIDTH = 50;
const GRAVITY = -24;
const JUMP_SPEED = 10.6;

const color = (hex: string) => Color3.FromHexString(hex);

function material(scene: Scene, name: string, hex: string, alpha = 1) {
  const value = new StandardMaterial(name, scene);
  value.diffuseColor = color(hex);
  value.emissiveColor = color(hex).scale(0.18);
  value.specularColor = Color3.Black();
  value.alpha = alpha;
  return value;
}

export class GameWorld {
  private readonly scene: Scene;
  private readonly camera: FreeCamera;
  private readonly input = new InputManager();
  private readonly player: TransformNode;
  private readonly playerBody: Mesh;
  private readonly platforms: Platform[] = [];
  private readonly stars: Star[] = [];
  private readonly enemies: Enemy[] = [];
  private readonly bursts: Burst[] = [];
  private readonly commandListener: EventListener;

  private playerX = 1.7;
  private playerY = 0.1;
  private velocityY = 0;
  private facing = 1;
  private grounded = false;
  private phase: Phase = "ready";
  private lives = 3;
  private score = 0;
  private invulnerable = 0;
  private elapsed = 0;
  private hudClock = 0;
  private lastDemoJump = -99;
  private readonly demo = new URLSearchParams(window.location.search).has("demo");

  constructor(scene: Scene, camera: FreeCamera) {
    this.scene = scene;
    this.camera = camera;
    this.player = new TransformNode("fox-explorer", scene);
    this.playerBody = MeshBuilder.CreateBox("player-body", { width: 0.6, height: 0.62, depth: 0.22 }, scene);
    this.playerBody.parent = this.player;
    this.playerBody.position.y = -0.02;
    this.playerBody.material = material(scene, "apricot-coat", "#F68B48");

    this.createPlayerVisuals();
    this.createEnvironment();
    this.createLevel();
    this.commandListener = ((event: CustomEvent<{ action: "start" | "pause" | "restart" }>) => {
      this.handleCommand(event.detail.action);
    }) as EventListener;
    window.addEventListener("cloud-isle-command", this.commandListener);
    this.updatePlayerVisual();
    this.emitHud("按下开始，向云朵旗前进");
  }

  update(delta: number) {
    const dt = Math.min(delta, 0.033);
    this.elapsed += dt;
    this.updateCameraViewport();
    this.animateWorld(dt);

    if (this.phase === "active") {
      this.updateGameplay(dt);
    }

    this.hudClock += dt;
    if (this.hudClock > 0.12) {
      this.hudClock = 0;
      this.emitHud();
    }
  }

  dispose() {
    window.removeEventListener("cloud-isle-command", this.commandListener);
    this.input.dispose();
  }

  private createPlayerVisuals() {
    const navy = material(this.scene, "outline-navy", "#183046");
    const cream = material(this.scene, "scarf-cream", "#FFF2D7");
    const yellow = material(this.scene, "boot-yellow", "#F7C850");
    const orange = material(this.scene, "hood-orange", "#F68B48");

    const hood = MeshBuilder.CreateSphere("player-hood", { diameter: 0.64, segments: 14 }, this.scene);
    hood.parent = this.player;
    hood.position.y = 0.39;
    hood.scaling.z = 0.44;
    hood.material = orange;

    [-0.19, 0.19].forEach((x, index) => {
      const ear = MeshBuilder.CreateCylinder(`fox-ear-${index}`, { height: 0.32, diameterTop: 0, diameterBottom: 0.18, tessellation: 3 }, this.scene);
      ear.parent = this.player;
      ear.position.set(x, 0.76, 0);
      ear.rotation.z = index === 0 ? -0.16 : 0.16;
      ear.material = orange;
    });

    const scarf = MeshBuilder.CreateBox("player-scarf", { width: 0.66, height: 0.12, depth: 0.28 }, this.scene);
    scarf.parent = this.player;
    scarf.position.y = 0.17;
    scarf.material = cream;

    [-0.2, 0.2].forEach((x, index) => {
      const boot = MeshBuilder.CreateBox(`boot-${index}`, { width: 0.24, height: 0.13, depth: 0.28 }, this.scene);
      boot.parent = this.player;
      boot.position.set(x, -0.43, 0);
      boot.material = yellow;
    });

    const face = MeshBuilder.CreateBox("player-face", { width: 0.17, height: 0.08, depth: 0.02 }, this.scene);
    face.parent = this.player;
    face.position.set(0.29, 0.4, -0.14);
    face.material = navy;
  }

  private createEnvironment() {
    const cloudMaterial = material(this.scene, "cream-cloud", "#FFF7E9", 0.92);
    const farCloudMaterial = material(this.scene, "far-cloud", "#DFF3FB", 0.76);
    const hillMaterial = material(this.scene, "teal-hills", "#64BFB1");
    const farHillMaterial = material(this.scene, "far-hills", "#86D4C5");

    for (let index = 0; index < 14; index += 1) {
      const hill = MeshBuilder.CreateDisc(`far-hill-${index}`, { radius: 1.9, tessellation: 28 }, this.scene);
      hill.position.set(index * 4 - 4, -1.75 + (index % 2) * 0.18, 1.2);
      hill.scaling.set(1.8, 0.62 + (index % 3) * 0.08, 1);
      hill.material = index % 2 ? farHillMaterial : hillMaterial;
    }

    [[3, 5.9, 1], [12, 6.9, 0.74], [21, 5.5, 0.9], [31, 7.2, 1.1], [42, 6.1, 0.83]].forEach(([x, y, scale], cloudIndex) => {
      const cloudRoot = new TransformNode(`cloud-${cloudIndex}`, this.scene);
      cloudRoot.position.set(x, y, 1.5);
      for (let piece = 0; piece < 3; piece += 1) {
        const puff = MeshBuilder.CreateSphere(`cloud-${cloudIndex}-puff-${piece}`, { diameter: 1, segments: 12 }, this.scene);
        puff.parent = cloudRoot;
        puff.position.set((piece - 1) * 0.46, piece === 1 ? 0.2 : 0, 0);
        puff.scaling.set(0.82, 0.5, 0.18);
        puff.material = cloudIndex % 2 ? cloudMaterial : farCloudMaterial;
      }
      cloudRoot.scaling.setAll(scale);
    });
  }

  private createLevel() {
    this.addPlatform(25, -1.65, 52, 2.3, true);
    this.addPlatform(6.3, 1.15, 3.2, 0.7);
    this.addPlatform(11.1, 2.65, 3.25, 0.7);
    this.addPlatform(16.4, 1.25, 2.7, 0.7);
    this.addPlatform(21.4, 2.5, 3.1, 0.7);
    this.addPlatform(27.2, 3.7, 3.2, 0.7);
    this.addPlatform(32.4, 2.15, 2.8, 0.7);
    this.addPlatform(37.3, 1.0, 3.2, 0.7);
    this.addPlatform(42.3, 2.2, 3.1, 0.7);

    [[4.1, 1.0], [7.1, 2.45], [11.1, 4.0], [16.5, 2.55], [21.4, 3.85], [27.2, 5.05], [32.4, 3.55], [37.4, 2.4], [42.2, 3.6], [45.1, 1.1]].forEach(([x, y], index) => this.addStar(x, y, index));

    this.addEnemy(9.0, 0.2, 8.2, 10.1);
    this.addEnemy(18.7, 0.2, 17.8, 20.0);
    this.addEnemy(28.3, 4.45, 26.2, 28.4);
    this.addEnemy(39.0, 0.2, 38.1, 41.0);
    this.createGoal();
  }

  private addPlatform(x: number, y: number, width: number, height: number, isGround = false) {
    const soil = MeshBuilder.CreateBox(`soil-${x}`, { width, height, depth: 0.35 }, this.scene);
    soil.position.set(x, y, 0.36);
    soil.material = material(this.scene, `soil-material-${x}`, "#D6954C");
    const grass = MeshBuilder.CreateBox(`grass-${x}`, { width: width + 0.09, height: 0.18, depth: 0.42 }, this.scene);
    grass.position.set(x, y + height / 2 - 0.02, 0.15);
    grass.material = material(this.scene, `grass-material-${x}`, isGround ? "#46B96A" : "#62C76A");
    this.platforms.push({ x, y, width, height });
  }

  private addStar(x: number, y: number, index: number) {
    const root = new TransformNode(`star-${index}`, this.scene);
    root.position.set(x, y, -0.2);
    const starMaterial = material(this.scene, `star-gold-${index}`, "#F7C850");
    starMaterial.emissiveColor = color("#F7C850").scale(0.55);
    [0, Math.PI / 2].forEach((rotation, arm) => {
      const shape = MeshBuilder.CreateBox(`star-${index}-arm-${arm}`, { width: 0.18, height: 0.7, depth: 0.12 }, this.scene);
      shape.parent = root;
      shape.rotation.z = rotation + Math.PI / 4;
      shape.material = starMaterial;
    });
    this.stars.push({ x, y, root, collected: false, spin: index * 0.8 });
  }

  private addEnemy(x: number, y: number, left: number, right: number) {
    const root = new TransformNode(`acorn-enemy-${x}`, this.scene);
    root.position.set(x, y, -0.05);
    const shell = MeshBuilder.CreateSphere(`acorn-shell-${x}`, { diameter: 0.75, segments: 12 }, this.scene);
    shell.parent = root;
    shell.position.y = -0.04;
    shell.scaling.z = 0.42;
    shell.material = material(this.scene, `acorn-shell-mat-${x}`, "#A86540");
    const cap = MeshBuilder.CreateSphere(`acorn-cap-${x}`, { diameter: 0.72, segments: 12 }, this.scene);
    cap.parent = root;
    cap.position.y = 0.25;
    cap.scaling.set(1.05, 0.38, 0.45);
    cap.material = material(this.scene, `acorn-cap-mat-${x}`, "#4EAE6B");
    [0.14, 0.32].forEach((eyeX, eye) => {
      const dot = MeshBuilder.CreateSphere(`acorn-eye-${x}-${eye}`, { diameter: 0.07, segments: 8 }, this.scene);
      dot.parent = root;
      dot.position.set(eyeX, 0.03, -0.34);
      dot.material = material(this.scene, `acorn-eye-mat-${x}-${eye}`, "#183046");
    });
    this.enemies.push({ x, y, left, right, direction: 1, root, alive: true });
  }

  private createGoal() {
    const pole = MeshBuilder.CreateCylinder("goal-pole", { height: 2.2, diameter: 0.1, tessellation: 10 }, this.scene);
    pole.position.set(48.2, 0.65, -0.18);
    pole.material = material(this.scene, "goal-pole-mat", "#805438");
    const flag = MeshBuilder.CreateBox("goal-windsock", { width: 0.9, height: 0.42, depth: 0.08 }, this.scene);
    flag.position.set(48.65, 1.3, -0.18);
    flag.material = material(this.scene, "goal-flag-mat", "#F36E61");
    const stripe = MeshBuilder.CreateBox("goal-stripe", { width: 0.18, height: 0.44, depth: 0.09 }, this.scene);
    stripe.position.set(48.5, 1.3, -0.24);
    stripe.material = material(this.scene, "goal-stripe-mat", "#FFF2D7");
  }

  private updateGameplay(dt: number) {
    const previousBottom = this.playerY - PLAYER_HEIGHT / 2;
    let horizontal = this.input.horizontal();
    if (this.demo) {
      horizontal = 1;
      const shouldDemoJump = [4.6, 8.3, 13.7, 19.1, 24.6, 30.0, 35.2, 40.5].some((point) => Math.abs(this.playerX - point) < 0.12);
      if (shouldDemoJump && this.playerX - this.lastDemoJump > 1.4 && this.grounded) {
        this.input.set("jump", true);
        this.input.set("jump", false);
        this.lastDemoJump = this.playerX;
      }
    }

    if (horizontal !== 0) {
      this.facing = horizontal;
    }
    this.playerX += horizontal * 5.8 * dt;
    this.playerX = Math.max(0.45, Math.min(LEVEL_WIDTH - 0.45, this.playerX));

    if (this.input.takeJump() && this.grounded) {
      this.velocityY = JUMP_SPEED;
      this.grounded = false;
    }
    this.velocityY += GRAVITY * dt;
    this.playerY += this.velocityY * dt;
    this.grounded = false;

    for (const platform of this.platforms) {
      const top = platform.y + platform.height / 2;
      const playerBottom = this.playerY - PLAYER_HEIGHT / 2;
      const horizontalOverlap = Math.abs(this.playerX - platform.x) < platform.width / 2 + PLAYER_WIDTH / 2 - 0.04;
      if (this.velocityY <= 0 && horizontalOverlap && previousBottom >= top - 0.03 && playerBottom <= top) {
        this.playerY = top + PLAYER_HEIGHT / 2;
        this.velocityY = 0;
        this.grounded = true;
        break;
      }
    }

    if (this.playerY < -5.8) {
      this.hurt("掉进云层里了，回到起点");
    }

    this.updateEnemies(dt, previousBottom);
    this.updateStars();
    this.updatePlayerVisual();
    this.updateCameraFollow();

    if (this.playerX > 47.55 && this.playerY < 1.4) {
      this.phase = "won";
      this.input.clear();
      this.emitHud("云朵旗已抵达！星光路线完成。", true);
    }
  }

  private updateEnemies(dt: number, previousBottom: number) {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      enemy.x += enemy.direction * 1.15 * dt;
      if (enemy.x < enemy.left || enemy.x > enemy.right) {
        enemy.direction *= -1;
        enemy.x = Math.max(enemy.left, Math.min(enemy.right, enemy.x));
      }
      enemy.root.position.x = enemy.x;
      enemy.root.scaling.x = enemy.direction;
      enemy.root.position.y = enemy.y + Math.sin(this.elapsed * 4 + enemy.x) * 0.04;

      const overlapsX = Math.abs(this.playerX - enemy.x) < (PLAYER_WIDTH + ENEMY_WIDTH) / 2;
      const overlapsY = Math.abs(this.playerY - enemy.y) < (PLAYER_HEIGHT + ENEMY_HEIGHT) / 2;
      if (overlapsX && overlapsY && this.invulnerable <= 0) {
        const enemyTop = enemy.y + ENEMY_HEIGHT / 2;
        if (this.velocityY < -0.8 && previousBottom >= enemyTop - 0.06) {
          enemy.alive = false;
          enemy.root.setEnabled(false);
          this.score += 1;
          this.velocityY = 7.7;
          this.makeBurst(enemy.x, enemy.y + 0.25, "#F7C850");
        } else {
          this.hurt("橡果怪挡住了去路");
        }
      }
    }
    this.invulnerable = Math.max(0, this.invulnerable - dt);
  }

  private updateStars() {
    for (const star of this.stars) {
      if (star.collected) continue;
      star.spin += 0.06;
      star.root.rotation.z = star.spin;
      star.root.position.y = star.y + Math.sin(this.elapsed * 3 + star.x) * 0.11;
      if (Math.hypot(this.playerX - star.x, this.playerY - star.root.position.y) < 0.72) {
        star.collected = true;
        star.root.setEnabled(false);
        this.score += 1;
        this.makeBurst(star.x, star.y, "#FFF2D7");
      }
    }
  }

  private updatePlayerVisual() {
    this.player.position.set(this.playerX, this.playerY, -0.35);
    const running = Math.abs(this.input.horizontal()) > 0.1 && this.grounded;
    const bob = running ? Math.sin(this.elapsed * 15) * 0.045 : 0;
    this.player.position.y += bob;
    this.player.scaling.x = this.facing;
    this.playerBody.scaling.y = this.grounded ? 1 : 0.91;
    this.player.setEnabled(this.invulnerable <= 0 || Math.sin(this.elapsed * 24) > 0);
  }

  private updateCameraFollow() {
    const halfWidth = (this.camera.orthoRight ?? 9) - (this.camera.orthoLeft ?? -9);
    const viewHalf = halfWidth / 2;
    const targetX = Math.max(viewHalf - 0.3, Math.min(LEVEL_WIDTH - viewHalf + 0.3, this.playerX + 2.2));
    this.camera.position.x += (targetX - this.camera.position.x) * 0.08;
    this.camera.setTarget(new Vector3(this.camera.position.x, 2.5, 0));
  }

  private updateCameraViewport() {
    const engine = this.scene.getEngine();
    const aspect = Math.max(0.3, engine.getRenderWidth() / Math.max(1, engine.getRenderHeight()));
    const worldHeight = aspect < 0.8 ? 9.6 : 10;
    const halfHeight = worldHeight / 2;
    const halfWidth = halfHeight * aspect;
    this.camera.orthoLeft = -halfWidth;
    this.camera.orthoRight = halfWidth;
    this.camera.orthoTop = halfHeight;
    this.camera.orthoBottom = -halfHeight;
  }

  private animateWorld(dt: number) {
    for (let index = this.bursts.length - 1; index >= 0; index -= 1) {
      const burst = this.bursts[index];
      burst.ttl -= dt;
      burst.mesh.position.x += burst.vx * dt;
      burst.mesh.position.y += burst.vy * dt;
      burst.mesh.scaling.scaleInPlace(0.96);
      if (burst.ttl <= 0) {
        burst.mesh.dispose();
        this.bursts.splice(index, 1);
      }
    }
  }

  private makeBurst(x: number, y: number, hex: string) {
    for (let index = 0; index < 6; index += 1) {
      const shard = MeshBuilder.CreateBox(`spark-${this.elapsed}-${index}`, { size: 0.12, depth: 0.09 }, this.scene);
      shard.position.set(x, y, -0.55);
      shard.rotation.z = index * 0.8;
      shard.material = material(this.scene, `spark-mat-${this.elapsed}-${index}`, hex);
      this.bursts.push({ mesh: shard, vx: Math.cos(index) * 1.7, vy: 1.2 + Math.sin(index * 2) * 1.2, ttl: 0.45 });
    }
  }

  private hurt(message: string) {
    if (this.invulnerable > 0 || this.phase !== "active") return;
    this.lives -= 1;
    this.invulnerable = 1.15;
    this.playerX = Math.max(1.7, this.playerX - 2.7);
    this.playerY = 1.0;
    this.velocityY = 0;
    if (this.lives <= 0) {
      this.phase = "lost";
      this.input.clear();
      this.emitHud("探险家需要休息一下", true);
      return;
    }
    this.emitHud(message, true);
  }

  private handleCommand(action: "start" | "pause" | "restart") {
    if (action === "start" && (this.phase === "ready" || this.phase === "paused")) {
      this.phase = "active";
      this.emitHud(this.demo ? "演示路线已启动" : "踩过橡果怪，向云朵旗前进。", true);
      return;
    }
    if (action === "pause" && this.phase === "active") {
      this.phase = "paused";
      this.input.clear();
      this.emitHud("已暂停", true);
      return;
    }
    if (action === "restart") {
      this.reset();
    }
  }

  private reset() {
    this.playerX = 1.7;
    this.playerY = 0.1;
    this.velocityY = 0;
    this.facing = 1;
    this.lives = 3;
    this.score = 0;
    this.invulnerable = 0;
    this.phase = "active";
    this.lastDemoJump = -99;
    this.stars.forEach((star) => {
      star.collected = false;
      star.root.setEnabled(true);
    });
    this.enemies.forEach((enemy) => {
      enemy.alive = true;
      enemy.root.setEnabled(true);
    });
    this.emitHud("新的星光路线已展开", true);
  }

  private emitHud(message?: string, immediate = false) {
    if (!immediate && this.phase === "ready") return;
    window.dispatchEvent(new CustomEvent("cloud-isle-hud", {
      detail: {
        stars: this.score,
        totalStars: this.stars.length,
        lives: this.lives,
        phase: this.phase,
        message: message ?? "",
      },
    }));
  }
}
