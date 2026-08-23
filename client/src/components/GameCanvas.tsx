// 晴空绘本远征：此画框以生成的绘本封面迎接玩家，并以拇指可达的弧形控制带支撑完整闯关体验。

import { useEffect, useRef, useState } from "react";
import { Engine } from "@babylonjs/core/Engines/engine";
import { createGameScene, type GameHandle } from "@/game/scene";

type Phase = "ready" | "active" | "paused" | "won" | "lost";
type Hud = { stars: number; totalStars: number; lives: number; phase: Phase; message: string };

const initialHud: Hud = { stars: 0, totalStars: 10, lives: 3, phase: "ready", message: "" };

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startedRef = useRef(false);
  const [hud, setHud] = useState<Hud>(initialHud);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || startedRef.current) return;
    startedRef.current = true;

    const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, adaptToDeviceRatio: true });
    let handle: GameHandle | null = null;
    createGameScene(engine, canvas).then((gameHandle) => {
      handle = gameHandle;
      engine.runRenderLoop(() => gameHandle.scene.render());
      if (new URLSearchParams(window.location.search).has("demo")) {
        window.dispatchEvent(new CustomEvent("cloud-isle-command", { detail: { action: "start" } }));
      }
    });

    const onResize = () => engine.resize();
    const onHud = (event: Event) => setHud((event as CustomEvent<Hud>).detail);
    window.addEventListener("resize", onResize);
    window.addEventListener("cloud-isle-hud", onHud);

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("cloud-isle-hud", onHud);
      handle?.dispose();
      engine.dispose();
      startedRef.current = false;
    };
  }, []);

  const sendInput = (action: "left" | "right" | "jump", active: boolean) => {
    window.dispatchEvent(new CustomEvent("cloud-isle-input", { detail: { action, active } }));
  };
  const command = (action: "start" | "pause" | "restart") => {
    window.dispatchEvent(new CustomEvent("cloud-isle-command", { detail: { action } }));
  };
  const bindControl = (action: "left" | "right" | "jump") => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      sendInput(action, true);
    },
    onPointerUp: () => sendInput(action, false),
    onPointerCancel: () => sendInput(action, false),
    onPointerLeave: () => sendInput(action, false),
  });

  const showCover = hud.phase === "ready";
  const showMessage = hud.phase === "won" || hud.phase === "lost" || hud.phase === "paused";

  return (
    <main className="game-shell" aria-label="云朵岛大冒险">
      <canvas ref={canvasRef} className="game-canvas" aria-label="云朵岛游戏画面" />

      <header className={`game-hud ${hud.phase === "ready" ? "is-hidden" : ""}`}>
        <div className="hud-chip" aria-label={`已收集 ${hud.stars} 颗星星`}>✦ <strong>{hud.stars}</strong><span> / {hud.totalStars}</span></div>
        <div className="hud-chip hud-level">云朵岛 · 1-1</div>
        <div className="hud-chip hud-lives" aria-label={`剩余 ${hud.lives} 点体力`}>♥ <strong>{hud.lives}</strong></div>
        <button className="pause-button" type="button" onClick={() => command(hud.phase === "paused" ? "start" : "pause")} aria-label={hud.phase === "paused" ? "继续游戏" : "暂停游戏"}>{hud.phase === "paused" ? "▶" : "Ⅱ"}</button>
      </header>

      {showCover && (
        <section className="cover-panel">
          <div className="cover-world" aria-hidden="true">
            <div className="cover-sun" />
            <div className="cover-cloud cloud-a" /><div className="cover-cloud cloud-b" /><div className="cover-cloud cloud-c" />
            <div className="cover-hills hill-far" /><div className="cover-hills hill-near" />
            <div className="cover-star cover-star-one">✦</div><div className="cover-star cover-star-two">✦</div><div className="cover-star cover-star-three">✦</div>
            <div className="cover-island"><span /><span /><span /></div>
            <div className="cover-flag"><i /><b /></div>
          </div>
          <div className="cover-content">
            <div className="brand-mark" role="img" aria-label="蜂蜜金星与云朵轨迹品牌标记"><i /><b /><em /></div>
            <p className="eyebrow">原创绘本横版平台游戏</p>
            <h1>云朵岛<br /><em>大冒险</em></h1>
            <p className="cover-copy">踩过橡果怪，收好星光，奔向云朵旗。</p>
            <button className="primary-action" type="button" onClick={() => command("start")}>开始探险 <span>→</span></button>
            <p className="controls-tip">轻触左右移动，按住跳跃键越过浮岛<br />桌面端可用 A / D 与空格键</p>
          </div>
        </section>
      )}

      {showMessage && (
        <section className="message-panel" role="dialog" aria-modal="true" aria-label="游戏状态">
          <div className="message-card">
            <div className="message-star">{hud.phase === "won" ? "✦" : hud.phase === "lost" ? "☁" : "Ⅱ"}</div>
            <p>{hud.phase === "won" ? "浮岛抵达" : hud.phase === "lost" ? "重新整装" : "暂时停靠"}</p>
            <h2>{hud.message || "星光路线等待继续"}</h2>
            <button className="primary-action" type="button" onClick={() => command(hud.phase === "paused" ? "start" : "restart")}>{hud.phase === "paused" ? "继续探险" : "再来一趟"} <span>→</span></button>
          </div>
        </section>
      )}

      {hud.message && hud.phase === "active" && <div className="toast-message" role="status">{hud.message}</div>}

      <nav className={`touch-controls ${hud.phase === "active" ? "" : "is-hidden"}`} aria-label="游戏触控操作">
        <div className="move-controls">
          <button className="control-button" type="button" aria-label="向左移动" {...bindControl("left")}>‹</button>
          <button className="control-button" type="button" aria-label="向右移动" {...bindControl("right")}>›</button>
        </div>
        <button className="control-button jump-control" type="button" aria-label="跳跃" {...bindControl("jump")}>↑<small>跳跃</small></button>
      </nav>
    </main>
  );
}
