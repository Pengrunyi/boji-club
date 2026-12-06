import Phaser from "phaser";
import { balance, WARDEN_ADD_AT, WARDEN_ADD_ID, type BlockMode, type MapId, type SwingId } from "../config/balance";
import { sfx } from "../audio/sfx";
import { Enemy } from "../entities/Enemy";
import { Player, type FrameInput } from "../entities/Player";
import { FightInput, type KeySet } from "../input/FightInput";
import { heavyDamage, mashDamage } from "../combat/kit";
import { assignRoles, createGate, type OffenseGate } from "../combat/offense";
import { gustUnlocked } from "../combat/skills";
import { addComboHit, clamp, decayCombo, overlap, resolveStrike, separate } from "../combat/rules";
import { Hud } from "../ui/Hud";
import { Joystick } from "../ui/Joystick";
import { SkillBar } from "../ui/SkillBar";
import { floatText } from "../ui/floatText";
import { onPortrait } from "../ui/orientation";
import { FONT, theme } from "../config/theme";
import { addArena, tickAmbience, type Ambience } from "../world/Arena";
import { isUnlocked, loadCampaign, recordClear } from "../storage/campaign";
import { loadGustHint, saveGustHint } from "../storage/prefs";
import { HeavyFx } from "../vfx/heavy";
import { strikeSpark } from "../vfx/impact";

interface FightData {
  mapId: MapId;
}

interface Incoming {
  damage: number;
  knockback: number;
  stun: number;
  block: BlockMode;
  chip: number;
  poison: number;
  poisonOnBlock: number;
  mashPunish: number;
  attackerX: number;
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
  private fx!: HeavyFx;
  private debugGraphics!: Phaser.GameObjects.Graphics;
  private readonly debug = new URLSearchParams(window.location.search).has("debug");
  private pauseNodes: Array<Phaser.GameObjects.Components.Visible> = [];
  private unlisten = () => {};
  private hitStop = 0;
  private heavyShown = false;
  private ready = false;
  private frozen = false;
  private summoned = false;
  private punishUntil = 0;
  private gate: OffenseGate = createGate();

  constructor() {
    super("fight");
  }

  init(data: FightData): void {
    this.ready = false;
    if (data?.mapId) this.mapId = data.mapId;
  }

  create(): void {
    if (!isUnlocked(loadCampaign(), this.mapId)) {
      this.scene.start("start");
      return;
    }
    const map = balance.maps[this.mapId];
    this.wave = 0;
    this.elapsed = 0;
    this.combo = 0;
    this.comboElapsed = 0;
    this.maxCombo = 0;
    this.ending = null;
    this.paused = false;
    this.hitStop = 0;
    this.heavyShown = false;
    this.frozen = false;
    this.summoned = false;
    this.punishUntil = 0;
    this.gate = createGate();
    this.enemies = [];

    this.ambience = addArena(this, this.mapId);
    this.fx = new HeavyFx(this);
    this.player = new Player(this, map.playerX, map.playerY, map.profile, gustUnlocked(this.mapId));
    this.spawnWave();

    this.focus = this.add.zone(this.player.x, this.player.y - 180, 4, 4);
    this.frameCamera();
    this.cameras.main.centerOn(this.focus.x, this.focus.y);
    this.cameras.main.startFollow(this.focus, true, 0.2, 0.2);
    this.cameras.main.setFollowOffset(0, 0);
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
      heavy: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.U),
      gust: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L),
      block: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      dodge: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      pause: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
    };
    this.inputState = new FightInput(keys);
    this.joystick = new Joystick(this, 130, 560, 74);
    this.skillBar = new SkillBar(this, this.inputState, map.profile.dodgeCharges, !gustUnlocked(this.mapId));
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
    this.banner(`第 1 回合  ${this.names()}`);
    this.ready = true;
    this.unlisten = onPortrait((locked) => this.onOrient(locked));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unlisten();
      this.tweens.killAll();
    });
  }

  update(time: number, delta: number): void {
    if (!this.ready) return;
    const dt = Math.min(0.05, delta / 1000);
    const frame = this.inputState.collect(this.joystick.vectorX, this.joystick.vectorY);
    if (frame.pause && !this.orientLock && !this.ending) this.setPaused(!this.paused);
    this.skillBar.update(
      {
        jab: this.player.cooldownLeft("jab"),
        hook: this.player.cooldownLeft("hook"),
        uppercut: this.player.cooldownLeft("uppercut"),
        heavy: this.player.cooldownLeft("heavy"),
        gust: this.player.cooldownLeft("gust"),
      },
      this.player.energy,
      this.player.maxEnergy,
      this.player.profile.upperEnergy,
      this.player.dodgeCharges,
      time,
    );
    if (this.paused || this.ending) {
      this.setHitFreeze(false);
      this.refreshHud();
      return;
    }
    if (this.hitStop > 0) {
      this.setHitFreeze(true);
      this.hitStop = Math.max(0, this.hitStop - dt);
      if (this.hitStop === 0) this.setHitFreeze(false);
      this.refreshHud();
      return;
    }
    this.setHitFreeze(false);
    this.elapsed += dt;
    this.comboElapsed += dt;
    const decayed = decayCombo(this.combo, this.comboElapsed, balance.combo.window);
    this.combo = decayed.combo;
    this.comboElapsed = decayed.elapsed;

    const foe = this.nearest();
    const input: FrameInput = frame;
    this.player.update(dt, input, foe ? foe.x : null);
    const deny = this.player.consumeDeny();
    if (deny) floatText(this, this.player.x, this.player.y, deny, theme.goldCss);
    const pulse = this.player.consumePulse();
    if (pulse.whiff || pulse.gust) this.punishUntil = this.elapsed + 0.72;
    this.gate.now = this.elapsed;
    const roles = assignRoles(
      this.enemies.filter((enemy) => enemy.alive).map((enemy) => ({ id: enemy.id, slot: enemy.slot })),
    );
    const punish = this.elapsed < this.punishUntil;
    for (const enemy of this.enemies) {
      const allies = this.enemies
        .filter((other) => other.alive && other !== enemy)
        .map((other) => ({ x: other.x, y: other.y }));
      enemy.update(dt, this.player.x, this.player.y, this.player.alive, {
        role: roles.get(enemy.id) ?? "pressure",
        punish,
        side: enemy.slot % 2 === 0 ? 1 : -1,
        allies,
        gate: this.gate,
      });
    }
    this.separateBodies();
    this.clampBodies();
    this.player.layout();
    for (const enemy of this.enemies) enemy.layout();
    this.trackHeavy(dt);
    this.resolvePlayerHits();
    this.resolveGusts();
    this.resolveEnemyHits();
    this.frameCamera();
    tickAmbience(this.ambience, time, dt, balance.maps[this.mapId].worldW);
    if (this.debug) this.drawDebug();
    this.publishProbe();
    this.refreshHud();
  }

  /** Keep the group in the open lane, left of the skill buttons. */
  private frameCamera(): void {
    const pack = [this.player, ...this.enemies.filter((enemy) => enemy.alive)];
    const right = Math.max(...pack.map((unit) => unit.x));
    const left = Math.min(...pack.map((unit) => unit.x));
    const anchorRight = 640;
    const anchorLeft = 220;
    let focusX = right - (anchorRight - 640);
    const leftScreen = left - focusX + 640;
    if (leftScreen < anchorLeft) focusX = left - (anchorLeft - 640);
    const midY = pack.reduce((sum, unit) => sum + unit.y, 0) / pack.length;
    this.focus.setPosition(focusX, midY - 170);
  }

  private spawnWave(): void {
    const map = balance.maps[this.mapId];
    const group = map.waves[this.wave];
    this.gate = createGate();
    this.punishUntil = 0;
    const slots = this.waveSlots(group.length);
    group.forEach((kind, index) => {
      const spot = slots[index];
      this.enemies.push(new Enemy(this, kind, spot.x, spot.y, index));
    });
    if (this.mapId === "ring" && this.wave === 0) this.hint("红光用格挡，金光用闪避。气满了按 U 重击。");
    if (this.mapId === "forest" && this.wave === 0) {
      const first = !loadGustHint();
      this.hint(first ? "劲风拳按 L。紫光要闪，绿光带毒。" : "紫光要闪，绿光带毒。");
      if (first) saveGustHint();
    }
    if (group.includes("warden")) this.hint("琥珀光是破绽。重击能打断敞门。");
  }

  private waveSlots(count: number): Array<{ x: number; y: number }> {
    const map = balance.maps[this.mapId];
    const right = map.maxX - 120;
    const specs = [
      { x: map.enemyX, y: map.enemyY },
      { x: map.enemyX + 150, y: map.enemyY + 62 },
      { x: map.enemyX - 24, y: map.enemyY - 74 },
    ];
    return specs.slice(0, count).map((spot) => ({
      x: clamp(spot.x, map.minX, right),
      y: clamp(spot.y, map.minY, map.maxY),
    }));
  }

  private living(): Enemy | undefined {
    return this.enemies.find((enemy) => enemy.alive);
  }

  private nearest(): Enemy | undefined {
    let best: Enemy | undefined;
    let bestD = Infinity;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const dist = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
      if (dist < bestD) {
        bestD = dist;
        best = enemy;
      }
    }
    return best;
  }

  private names(): string {
    return this.enemies
      .filter((enemy) => enemy.alive)
      .map((enemy) => enemy.name)
      .join(" · ");
  }

  private trackHeavy(dt: number): void {
    const frame = this.player.frameName;
    const charging = this.player.state === "heavy" && frame === "hook_0";
    this.fx.update(this.player.x, this.player.y, charging, dt);
    if (this.player.state !== "heavy") {
      this.heavyShown = false;
      return;
    }
    if (!this.heavyShown && this.player.state === "heavy" && (frame === "hook_1" || frame === "hook_2")) {
      this.heavyShown = true;
      this.fx.impact(this.player.x, this.player.y, this.player.facing, this.player.frameName);
    }
  }

  private separateBodies(): void {
    const units: Array<{ x: number; y: number; body: () => ReturnType<Player["body"]> }> = [
      this.player,
      ...this.enemies.filter((enemy) => enemy.alive),
    ];
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < units.length; i += 1) {
        for (let j = i + 1; j < units.length; j += 1) {
          const push = separate(units[i].body(), units[j].body());
          if (!push) continue;
          units[i].x += push.ax * 0.5;
          units[i].y += push.ay * 0.5;
          units[j].x -= push.ax * 0.5;
          units[j].y -= push.ay * 0.5;
        }
      }
    }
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
      this.player.noteLanded();
      const spec = balance.swings[swing.skill];
      const def = balance.enemies[enemy.kind];
      const punish = swing.skill === "heavy" && enemy.punishOpen;
      const damage = swing.skill === "heavy" ? heavyDamage(spec.damage, this.player.profile.heavyScale, punish) : spec.damage;
      const result = resolveStrike({
        damage,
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
      enemy.applyHit(result.damage, result.knockDir, result.knockback, result.stun, swing.skill === "heavy", result.kind === "hit");
      if (result.kind === "guard") {
        strikeSpark(this, enemy.x, enemy.y - 100, result.knockDir, "block");
        floatText(this, enemy.x, enemy.y, `${result.damage} 格挡`, "#c8d4e8");
      } else if (result.damage > 0) {
        this.player.rewardHit();
        const next = addComboHit(this.combo, this.comboElapsed, balance.combo.window);
        this.combo = next.combo;
        this.comboElapsed = next.elapsed;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        sfx.hit();
        if (swing.skill === "hook") sfx.hook();
        if (swing.skill === "jab") sfx.jab();
        if (swing.skill === "uppercut") sfx.upper();
        this.connectStrike(swing.skill, enemy.x, enemy.y, result.knockDir);
        const label = punish ? `${result.damage} 破绽` : `${result.damage}`;
        const color = swing.skill === "heavy" || swing.skill === "uppercut" ? theme.goldCss : "#fff6ea";
        floatText(this, enemy.x, enemy.y, label, color);
      }
      if (!enemy.alive) this.onEnemyDown();
    }
    this.maybeSummon();
  }

  private resolveGusts(): void {
    const spec = balance.swings.gust;
    for (const gust of this.player.gusts) {
      if (gust.resolved) continue;
      const rect = gust.rect();
      const hits = this.enemies.filter((enemy) => enemy.alive && overlap(rect, enemy.body()));
      if (hits.length > 0) {
        for (const enemy of hits) {
          const result = resolveStrike({
            damage: spec.damage,
            knockback: spec.knockback,
            stun: spec.stun,
            attackerX: gust.rect().x,
            targetX: enemy.x,
            targetFacing: enemy.facing,
            targetBlocking: false,
            targetIFrame: false,
            guardChance: balance.enemies[enemy.kind].guardChance,
            guardRoll: Math.random(),
            guardMultiplier: balance.enemies[enemy.kind].guardMultiplier,
            blockMultiplier: 0,
          });
          enemy.applyHit(result.damage, result.knockDir, result.knockback, result.stun, false, result.kind === "hit");
          if (result.kind === "guard") {
            strikeSpark(this, enemy.x, enemy.y - 100, result.knockDir, "block");
            floatText(this, enemy.x, enemy.y, `${result.damage} 格挡`, "#c8d4e8");
          } else if (result.damage > 0) {
            this.player.rewardHit();
            const next = addComboHit(this.combo, this.comboElapsed, balance.combo.window);
            this.combo = next.combo;
            this.comboElapsed = next.elapsed;
            this.maxCombo = Math.max(this.maxCombo, this.combo);
            sfx.hit();
            this.connectStrike("gust", enemy.x, enemy.y, result.knockDir);
            floatText(this, enemy.x, enemy.y, `${result.damage}`, theme.goldCss);
          }
          if (!enemy.alive) this.onEnemyDown();
        }
        const first = hits[0];
        gust.connect(first.x, first.y - 110);
      } else if (!gust.alive) {
        gust.fizzle();
      }
    }
    this.maybeSummon();
  }

  private connectStrike(skill: SwingId, x: number, y: number, dir: number): void {
    this.hitStop = Math.max(this.hitStop, this.punchStop(skill));
    const heavy = skill === "heavy";
    this.cameras.main.shake(heavy ? 100 : 60, heavy ? 0.0045 : 0.0018);
    strikeSpark(this, x, y - 96, dir, "hit");
  }

  private punchStop(skill: SwingId): number {
    if (skill === "jab") return 0.035;
    if (skill === "hook") return 0.05;
    if (skill === "uppercut") return 0.07;
    if (skill === "heavy") return 0.1;
    return 0.055;
  }

  private maybeSummon(): void {
    if (this.summoned || this.mapId !== "gate" || this.ending) return;
    const warden = this.enemies.find((enemy) => enemy.alive && enemy.kind === "warden");
    if (!warden || warden.hp / warden.maxHp > WARDEN_ADD_AT) return;
    this.summoned = true;
    const map = balance.maps.gate;
    const side = this.player.x < warden.x ? -1 : 1;
    const x = clamp(this.player.x + side * 210, map.minX, map.maxX - 80);
    const y = clamp(warden.y + 68, map.minY, map.maxY);
    this.enemies.push(new Enemy(this, WARDEN_ADD_ID, x, y, 1));
    this.hint("灯使赶到。");
  }

  private setHitFreeze(on: boolean): void {
    if (on === this.frozen) return;
    this.frozen = on;
    if (on) {
      this.player.sprite.anims.pause();
      this.tweens.pauseAll();
      return;
    }
    this.player.sprite.anims.resume();
    if (!this.paused) this.tweens.resumeAll();
  }

  private resolveEnemyHits(): void {
    if (!this.player.alive) return;
    for (const enemy of this.enemies) {
      const skill = enemy.activeSkill();
      const rect = enemy.attackRect();
      if (skill && rect && overlap(rect, this.player.body()) && enemy.consumeAttack()) {
        this.incoming({
          damage: skill.damage,
          knockback: skill.knockback,
          stun: skill.stun,
          block: skill.block,
          chip: skill.chip,
          poison: skill.poison,
          poisonOnBlock: skill.poisonOnBlock,
          mashPunish: skill.mashPunish,
          attackerX: enemy.x,
        });
      }
      for (const bolt of enemy.bolts) {
        if (!bolt.alive || !overlap(bolt.rect(), this.player.body()) || !bolt.consume()) continue;
        this.incoming({
          damage: bolt.damage,
          knockback: bolt.knockback,
          stun: bolt.stun,
          block: bolt.block,
          chip: bolt.chip,
          poison: bolt.poison,
          poisonOnBlock: bolt.poisonOnBlock,
          mashPunish: bolt.mashPunish,
          attackerX: bolt.x,
        });
      }
    }
  }

  private incoming(hit: Incoming): void {
    if (!this.player.alive || this.ending) return;
    const result = resolveStrike({
      damage: mashDamage(hit.damage, hit.mashPunish, this.player.swinging),
      knockback: hit.knockback,
      stun: hit.stun,
      attackerX: hit.attackerX,
      targetX: this.player.x,
      targetFacing: this.player.facing,
      targetBlocking: this.player.state === "block",
      targetIFrame: this.player.iframeT > 0,
      guardChance: 0,
      guardRoll: 1,
      guardMultiplier: 1,
      blockMultiplier: balance.player.blockMultiplier,
      blockMode: hit.block,
      chip: hit.chip,
    });
    if (result.kind === "dodge") {
      floatText(this, this.player.x, this.player.y, "闪避", "#d7ecff");
      return;
    }
    if (result.kind === "block" && result.damage <= 0) {
      sfx.block();
      this.player.rewardBlock();
      strikeSpark(this, this.player.x, this.player.y - 90, 0, "block");
      floatText(this, this.player.x, this.player.y, "格挡", theme.goldCss);
      if (hit.poisonOnBlock > 0) this.schedulePoison(hit.poisonOnBlock);
      return;
    }
    if (result.kind === "block" && result.damage > 0) {
      sfx.block();
      this.player.rewardBlock();
      strikeSpark(this, this.player.x, this.player.y - 90, 0, "block");
      const outcome = this.player.takeChip(result.damage);
      floatText(this, this.player.x, this.player.y, `挡 ${result.damage}`, "#f0c8a0");
      if (hit.poisonOnBlock > 0) this.schedulePoison(hit.poisonOnBlock);
      if (outcome === "ko") this.beginDefeat();
      return;
    }
    const outcome = this.player.takeHit(result.damage, result.knockDir, result.knockback);
    if (outcome === "ignore") return;
    this.combo = 0;
    this.comboElapsed = 0;
    sfx.hurt();
    strikeSpark(this, this.player.x, this.player.y - 90, result.knockDir, "hit");
    floatText(this, this.player.x, this.player.y, `${result.damage}`, theme.danger);
    this.cameras.main.shake(70, 0.0024);
    if (hit.poison > 0) this.schedulePoison(hit.poison);
    if (outcome === "ko") this.beginDefeat();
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
        this.banner(`第 ${this.wave + 1} 回合  ${this.names()}`);
      });
      return;
    }
    this.beginVictory();
  }

  private beginVictory(): void {
    if (this.ending) return;
    this.ending = "win";
    recordClear(this.mapId);
    this.player.playVictory();
    this.skillBar.setEnabled(false);
    this.joystick.setEnabled(false);
    sfx.win();
    this.time.delayedCall(this.mapId === "gate" ? 900 : 1200, () => {
      if (this.mapId === "gate") {
        this.scene.start("ending", { time: this.elapsed, maxCombo: this.maxCombo });
        return;
      }
      this.finish("win");
    });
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
    const names = this.names();
    this.hud.refresh({
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      energy: this.player.energy,
      maxEnergy: this.player.maxEnergy,
      bout: map.name,
      round: names ? `第 ${this.wave + 1} 回合 · ${names}` : this.ending === "win" ? "全胜" : "——",
      combo: this.combo,
      time: this.elapsed,
      soundOn: sfx.enabled,
    });
  }

  private publishProbe(): void {
    const foe = this.living();
    const probe = window as Window & {
      __boji?: Record<string, string | number | boolean | null>;
    };
    probe.__boji = {
      state: this.player.state,
      hp: this.player.hp,
      energy: Math.round(this.player.energy),
      maxEnergy: this.player.maxEnergy,
      x: Math.round(this.player.x),
      y: Math.round(this.player.y),
      dodge: this.player.dodgeCharges,
      enemyHp: foe ? Math.round(foe.hp) : null,
      enemyX: foe ? Math.round(foe.x) : null,
      enemyY: foe ? Math.round(foe.y) : null,
      enemySkill: foe ? foe.skillName : "",
      enemyPhase: foe ? foe.phaseName : "",
      punish: foe ? foe.punishOpen : false,
      heavyReady: this.player.energy >= this.player.maxEnergy - 0.5,
      gustLocked: !gustUnlocked(this.mapId),
      gustCd: Math.round(this.player.cooldownLeft("gust") * 100) / 100,
      facing: this.player.facing,
      enemyCount: this.enemies.filter((enemy) => enemy.alive).length,
      foes: this.enemies
        .filter((enemy) => enemy.alive)
        .map((enemy) => `${enemy.name}@${Math.round(enemy.x)},${Math.round(enemy.y)}:${Math.round(enemy.hp)}:${enemy.phaseName}:${enemy.skillName}`)
        .join("|"),
      map: this.mapId,
      wave: this.wave,
    };
    if (!this.debug) return;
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

  private hint(message: string): void {
    const text = this.add
      .text(640, 228, message, {
        fontFamily: FONT,
        fontSize: "20px",
        color: theme.paper,
        stroke: "#140e0c",
        strokeThickness: 4,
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
      hold: 2400,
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
    panel.fillRoundedRect(390, 150, 500, 430, 18);
    panel.lineStyle(2, theme.gold, 0.9);
    panel.strokeRoundedRect(390, 150, 500, 430, 18);
    const title = this.add
      .text(640, 200, "暂停", { fontFamily: FONT, fontSize: "40px", color: theme.goldCss, fontStyle: "bold" })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(2020)
      .setVisible(false);
    const help = this.add
      .text(640, 268, "J 直拳   K 勾拳   I 上勾拳\nU 重击（气满）   L 劲风拳\nShift 格挡   Space 闪避\nWASD / 方向键", {
        fontFamily: FONT,
        fontSize: "20px",
        color: theme.paper,
        align: "center",
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(2020)
      .setVisible(false);
    const resume = this.makeMenuButton(640, 390, "继续", () => this.setPaused(false));
    const back = this.makeMenuButton(640, 480, "返回选图", () => {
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
      const attack = enemy.attackRect();
      if (attack) {
        this.debugGraphics.lineStyle(1, 0xffcc66, 1);
        this.debugGraphics.strokeRect(attack.x, attack.y, attack.w, attack.h);
      }
    }
    for (const gust of this.player.gusts) {
      if (!gust.alive) continue;
      const rect = gust.rect();
      this.debugGraphics.lineStyle(1, 0xffd27a, 1);
      this.debugGraphics.strokeRect(rect.x, rect.y, rect.w, rect.h);
    }
  }
}
