import Phaser from "phaser";
import { balance, type MapId } from "../config/balance";
import { FONT, theme } from "../config/theme";
import { sfx } from "../audio/sfx";

export class StartScene extends Phaser.Scene {
  private leaving = false;

  constructor() {
    super("start");
  }

  create(): void {
    this.leaving = false;
    this.add.image(0, 0, "bg-ring").setOrigin(0, 0).setDisplaySize(2160, 1216).setScrollFactor(0);
    this.cameras.main.setScroll(420, 180);
    this.add.rectangle(640, 360, 1280, 720, 0x100c0a, 0.62).setScrollFactor(0);

    this.add
      .text(640, 92, "搏击俱乐部", {
        fontFamily: FONT,
        fontSize: "72px",
        color: theme.goldCss,
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.add
      .text(640, 156, "横屏格斗预览  ·  选一张地图", {
        fontFamily: FONT,
        fontSize: "22px",
        color: theme.paper,
      })
      .setOrigin(0.5)
      .setScrollFactor(0);

    this.card("ring", 340, 250);
    this.card("forest", 940, 250);

    const legend = this.add.graphics().setScrollFactor(0);
    legend.fillStyle(theme.panel, 0.82);
    legend.fillRoundedRect(140, 590, 1000, 100, 16);
    legend.lineStyle(2, theme.gold, 0.7);
    legend.strokeRoundedRect(140, 590, 1000, 100, 16);
    this.add
      .text(640, 618, "移动  摇杆 / WASD / 方向键     直拳 J（按住连打）     勾拳 K     上勾拳 I", {
        fontFamily: FONT,
        fontSize: "18px",
        color: theme.paper,
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.add
      .text(640, 652, "格挡 Shift（按住）     闪避 Space（两段充能）     暂停 Esc     选图 1 / 2", {
        fontFamily: FONT,
        fontSize: "18px",
        color: theme.goldCss,
      })
      .setOrigin(0.5)
      .setScrollFactor(0);

    const sound = this.add
      .text(1180, 48, sfx.enabled ? "声音 开" : "声音 关", {
        fontFamily: FONT,
        fontSize: "18px",
        color: theme.paper,
        backgroundColor: "#2a1814",
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    sound.on("pointerdown", () => {
      const on = sfx.toggle();
      sound.setText(on ? "声音 开" : "声音 关");
    });

    this.input.keyboard?.on("keydown-ONE", () => this.go("ring"));
    this.input.keyboard?.on("keydown-TWO", () => this.go("forest"));
  }

  private card(id: MapId, x: number, y: number): void {
    const map = balance.maps[id];
    const names = map.waves.map((wave) => balance.enemies[wave].name).join("  ·  ");
    const bg = this.add.image(x, y + 70, id === "ring" ? "thumb-ring" : "thumb-forest").setDisplaySize(460, 230).setScrollFactor(0);
    const shade = this.add.rectangle(x, y + 70, 460, 230, 0x100c0a, 0.35).setScrollFactor(0);
    const frame = this.add.rectangle(x, y + 70, 460, 250, 0x000000, 0).setStrokeStyle(3, theme.gold, 0.9).setScrollFactor(0);
    const title = this.add
      .text(x, y - 78, map.name, { fontFamily: FONT, fontSize: "36px", color: theme.goldCss, fontStyle: "bold" })
      .setOrigin(0.5)
      .setScrollFactor(0);
    const blurb = this.add
      .text(x, y + 150, map.blurb, {
        fontFamily: FONT,
        fontSize: "16px",
        color: theme.paper,
        align: "center",
        wordWrap: { width: 420 },
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0);
    const foes = this.add
      .text(x, y + 210, names, { fontFamily: FONT, fontSize: "16px", color: theme.goldCss })
      .setOrigin(0.5)
      .setScrollFactor(0);
    const hit = this.add.rectangle(x, y + 80, 480, 360, 0xffffff, 0.001).setScrollFactor(0).setInteractive({ useHandCursor: true });
    const nodes = [bg, shade, frame, title, blurb, foes];
    hit.on("pointerover", () => frame.setStrokeStyle(4, 0xfff1c9, 1));
    hit.on("pointerout", () => frame.setStrokeStyle(3, theme.gold, 0.9));
    hit.on("pointerdown", () => {
      nodes.forEach((node) => node.setAlpha(0.85));
      this.go(id);
    });
  }

  private go(id: MapId): void {
    if (this.leaving) return;
    this.leaving = true;
    sfx.ui();
    this.scene.start("fight", { mapId: id });
  }
}
