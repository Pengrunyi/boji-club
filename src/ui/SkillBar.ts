import Phaser from "phaser";
import { balance } from "../config/balance";
import { heavyReady } from "../combat/kit";
import { FONT, theme } from "../config/theme";
import type { FightInput } from "../input/FightInput";

interface Btn {
  id: "jab" | "hook" | "upper" | "heavy" | "gust" | "block" | "dodge";
  x: number;
  y: number;
  r: number;
  circle: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  hint: Phaser.GameObjects.Text;
}

/** Bottom-right cluster, kept clear of the fight lane by the camera offset. */
export class SkillBar {
  private readonly buttons: Btn[] = [];
  private readonly pie: Phaser.GameObjects.Graphics;
  private readonly pips: Phaser.GameObjects.Arc[] = [];
  private readonly lock: Phaser.GameObjects.Graphics | null = null;
  private showHints: boolean;

  constructor(
    scene: Phaser.Scene,
    private readonly input: FightInput,
    dodgeCharges: number,
    private readonly gustLocked: boolean,
  ) {
    this.showHints = window.matchMedia("(pointer: fine)").matches;
    const specs: Array<Omit<Btn, "circle" | "label" | "hint">> = [
      { id: "gust", x: 988, y: 500, r: 36 },
      { id: "heavy", x: 1144, y: 470, r: 34 },
      { id: "hook", x: 1060, y: 556, r: 34 },
      { id: "upper", x: 1224, y: 530, r: 34 },
      { id: "jab", x: 1144, y: 604, r: 46 },
      { id: "block", x: 1060, y: 670, r: 34 },
      { id: "dodge", x: 1224, y: 662, r: 34 },
    ];
    const labels: Record<Btn["id"], { name: string; hint: string }> = {
      jab: { name: "直拳", hint: "J" },
      hook: { name: "勾拳", hint: "K" },
      upper: { name: "上勾拳", hint: "I" },
      heavy: { name: "重击", hint: "U" },
      gust: { name: "劲风拳", hint: "L" },
      block: { name: "格挡", hint: "Shift" },
      dodge: { name: "闪避", hint: "Space" },
    };
    for (const spec of specs) {
      const primary = spec.id === "jab";
      const circle = scene.add
        .circle(spec.x, spec.y, spec.r, primary ? theme.leather : theme.leatherDeep, 0.94)
        .setStrokeStyle(3, theme.gold, 0.95)
        .setScrollFactor(0)
        .setDepth(1500);
      circle.setInteractive();
      const label = scene.add
        .text(spec.x, spec.y - (this.showHints ? 6 : 0), labels[spec.id].name, {
          fontFamily: FONT,
          fontSize: primary ? "20px" : spec.id === "gust" ? "14px" : "15px",
          color: theme.paper,
          fontStyle: "bold",
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(1520);
      const hint = scene.add
        .text(spec.x, spec.y + (primary ? 16 : 14), labels[spec.id].hint, {
          fontFamily: FONT,
          fontSize: "11px",
          color: theme.goldCss,
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(1520)
        .setVisible(this.showHints);
      const button: Btn = { ...spec, circle, label, hint };
      this.bind(button);
      this.buttons.push(button);
    }
    if (this.gustLocked) this.lock = this.drawLock(scene, 1010, 476);
    for (let i = 0; i < dodgeCharges; i += 1) {
      this.pips.push(scene.add.circle(1188 + i * 14, 708, 4, theme.gold, 1).setScrollFactor(0).setDepth(1520));
    }
    this.pie = scene.add.graphics().setScrollFactor(0).setDepth(1510);
  }

  setEnabled(on: boolean): void {
    for (const button of this.buttons) {
      if (on) button.circle.setInteractive();
      else button.circle.disableInteractive();
      button.circle.setAlpha(on ? 1 : 0.4);
    }
    if (!on) {
      this.input.jabHeld = false;
      this.input.blockHeld = false;
      this.input.jabQueued = false;
      this.input.blockQueued = false;
    }
  }

  update(
    cooldowns: { jab: number; hook: number; uppercut: number; heavy: number; gust: number },
    energy: number,
    maxEnergy: number,
    upperEnergy: number,
    dodgeCharges: number,
    time: number,
  ): void {
    this.pie.clear();
    const ready = heavyReady(energy, maxEnergy);
    const heavy = this.buttons.find((button) => button.id === "heavy");
    if (heavy) {
      heavy.circle.setFillStyle(ready ? 0x8a5a22 : 0x241610, ready ? 0.96 : 0.72);
      const pulse = ready ? 0.75 + Math.sin(time / 140) * 0.25 : 0.45;
      heavy.circle.setStrokeStyle(ready ? 4 : 3, ready ? 0xffe1a8 : theme.gold, pulse);
      if (!ready && maxEnergy > 0) {
        const ratio = Phaser.Math.Clamp(energy / maxEnergy, 0, 1);
        this.pie.lineStyle(4, theme.gold, 0.9);
        this.pie.beginPath();
        this.pie.arc(
          heavy.x,
          heavy.y,
          heavy.r + 4,
          Phaser.Math.DegToRad(-90),
          Phaser.Math.DegToRad(-90 + 360 * ratio),
          false,
        );
        this.pie.strokePath();
      }
    }
    const upper = this.buttons.find((button) => button.id === "upper");
    if (upper) {
      const upperReady = energy >= upperEnergy;
      upper.circle.setFillStyle(upperReady ? theme.leatherDeep : 0x241610, upperReady ? 0.94 : 0.7);
    }
    const gust = this.buttons.find((button) => button.id === "gust");
    if (gust) {
      if (this.gustLocked) {
        gust.circle.setFillStyle(0x241610, 0.62);
        gust.circle.setStrokeStyle(3, 0x6a5a48, 0.85);
        gust.label.setColor("#8d7d6c");
        gust.hint.setColor("#8d7d6c");
      } else {
        const gustReady = energy >= balance.swings.gust.energy;
        gust.circle.setFillStyle(gustReady ? theme.leatherDeep : 0x241610, gustReady ? 0.94 : 0.7);
        gust.label.setColor(theme.paper);
        gust.hint.setColor(theme.goldCss);
      }
    }
    if (this.lock) this.lock.setVisible(!this.gustLocked ? false : true);
    for (const button of this.buttons) {
      if (button.id === "gust" && this.gustLocked) continue;
      if (button.id === "jab" || button.id === "hook" || button.id === "upper" || button.id === "heavy" || button.id === "gust") {
        const id = button.id === "upper" ? "uppercut" : button.id;
        const max = balance.swings[id].cooldown;
        const left = cooldowns[id];
        if (left > 0 && max > 0) {
          const ratio = left / max;
          this.pie.fillStyle(0x000000, 0.55);
          this.pie.slice(
            button.x,
            button.y,
            button.r,
            Phaser.Math.DegToRad(-90),
            Phaser.Math.DegToRad(-90 + 360 * ratio),
            false,
          );
          this.pie.fillPath();
        }
      }
      if (button.id === "heavy") continue;
      const pressed = (button.id === "jab" && this.input.jabHeld) || (button.id === "block" && this.input.blockHeld);
      button.circle.setStrokeStyle(3, pressed ? 0xfff1c9 : theme.gold, 1);
    }
    this.pips.forEach((pip, index) => {
      pip.setFillStyle(index < dodgeCharges ? theme.gold : 0x4a4036, 1);
    });
  }

  private drawLock(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Graphics {
    const lock = scene.add.graphics().setScrollFactor(0).setDepth(1530);
    lock.lineStyle(2, 0xe0c48a, 0.95);
    lock.beginPath();
    lock.arc(x, y + 8, 5, Math.PI, 0, false);
    lock.strokePath();
    lock.fillStyle(0xe0c48a, 0.95);
    lock.fillRoundedRect(x - 6, y + 12, 12, 8, 2);
    return lock;
  }

  private bind(button: Btn): void {
    const down = () => {
      if (button.id === "jab") {
        this.input.jabHeld = true;
        this.input.jabQueued = true;
      }
      if (button.id === "block") {
        this.input.blockHeld = true;
        this.input.blockQueued = true;
      }
      if (button.id === "hook") this.input.hookQueued = true;
      if (button.id === "upper") this.input.upperQueued = true;
      if (button.id === "heavy") this.input.heavyQueued = true;
      if (button.id === "gust") this.input.gustQueued = true;
      if (button.id === "dodge") this.input.dodgeQueued = true;
    };
    const up = () => {
      if (button.id === "jab") this.input.jabHeld = false;
      if (button.id === "block") this.input.blockHeld = false;
    };
    button.circle.on("pointerdown", down);
    button.circle.on("pointerup", up);
    button.circle.on("pointerout", up);
    button.circle.on("pointerupoutside", up);
  }
}
