import Phaser from "phaser";
import { balance, skills, TELL_TINT, type EnemyId, type Facing, type SkillDef, type SkillId } from "../config/balance";
import { beginTell, endSwing, enterActive, type CombatBrief } from "../combat/offense";
import { pickSkill, punishWindow } from "../combat/kit";
import { attackRect, bodyRect, type Rect } from "../combat/rules";
import { FONT } from "../config/theme";
import { Bolt } from "./Bolt";

type Phase = "none" | "windup" | "active" | "recover";

const POSED = new Set<EnemyId>(["boxer", "hood", "knight", "spike", "tentacle"]);

let serial = 1;

export class Enemy {
  readonly id: number;
  readonly kind: EnemyId;
  readonly slot: number;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;
  readonly label: Phaser.GameObjects.Text;
  readonly bolts: Bolt[] = [];
  x: number;
  y: number;
  facing: Facing = -1;
  hp: number;
  alive = true;
  stun = 0;
  private readonly scene: Phaser.Scene;
  private vx = 0;
  private phase: Phase = "none";
  private phaseT = 0;
  private cooldown: number;
  private didHit = false;
  private visualX = 0;
  private bobT = Math.random() * Math.PI * 2;
  private flashT = 0;
  private held = 0;
  private skill: SkillDef | null = null;
  private intent: SkillDef | null = null;
  private lastSkill: string | null = null;
  private brief: CombatBrief | null = null;
  private readonly def;
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly tellGfx: Phaser.GameObjects.Graphics;
  private readonly tellText: Phaser.GameObjects.Text;
  private readonly posed: boolean;

  constructor(scene: Phaser.Scene, kind: EnemyId, x: number, y: number, slot = 0) {
    this.scene = scene;
    this.id = serial;
    serial += 1;
    this.kind = kind;
    this.slot = slot;
    this.def = balance.enemies[kind];
    this.hp = this.def.hp;
    this.x = x;
    this.y = y;
    this.cooldown = 0.16 + slot * 0.42;
    this.shadow = scene.add.image(x, y, "shadow").setOrigin(0.5, 0.5).setScale(this.def.scale * 1.6);
    this.posed = POSED.has(kind);
    this.sprite = this.posed
      ? scene.add.sprite(x, y, "enemies", `${kind}_idle`).setOrigin(0.5, 1).setScale(this.def.scale)
      : scene.add.sprite(x, y, `enemy-${kind}`).setOrigin(0.5, 1).setScale(this.def.scale);
    this.label = scene.add
      .text(x, y - this.sprite.displayHeight - 8, this.def.name, {
        fontFamily: FONT,
        fontSize: "16px",
        color: "#f4efe4",
      })
      .setOrigin(0.5, 1);
    this.tellText = scene.add
      .text(x, y, "", {
        fontFamily: FONT,
        fontSize: "18px",
        color: "#e2b15a",
        fontStyle: "bold",
        stroke: "#140e0c",
        strokeThickness: 4,
      })
      .setOrigin(0.5, 1)
      .setVisible(false);
    this.bar = scene.add.graphics();
    this.tellGfx = scene.add.graphics();
    this.sync();
  }

  get name(): string {
    return this.def.name;
  }

  get maxHp(): number {
    return this.def.hp;
  }

  get phaseName(): Phase {
    return this.phase;
  }

  get skillName(): string {
    return this.skill?.name ?? this.intent?.name ?? "";
  }

  get punishOpen(): boolean {
    return this.alive && this.skill !== null && punishWindow(this.skill.punish, this.phase);
  }

  body(): Rect {
    return bodyRect(this.x, this.y, this.def.bodyW, this.def.bodyH);
  }

  attackRect(): Rect | null {
    if (!this.alive || this.phase !== "active" || !this.skill || this.skill.projectile) return null;
    return attackRect(
      this.x + this.visualX,
      this.y,
      this.facing,
      this.skill.hitW,
      this.skill.hitH,
      this.skill.hitOx,
      this.skill.hitOy,
    );
  }

  activeSkill(): SkillDef | null {
    if (this.phase !== "active" || !this.skill || this.skill.projectile) return null;
    return this.skill;
  }

  consumeAttack(): boolean {
    if (this.phase !== "active" || this.didHit || !this.skill || this.skill.projectile) return false;
    this.didHit = true;
    return true;
  }

  update(dt: number, targetX: number, targetY: number, targetAlive: boolean, brief: CombatBrief): void {
    this.brief = brief;
    if (!this.alive) return;
    this.bobT += dt * 5;
    if (this.flashT > 0) this.flashT = Math.max(0, this.flashT - dt);
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.x += this.vx * dt;
    this.vx += (0 - this.vx) * Math.min(1, dt * 7);
    for (const bolt of this.bolts) bolt.update(dt);
    this.trimBolts();
    if (this.stun > 0) {
      this.stun -= dt;
      if (this.phase === "none") {
        this.visualX = 0;
        this.sync();
        return;
      }
    }
    if (!targetAlive) {
      if (this.phase === "windup" || this.phase === "active") this.release();
      this.phase = "none";
      this.visualX = 0;
      this.sync();
      return;
    }
    if (this.phase !== "none") {
      this.stepAttack(dt);
      this.sync();
      return;
    }
    if (brief.punish) this.cooldown = Math.min(this.cooldown, 0.05);
    let intent = this.intent ?? this.chooseIntent(brief);
    if (brief.punish && !intent.punish) {
      const alt = this.chooseIntent(brief);
      if (alt.punish) intent = alt;
    }
    this.intent = intent;
    const goal = this.goal(targetX, targetY, brief);
    const toX = targetX - this.x;
    const toY = targetY - this.y;
    this.facing = toX >= 0 ? 1 : -1;
    const engage = intent.engage;
    const depth = this.def.depth + (brief.role === "flank" ? 20 : 0);
    const inRange = Math.abs(toX) <= engage && Math.abs(toY) <= depth;
    if (!inRange || this.cooldown > 0) {
      const far = Math.hypot(toX, toY) > engage * 1.2;
      const pace = (far ? 1.24 : 1) * (brief.role === "pressure" ? 1.1 : 0.98);
      const speed = this.def.speed * pace;
      const dx = goal.x - this.x;
      const dy = goal.y - this.y;
      if (Math.abs(dx) > 6) this.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
      if (Math.abs(dy) > 6) this.y += Math.sign(dy) * Math.min(Math.abs(dy), speed * 0.9 * dt);
      this.avoidAllies(dt, brief);
      this.visualX = 0;
    } else if (beginTell(brief.gate, this.id, brief.punish && brief.role !== "pressure")) {
      this.intent = null;
      this.begin(intent);
    } else {
      this.avoidAllies(dt, brief);
    }
    this.sync();
  }

  applyHit(damage: number, knockDir: Facing, knockback: number, stun: number, heavy: boolean, solid = true): void {
    if (!this.alive) return;
    const interrupt = heavy && this.phase === "windup" && this.skill?.punish === true;
    this.hp -= damage;
    this.vx = knockDir * knockback * this.def.knockResist;
    this.stun = Math.max(this.stun, stun);
    if (solid) {
      this.flashT = 0.12;
      if (this.posed) this.sprite.setFrame(`${this.kind}_hurt`);
      this.sprite.setTintFill(0xffffff);
    }
    if (interrupt || stun > 0.15) {
      if (this.phase === "windup" || this.phase === "active") this.release();
      this.phase = "none";
      this.skill = null;
      this.visualX = 0;
      if (interrupt) {
        this.intent = null;
        this.stun = Math.max(this.stun, 0.72);
        this.cooldown = 0.48;
      }
    }
    if (this.hp <= 0) this.die();
  }

  private chooseIntent(brief: CombatBrief): SkillDef {
    const roster = this.def.skills.map((id: SkillId) => skills[id]);
    if (brief.punish) {
      const punishers = roster.filter((skill) => skill.punish);
      if (punishers.length > 0) return pickSkill(punishers, this.hp / this.def.hp, this.lastSkill, Math.random());
    }
    return pickSkill(roster, this.hp / this.def.hp, this.lastSkill, Math.random());
  }

  private goal(targetX: number, targetY: number, brief: CombatBrief): { x: number; y: number } {
    const engage = this.intent?.engage ?? 160;
    const hold = Math.min(112, engage * 0.58);
    if (brief.role === "pressure") {
      const dir = Math.sign(this.x - targetX) || 1;
      return { x: targetX + dir * hold, y: targetY + brief.side * 16 };
    }
    if (brief.punish) {
      return { x: targetX + brief.side * 48, y: targetY + brief.side * 54 };
    }
    if (brief.role === "flank") {
      return { x: targetX + brief.side * 120, y: targetY + brief.side * 58 };
    }
    const sideX = Math.sign(this.x - targetX) || brief.side;
    return { x: targetX + sideX * Math.max(hold + 36, engage * 0.78), y: targetY + brief.side * 62 };
  }

  private avoidAllies(dt: number, brief: CombatBrief): void {
    for (const ally of brief.allies) {
      const ax = this.x - ally.x;
      const ay = this.y - ally.y;
      const dist = Math.hypot(ax, ay);
      if (dist > 0 && dist < 150) {
        this.x += (ax / dist) * 140 * dt;
        this.y += (ay / dist) * 140 * dt;
      }
    }
  }

  private begin(skill: SkillDef): void {
    this.skill = skill;
    this.lastSkill = skill.id;
    this.phase = "windup";
    this.phaseT = skill.windup;
    this.didHit = false;
    this.visualX = 0;
    this.held = 0;
  }

  private release(): void {
    if (this.brief) endSwing(this.brief.gate, this.id);
  }

  private abortSwing(): void {
    this.release();
    this.phase = "none";
    this.skill = null;
    this.visualX = 0;
    this.held = 0;
    this.cooldown = 0.28;
  }

  private die(): void {
    this.release();
    this.alive = false;
    this.hp = 0;
    this.phase = "none";
    this.skill = null;
    this.label.setVisible(false);
    this.tellText.setVisible(false);
    this.bar.setVisible(false);
    this.tellGfx.clear();
    for (const bolt of this.bolts) bolt.destroy();
    this.bolts.length = 0;
    this.scene.tweens.add({
      targets: [this.sprite, this.shadow],
      alpha: 0,
      y: "+=28",
      duration: 680,
      onComplete: () => {
        this.sprite.setVisible(false);
        this.shadow.setVisible(false);
      },
    });
  }

  private stepAttack(dt: number): void {
    if (!this.skill || !this.brief) {
      this.phase = "none";
      return;
    }
    this.phaseT -= dt;
    if (this.phase === "windup") {
      const t = 1 - Math.max(this.phaseT, 0) / this.skill.windup;
      this.visualX = -this.facing * 12 * t;
      if (this.phaseT > 0) return;
      if (!enterActive(this.brief.gate, this.id, this.skill.active)) {
        this.held += dt;
        this.phaseT = 0;
        if (this.held > 0.75) this.abortSwing();
        return;
      }
      this.held = 0;
      this.phase = "active";
      this.phaseT = this.skill.active;
      this.didHit = false;
      if (this.skill.projectile) {
        this.bolts.push(new Bolt(this.scene, this.x + this.facing * 36, this.y - 120, this.facing, this.skill));
      }
      return;
    }
    if (this.phase === "active") {
      this.visualX = this.facing * this.skill.lunge;
      if (this.skill.dash > 0) this.x += this.facing * this.skill.dash * dt;
      if (this.phaseT > 0) return;
      this.release();
      this.phase = "recover";
      this.phaseT = this.skill.recover;
      return;
    }
    const t = Math.max(this.phaseT, 0) / Math.max(this.skill.recover, 0.01);
    this.visualX = this.facing * this.skill.lunge * t;
    if (this.phaseT <= 0) {
      const pace = this.brief.role === "pressure" ? 0.58 : 0.82;
      this.cooldown = this.skill.cooldown * pace;
      this.phase = "none";
      this.skill = null;
      this.visualX = 0;
    }
  }

  layout(): void {
    if (!this.alive) return;
    this.sync();
  }

  private trimBolts(): void {
    for (let i = this.bolts.length - 1; i >= 0; i -= 1) {
      if (!this.bolts[i].alive) this.bolts.splice(i, 1);
    }
  }

  private applyPose(): void {
    if (!this.posed || !this.alive) return;
    let pose = "idle";
    if (this.stun > 0 || this.flashT > 0) pose = "hurt";
    else if (this.phase === "windup") pose = "windup";
    else if (this.phase === "active") pose = "attack";
    else if (this.phase === "recover" && this.skill && this.phaseT > this.skill.recover * 0.4) pose = "attack";
    const key = `${this.kind}_${pose}`;
    if (this.sprite.frame.name !== key) this.sprite.setFrame(key);
  }

  private sync(): void {
    this.applyPose();
    const bob = Math.sin(this.bobT) * this.def.bob;
    this.sprite.setPosition(this.x + this.visualX, this.y + bob);
    this.sprite.setFlipX(this.facing < 0);
    this.sprite.setDepth(this.y);
    this.shadow.setPosition(this.x, this.y - 2);
    this.shadow.setDepth(this.y - 1);
    if (this.flashT <= 0) {
      if (this.punishOpen && this.phase === "recover") this.sprite.setTint(0xffe2a8);
      else this.sprite.clearTint();
    }
    const head = this.sprite.y - this.sprite.displayHeight;
    this.label.setPosition(this.x, head - 8);
    this.label.setDepth(this.y + 2);
    const ratio = Phaser.Math.Clamp(this.hp / this.def.hp, 0, 1);
    this.bar.clear();
    this.bar.fillStyle(0x2a1414, 0.85);
    this.bar.fillRect(this.x - 30, head + 2, 60, 6);
    this.bar.fillStyle(0xd64545, 1);
    this.bar.fillRect(this.x - 30, head + 2, 60 * ratio, 6);
    this.bar.setDepth(this.y + 2);
    this.drawTell(head);
  }

  private drawTell(head: number): void {
    this.tellGfx.clear();
    const showSkill = this.phase === "windup" || this.phase === "active";
    const showPunish = this.punishOpen && this.phase === "recover";
    if (!this.skill || (!showSkill && !showPunish)) {
      this.tellText.setVisible(false);
      return;
    }
    const color = showPunish ? TELL_TINT.amber : TELL_TINT[this.skill.tell];
    const pulse = 0.55 + Math.sin(this.bobT * 4) * 0.35;
    const markY = head - 26;
    this.tellGfx.lineStyle(3, color, pulse);
    this.tellGfx.strokeCircle(this.x, markY, 10 + pulse * 4);
    this.tellGfx.fillStyle(color, 0.95);
    this.tellGfx.fillTriangle(this.x, markY - 14, this.x - 6, markY - 3, this.x + 6, markY - 3);
    this.tellGfx.setDepth(this.y + 8);
    const css = `#${color.toString(16).padStart(6, "0")}`;
    this.tellText.setVisible(true);
    this.tellText.setColor(css);
    this.tellText.setText(showPunish ? "破绽" : this.skill.name);
    this.tellText.setPosition(this.x, markY - 22);
    this.tellText.setDepth(this.y + 8);
  }
}
