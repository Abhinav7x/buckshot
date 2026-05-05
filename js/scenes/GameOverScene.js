(function () {
  "use strict";

  const root = window.DoomRoulette = window.DoomRoulette || {};
  const U = root.Utils;

  class GameOverScene extends Phaser.Scene {
    constructor() {
      super("GameOverScene");
    }

    init(data) {
      this.won = !!data.won;
      this.round = data.round || 1;
      this.audio = data.audio || new root.AudioSystem();
    }

    create() {
      this.assets = new root.AssetFactory();
      this.makeBack();
      this.add.image(320, 200, this.bgKey).setScale(2);
      const title = this.won ? "YOU WIN" : "YOU DIED";
      const color = this.won ? "#d6ba63" : "#f05d2f";
      this.add.text(320, 92, title, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "34px",
        color,
        stroke: "#050505",
        strokeThickness: 7
      }).setOrigin(0.5);
      this.add.text(320, 145, this.won ? "THE TABLE IS QUIET" : `ROUND ${this.round} CLAIMED YOU`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "10px",
        color: "#e0d2aa",
        stroke: "#050505",
        strokeThickness: 4
      }).setOrigin(0.5);

      const face = this.textures.createCanvas(`face-${Date.now()}`, 72, 64);
      const ctx = face.getSourceImage().getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.assets.faceFrames[this.won ? 0 : 3], 0, 0);
      face.refresh();
      this.add.image(320, 246, face.key).setScale(3);

      const restart = this.add.text(320, 347, "RESTART", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "14px",
        color: "#d8cfad",
        stroke: "#050505",
        strokeThickness: 5
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      restart.on("pointerover", () => restart.setColor("#f05d2f"));
      restart.on("pointerout", () => restart.setColor("#d8cfad"));
      restart.on("pointerdown", () => this.scene.start("MenuScene"));
      this.input.keyboard.on("keydown-ENTER", () => this.scene.start("MenuScene"));
      this.input.keyboard.on("keydown-SPACE", () => this.scene.start("MenuScene"));
      this.input.on("pointerdown", () => this.audio.resume());
      this.audio.play(this.won ? "chapter" : "hurt", 6.5, 5.0, { x: 6.5, y: 9.1, dir: -Math.PI / 2 });
    }

    makeBack() {
      this.bgKey = `over-bg-${Date.now()}`;
      const texture = this.textures.createCanvas(this.bgKey, 320, 200);
      const canvas = texture.getSourceImage();
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = this.won ? "#4b3710" : "#4b0908";
      ctx.fillRect(0, 0, 320, 200);
      for (let y = 0; y < 200; y += 12) {
        ctx.fillStyle = y % 24 ? "rgba(0,0,0,0.14)" : "rgba(255,255,255,0.04)";
        ctx.fillRect(0, y, 320, 8);
      }
      for (let i = 0; i < 80; i += 1) {
        ctx.fillStyle = this.won ? "rgba(214,186,99,0.25)" : "rgba(20,0,0,0.45)";
        ctx.fillRect(U.randInt(0, 319), U.randInt(0, 199), U.randInt(1, 5), U.randInt(1, 3));
      }
      texture.refresh();
    }
  }

  root.GameOverScene = GameOverScene;
})();
