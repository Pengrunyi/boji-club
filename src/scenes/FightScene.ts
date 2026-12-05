import Phaser from "phaser";
import { balance, type EnemyId, type MapId } from "../config/balance";
import { sfx } from "../audio/sfx";
import { Enemy } from "../entities/Enemy";
import { Player, type FrameInput } from "../entities/Player";
import { FightInput, type KeySet } from "../input/FightInput";
import { addComboHit, clamp, decayCombo, overlap, resolveStrike, separate } from "../combat/rules";
import { Hud } from "../ui/Hud";
import { Joystick } from "../ui/Joystick";
import { SkillBar } from "../ui/SkillBar";
import { floatText } from "../ui/floatText";
import { onPortrait } from "../ui/orientation";
import { FONT, theme } from "../config/theme";
import { addArena, tickAmbience, type Ambience } from "../world/Arena";

interface FightData {
  mapId: MapId;
}

export class FightScene extends Phaser.Scene {
  private mapId: MapId = "ring";
  private player!: Player;
  private enemies: Enemy[] = [];
  private wave = 0;
  private elapsed = 0;
  private combo = 0;
  private comboElapsed = 0;
  private maxCombo = 0;
  private ending: "win" | "lose" | null = null;
  private paused = false;
  private orientLock = false;
  private pausedByOrient = false;
  private inputState!: FightInput;
  private joystick!: Joystick;
  private skillBar!: SkillBar;
  private hud!: Hud;
  private focus!: Phaser.GameObjects.Zone;
  private ambience!: Ambience;
  private debugGraphics!: Phaser.GameObjects.Graphics;
  private readonly debug = new URLSearchParams(window.location.search).has("debug");
  private pauseNodes: Array<Phaser.GameObjects.Components.Visible> = [];
  private unlisten = () => {};

  constructor() {
    super("fight");
  }

  init(data: FightData): void {
    if (data?.mapId) this.mapId = data.mapId;
  }

  create(): void {
    const map = balance.maps[this.mapId];
    this.wave = 0;
    this.elapsed = 0;
    this.combo = 0;
    this.comboElapsed = 0;
    this.maxCombo = 0;
    this.ending = null;
    this.paused = false;
    this.enemies = [];

    this.ambience = addArena(this, this.mapId);
    this.player = new Player(this, map.playerX, map.playerY);
    this.spawnWave();

    this.focus = this.add.zone(this.player.x, this.player.y - 140, 4, 4);
    this.cameras.main.startFollow(this.focus, true, 0.14, 0.14);
    this.cameras.main.setBounds(0, 0, map.worldW, map.worldH);
    this.cameras.main.roundPixels = true;

    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error("需要键盘输入");
    keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.SPACE,
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
    ]);
    const keys: KeySet = {
      up: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      up2: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down2: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      left2: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right2: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      jab: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J),
      hook: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K),
      upper: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I),
      block: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      dodge: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      pause: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
    };
    this.inputState = new FightInput(keys);
    this.joystick = new Joystick(this, 130, 560, 74);
    this.skillBar = new SkillBar(this, this.inputState);
    this.hud = new Hud(
      this,
      () => {
        if (!this.orientLock) this.setPaused(!this.paused);
      },
      () => {
        sfx.toggle();
      },
    );
    this.buildPause();
    this.debugGraphics = this.add.graphics().setDepth(980);
    this.banner(`第 1 回合  ${this.living()?.name ?? ""}`);
    this.unlisten = onPortrait((locked) => this.onOrient(locked));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unlisten();
      this.tweens.killAll();
    });
  }

  update(time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    const frame = this.inputState.collect(this.joystick.vectorX, this.joystick.vectorY);
    if (frame.pause && !this.orientLock && !this.ending) this.setPaused(!this.paused);
    this.skillBar.update(
      {
        jab: this.player.cooldownLeft("jab"),
        hook: this.player.cooldownLeft("hook"),
        uppercut: this.player.cooldownLeft("uppercut"),
      },
      this.player.energy,
      this.player.dodgeCharges,
    );
    if (this.paused || this.ending) {
      this.refreshHud();
      return;
    }
    this.elapsed += dt;
    this.comboElapsed += dt;
    const decayed = decayCombo(this.combo, this.comboElapsed, balance.combo.window);
    this.combo = decayed.combo;
    this.comboElapsed = decayed.elapsed;

    const foe = this.living();
    const input: FrameInput = frame;
    this.player.update(dt, input, foe ? foe.x : null);
    for (const enemy of this.enemies) {
      enemy.update(dt, this.player.x, this.player.y, this.player.alive);
    }
    this.separateBodies();
    this.clampBodies();
    this.player.layout();
    for (const enemy of this.enemies) enemy.layout();
    this.resolvePlayerHits();
    this.resolveEnemyHits();
    const focusEnemy = this.living();
    const fx = focusEnemy ? this.player.x * 0.55 + focusEnemy.x * 0.45 : this.player.x;
    const fy = (focusEnemy ? (this.player.y + focusEnemy.y) / 2 : this.player.y) - 150;
    this.focus.setPosition(fx, fy);
    tickAmbience(this.ambience, time, dt, balance.maps[this.mapId].worldW);
    if (this.debug) {
      this.drawDebug();
      const foe = this.living();
      const probe = window as Window & {
        __boji?: {
          state: string;
          hp: number;
          energy: number;
          x: number;
          dodge: number;
          enemyHp: number | null;
          enemyX: number | null;
        };
      };
      probe.__boji = {
        state: this.player.state,
        hp: this.player.hp,
        energy: Math.round(this.player.energy),
        x: Math.round(this.player.x),
        dodge: this.player.dodgeCharges,
        enemyHp: foe ? Math.round(foe.hp) : null,
        enemyX: foe ? Math.round(foe.x) : null,
      };
    }
    this.refreshHud();
  }

  private spawnWave(): void {
    const map = balance.maps[this.mapId];
    const kind: EnemyId = map.waves[this.wave];
    const enemy = new Enemy(this, kind, map.enemyX, map.enemyY);
    this.enemies.push(enemy);
  }

  private living(): Enemy | undefined {
    return this.enemies.find((enemy) => enemy.alive);
  }

  private separateBodies(): void {
    const foe = this.living();
    if (!foe) return;
    const push = separate(this.player.body(), foe.body());
    if (!push) return;
    this.player.x += push.ax * 0.55;
    this.player.y += push.ay * 0.55;
    foe.x -= push.ax * 0.45;
    foe.y -= push.ay * 0.45;
  }

  private clampBodies(): void {
    const map = balance.maps[this.mapId];
    this.player.x = clamp(this.player.x, map.minX, map.maxX);
    this.player.y = clamp(this.player.y, map.minY, map.maxY);
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      enemy.x = clamp(enemy.x, map.minX, map.maxX);
      enemy.y = clamp(enemy.y, map.minY, map.maxY);
    }
  }

  private resolvePlayerHits(): void {
    const swing = this.player.activeSwing;
    if (!swing) return;
    for (const enemy of this.enemies) {
      if (!enemy.alive || !overlap(swing.rect, enemy.body()) || !this.player.claimHit(enemy.id)) continue;
      const spec = balance.swings[swing.skill];
      const def = balance.enemies[enemy.kind];
      const result = resolveStrike({
        damage: spec.damage,
        knockback: spec.knockback,
        stun: spec.stun,
        attackerX: this.player.x,
        targetX: enemy.x,
        targetFacing: enemy.facing,
        targetBlocking: false,
        targetIFrame: false,
        guardChance: def.guardChance,
        guardRoll: Math.random(),
        guardMultiplier: def.guardMultiplier,
        blockMultiplier: 0,
      });
      enemy.applyHit(result.damage, result.knockDir, result.knockback, result.stun);
      if (result.damage > 0) {
        this.player.rewardHit();
        const next = addComboHit(this.combo, this.comboElapsed, balance.combo.window);
        this.combo = next.combo;
        this.comboElapsed = next.elapsed;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        sfx.hit();
        if (swing.skill === "hook") sfx.hook();
        if (swing.skill === "jab") sfx.jab();
        if (swing.skill === "uppercut") {
          sfx.upper();
          this.cameras.main.shake(120, 0.006);
        }
      }
      const color = result.kind === "guard" ? "#c8d4e8" : swing.skill === "uppercut" ? theme.goldCss : "#fff6ea";
      floatText(this, enemy.x, enemy.y, result.kind === "guard" ? `${result.damage} 格挡` : `${result.damage}`, color);
      if (!enemy.alive) this.onEnemyDown();
    }
  }

  private resolveEnemyHits(): void {
    if (!this.player.alive) return;
    for (const enemy of this.enemies) {
      const rect = enemy.attackRect();
      if (!rect || !overlap(rect, this.player.body())) continue;
      if (!enemy.consumeAttack()) continue;
      const def = balance.enemies[enemy.kind];
      const result = resolveStrike({
        damage: def.damage,
        knockback: def.knockback,
        stun: def.stun,
        attackerX: enemy.x,
        targetX: this.player.x,
        targetFacing: this.player.facing,
        targetBlocking: this.player.state === "block",
        targetIFrame: this.player.iframeT > 0,
        guardChance: 0,
        guardRoll: 1,
        guardMultiplier: 1,
        blockMultiplier: balance.player.blockMultiplier,
      });
      if (result.kind === "dodge") {
        floatText(this, this.player.x, this.player.y, "闪避", "#d7ecff");
        continue;
      }
      if (result.kind === "block") {
        sfx.block();
        floatText(this, this.player.x, this.player.y, "格挡", theme.goldCss);
        this.cameras.main.shake(60, 0.002);
        continue;
      }
      const outcome = this.player.takeHit(result.damage, result.knockDir, result.knockback);
      if (outcome === "ignore") continue;
      this.combo = 0;
      this.comboElapsed = 0;
      sfx.hurt();
      floatText(this, this.player.x, this.player.y, `${result.damage}`, theme.danger);
      this.cameras.main.shake(90, 0.004);
      if (def.poison > 0) this.schedulePoison(def.poison);
      if (outcome === "ko") this.beginDefeat();
    }
  }

  private schedulePoison(amount: number): void {
    this.time.delayedCall(620, () => {
      if (this.ending || this.player.state === "knockdown" || this.player.state === "victory") return;
      this.player.hp = Math.max(0, this.player.hp - amount);
      floatText(this, this.player.x, this.player.y - 10, `毒 ${amount}`, "#b6f5a8");
      if (this.player.hp <= 0) {
        this.player.enterKnockdown();
        this.beginDefeat();
      }
    });
  }

  private onEnemyDown(): void {
    if (this.ending) return;
    if (this.enemies.some((enemy) => enemy.alive)) return;
    const map = balance.maps[this.mapId];
    if (this.wave < map.waves.length - 1) {
      this.time.delayedCall(900, () => {
        if (this.ending) return;
        this.wave += 1;
        this.spawnWave();
        const foe = this.living();
        this.banner(`第 ${this.wave + 1} 回合  ${foe?.name ?? ""}`);
      });
      return;
    }
    this.beginVictory();
  }

  private beginVictory(): void {
    if (this.ending) return;
    this.ending = "win";
    this.player.playVictory();
    this.skillBar.setEnabled(false);
    this.joystick.setEnabled(false);
    sfx.win();
    this.time.delayedCall(1300, () => this.finish("win"));
  }

  private beginDefeat(): void {
    if (this.ending) return;
    this.ending = "lose";
    this.skillBar.setEnabled(false);
    this.joystick.setEnabled(false);
    sfx.ko();
    this.time.delayedCall(1400, () => this.finish("lose"));
  }

  private finish(outcome: "win" | "lose"): void {
    if (!this.scene.isActive() || this.ending !== outcome) return;
    this.scene.start("result", {
      mapId: this.mapId,
      outcome,
      time: this.elapsed,
      maxCombo: this.maxCombo,
    });
  }

  private refreshHud(): void {
    const map = balance.maps[this.mapId];
    const foe = this.living();
    this.hud.refresh({
      hp: this.player.hp,
      maxHp: balance.player.maxHp,
      energy: this.player.energy,
      maxEnergy: balance.player.maxEnergy,
      bout: map.name,
      round: foe ? `第 ${this.wave + 1} 回合 · ${foe.name}` : this.ending === "win" ? "全胜" : "——",
      combo: this.combo,
      time: this.elapsed,
      soundOn: sfx.enabled,
    });
  }

  private banner(message: string): void {
    const text = this.add
      .text(640, 180, message, {
        fontFamily: FONT,
        fontSize: "32px",
        color: theme.goldCss,
        fontStyle: "bold",
        stroke: "#140e0c",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1250)
      .setAlpha(0);
    this.tweens.add({
      targets: text,
      alpha: 1,
      duration: 180,
      yoyo: true,
      hold: 700,
      onComplete: () => text.destroy(),
    });
  }

  private buildPause(): void {
    const catcher = this.add
      .rectangle(640, 360, 1280, 720, 0x0c0908, 0.62)
      .setScrollFactor(0)
      .setDepth(2000)
      .setVisible(false);
    const panel = this.add.graphics().setScrollFactor(0).setDepth(2010).setVisible(false);
    panel.fillStyle(theme.panel, 0.94);
    panel.fillRoundedRect(390, 160, 500, 400, 18);
    panel.lineStyle(2, theme.gold, 0.9);
    panel.strokeRoundedRect(390, 160, 500, 400, 18);
    const title = this.add
      .text(640, 210, "暂停", { fontFamily: FONT, fontSize: "40px", color: theme.goldCss, fontStyle: "bold" })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(2020)
      .setVisible(false);
    const help = this.add
      .text(640, 270, "J 直拳   K 勾拳   I 上勾拳\nShift 格挡   Space 闪避\nWASD / 方向键移动", {
        fontFamily: FONT,
        fontSize: "20px",
        color: theme.paper,
        align: "center",
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(2020)
      .setVisible(false);
    const resume = this.makeMenuButton(640, 380, "继续", () => this.setPaused(false));
    const back = this.makeMenuButton(640, 470, "返回选图", () => {
      this.ending = "win";
      this.scene.start("start");
    });
    this.pauseNodes = [catcher, panel, title, help, resume.rect, resume.label, back.rect, back.label];
  }

  private makeMenuButton(x: number, y: number, label: string, onClick: () => void): {
    rect: Phaser.GameObjects.Rectangle;
    label: Phaser.GameObjects.Text;
  } {
    const rect = this.add
      .rectangle(x, y, 240, 56, theme.leather, 1)
      .setStrokeStyle(2, theme.gold, 1)
      .setScrollFactor(0)
      .setDepth(2030)
      .setVisible(false);
    const text = this.add
      .text(x, y, label, { fontFamily: FONT, fontSize: "24px", color: theme.paper, fontStyle: "bold" })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(2031)
      .setVisible(false);
    rect.on("pointerdown", onClick);
    return { rect, label: text };
  }

  private setPaused(paused: boolean): void {
    if (!paused && this.orientLock) return;
    if (this.ending && paused) return;
    this.paused = paused;
    for (const node of this.pauseNodes) {
      node.setVisible(paused);
      if (node instanceof Phaser.GameObjects.Rectangle) {
        if (paused) node.setInteractive();
        else node.disableInteractive();
      }
    }
    this.skillBar.setEnabled(!paused && !this.ending);
    this.joystick.setEnabled(!paused && !this.ending);
    if (paused) {
      this.player.sprite.anims.pause();
      this.tweens.pauseAll();
    } else {
      this.player.sprite.anims.resume();
      this.tweens.resumeAll();
    }
  }

  private onOrient(locked: boolean): void {
    if (locked) {
      if (!this.paused) this.pausedByOrient = true;
      this.orientLock = true;
      this.setPaused(true);
      return;
    }
    this.orientLock = false;
    if (this.pausedByOrient) {
      this.pausedByOrient = false;
      this.setPaused(false);
    }
  }

  private drawDebug(): void {
    this.debugGraphics.clear();
    const body = this.player.body();
    this.debugGraphics.lineStyle(1, 0x66ff99, 1);
    this.debugGraphics.strokeRect(body.x, body.y, body.w, body.h);
    const swing = this.player.activeSwing;
    if (swing) {
      this.debugGraphics.lineStyle(1, 0xff6666, 1);
      this.debugGraphics.strokeRect(swing.rect.x, swing.rect.y, swing.rect.w, swing.rect.h);
    }
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const rect = enemy.body();
      this.debugGraphics.lineStyle(1, 0x88ccff, 1);
      this.debugGraphics.strokeRect(rect.x, rect.y, rect.w, rect.h);
    }
  }
}
