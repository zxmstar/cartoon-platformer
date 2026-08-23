// 晴空绘本远征：应用路由刻意收束为一张全屏游戏画布，避免网页框架分散横版闯关的注意力。

import ErrorBoundary from "./components/ErrorBoundary";
import GameCanvas from "./components/GameCanvas";

export default function App() {
  return (
    <ErrorBoundary>
      <GameCanvas />
    </ErrorBoundary>
  );
}
