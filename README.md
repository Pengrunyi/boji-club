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

开始界面选 **拳击场** 或 **怪兽森林**（键盘 `1` / `2` 也可以）。

| 动作 | 按键 | 按住 |
| --- | --- | --- |
| 移动 | 摇杆 / WASD / 方向键 | 走路，松开变站立 |
| 直拳 | `J` 或右下角大按钮 | 按住连打，出手快、距离短 |
| 勾拳 | `K` | 单次，范围更宽，会打出硬直 |
| 上勾拳 | `I` | 消耗气槽，击中更重 |
| 格挡 | `Shift` | 按住，正面攻击不掉血 |
| 闪避 | `Space` | 短冲并附带无敌，两段充能 |
| 暂停 | `Esc` 或「暂停」 | |

右上角「声 / 静」会记住静音偏好（`localStorage` 键 `boji-club-sound`）。

## 这一版有什么

- **拳击场**：铁拳阿强，打倒后出现更硬的铁卫。
- **怪兽森林**：夜爪、毒棘，最后是独目。
- 胜负之后可以再战，或回到选图。
- 连击、伤害数字、击倒和胜利姿势都会进结算。

## 画面

拳手的每一帧和五个敌人立绘来自原始像素图，只去掉了纯黑底，没有重画。`public/assets/` 里是切好的图。要重新切片，把原图放在 `raw/boxer-spritesheet.png` 和 `raw/enemies.png`，然后：

```bash
npm run art
```

拳手表从左到右、从上到下是 idle、walk、jab、hook、upper、dodge、block、hurt、down、win。左边的文字标签不会进游戏。敌人从左到右是铁拳阿强、夜爪、铁卫、毒棘、独目。敌人没有分帧，只有浮动、前冲、击退、闪白和淡出。
