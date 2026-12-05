export type MapId = "ring" | "forest";
export type EnemyId = "boxer" | "hood" | "knight" | "spike" | "tentacle";
export type SwingId = "jab" | "hook" | "uppercut";
export type Facing = 1 | -1;

export interface AnimDef {
  frames: number;
  rate: number;
  repeat: number;
}

export interface SwingDef {
  label: string;
  key: string;
  anim: string;
  damage: number;
  cooldown: number;
  duration: number;
  activeStart: number;
  activeEnd: number;
  energy: number;
  knockback: number;
  stun: number;
  hitW: number;
  hitH: number;
  hitOx: number;
  hitOy: number;
  selfStep: number;
}

export interface EnemyDef {
  id: EnemyId;
  name: string;
  title: string;
  hp: number;
  speed: number;
  damage: number;
  range: number;
  depth: number;
  windup: number;
  active: number;
  recover: number;
  cooldown: number;
  knockback: number;
  stun: number;
  lunge: number;
  bodyW: number;
  bodyH: number;
  hitW: number;
  hitH: number;
  hitOx: number;
  hitOy: number;
  guardChance: number;
  guardMultiplier: number;
  knockResist: number;
  poison: number;
  bob: number;
}

export const balance = {
  view: { width: 1280, height: 720 },
  player: {
    maxHp: 120,
    maxEnergy: 100,
    energyRegen: 16,
    energyOnHit: 6,
    moveSpeed: 260,
    bodyW: 56,
    bodyH: 86,
    hurtLock: 0.38,
    hurtIFrame: 0.48,
    hurtKnock: 180,
    blockSpeed: 0.34,
    blockMultiplier: 0,
  },
  combo: { window: 1.35 },
  dodge: {
    speed: 820,
    duration: 0.22,
    charges: 2,
    refill: 2.35,
  },
  swings: {
    jab: {
      label: "直拳",
      key: "J",
      anim: "jab",
      damage: 8,
      cooldown: 0.26,
      duration: 6 / 18,
      activeStart: 0.1,
      activeEnd: 0.22,
      energy: 0,
      knockback: 140,
      stun: 0.06,
      hitW: 62,
      hitH: 30,
      hitOx: 62,
      hitOy: -58,
      selfStep: 70,
    },
    hook: {
      label: "勾拳",
      key: "K",
      anim: "hook",
      damage: 16,
      cooldown: 0.62,
      duration: 6 / 14,
      activeStart: 0.16,
      activeEnd: 0.32,
      energy: 0,
      knockback: 230,
      stun: 0.34,
      hitW: 86,
      hitH: 42,
      hitOx: 54,
      hitOy: -56,
      selfStep: 40,
    },
    uppercut: {
      label: "上勾拳",
      key: "I",
      anim: "upper",
      damage: 30,
      cooldown: 0.82,
      duration: 6 / 12,
      activeStart: 0.22,
      activeEnd: 0.4,
      energy: 40,
      knockback: 320,
      stun: 0.55,
      hitW: 52,
      hitH: 78,
      hitOx: 46,
      hitOy: -102,
      selfStep: 24,
    },
  } satisfies Record<SwingId, SwingDef>,
  anims: {
    idle: { frames: 6, rate: 8, repeat: -1 },
    walk: { frames: 8, rate: 12, repeat: -1 },
    jab: { frames: 6, rate: 18, repeat: 0 },
    hook: { frames: 6, rate: 14, repeat: 0 },
    upper: { frames: 6, rate: 12, repeat: 0 },
    dodge: { frames: 6, rate: 22, repeat: 0 },
    block: { frames: 6, rate: 16, repeat: 0 },
    hurt: { frames: 5, rate: 12, repeat: 0 },
    down: { frames: 7, rate: 8, repeat: 0 },
    win: { frames: 5, rate: 8, repeat: 0 },
  } satisfies Record<string, AnimDef>,
  enemies: {
    boxer: {
      id: "boxer",
      name: "铁拳阿强",
      title: "馆内拳手",
      hp: 100,
      speed: 96,
      damage: 9,
      range: 86,
      depth: 52,
      windup: 0.32,
      active: 0.12,
      recover: 0.38,
      cooldown: 0.85,
      knockback: 160,
      stun: 0.12,
      lunge: 34,
      bodyW: 108,
      bodyH: 108,
      hitW: 58,
      hitH: 32,
      hitOx: 58,
      hitOy: -62,
      guardChance: 0,
      guardMultiplier: 1,
      knockResist: 1,
      poison: 0,
      bob: 3,
    },
    hood: {
      id: "hood",
      name: "夜爪",
      title: "林中影",
      hp: 78,
      speed: 148,
      damage: 8,
      range: 80,
      depth: 48,
      windup: 0.2,
      active: 0.1,
      recover: 0.28,
      cooldown: 0.7,
      knockback: 120,
      stun: 0.08,
      lunge: 46,
      bodyW: 92,
      bodyH: 100,
      hitW: 64,
      hitH: 30,
      hitOx: 62,
      hitOy: -58,
      guardChance: 0,
      guardMultiplier: 1,
      knockResist: 1.05,
      poison: 0,
      bob: 4,
    },
    knight: {
      id: "knight",
      name: "铁卫",
      title: "重甲",
      hp: 170,
      speed: 72,
      damage: 14,
      range: 92,
      depth: 50,
      windup: 0.42,
      active: 0.14,
      recover: 0.48,
      cooldown: 1.15,
      knockback: 210,
      stun: 0.22,
      lunge: 28,
      bodyW: 108,
      bodyH: 120,
      hitW: 70,
      hitH: 36,
      hitOx: 66,
      hitOy: -64,
      guardChance: 0.38,
      guardMultiplier: 0.35,
      knockResist: 0.5,
      poison: 0,
      bob: 2,
    },
    spike: {
      id: "spike",
      name: "毒棘",
      title: "林兽",
      hp: 96,
      speed: 118,
      damage: 9,
      range: 82,
      depth: 50,
      windup: 0.26,
      active: 0.12,
      recover: 0.32,
      cooldown: 0.78,
      knockback: 140,
      stun: 0.1,
      lunge: 40,
      bodyW: 100,
      bodyH: 100,
      hitW: 60,
      hitH: 32,
      hitOx: 60,
      hitOy: -56,
      guardChance: 0,
      guardMultiplier: 1,
      knockResist: 0.9,
      poison: 3,
      bob: 3.5,
    },
    tentacle: {
      id: "tentacle",
      name: "独目",
      title: "林深处",
      hp: 220,
      speed: 86,
      damage: 16,
      range: 128,
      depth: 58,
      windup: 0.48,
      active: 0.16,
      recover: 0.5,
      cooldown: 1.05,
      knockback: 240,
      stun: 0.28,
      lunge: 52,
      bodyW: 120,
      bodyH: 128,
      hitW: 96,
      hitH: 40,
      hitOx: 84,
      hitOy: -70,
      guardChance: 0,
      guardMultiplier: 1,
      knockResist: 0.42,
      poison: 0,
      bob: 5,
    },
  } satisfies Record<EnemyId, EnemyDef>,
  maps: {
    ring: {
      id: "ring" as MapId,
      name: "拳击场",
      blurb: "馆内擂台。先会一会铁拳阿强，打倒后再迎战铁卫。",
      worldW: 2160,
      worldH: 1216,
      minX: 260,
      maxX: 1900,
      minY: 860,
      maxY: 1100,
      playerX: 640,
      playerY: 990,
      enemyX: 1480,
      enemyY: 990,
      waves: ["boxer", "knight"] as EnemyId[],
    },
    forest: {
      id: "forest" as MapId,
      name: "怪兽森林",
      blurb: "夜色林地。夜爪与毒棘守在路上，独目在林深处。",
      worldW: 2160,
      worldH: 1216,
      minX: 220,
      maxX: 1940,
      minY: 900,
      maxY: 1120,
      playerX: 560,
      playerY: 1020,
      enemyX: 1520,
      enemyY: 1000,
      waves: ["hood", "spike", "tentacle"] as EnemyId[],
    },
  },
};

export type MapDef = (typeof balance.maps)[MapId];
