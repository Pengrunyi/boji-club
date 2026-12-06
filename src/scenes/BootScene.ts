import Phaser from "phaser";
import { balance, HEAVY_HOOK_RATE } from "../config/balance";
import { FONT, theme } from "../config/theme";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  preload(): void {
    const bar = this.add.rectangle(640, 380, 420, 12, 0x3a241c).setOrigin(0.5);
    const fill = this.add.rectangle(430, 380, 4, 12, theme.gold).setOrigin(0, 0.5);
    this.add
      .text(640, 300, "搏击俱乐部", {
        fontFamily: FONT,
        fontSize: "54px",
        color: theme.goldCss,
      })
      .setOrigin(0.5);
    this.load.on("progress", (value: number) => {
      fill.width = 420 * value;
    });
    const asset = (file: string) => `${import.meta.env.BASE_URL}${file}`;
    this.load.atlas("boxer", asset("assets/boxer.png"), asset("assets/boxer.json"));
    this.load.image("portrait", asset("assets/portrait.png"));
    this.load.image("bg-ring", asset("assets/bg-ring.png"));
    this.load.image("bg-forest", asset("assets/bg-forest.png"));
    this.load.image("bg-gate", asset("assets/bg-gate.png"));
    this.load.image("thumb-ring", asset("assets/thumb-ring.png"));
    this.load.image("thumb-forest", asset("assets/thumb-forest.png"));
    this.load.image("thumb-gate", asset("assets/thumb-gate.png"));
    this.load.image("bg-wutopia", asset("assets/bg-wutopia.png"));
    this.load.image("wutopia-word", asset("assets/wutopia-word.png"));
    this.load.image("vfx-shock", asset("assets/vfx-shock.png"));
    this.load.image("vfx-flash", asset("assets/vfx-flash.png"));
    this.load.image("glow", asset("assets/glow.png"));
    this.load.image("fog", asset("assets/fog.png"));
    this.load.image("shadow", asset("assets/shadow.png"));
    this.load.atlas("enemies", asset("assets/enemy-actions.png"), asset("assets/enemy-actions.json"));
    for (const id of ["lantern", "chain", "warden"]) {
      this.load.image(`enemy-${id}`, asset(`assets/enemy-${id}.png`));
    }
    bar.setDepth(1);
  }

  create(): void {
    for (const [key, anim] of Object.entries(balance.anims)) {
      if (this.anims.exists(key)) continue;
      this.anims.create({
        key,
        frames: Array.from({ length: anim.frames }, (_, index) => ({
          key: "boxer",
          frame: `${key}_${index}`,
        })),
        frameRate: anim.rate,
        repeat: anim.repeat,
      });
    }
    if (!this.anims.exists("heavy-hook")) {
      this.anims.create({
        key: "heavy-hook",
        frames: Array.from({ length: 6 }, (_, index) => ({ key: "boxer", frame: `hook_${index}` })),
        frameRate: HEAVY_HOOK_RATE,
        repeat: 0,
      });
    }
    for (const key of [
      "boxer",
      "bg-ring",
      "bg-forest",
      "bg-gate",
      "thumb-ring",
      "thumb-forest",
      "thumb-gate",
      "enemies",
      "enemy-lantern",
      "enemy-chain",
      "enemy-warden",
      "vfx-shock",
      "vfx-flash",
      "wutopia-word",
    ]) {
      if (this.textures.exists(key)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    this.scene.start("start");
  }
}
