import Phaser from "phaser";
import { balance, type MapId } from "../config/balance";
import { FONT, theme } from "../config/theme";
import { sfx } from "../audio/sfx";

export interface ResultData {
  mapId: MapId;
  outcome: "win" | "lose";
  time: number;
  maxCombo: number;
}

export class ResultScene extends Phaser.Scene {
  private dataPack: ResultData = { mapId: "ring", outcome: "lose", time: 0, maxCombo: 0 };
  private leaving = false;

  constructor() {
    super("result");
  }

  init(data: ResultData): void {
    if (data && data.mapId) this.dataPack = data;
  }

  create(): void {
    this.leaving = false;
    const pack = this.dataPack;
    const map = balance.maps[pack.mapId];
    const won = pack.outcome === "win";
    this.add.image(0, 0, pack.mapId === "ring" ? "bg-ring" : "bg-forest").setOrigin(0, 0);
    this.cameras.main.setScroll(300, 160);
    this.add.rectangle(640, 360, 1280, 720, 0x100c0a, 0.72).setScrollFactor(0);

    const pose = this.add.sprite(640, 300, "boxer", won ? "win_4" : "down_6").setOrigin(0.5, 1).setScrollFactor(0);
    if (!won) pose.setFlipX(false);

    this.add
      .text(640, 340, won ? "胜利" : "落败", {
        fontFamily: FONT,
        fontSize: "68px",
        color: won ? theme.goldCss : theme.danger,
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.add
      .text(640, 400, `${map.name}  ·  ${this.format(pack.time)}  ·  最高连击 ${pack.maxCombo}`, {
        fontFamily: FONT,
        fontSize: "22px",
        color: theme.paper,
      })
      .setOrigin(0.5)
      .setScrollFactor(0);

    this.button(500, 500, "再战", () => this.leave("fight"));
    this.button(780, 500, "返回选图", () => this.leave("start"));
    if (won) sfx.win();
  }

  private leave(target: "fight" | "start"): void {
    if (this.leaving) return;
    this.leaving = true;
    sfx.ui();
    if (target === "fight") this.scene.start("fight", { mapId: this.dataPack.mapId });
    else this.scene.start("start");
  }

  private button(x: number, y: number, label: string, onClick: () => void): void {
    const rect = this.add
      .rectangle(x, y, 220, 64, theme.leather, 1)
      .setStrokeStyle(3, theme.gold, 1)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(x, y, label, { fontFamily: FONT, fontSize: "26px", color: theme.paper, fontStyle: "bold" })
      .setOrigin(0.5)
      .setScrollFactor(0);
    rect.on("pointerdown", onClick);
    rect.on("pointerover", () => rect.setFillStyle(0x8a3a32, 1));
    rect.on("pointerout", () => rect.setFillStyle(theme.leather, 1));
  }

  private format(time: number): string {
    const total = Math.floor(time);
    const mm = String(Math.floor(total / 60)).padStart(2, "0");
    const ss = String(total % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }
}
