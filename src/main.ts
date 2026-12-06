import Phaser from "phaser";
import { balance } from "./config/balance";
import { sfx } from "./audio/sfx";
import { bindOrientation } from "./ui/orientation";
import { BootScene } from "./scenes/BootScene";
import { StartScene } from "./scenes/StartScene";
import { FightScene } from "./scenes/FightScene";
import { ResultScene } from "./scenes/ResultScene";
import { EndingScene } from "./scenes/EndingScene";

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: balance.view.width,
  height: balance.view.height,
  backgroundColor: "#100c0a",
  pixelArt: true,
  banner: false,
  audio: { noAudio: true },
  input: { activePointers: 6 },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: balance.view.width,
    height: balance.view.height,
  },
  render: {
    antialias: false,
    pixelArt: true,
    roundPixels: true,
  },
  scene: [BootScene, StartScene, FightScene, ResultScene, EndingScene],
});

bindOrientation();

const unlock = () => {
  sfx.unlock();
};
window.addEventListener("pointerdown", unlock);
window.addEventListener("keydown", unlock);

document.addEventListener(
  "touchmove",
  (event) => {
    if (event.cancelable) event.preventDefault();
  },
  { passive: false },
);

game.events.once(Phaser.Core.Events.READY, () => {
  game.canvas.setAttribute("role", "application");
  game.canvas.setAttribute("aria-label", "搏击俱乐部");
});

(window as Window & { __bojiGame?: Phaser.Game }).__bojiGame = game;
