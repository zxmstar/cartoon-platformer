# Runtime Structure

## 运行分层

| 模块 | 所属文件 | 职责 |
| --- | --- | --- |
| React 画框 | `client/src/components/GameCanvas.tsx` | 创建全屏画布，展示 HUD、开始页与触控按钮，并通过 DOM 自定义事件与游戏通信。 |
| 场景入口 | `client/src/game/scene.ts` | 初始化 Babylon `Scene`、正交相机、光照和 `GameWorld`，处理生命周期清理。 |
| 世界规则 | `client/src/game/GameWorld.ts` | 持有关卡、玩家、敌人、星星、镜头与胜负状态，按帧更新所有游戏规则。 |
| 语义输入 | `client/src/game/InputManager.ts` | 将键盘、触控与自动演示统一为 `left`、`right`、`jump` 三个语义动作。 |
| 视觉素材 | `client/src/game/assets.ts` | 集中定义生成图像的持久存储地址，避免游戏模块散落硬编码 URL。 |

## 状态契约

`GameWorld` 通过 `cloud-isle-hud` 事件向 DOM 发送 `{ stars, totalStars, lives, phase, message }`。`GameCanvas` 通过 `cloud-isle-input` 发送持续动作，通过 `cloud-isle-command` 发送开始、暂停与重开命令。游戏逻辑不依赖 React 状态。

## Asset Hints

标题卡是首屏显著背景，承载生成美术而不影响游戏内实时性能；实时场景则用拥有手绘色彩、描边和景深层次的轻量 Babylon 几何体渲染。角色精灵表和环境资产已在清单中记录，后续可替换程序化节点而不影响玩法接口。
