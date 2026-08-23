// 晴空绘本远征：输入只表达“左、右、跳跃”意图，给移动端大拇指操作和桌面键盘同样清楚的反馈。

export type InputAction = "left" | "right" | "jump";

export class InputManager {
  private readonly actions: Record<InputAction, boolean> = {
    left: false,
    right: false,
    jump: false,
  };

  private jumpQueued = false;
  private readonly onKeyDown: (event: KeyboardEvent) => void;
  private readonly onKeyUp: (event: KeyboardEvent) => void;
  private readonly onVirtualInput: EventListener;

  constructor() {
    this.onKeyDown = (event) => {
      const action = this.actionFromKey(event.code);
      if (!action) return;
      event.preventDefault();
      this.set(action, true);
    };

    this.onKeyUp = (event) => {
      const action = this.actionFromKey(event.code);
      if (!action) return;
      event.preventDefault();
      this.set(action, false);
    };

    this.onVirtualInput = ((event: CustomEvent<{ action: InputAction; active: boolean }>) => {
      this.set(event.detail.action, event.detail.active);
    }) as EventListener;

    window.addEventListener("keydown", this.onKeyDown, { passive: false });
    window.addEventListener("keyup", this.onKeyUp, { passive: false });
    window.addEventListener("cloud-isle-input", this.onVirtualInput);
  }

  set(action: InputAction, active: boolean) {
    if (action === "jump" && active && !this.actions.jump) {
      this.jumpQueued = true;
    }
    this.actions[action] = active;
  }

  horizontal() {
    return Number(this.actions.right) - Number(this.actions.left);
  }

  takeJump() {
    const queued = this.jumpQueued;
    this.jumpQueued = false;
    return queued;
  }

  clear() {
    this.actions.left = false;
    this.actions.right = false;
    this.actions.jump = false;
    this.jumpQueued = false;
  }

  dispose() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("cloud-isle-input", this.onVirtualInput);
  }

  private actionFromKey(code: string): InputAction | null {
    if (code === "ArrowLeft" || code === "KeyA") return "left";
    if (code === "ArrowRight" || code === "KeyD") return "right";
    if (code === "Space" || code === "ArrowUp" || code === "KeyW") return "jump";
    return null;
  }
}
