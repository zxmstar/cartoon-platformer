# Assets

**Art direction:** 晴空蓝日间世界、奶油云朵、草地绿与蜂蜜金点缀；欧洲清线派儿童绘本构图，深墨蓝轮廓和轻微蜡笔纸张质感。所有角色、敌人、场景和品牌符号均为原创。

## Backgrounds

| Name | Description | Size | Image |
| --- | --- | --- | --- |
| cloud-isle-title-card | 云朵、浮岛、狐耳小探险家和终点构成的开始页场景 | 1920×1080，全屏封面 | `/manus-storage/cloud-isle-title-card_72685f88.png` |
| cloud-isle-reference | 游戏内关卡布局与色彩密度的视觉基准 | 1920×1080，参考 | `/manus-storage/cloud-isle-reference_c03c81d6.png` |

## Sprites

| Name | Description | Size | Image |
| --- | --- | --- | --- |
| cloud-isle-character-sheet | 原创狐耳小探险家姿态表，为后续精灵替换保留 | 128×128 px | `/manus-storage/cloud-isle-character-sheet_5e107ba3.png` |
| cloud-isle-environment | 平台、星星、橡果怪和终点的场景资产板 | 128×128–480×160 px | `/manus-storage/cloud-isle-environment_7c197391.png` |
| cloud-isle-logo | 蜂蜜金星和云朵轨迹的品牌图形 | 256×256 px | `/manus-storage/cloud-isle-logo_e01261cd.png` |

## Runtime Assignment

`cloud-isle-title-card` 与 `cloud-isle-logo` 由 `GameCanvas.tsx` 在首屏直接使用。关卡中的可玩实体由 `GameWorld.ts` 的轻量几何体绘制，视觉比例、颜色和轮廓严格遵守 reference；角色表和环境板作为替换资产的储备，不影响当前流畅运行的首版玩法。
