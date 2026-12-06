export type MapId = "ring" | "forest" | "gate";
export type EnemyId = "boxer" | "hood" | "knight" | "spike" | "tentacle" | "lantern" | "chain" | "warden";
export type SwingId = "jab" | "hook" | "uppercut" | "heavy" | "gust";
export type Facing = 1 | -1;
export type TellColor = "gold" | "crimson" | "green" | "violet" | "teal" | "amber";
export type BlockMode = "stop" | "chip" | "pierce";

/** 阙守 drops below this ratio and calls one 灯使. */
export const WARDEN_ADD_AT = 0.55;
export const WARDEN_ADD_ID: EnemyId = "lantern";

/** Finite 拳风. The rect is the projectile body, not a screen-wide sweep. */
export const gustBolt = {
  speed: 720,
  range: 300,
  hitW: 54,
  hitH: 28,
};

export const TELL_TINT: Record<TellColor, number> = {
  gold: 0xe2b15a,
  crimson: 0xd24b4b,
  green: 0x7dce6a,
  violet: 0xb48cff,
  teal: 0x6fd0c8,
  amber: 0xf0a45a,
};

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

export interface SkillDef {
  id: string;
  name: string;
  windup: number;
  active: number;
  recover: number;
  damage: number;
  knockback: number;
  stun: number;
  lunge: number;
  hitW: number;
  hitH: number;
  hitOx: number;
  hitOy: number;
  block: BlockMode;
  chip: number;
  poison: number;
  poisonOnBlock: number;
  tell: TellColor;
  mashPunish: number;
  punish: boolean;
  weight: number;
  engage: number;
  dash: number;
  projectile: boolean;
  shotSpeed: number;
  cooldown: number;
  minHp?: number;
  maxHp?: number;
}

export interface EnemyDef {
  id: EnemyId;
  name: string;
  title: string;
  hp: number;
  speed: number;
  range: number;
  depth: number;
  bodyW: number;
  bodyH: number;
  guardChance: number;
  guardMultiplier: number;
  knockResist: number;
  bob: number;
  scale: number;
  skills: SkillId[];
}

export interface FighterProfile {
  maxHp: number;
  maxEnergy: number;
  energyRegen: number;
  energyOnHit: number;
  energyOnBlock: number;
  startEnergy: number;
  upperEnergy: number;
  heavyScale: number;
  dodgeCharges: number;
  dodgeRefill: number;
}

function makeSkill(init: {
  id: string;
  name: string;
  windup: number;
  active: number;
  recover: number;
  damage: number;
  tell: TellColor;
  block: BlockMode;
  hitW: number;
  hitH: number;
  hitOx: number;
  hitOy: number;
  weight?: number;
  lunge?: number;
  knockback?: number;
  stun?: number;
  chip?: number;
  poison?: number;
  poisonOnBlock?: number;
  mashPunish?: number;
  punish?: boolean;
  engage?: number;
  dash?: number;
  projectile?: boolean;
  shotSpeed?: number;
  cooldown?: number;
  minHp?: number;
  maxHp?: number;
}): SkillDef {
  return {
    weight: 1,
    lunge: 42,
    knockback: 150,
    stun: 0.12,
    chip: 0.45,
    poison: 0,
    poisonOnBlock: 0,
    mashPunish: 1,
    punish: false,
    engage: 158,
    dash: 0,
    projectile: false,
    shotSpeed: 0,
    cooldown: 0.85,
    ...init,
  };
}

export const skills = {
  straight: makeSkill({
    id: "straight",
    name: "直拳",
    windup: 0.58,
    active: 0.14,
    recover: 0.5,
    damage: 8,
    tell: "crimson",
    block: "stop",
    hitW: 86,
    hitH: 46,
    hitOx: 118,
    hitOy: -108,
    weight: 2,
    lunge: 34,
    cooldown: 1.05,
    engage: 150,
  }),
  wide: makeSkill({
    id: "wide",
    name: "摆拳",
    windup: 0.74,
    active: 0.16,
    recover: 0.58,
    damage: 10,
    tell: "crimson",
    block: "stop",
    hitW: 120,
    hitH: 52,
    hitOx: 100,
    hitOy: -100,
    lunge: 28,
    knockback: 180,
    stun: 0.16,
    cooldown: 1.15,
  }),
  bash: makeSkill({
    id: "bash",
    name: "盾击",
    windup: 0.68,
    active: 0.14,
    recover: 0.78,
    damage: 12,
    tell: "gold",
    block: "pierce",
    hitW: 100,
    hitH: 56,
    hitOx: 124,
    hitOy: -108,
    lunge: 58,
    knockback: 220,
    stun: 0.2,
    punish: true,
    cooldown: 1.05,
  }),
  cleave: makeSkill({
    id: "cleave",
    name: "重劈",
    windup: 0.82,
    active: 0.16,
    recover: 0.62,
    damage: 11,
    tell: "crimson",
    block: "stop",
    hitW: 96,
    hitH: 70,
    hitOx: 110,
    hitOy: -130,
    knockback: 160,
    stun: 0.18,
    weight: 2,
    cooldown: 1.1,
  }),
  pounce: makeSkill({
    id: "pounce",
    name: "影扑",
    windup: 0.28,
    active: 0.1,
    recover: 0.34,
    damage: 11,
    tell: "violet",
    block: "chip",
    chip: 0.55,
    hitW: 96,
    hitH: 44,
    hitOx: 128,
    hitOy: -96,
    lunge: 92,
    mashPunish: 1.45,
    knockback: 150,
    cooldown: 0.72,
    engage: 210,
  }),
  rake: makeSkill({
    id: "rake",
    name: "爪掠",
    windup: 0.5,
    active: 0.12,
    recover: 0.36,
    damage: 8,
    tell: "crimson",
    block: "stop",
    hitW: 100,
    hitH: 40,
    hitOx: 116,
    hitOy: -78,
    weight: 2,
    cooldown: 0.8,
  }),
  spore: makeSkill({
    id: "spore",
    name: "毒扫",
    windup: 0.52,
    active: 0.14,
    recover: 0.4,
    damage: 8,
    tell: "green",
    block: "chip",
    chip: 0.35,
    poison: 5,
    poisonOnBlock: 4,
    mashPunish: 1.35,
    hitW: 168,
    hitH: 72,
    hitOx: 132,
    hitOy: -88,
    weight: 2,
    cooldown: 0.9,
  }),
  sting: makeSkill({
    id: "sting",
    name: "刺击",
    windup: 0.64,
    active: 0.12,
    recover: 0.48,
    damage: 10,
    tell: "crimson",
    block: "stop",
    hitW: 80,
    hitH: 46,
    hitOx: 120,
    hitOy: -110,
    punish: true,
    cooldown: 0.95,
  }),
  slam: makeSkill({
    id: "slam",
    name: "重压",
    windup: 0.6,
    active: 0.16,
    recover: 0.72,
    damage: 15,
    tell: "crimson",
    block: "stop",
    hitW: 110,
    hitH: 64,
    hitOx: 120,
    hitOy: -120,
    knockback: 230,
    stun: 0.22,
    punish: true,
    weight: 2,
    cooldown: 0.95,
  }),
  sweep: makeSkill({
    id: "sweep",
    name: "横扫",
    windup: 0.48,
    active: 0.16,
    recover: 0.42,
    damage: 14,
    tell: "gold",
    block: "pierce",
    hitW: 200,
    hitH: 48,
    hitOx: 40,
    hitOy: -56,
    mashPunish: 1.3,
    knockback: 200,
    lunge: 20,
    cooldown: 1,
  }),
  toss: makeSkill({
    id: "toss",
    name: "抛灯",
    windup: 0.62,
    active: 0.12,
    recover: 0.48,
    damage: 12,
    tell: "gold",
    block: "chip",
    chip: 0.4,
    hitW: 40,
    hitH: 40,
    hitOx: 0,
    hitOy: 0,
    projectile: true,
    shotSpeed: 340,
    engage: 460,
    lunge: 0,
    weight: 2,
    cooldown: 1.05,
  }),
  pole: makeSkill({
    id: "pole",
    name: "灯杆",
    windup: 0.44,
    active: 0.12,
    recover: 0.4,
    damage: 11,
    tell: "crimson",
    block: "stop",
    hitW: 150,
    hitH: 36,
    hitOx: 130,
    hitOy: -96,
    lunge: 18,
    cooldown: 0.85,
    engage: 200,
  }),
  whip: makeSkill({
    id: "whip",
    name: "链鞭",
    windup: 0.5,
    active: 0.12,
    recover: 0.46,
    damage: 13,
    tell: "crimson",
    block: "stop",
    hitW: 170,
    hitH: 40,
    hitOx: 150,
    hitOy: -88,
    knockback: 180,
    weight: 2,
    lunge: 16,
    engage: 230,
    cooldown: 0.9,
  }),
  quake: makeSkill({
    id: "quake",
    name: "踏裂",
    windup: 0.72,
    active: 0.18,
    recover: 0.55,
    damage: 16,
    tell: "gold",
    block: "pierce",
    hitW: 230,
    hitH: 52,
    hitOx: 0,
    hitOy: -48,
    mashPunish: 1.5,
    knockback: 210,
    stun: 0.24,
    punish: true,
    lunge: 0,
    cooldown: 1.15,
  }),
  hammer: makeSkill({
    id: "hammer",
    name: "阙锤",
    windup: 0.52,
    active: 0.14,
    recover: 0.9,
    damage: 15,
    tell: "crimson",
    block: "stop",
    hitW: 100,
    hitH: 78,
    hitOx: 118,
    hitOy: -140,
    knockback: 200,
    stun: 0.2,
    punish: true,
    weight: 3,
    cooldown: 0.7,
  }),
  rings: makeSkill({
    id: "rings",
    name: "灯环",
    windup: 0.58,
    active: 0.2,
    recover: 0.42,
    damage: 14,
    tell: "gold",
    block: "pierce",
    hitW: 280,
    hitH: 90,
    hitOx: 10,
    hitOy: -110,
    lunge: 0,
    knockback: 160,
    weight: 2,
    maxHp: 0.92,
    cooldown: 0.75,
  }),
  rush: makeSkill({
    id: "rush",
    name: "突闸",
    windup: 0.42,
    active: 0.18,
    recover: 0.48,
    damage: 16,
    tell: "teal",
    block: "chip",
    chip: 0.7,
    hitW: 120,
    hitH: 56,
    hitOx: 130,
    hitOy: -100,
    dash: 980,
    lunge: 20,
    mashPunish: 1.35,
    knockback: 240,
    weight: 3,
    maxHp: 0.62,
    engage: 220,
    cooldown: 0.7,
  }),
  gateOpen: makeSkill({
    id: "gateOpen",
    name: "敞门",
    windup: 0.98,
    active: 0.16,
    recover: 0.36,
    damage: 18,
    tell: "amber",
    block: "pierce",
    hitW: 130,
    hitH: 70,
    hitOx: 120,
    hitOy: -110,
    knockback: 260,
    stun: 0.28,
    punish: true,
    weight: 3,
    maxHp: 0.36,
    lunge: 48,
    cooldown: 0.85,
  }),
} satisfies Record<string, SkillDef>;

export type SkillId = keyof typeof skills;

const teach: FighterProfile = {
  maxHp: 124,
  maxEnergy: 100,
  energyRegen: 12,
  energyOnHit: 7,
  energyOnBlock: 7,
  startEnergy: 32,
  upperEnergy: 34,
  heavyScale: 1,
  dodgeCharges: 2,
  dodgeRefill: 2.15,
};

const mix: FighterProfile = {
  maxHp: 146,
  maxEnergy: 124,
  energyRegen: 10,
  energyOnHit: 9,
  energyOnBlock: 9,
  startEnergy: 76,
  upperEnergy: 40,
  heavyScale: 1.16,
  dodgeCharges: 3,
  dodgeRefill: 1.8,
};

const trial: FighterProfile = {
  maxHp: 162,
  maxEnergy: 142,
  energyRegen: 9,
  energyOnHit: 10,
  energyOnBlock: 10,
  startEnergy: 84,
  upperEnergy: 46,
  heavyScale: 1.3,
  dodgeCharges: 3,
  dodgeRefill: 1.62,
};

/** Owner's boxing sheets, a little faster than the previous pass (18 / 14 / 12 / 12 / 22 / 16). */
const JAB_RATE = 21;
const HOOK_RATE = 16;
const UPPER_RATE = 14;
export const HEAVY_HOOK_RATE = 14;
const DODGE_RATE = 25;
const BLOCK_RATE = 18;

export const balance = {
  view: { width: 1280, height: 720 },
  player: {
    maxHp: teach.maxHp,
    maxEnergy: teach.maxEnergy,
    energyRegen: teach.energyRegen,
    energyOnHit: teach.energyOnHit,
    moveSpeed: 260,
    scale: 2,
    bodyW: 108,
    bodyH: 160,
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
      duration: 6 / JAB_RATE,
      activeStart: 1 / JAB_RATE,
      activeEnd: 4 / JAB_RATE,
      energy: 0,
      knockback: 140,
      stun: 0.06,
      hitW: 56,
      hitH: 32,
      hitOx: 99,
      hitOy: -132,
      selfStep: 96 * (JAB_RATE / 18),
    },
    hook: {
      label: "勾拳",
      key: "K",
      anim: "hook",
      damage: 16,
      cooldown: 0.62,
      duration: 6 / HOOK_RATE,
      activeStart: 1 / HOOK_RATE,
      activeEnd: 4 / HOOK_RATE,
      energy: 0,
      knockback: 230,
      stun: 0.34,
      hitW: 56,
      hitH: 56,
      hitOx: 122,
      hitOy: -136,
      selfStep: 64 * (HOOK_RATE / 14),
    },
    uppercut: {
      label: "上勾拳",
      key: "I",
      anim: "upper",
      damage: 30,
      cooldown: 0.82,
      duration: 6 / UPPER_RATE,
      activeStart: 1 / UPPER_RATE,
      activeEnd: 4 / UPPER_RATE,
      energy: 34,
      knockback: 320,
      stun: 0.55,
      hitW: 32,
      hitH: 32,
      hitOx: 46,
      hitOy: -174,
      selfStep: 78 * (UPPER_RATE / 12),
    },
    heavy: {
      label: "重击",
      key: "U",
      anim: "hook",
      damage: 36,
      cooldown: 1.15,
      duration: 0.58 * (12 / HEAVY_HOOK_RATE),
      activeStart: 1 / HEAVY_HOOK_RATE,
      activeEnd: 4 / HEAVY_HOOK_RATE,
      energy: 0,
      knockback: 360,
      stun: 0.85,
      hitW: 60,
      hitH: 40,
      hitOx: 124,
      hitOy: -124,
      selfStep: 86 * (HEAVY_HOOK_RATE / 12),
    },
    gust: {
      label: "劲风拳",
      key: "L",
      anim: "jab",
      damage: 18,
      cooldown: 1.45,
      duration: 0.4 * (18 / JAB_RATE),
      activeStart: 2.5 / JAB_RATE,
      activeEnd: 2.5 / JAB_RATE + 0.01,
      energy: 62,
      knockback: 200,
      stun: 0.22,
      hitW: 54,
      hitH: 28,
      hitOx: 0,
      hitOy: 0,
      selfStep: 16 * (JAB_RATE / 18),
    },
  } satisfies Record<SwingId, SwingDef>,
  anims: {
    idle: { frames: 6, rate: 8, repeat: -1 },
    walk: { frames: 9, rate: 13, repeat: -1 },
    jab: { frames: 6, rate: JAB_RATE, repeat: 0 },
    hook: { frames: 6, rate: HOOK_RATE, repeat: 0 },
    upper: { frames: 6, rate: UPPER_RATE, repeat: 0 },
    dodge: { frames: 6, rate: DODGE_RATE, repeat: 0 },
    block: { frames: 6, rate: BLOCK_RATE, repeat: 0 },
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
      speed: 118,
      range: 150,
      depth: 70,
      bodyW: 132,
      bodyH: 200,
      guardChance: 0,
      guardMultiplier: 1,
      knockResist: 1,
      bob: 3,
      scale: 0.92,
      skills: ["straight", "wide"],
    },
    hood: {
      id: "hood",
      name: "夜爪",
      title: "林中影",
      hp: 92,
      speed: 168,
      range: 170,
      depth: 72,
      bodyW: 126,
      bodyH: 190,
      guardChance: 0,
      guardMultiplier: 1,
      knockResist: 1.05,
      bob: 4,
      scale: 0.9,
      skills: ["pounce", "rake"],
    },
    knight: {
      id: "knight",
      name: "铁卫",
      title: "重甲",
      hp: 164,
      speed: 96,
      range: 155,
      depth: 70,
      bodyW: 140,
      bodyH: 205,
      guardChance: 0.38,
      guardMultiplier: 0.35,
      knockResist: 0.5,
      bob: 2,
      scale: 0.88,
      skills: ["cleave", "bash"],
    },
    spike: {
      id: "spike",
      name: "毒棘",
      title: "林兽",
      hp: 110,
      speed: 136,
      range: 155,
      depth: 70,
      bodyW: 128,
      bodyH: 185,
      guardChance: 0,
      guardMultiplier: 1,
      knockResist: 0.9,
      bob: 3.5,
      scale: 0.86,
      skills: ["spore", "sting"],
    },
    tentacle: {
      id: "tentacle",
      name: "独目",
      title: "林深处",
      hp: 210,
      speed: 108,
      range: 175,
      depth: 74,
      bodyW: 140,
      bodyH: 210,
      guardChance: 0,
      guardMultiplier: 1,
      knockResist: 0.42,
      bob: 5,
      scale: 0.8,
      skills: ["slam", "sweep"],
    },
    lantern: {
      id: "lantern",
      name: "灯使",
      title: "门廊侍从",
      hp: 128,
      speed: 122,
      range: 180,
      depth: 72,
      bodyW: 116,
      bodyH: 200,
      guardChance: 0,
      guardMultiplier: 1,
      knockResist: 0.85,
      bob: 3,
      scale: 0.62,
      skills: ["toss", "pole"],
    },
    chain: {
      id: "chain",
      name: "裂枷",
      title: "街石",
      hp: 164,
      speed: 100,
      range: 190,
      depth: 70,
      bodyW: 144,
      bodyH: 190,
      guardChance: 0.12,
      guardMultiplier: 0.7,
      knockResist: 0.55,
      bob: 2,
      scale: 0.78,
      skills: ["whip", "quake"],
    },
    warden: {
      id: "warden",
      name: "阙守",
      title: "门槛试炼",
      hp: 320,
      speed: 90,
      range: 170,
      depth: 74,
      bodyW: 140,
      bodyH: 230,
      guardChance: 0,
      guardMultiplier: 1,
      knockResist: 0.4,
      bob: 2,
      scale: 0.74,
      skills: ["hammer", "rings", "rush", "gateOpen"],
    },
  } satisfies Record<EnemyId, EnemyDef>,
  maps: {
    ring: {
      id: "ring" as MapId,
      name: "拳击场",
      blurb: "馆内擂台。红光用格挡，金光用闪避。先会铁拳阿强，再战铁卫，最后两人一齐上。",
      worldW: 2160,
      worldH: 1216,
      minX: 260,
      maxX: 1900,
      minY: 920,
      maxY: 1080,
      playerX: 760,
      playerY: 990,
      enemyX: 1280,
      enemyY: 990,
      waves: [["boxer"], ["knight"], ["knight", "boxer"]] as EnemyId[][],
      profile: teach,
    },
    forest: {
      id: "forest" as MapId,
      name: "怪兽森林",
      blurb: "夜色林地。通常两名对手，偶尔三名。紫光要闪，绿光带毒。",
      worldW: 2160,
      worldH: 1216,
      minX: 220,
      maxX: 1940,
      minY: 940,
      maxY: 1100,
      playerX: 720,
      playerY: 1020,
      enemyX: 1280,
      enemyY: 1000,
      waves: [["hood", "spike"], ["tentacle", "spike"], ["tentacle", "hood", "spike"]] as EnemyId[][],
      profile: mix,
    },
    gate: {
      id: "gate" as MapId,
      name: "灯阙",
      blurb: "灯使与裂枷一起守门。阙守战到中途会召来一名灯使。",
      worldW: 2160,
      worldH: 1216,
      minX: 280,
      maxX: 1880,
      minY: 930,
      maxY: 1080,
      playerX: 740,
      playerY: 1000,
      enemyX: 1280,
      enemyY: 990,
      waves: [["chain", "lantern"], ["warden"]] as EnemyId[][],
      profile: trial,
    },
  },
};

export type MapDef = (typeof balance.maps)[MapId];
