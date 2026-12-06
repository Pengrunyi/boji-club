import Phaser from "phaser";

/** Small chest-height spark. Stays off the skill buttons and the overhead tells. */
export function strikeSpark(scene: Phaser.Scene, x: number, y: number, dir: number, kind: "hit" | "block"): void {
  const g = scene.add.graphics().setDepth(Math.min(y + 40, 1200));
  const color = kind === "hit" ? 0xffe1a8 : 0xd7e7f6;
  const accent = kind === "hit" ? 0xfff8ea : 0x9eb4c6;
  const count = kind === "hit" ? 5 : 3;
  g.lineStyle(2, color, 1);
  for (let i = 0; i < count; i += 1) {
    const spread = kind === "hit" ? (i - 2) * 0.32 : (i - 1) * 0.7;
    const ang = (dir >= 0 ? 0 : Math.PI) + spread;
    const len = kind === "hit" ? 12 + i * 2 : 7;
    g.lineBetween(x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len * 0.65);
  }
  g.fillStyle(accent, 0.95);
  g.fillCircle(x + dir * 4, y, kind === "hit" ? 3.5 : 2.5);
  scene.tweens.add({
    targets: g,
    alpha: 0,
    duration: kind === "hit" ? 150 : 110,
    onComplete: () => g.destroy(),
  });
}
