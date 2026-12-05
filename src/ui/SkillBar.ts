import Phaser from "phaser";
import { balance } from "../config/balance";
import { FONT, theme } from "../config/theme";
import type { FightInput } from "../input/FightInput";

interface Btn {
  id: "jab" | "hook" | "upper" | "block" | "dodge";
  x: number;
  y: number;
  r: number;
  circle: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  hint: Phaser.GameObjects.Text;
  hold: boolean;
}

export class SkillBar {
  private readonly buttons: Btn[] = [];
  private readonly pie: Phaser.GameObjects.Graphics;
  private readonly pips: Phaser.GameObjects.Arc[] = [];
  private showHints: boolean;

  constructor(
    scene: Phaser.Scene,
    private readonly input: FightInput,
  ) {
    this.showHints = window.matchMedia("(pointer: fine)").matches;
    const specs: Array<Omit<Btn, "circle" | "label" | "hint">> = [
      { id: "hook", x: 1010, y: 512, r: 42, hold: false },
      { id: "upper", x: 1218, y: 496, r: 44, hold: false },
      { id: "jab", x: 1116, y: 586, r: 62, hold: true },
      { id: "block", x: 1010, y: 662, r: 42, hold: true },
      { id: "dodge", x: 1218, y: 662, r: 44, hold: false },
    ];
    const labels: Record<Btn["id"], { name: string; hint: string }> = {
      jab: { name: "直拳", hint: "J" },
      hook: { name: "勾拳", hint: "K" },
      upper: { name: "上勾拳", hint: "I" },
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
          fontSize: primary ? "22px" : "15px",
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
    for (let i = 0; i < balance.dodge.charges; i += 1) {
      this.pips.push(
        scene.add.circle(1196 + i * 16, 712, 4, theme.gold, 1).setScrollFactor(0).setDepth(1520),
      );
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

  update(cooldowns: { jab: number; hook: number; uppercut: number }, energy: number, dodgeCharges: number): void {
    this.pie.clear();
    const upper = this.buttons.find((b) => b.id === "upper");
    if (upper) {
      const ready = energy >= balance.swings.uppercut.energy;
      upper.circle.setFillStyle(ready ? theme.leatherDeep : 0x241610, ready ? 0.94 : 0.7);
    }
    for (const button of this.buttons) {
      if (button.id === "jab" || button.id === "hook" || button.id === "upper") {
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
      const pressed =
        (button.id === "jab" && this.input.jabHeld) || (button.id === "block" && this.input.blockHeld);
      button.circle.setStrokeStyle(3, pressed ? 0xfff1c9 : theme.gold, 1);
    }
    this.pips.forEach((pip, index) => {
      pip.setFillStyle(index < dodgeCharges ? theme.gold : 0x4a4036, 1);
    });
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
