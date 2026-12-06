import Phaser from "phaser";
import { FONT, theme } from "../config/theme";
import { sfx } from "../audio/sfx";
import { recordClear } from "../storage/campaign";

interface EndingData {
  time?: number;
  maxCombo?: number;
  replay?: boolean;
}

/** Arrival at WUTOPIA after the gate warden falls. */
export class EndingScene extends Phaser.Scene {
  private timeSpent = 0;
  private maxCombo = 0;
  private settled = false;
  private choices: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super("ending");
  }

  init(data: EndingData): void {
    this.timeSpent = data?.time ?? 0;
    this.maxCombo = data?.maxCombo ?? 0;
    this.settled = false;
    this.choices = [];
  }

  create(): void {
    recordClear("gate");
    const bg = this.add.image(40, -40, "bg-wutopia").setOrigin(0, 0).setDepth(0);
    this.tweens.add({
      targets: bg,
      x: -560,
      y: -220,
      duration: 7600,
      ease: "Sine.easeInOut",
    });

    const walker = this.add.sprite(180, 500, "boxer", "walk_0").setOrigin(0.5, 1).setScale(2).setDepth(6).setScrollFactor(0);
    walker.play("walk");
    this.tweens.add({
      targets: walker,
      x: 460,
      y: 630,
      duration: 3200,
      ease: "Sine.easeInOut",
      onComplete: () => walker.play("win"),
    });

    for (const [index, x] of [430, 560, 710, 880].entries()) {
      const glow = this.add.image(x, 300, "glow").setScrollFactor(0).setDepth(4).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: glow,
        alpha: 0.65,
        delay: 1800 + index * 260,
        duration: 500,
        yoyo: true,
        repeat: -1,
        hold: 360,
      });
    }

    const word = this.add.image(640, 120, "wutopia-word").setScrollFactor(0).setDepth(8).setAlpha(0).setScale(1.55);
    this.tweens.add({
      targets: word,
      alpha: 1,
      y: 150,
      delay: 3000,
      duration: 900,
      ease: "Sine.easeOut",
      onStart: () => sfx.win(),
    });
    const sub = this.add
      .text(640, 230, "我们的乌托邦", {
        fontFamily: FONT,
        fontSize: "28px",
        color: theme.goldCss,
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(8)
      .setAlpha(0);
    const line = this.add
      .text(640, 272, "门开了。这是我们走到的地方。", {
        fontFamily: FONT,
        fontSize: "20px",
        color: theme.paper,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(8)
      .setAlpha(0);
    this.tweens.add({ targets: sub, alpha: 1, delay: 3900, duration: 600 });
    this.tweens.add({ targets: line, alpha: 1, delay: 4500, duration: 600 });

    const veil = this.add.rectangle(640, 360, 1280, 720, 0x100c0a, 1).setScrollFactor(0).setDepth(30);
    this.tweens.add({ targets: veil, alpha: 0, duration: 700, onComplete: () => veil.destroy() });

    const skip = this.add
      .text(1200, 680, "跳过", {
        fontFamily: FONT,
        fontSize: "18px",
        color: theme.paper,
        backgroundColor: "#2a1814",
        padding: { x: 10, y: 6 },
      })
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });
    skip.on("pointerdown", () => this.finishArrival(bg, walker, word, sub, line, skip));
    this.time.delayedCall(5400, () => this.finishArrival(bg, walker, word, sub, line, skip));
  }

  private finishArrival(
    bg: Phaser.GameObjects.Image,
    walker: Phaser.GameObjects.Sprite,
    word: Phaser.GameObjects.Image,
    sub: Phaser.GameObjects.Text,
    line: Phaser.GameObjects.Text,
    skip: Phaser.GameObjects.Text,
  ): void {
    if (this.settled) return;
    this.settled = true;
    this.tweens.killTweensOf(bg);
    bg.setPosition(-560, -220);
    walker.setPosition(460, 630);
    walker.play("win");
    word.setAlpha(1).setPosition(640, 150);
    sub.setAlpha(1);
    line.setAlpha(1);
    skip.destroy();
    const stats =
      this.timeSpent > 0
        ? `${this.format(this.timeSpent)}  ·  最高连击 ${this.maxCombo}`
        : "可以再走一次，或回到选图";
    const note = this.add
      .text(640, 500, stats, { fontFamily: FONT, fontSize: "16px", color: theme.muted })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(12);
    this.choices.push(note);
    this.choices.push(this.button(300, 676, "再看一遍", () => this.scene.restart({ replay: true })));
    this.choices.push(this.button(640, 676, "重打灯阙", () => this.scene.start("fight", { mapId: "gate" })));
    this.choices.push(this.button(980, 676, "返回选图", () => this.scene.start("start")));
  }

  private button(x: number, y: number, label: string, onClick: () => void): Phaser.GameObjects.Rectangle {
    const rect = this.add
      .rectangle(x, y, 200, 52, theme.leather, 1)
      .setStrokeStyle(3, theme.gold, 1)
      .setScrollFactor(0)
      .setDepth(12)
      .setInteractive({ useHandCursor: true });
    const text = this.add
      .text(x, y, label, { fontFamily: FONT, fontSize: "22px", color: theme.paper, fontStyle: "bold" })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(13);
    this.choices.push(text);
    rect.on("pointerdown", () => {
      sfx.ui();
      onClick();
    });
    rect.on("pointerover", () => rect.setFillStyle(0x8a3a32, 1));
    rect.on("pointerout", () => rect.setFillStyle(theme.leather, 1));
    return rect;
  }

  private format(time: number): string {
    const total = Math.floor(time);
    const mm = String(Math.floor(total / 60)).padStart(2, "0");
    const ss = String(total % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }
}
