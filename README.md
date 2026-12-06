# 搏击俱乐部

横屏 HTML5 动作游戏的第一版预览。Phaser 3 + TypeScript + Vite，画面逻辑分辨率 16:9，随屏幕缩放。手机竖屏时会提示「请横屏持机」。桌面可用键盘和鼠标。

代码仓库：[https://github.com/Pengrunyi/boji-club](https://github.com/Pengrunyi/boji-club)

GitHub Actions 工作流 `.github/workflows/pages.yml` 在 `main` 上测试并构建，再用 Actions 部署到 GitHub Pages（不是从分支直接发布）。站点根路径是 `/boji-club/`，启用 Pages 之后的地址是 [https://pengrunyi.github.io/boji-club/](https://pengrunyi.github.io/boji-club/)。仓库设置里需要把 Pages 来源选成 GitHub Actions，当前令牌无法代为打开这个开关。

## 运行

```bash
npm install
npm run dev
```

本地开发服务器使用同样的 `/boji-club/` 前缀，端口写在 `vite.config.ts`（47321）。

```bash
npm test
npm run build
npm run preview
```

```bash
npm test
npm run build
npm run preview
```

`npm run build` 会先做类型检查，再打包到 `dist/`。

## 怎么打

开始界面选地图（键盘 `1` / `2` / `3`）。**拳击场** 一开始就能进。打通一张，下一张才解锁，进度记在 `localStorage`（`boji-club-campaign`）。

| 动作 | 按键 | 说明 |
| --- | --- | --- |
| 移动 | 摇杆 / WASD / 方向键 | 走路，松开变站立 |
| 直拳 | `J` 或右下角大按钮 | 按住连打。只有伸出的拳头打到才会掉血 |
| 勾拳 | `K` | 单次，拳头扫过才算打中，会打出硬直 |
| 上勾拳 | `I` | 只花一部分气。贴身的上升拳，打空没有伤害 |
| 重击 | `U` | 气槽满了才能用，一次用光。金色拳压还在，但只有拳头重叠才掉血 |
| 劲风拳 | `L` | 打通拳击场后，在怪兽森林和灯阙解锁。花中等气，有冷却。拳风飞一段，打到身上才算 |
| 格挡 | `Shift` | 按住。红光的攻击可以被格开 |
| 闪避 | `Space` | 短冲并附带无敌。金光、紫光的攻击要闪 |
| 暂停 | `Esc` 或「暂停」 | |

右上角「声 / 静」会记住静音偏好（`localStorage` 键 `boji-club-sound`）。

## 这一版有什么

- **拳击场**：先单挑铁拳阿强，再单挑铁卫，最后两人一起上。直拳可以格挡，盾击要闪。劲风拳在这张图是锁住的。
- **怪兽森林**：通常同时两名对手（夜爪、毒棘、独目的组合），偶尔三名。劲风拳从这里开始能用。
- **灯阙**：灯使和裂枷一起守门。阙守打到中途会召来一名灯使。气更长，闪避三段。
- 打通阙守之后，会走到 **WUTOPIA**（我们的乌托邦）。
- 胜负之后可以再战。通关的地图会把下一张递过来。
- 连击、伤害数字、击倒和胜利姿势都会进结算。

角色会随地图变强一点：血量、气槽、重击威力和闪避段数。劲风拳要打通拳击场才出现。出拳打空，或者对着空气放劲风拳，旁边的对手会更想上来罚你。

## 画面

拳手的每一帧来自原始像素图，只去掉了纯黑底，没有重画。五个老对手的动作表在 `raw/enemy-actions.png`（五行四列：站立、前摇、攻击、受击）。切图只抠掉连着画面边缘的近黑底，不重画：

```bash
python3 scripts/slice_enemy_actions.py
```

攻击帧分别是直拳、爪击、盾击、吐毒和触须挥击。灯阙的灯使、裂枷、阙守，以及重击的冲击和 WUTOPIA 的画面，是按同一套粗像素另画的。拳手表从左到右、从上到下是 idle、walk、jab、hook、upper、dodge、block、hurt、down、win。左边的文字标签不会进游戏。
