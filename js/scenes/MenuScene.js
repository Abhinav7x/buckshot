(function () {
  "use strict";

  const root = window.DoomRoulette = window.DoomRoulette || {};
  const U = root.Utils;

  class MenuScene extends Phaser.Scene {
    constructor() {
      super("MenuScene");
    }

    create() {
      this.assets = new root.AssetFactory();
      this.audio = new root.AudioSystem();
      this.makeBackground();
      this.add.image(320, 200, this.bgKey).setScale(2).setDepth(0);
      this.torchTimer = 0;
      this.title = this.add.text(320, 76, "BUCKSHOT\nROULETTE", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "28px",
        align: "center",
        color: "#d8cfad",
        stroke: "#120606",
        strokeThickness: 6
      }).setOrigin(0.5).setDepth(2);
      this.subtitle = this.add.text(320, 137, "DOOM CHAMBER", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "10px",
        color: "#c82b18",
        stroke: "#050505",
        strokeThickness: 3
      }).setOrigin(0.5).setDepth(2);
      this.options = [];
      this.makeOption("NEW GAME", 215, () => this.startGame());
      this.makeOption("HOW TO PLAY", 252, () => this.showHelp());
      this.makeOption("QUIT", 289, () => this.noExit());
      this.helpText = this.add.text(320, 338, "", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "8px",
        color: "#e0d2aa",
        align: "center",
        lineSpacing: 8,
        wordWrap: { width: 540 }
      }).setOrigin(0.5).setDepth(3);
      this.input.keyboard.on("keydown-ENTER", () => this.startGame());
      this.input.keyboard.on("keydown-SPACE", () => this.startGame());
      this.input.keyboard.on("keydown-H", () => this.showHelp());
      this.input.on("pointerdown", () => this.audio.resume());
      if (window.gsap) {
        window.gsap.to(this.title, { scaleX: 1.035, scaleY: 1.035, duration: 0.58, repeat: -1, yoyo: true, ease: "steps(2)" });
      } else {
        this.tweens.add({ targets: this.title, scaleX: 1.035, scaleY: 1.035, duration: 580, repeat: -1, yoyo: true });
      }
    }

    makeBackground() {
      this.bgKey = `menu-bg-${Date.now()}`;
      const texture = this.textures.createCanvas(this.bgKey, 320, 200);
      const canvas = texture.getSourceImage();
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#161311";
      ctx.fillRect(0, 0, 320, 200);
      for (let y = 0; y < 200; y += 16) {
        for (let x = 0; x < 320; x += 32) {
          ctx.fillStyle = U.pick(["#211b18", "#2b231e", "#181513", "#352a22"]);
          ctx.fillRect(x + ((y / 16) % 2) * 16, y, 30, 14);
          ctx.fillStyle = "rgba(0,0,0,0.35)";
          ctx.fillRect(x + ((y / 16) % 2) * 16, y + 14, 30, 2);
        }
      }
      ctx.fillStyle = "rgba(120,18,12,0.26)";
      ctx.fillRect(0, 0, 320, 200);
      ctx.fillStyle = "rgba(0,0,0,0.52)";
      ctx.fillRect(0, 0, 320, 22);
      ctx.fillRect(0, 177, 320, 23);
      for (let i = 0; i < 22; i += 1) {
        ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.35})`;
        ctx.fillRect(U.randInt(0, 319), U.randInt(0, 199), U.randInt(1, 3), 1);
      }
      texture.refresh();
    }

    makeOption(text, y, callback) {
      const option = this.add.text(320, y, text, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "14px",
        color: "#d8cfad",
        stroke: "#050505",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(3).setInteractive({ useHandCursor: true });
      option.on("pointerover", () => option.setColor("#f05d2f"));
      option.on("pointerout", () => option.setColor("#d8cfad"));
      option.on("pointerdown", callback);
      this.options.push(option);
    }

    showHelp() {
      this.audio.play("item", 6.5, 7.0, { x: 6.5, y: 9.1, dir: -Math.PI / 2 });
      this.helpText.setText("1/S SHOOT SELF   2/D SHOOT DEALER\nCLICK DESK ITEMS TO USE THEM\nBLANK AT SELF KEEPS YOUR TURN\nLIVE SHELLS HURT; SAWED SHOTS HURT TWICE");
      this.time.delayedCall(5200, () => this.helpText.setText(""));
    }

    noExit() {
      this.audio.play("blank", 6.5, 7.0, { x: 6.5, y: 9.1, dir: -Math.PI / 2 });
      this.helpText.setText("THE DOOR DOES NOT OPEN");
      this.time.delayedCall(1900, () => this.helpText.setText(""));
    }

    startGame() {
      this.audio.resume();
      this.audio.play("chapter", 6.5, 5.0, { x: 6.5, y: 9.1, dir: -Math.PI / 2 });
      const state = new root.GameState();
      this.scene.start("GameScene", { state, audio: this.audio });
    }

    update(time) {
      this.torchTimer += 1;
      if (this.torchTimer % 7 === 0) {
        const tint = U.pick([0xf05d2f, 0xd6ba63, 0xc82b18]);
        this.title.setTint(tint);
        this.time.delayedCall(80, () => this.title.clearTint());
      }
      if (time % 900 < 18) this.audio.heartbeat(0.3);
    }
  }

  root.MenuScene = MenuScene;
})();
