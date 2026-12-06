import Phaser from "phaser";
import type { FrameInput } from "../entities/Player";


export interface KeySet {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  up2: Phaser.Input.Keyboard.Key;
  down2: Phaser.Input.Keyboard.Key;
  left2: Phaser.Input.Keyboard.Key;
  right2: Phaser.Input.Keyboard.Key;
  jab: Phaser.Input.Keyboard.Key;
  hook: Phaser.Input.Keyboard.Key;
  upper: Phaser.Input.Keyboard.Key;
  heavy: Phaser.Input.Keyboard.Key;
  gust: Phaser.Input.Keyboard.Key;
  block: Phaser.Input.Keyboard.Key;
  dodge: Phaser.Input.Keyboard.Key;
  pause: Phaser.Input.Keyboard.Key;
}

export class FightInput {
  jabHeld = false;
  blockHeld = false;
  jabQueued = false;
  blockQueued = false;
  hookQueued = false;
  upperQueued = false;
  heavyQueued = false;
  gustQueued = false;
  dodgeQueued = false;
  pauseQueued = false;
  private readonly held = new Set<string>();

  constructor(private readonly keys: KeySet) {}

  collect(joyX: number, joyY: number): FrameInput & { pause: boolean } {
    const left = this.keys.left.isDown || this.keys.left2.isDown;
    const right = this.keys.right.isDown || this.keys.right2.isDown;
    const up = this.keys.up.isDown || this.keys.up2.isDown;
    const down = this.keys.down.isDown || this.keys.down2.isDown;
    let moveX = joyX + (right ? 1 : 0) - (left ? 1 : 0);
    let moveY = joyY + (down ? 1 : 0) - (up ? 1 : 0);
    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      moveX /= mag;
      moveY /= mag;
    }
    const hook = this.hookQueued || this.edge(this.keys.hook, "hook");
    const upper = this.upperQueued || this.edge(this.keys.upper, "upper");
    const heavy = this.heavyQueued || this.edge(this.keys.heavy, "heavy");
    const gust = this.gustQueued || this.edge(this.keys.gust, "gust");
    const dodge = this.dodgeQueued || this.edge(this.keys.dodge, "dodge");
    const pause = this.pauseQueued || this.edge(this.keys.pause, "pause");
    const jab = this.jabHeld || this.jabQueued || this.keys.jab.isDown;
    const block = this.blockHeld || this.blockQueued || this.keys.block.isDown;
    this.hookQueued = false;
    this.upperQueued = false;
    this.heavyQueued = false;
    this.gustQueued = false;
    this.dodgeQueued = false;
    this.pauseQueued = false;
    this.jabQueued = false;
    this.blockQueued = false;
    return { moveX, moveY, jab, hook, upper, heavy, gust, block, dodge, pause };
  }

  private edge(key: Phaser.Input.Keyboard.Key, id: string): boolean {
    if (key.isDown && !this.held.has(id)) {
      this.held.add(id);
      return true;
    }
    if (!key.isDown) this.held.delete(id);
    return false;
  }
}
