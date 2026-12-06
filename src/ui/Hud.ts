import Phaser from "phaser";
import { FONT, theme } from "../config/theme";

export class Hud {
  private readonly hpFill: Phaser.GameObjects.Rectangle;
  private readonly energyFill: Phaser.GameObjects.Rectangle;
  private readonly hpText: Phaser.GameObjects.Text;
  private readonly bout: Phaser.GameObjects.Text;
  private readonly round: Phaser.GameObjects.Text;
  private readonly combo: Phaser.GameObjects.Text;
  private readonly timer: Phaser.GameObjects.Text;
  private readonly soundLabel: Phaser.GameObjects.Text;
  readonly onPause: () => void;
  readonly onSound: () => void;

  constructor(scene: Phaser.Scene, onPause: () => void, onSound: () => void) {
    this.onPause = onPause;
    this.onSound = onSound;
    const panel = scene.add.graphics().setScrollFactor(0).setDepth(1300);
    panel.fillStyle(theme.panel, 0.72);
    panel.fillRoundedRect(16, 12, 430, 78, 16);
    panel.lineStyle(2, theme.gold, 0.8);
    panel.strokeRoundedRect(16, 12, 430, 78, 16);
    panel.fillStyle(theme.panel, 0.72);
    panel.fillRoundedRect(500, 12, 280, 64, 16);
    panel.lineStyle(2, theme.gold, 0.55);
    panel.strokeRoundedRect(500, 12, 280, 64, 16);

    const portrait = scene.add.image(62, 51, "portrait").setDisplaySize(58, 58).setScrollFactor(0).setDepth(1310);
    const ring = scene.add.graphics().setScrollFactor(0).setDepth(1311);
    ring.lineStyle(3, theme.gold, 1);
    ring.strokeCircle(portrait.x, portrait.y, 30);

    scene.add.rectangle(250, 40, 250, 14, theme.hpDark).setOrigin(0, 0.5).setScrollFactor(0).setDepth(1310);
    this.hpFill = scene.add.rectangle(250, 40, 250, 14, theme.hp).setOrigin(0, 0.5).setScrollFactor(0).setDepth(1311);
    scene.add.rectangle(250, 62, 250, 10, theme.energyDark).setOrigin(0, 0.5).setScrollFactor(0).setDepth(1310);
    this.energyFill = scene.add
      .rectangle(250, 62, 250, 10, theme.energy)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(1311);
    this.hpText = scene.add
      .text(250, 22, "", { fontFamily: FONT, fontSize: "13px", color: theme.paper })
      .setScrollFactor(0)
      .setDepth(1312);
    scene.add
      .text(396, 70, "气", { fontFamily: FONT, fontSize: "12px", color: theme.goldCss })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(1312);

    this.bout = scene.add
      .text(640, 28, "", { fontFamily: FONT, fontSize: "26px", color: theme.goldCss, fontStyle: "bold" })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1312);
    this.round = scene.add
      .text(640, 54, "", { fontFamily: FONT, fontSize: "15px", color: theme.paper })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1312);
    this.combo = scene.add
      .text(640, 96, "", {
        fontFamily: FONT,
        fontSize: "22px",
        color: theme.goldCss,
        fontStyle: "bold",
        stroke: "#140e0c",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1312);

    this.timer = scene.add
      .text(1088, 36, "00:00", { fontFamily: FONT, fontSize: "28px", color: theme.paper, fontStyle: "bold" })
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(1312);

    this.soundLabel = this.iconButton(scene, 1148, 40, "声", () => this.onSound());
    this.iconButton(scene, 1224, 40, "暂停", () => this.onPause());
  }

  refresh(state: {
    hp: number;
    maxHp: number;
    energy: number;
    maxEnergy: number;
    bout: string;
    round: string;
    combo: number;
    time: number;
    soundOn: boolean;
  }): void {
    const hpRatio = Phaser.Math.Clamp(state.hp / state.maxHp, 0, 1);
    const enRatio = Phaser.Math.Clamp(state.energy / state.maxEnergy, 0, 1);
    this.hpFill.width = 250 * hpRatio;
    this.energyFill.width = 250 * enRatio;
    this.energyFill.setFillStyle(enRatio >= 0.995 ? 0xffe7ad : theme.energy);
    this.hpText.setText(`${Math.ceil(state.hp)} / ${state.maxHp}`);
    this.bout.setText(state.bout);
    this.round.setText(state.round);
    this.combo.setText(state.combo >= 2 ? `${state.combo} 连击` : "");
    const total = Math.floor(state.time);
    const mm = String(Math.floor(total / 60)).padStart(2, "0");
    const ss = String(total % 60).padStart(2, "0");
    this.timer.setText(`${mm}:${ss}`);
    this.soundLabel.setText(state.soundOn ? "声" : "静");
  }

  private iconButton(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void): Phaser.GameObjects.Text {
    const circle = scene.add
      .circle(x, y, 24, theme.leatherDeep, 0.92)
      .setStrokeStyle(2, theme.gold, 0.9)
      .setScrollFactor(0)
      .setDepth(1500);
    circle.setInteractive();
    const text = scene.add
      .text(x, y, label, { fontFamily: FONT, fontSize: label.length > 1 ? "13px" : "18px", color: theme.paper })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1520);
    circle.on("pointerdown", () => onClick());
    return text;
  }
}
