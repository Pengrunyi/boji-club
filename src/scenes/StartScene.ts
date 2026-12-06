import Phaser from "phaser";
import { balance, type EnemyId, type MapId } from "../config/balance";
import { FONT, theme } from "../config/theme";
import { sfx } from "../audio/sfx";
import { campaignDone, isCleared, isUnlocked, loadCampaign, type CampaignState } from "../storage/campaign";

function roster(waves: EnemyId[][]): string {
  const seen: string[] = [];
  for (const wave of waves) {
    for (const id of wave) {
      const name = balance.enemies[id].name;
      if (!seen.includes(name)) seen.push(name);
    }
  }
  return seen.join("  ·  ");
}

const ORDER: MapId[] = ["ring", "forest", "gate"];
const THUMB: Record<MapId, string> = {
  ring: "thumb-ring",
  forest: "thumb-forest",
  gate: "thumb-gate",
};

export class StartScene extends Phaser.Scene {
  private leaving = false;
  private save: CampaignState = { cleared: [] };

  constructor() {
    super("start");
  }

  create(): void {
    this.leaving = false;
    this.save = loadCampaign();
    this.add.image(0, 0, "bg-ring").setOrigin(0, 0).setDisplaySize(2160, 1216).setScrollFactor(0);
    this.cameras.main.setScroll(420, 180);
    this.add.rectangle(640, 360, 1280, 720, 0x100c0a, 0.66).setScrollFactor(0);

    this.add
      .text(640, 58, "搏击俱乐部", {
        fontFamily: FONT,
        fontSize: "64px",
        color: theme.goldCss,
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    const subtitle = campaignDone(this.save) ? "三图已通关  ·  乌托邦的门开着" : "横屏格斗  ·  通关后开启下一张地图";
    this.add
      .text(640, 112, subtitle, {
        fontFamily: FONT,
        fontSize: "20px",
        color: theme.paper,
      })
      .setOrigin(0.5)
      .setScrollFactor(0);

    ORDER.forEach((id, index) => this.card(id, 214 + index * 426));

    const legend = this.add.graphics().setScrollFactor(0);
    legend.fillStyle(theme.panel, 0.82);
    legend.fillRoundedRect(90, 612, 1100, 86, 16);
    legend.lineStyle(2, theme.gold, 0.7);
    legend.strokeRoundedRect(90, 612, 1100, 86, 16);
    this.add
      .text(640, 638, "移动 摇杆 / WASD     直拳 J     勾拳 K     上勾拳 I（耗一部分气）     重击 U（气满）", {
        fontFamily: FONT,
        fontSize: "16px",
        color: theme.paper,
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.add
      .text(640, 668, "劲风拳 L（打通拳击场）    格挡 Shift    闪避 Space    暂停 Esc", {
        fontFamily: FONT,
        fontSize: "16px",
        color: theme.goldCss,
      })
      .setOrigin(0.5)
      .setScrollFactor(0);

    if (campaignDone(this.save)) {
      const replay = this.add
        .text(1180, 112, "重看乌托邦", {
          fontFamily: FONT,
          fontSize: "16px",
          color: theme.goldCss,
          backgroundColor: "#2a1814",
          padding: { x: 8, y: 6 },
        })
        .setOrigin(1, 0.5)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: true });
      replay.on("pointerdown", () => {
        if (this.leaving) return;
        this.leaving = true;
        sfx.ui();
        this.scene.start("ending", { replay: true });
      });
    }

    const sound = this.add
      .text(78, 40, sfx.enabled ? "声音 开" : "声音 关", {
        fontFamily: FONT,
        fontSize: "16px",
        color: theme.paper,
        backgroundColor: "#2a1814",
        padding: { x: 8, y: 5 },
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    sound.on("pointerdown", () => {
      const on = sfx.toggle();
      sound.setText(on ? "声音 开" : "声音 关");
    });

    this.input.keyboard?.on("keydown-ONE", () => this.go("ring"));
    this.input.keyboard?.on("keydown-TWO", () => this.go("forest"));
    this.input.keyboard?.on("keydown-THREE", () => this.go("gate"));
  }

  private card(id: MapId, x: number): void {
    const map = balance.maps[id];
    const open = isUnlocked(this.save, id);
    const cleared = isCleared(this.save, id);
    const names = roster(map.waves);
    const y = 168;
    const bg = this.add.image(x, y + 78, THUMB[id]).setDisplaySize(360, 168).setScrollFactor(0);
    if (!open) bg.setAlpha(0.28);
    const shade = this.add.rectangle(x, y + 78, 360, 168, 0x100c0a, open ? 0.28 : 0.55).setScrollFactor(0);
    const frame = this.add
      .rectangle(x, y + 78, 360, 186, 0x000000, 0)
      .setStrokeStyle(3, open ? theme.gold : 0x6a5a48, open ? 0.95 : 0.7)
      .setScrollFactor(0);
    this.add
      .text(x, y - 18, map.name, {
        fontFamily: FONT,
        fontSize: "32px",
        color: open ? theme.goldCss : "#8d7d6c",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    const status = !open ? "未解锁" : cleared ? "已通过" : "可挑战";
    const statusColor = !open ? "#c8b8a2" : cleared ? theme.good : theme.goldCss;
    this.add
      .text(x, y + 176, status, { fontFamily: FONT, fontSize: "16px", color: statusColor, fontStyle: "bold" })
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.add
      .text(x, y + 202, open ? map.blurb : "先通过上一张地图", {
        fontFamily: FONT,
        fontSize: "14px",
        color: theme.paper,
        align: "center",
        wordWrap: { width: 330 },
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0);
    this.add
      .text(x, y + 268, open ? names : "—", { fontFamily: FONT, fontSize: "14px", color: theme.goldCss })
      .setOrigin(0.5)
      .setScrollFactor(0);
    const hit = this.add
      .rectangle(x, y + 120, 380, 340, 0xffffff, 0.001)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    hit.on("pointerover", () => {
      if (open) frame.setStrokeStyle(4, 0xfff1c9, 1);
    });
    hit.on("pointerout", () => frame.setStrokeStyle(3, open ? theme.gold : 0x6a5a48, open ? 0.95 : 0.7));
    hit.on("pointerdown", () => this.go(id));
    if (!open) {
      const lock = this.add.graphics().setScrollFactor(0);
      lock.lineStyle(4, 0xe0c48a, 1);
      lock.beginPath();
      lock.arc(x, y + 58, 10, Math.PI, 0, false);
      lock.strokePath();
      lock.fillStyle(0xe0c48a, 1);
      lock.fillRoundedRect(x - 14, y + 64, 28, 22, 4);
      lock.fillStyle(0x1a1210, 1);
      lock.fillCircle(x, y + 73, 3);
      lock.fillRect(x - 1.5, y + 73, 3, 6);
      void shade;
    }
  }

  private go(id: MapId): void {
    if (this.leaving) return;
    if (!isUnlocked(this.save, id)) {
      sfx.ui();
      const note = this.add
        .text(640, 560, "先通过上一张地图", {
          fontFamily: FONT,
          fontSize: "22px",
          color: theme.goldCss,
          stroke: "#140e0c",
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(20);
      this.tweens.add({ targets: note, alpha: 0, y: 530, duration: 700, onComplete: () => note.destroy() });
      return;
    }
    this.leaving = true;
    sfx.ui();
    this.scene.start("fight", { mapId: id });
  }
}
