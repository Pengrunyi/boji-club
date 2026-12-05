import Phaser from "phaser";
import { FONT } from "../config/theme";

export function floatText(scene: Phaser.Scene, x: number, y: number, message: string, color: string): void {
  const text = scene.add
    .text(x, y - 96, message, {
      fontFamily: FONT,
      fontSize: "22px",
      color,
      fontStyle: "bold",
      stroke: "#140e0c",
      strokeThickness: 4,
    })
    .setOrigin(0.5)
    .setDepth(950);
  scene.tweens.add({
    targets: text,
    y: y - 146,
    alpha: 0,
    duration: 700,
    onComplete: () => text.destroy(),
  });
}
