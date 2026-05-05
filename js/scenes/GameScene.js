(function () {
  "use strict";

  const root = window.DoomRoulette = window.DoomRoulette || {};
  const U = root.Utils;

  class GameScene extends Phaser.Scene {
    constructor() {
      super("GameScene");
    }

    init(data) {
      this.state = data.state || new root.GameState();
      this.audio = data.audio || new root.AudioSystem();
    }

    create() {
      this.assets = new root.AssetFactory();
      this.view = { x: 6.5, y: 9.25, dir: -Math.PI / 2 };
      this.renderer = new root.Raycaster(this, this.assets);
      this.weapon = new root.WeaponView(this, this.assets);
      this.board = U.makeCanvas(128, 72);
      this.playerHpBoard = U.makeCanvas(104, 44);
      this.dealerHpBoard = U.makeCanvas(104, 44);
      this.popupKey = `popup-${Date.now()}`;
      this.popupTexture = this.textures.createCanvas(this.popupKey, 160, 110);
      this.popupCanvas = this.popupTexture.getSourceImage();
      this.popupCtx = this.popupCanvas.getContext("2d");
      this.popupCtx.imageSmoothingEnabled = false;
      this.popupImage = this.add.image(320, 188, this.popupKey).setScale(2).setDepth(85).setVisible(false);

      this.whiteFlash = this.add.rectangle(320, 200, 640, 400, 0xffffff).setDepth(70).setAlpha(0);
      this.redFlash = this.add.rectangle(320, 200, 640, 400, 0x8f0000).setDepth(71).setAlpha(0);
      this.chyron = this.add.text(320, 326, "", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "10px",
        align: "center",
        color: "#f0e0b6",
        stroke: "#1b0504",
        strokeThickness: 5,
        wordWrap: { width: 580 }
      }).setOrigin(0.5).setDepth(90).setAlpha(0);
      this.hint = this.add.text(320, 382, "", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "8px",
        align: "center",
        color: "#d8cfad",
        stroke: "#050505",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(60).setAlpha(0);

      this.actionSelf = this.makeActionText(118, 358, "[1] SELF", () => this.playerShoot("player"));
      this.actionDealer = this.makeActionText(522, 358, "[2] DEALER", () => this.playerShoot("dealer"));
      this.makeChapterOverlay();

      this.bloodDecals = [];
      this.dealerHitUntil = 0;
      this.dealerDeathStart = 0;
      this.dealerItem = null;
      this.dealerItemUntil = 0;
      this.actionsEnabled = false;
      this.busy = true;
      this.gameEnding = false;
      this.shake = 0;

      this.input.on("pointerdown", (pointer) => this.handlePointer(pointer));
      this.input.keyboard.on("keydown-ONE", () => this.playerShoot("player"));
      this.input.keyboard.on("keydown-NUMPAD_ONE", () => this.playerShoot("player"));
      this.input.keyboard.on("keydown-S", () => this.playerShoot("player"));
      this.input.keyboard.on("keydown-TWO", () => this.playerShoot("dealer"));
      this.input.keyboard.on("keydown-NUMPAD_TWO", () => this.playerShoot("dealer"));
      this.input.keyboard.on("keydown-D", () => this.playerShoot("dealer"));

      this.state.resetGame();
      this.state.startNextRound();
      this.time.delayedCall(120, () => this.roundIntro());
    }

    makeActionText(x, y, label, callback) {
      const text = this.add.text(x, y, label, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "10px",
        color: "#e0d2aa",
        stroke: "#120606",
        strokeThickness: 5
      }).setOrigin(0.5).setDepth(80).setInteractive({ useHandCursor: true }).setVisible(false);
      text.on("pointerover", () => text.setColor("#f05d2f"));
      text.on("pointerout", () => text.setColor("#e0d2aa"));
      text.on("pointerdown", callback);
      return text;
    }

    makeChapterOverlay() {
      this.chapterShade = this.add.rectangle(320, 200, 640, 400, 0x060303).setDepth(95).setVisible(false);
      this.chapterText = this.add.text(320, 182, "", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "19px",
        align: "center",
        color: "#d8cfad",
        stroke: "#050505",
        strokeThickness: 7,
        wordWrap: { width: 600 }
      }).setOrigin(0.5).setDepth(96).setVisible(false);
      this.chapterSub = this.add.text(320, 226, "THE GUN REMEMBERS", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "9px",
        color: "#c82b18",
        stroke: "#050505",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(96).setVisible(false);
    }

    delay(ms) {
      return new Promise((resolve) => {
        this.time.delayedCall(ms, resolve);
      });
    }

    async roundIntro() {
      this.busy = true;
      this.actionsEnabled = false;
      this.updateActionPrompts();
      await this.showChapter();
      await this.animateLoading();
      await this.weapon.raise();
      await this.beginTurn("player");
    }

    async showChapter() {
      this.audio.play("chapter", 6.5, 4.5, this.view);
      this.chapterText.setText(this.state.chapterName());
      this.chapterShade.setVisible(true).setAlpha(1);
      this.chapterText.setVisible(true).setAlpha(0).setScale(1.25);
      this.chapterSub.setVisible(true).setAlpha(0);
      if (window.gsap) {
        window.gsap.to(this.chapterText, { alpha: 1, scale: 1, duration: 0.45, ease: "steps(5)" });
        window.gsap.to(this.chapterSub, { alpha: 1, duration: 0.35, delay: 0.25 });
      } else {
        this.tweens.add({ targets: this.chapterText, alpha: 1, scale: 1, duration: 450 });
        this.tweens.add({ targets: this.chapterSub, alpha: 1, duration: 350, delay: 250 });
      }
      await this.delay(1550);
      if (window.gsap) {
        window.gsap.to([this.chapterShade, this.chapterText, this.chapterSub], { alpha: 0, duration: 0.5 });
      } else {
        this.tweens.add({ targets: [this.chapterShade, this.chapterText, this.chapterSub], alpha: 0, duration: 500 });
      }
      await this.delay(540);
      this.chapterShade.setVisible(false);
      this.chapterText.setVisible(false);
      this.chapterSub.setVisible(false);
    }

    async animateLoading() {
      const info = this.state.lastLoadInfo;
      this.state.phase = "loading";
      this.showChyron(`${info.live} LIVE  ${info.blank} BLANK`, 1550);
      const reload = this.weapon.reload(info.total, info.live >= info.blank);
      for (let i = 0; i < info.total; i += 1) {
        this.audio.play("load", 6.5, 7.1, this.view);
        await this.delay(315);
      }
      await reload;
      this.showChyron("SHELLS SEALED", 850);
      await this.delay(650);
    }

    showChyron(text, duration) {
      this.chyron.setText(text).setAlpha(1).setScale(1);
      this.tweens.killTweensOf(this.chyron);
      this.tweens.add({
        targets: this.chyron,
        alpha: 0,
        scale: 1.04,
        delay: duration || 1200,
        duration: 350
      });
    }

    async beginTurn(actor) {
      if (this.gameEnding) return;
      this.state.phase = "turn";
      this.state.turn = actor;
      this.actionsEnabled = false;
      this.busy = true;
      this.updateActionPrompts();

      if (!this.state.shells.length) {
        this.state.loadShells(false);
        await this.animateLoading();
      }

      const entity = this.state.entity(actor);
      if (entity.skip) {
        entity.skip = false;
        this.audio.play("cuffs", actor === "dealer" ? 6.5 : 6.3, actor === "dealer" ? 4.7 : 8.2, this.view);
        this.showChyron(`${actor === "player" ? "YOU" : "DEALER"} LOSE A TURN`, 1150);
        await this.delay(1300);
        await this.beginTurn(this.state.opponent(actor));
        return;
      }

      if (actor === "player") {
        this.actionsEnabled = true;
        this.busy = false;
        this.showChyron("YOUR TURN", 700);
        this.updateActionPrompts();
      } else {
        this.showChyron("DEALER'S TURN", 750);
        await this.delay(700);
        await this.dealerTurn();
      }
    }

    async dealerTurn() {
      this.actionsEnabled = false;
      this.busy = true;
      this.updateActionPrompts();
      let guard = 0;
      while (!this.gameEnding && guard < 5) {
        guard += 1;
        if (!this.state.shells.length) {
          this.state.loadShells(false);
          await this.animateLoading();
        }
        const plan = this.state.dealerPlan();
        if (plan.type === "item") {
          await this.useItem("dealer", plan.index);
          if (this.gameEnding) return;
          await this.delay(220);
        } else {
          await this.shoot("dealer", plan.target);
          return;
        }
      }
      if (!this.gameEnding) {
        const pLive = this.state.liveProbability();
        await this.shoot("dealer", pLive > 0.5 ? "player" : "dealer");
      }
    }

    handlePointer(pointer) {
      this.audio.resume();
      if (!this.actionsEnabled || this.busy) return;
      const hits = this.renderer.interactions;
      for (let i = hits.length - 1; i >= 0; i -= 1) {
        const hit = hits[i];
        const inside = pointer.x >= hit.x && pointer.x <= hit.x + hit.w && pointer.y >= hit.y && pointer.y <= hit.y + hit.h;
        if (!inside) continue;
        if (hit.type === "item" && hit.owner === "player") {
          this.useItem("player", hit.index);
          return;
        }
        if (hit.type === "dealer") {
          this.playerShoot("dealer");
          return;
        }
      }
    }

    playerShoot(target) {
      if (!this.actionsEnabled || this.busy || this.state.turn !== "player") return;
      this.shoot("player", target);
    }

    async useItem(actor, index) {
      const item = this.state.removeItem(actor, index);
      if (!item || this.gameEnding) return;
      const itemName = root.ITEM_DEFS[item].name;
      this.actionsEnabled = false;
      this.busy = true;
      this.updateActionPrompts();
      this.dealerItem = actor === "dealer" ? item : null;
      this.dealerItemUntil = actor === "dealer" ? performance.now() + 1200 : 0;
      this.audio.play(this.soundForItem(item), actor === "dealer" ? 6.5 : 6.3, actor === "dealer" ? 4.8 : 7.4, this.view);
      this.showChyron(`${actor === "player" ? "YOU" : "DEALER"} USE ${itemName}`, 1050);
      await this.showItemPopup(item, [`${actor === "player" ? "YOU" : "DEALER"}`, itemName], 520);

      if (item === "magnifier") {
        const shell = this.state.reveal(actor, 0);
        await this.showItemPopup(item, ["NEXT SHELL", shell ? shell.toUpperCase() : "EMPTY"], 850, shell);
      } else if (item === "beer") {
        const shell = this.state.ejectShell();
        this.audio.play("eject", 6.5, 7.1, this.view);
        await this.showItemPopup(item, ["EJECTED", shell ? shell.toUpperCase() : "EMPTY"], 780, shell);
      } else if (item === "handsaw") {
        this.state.setSawed(actor);
        await this.weapon.saw();
        await this.showItemPopup(item, ["BARREL CUT", "NEXT SHOT x2"], 560);
      } else if (item === "cigarettes") {
        const healed = this.state.heal(actor, 1);
        await this.showItemPopup(item, [healed > 0 ? "+1 HP" : "NO RELIEF"], 720);
      } else if (item === "handcuffs") {
        const target = this.state.opponent(actor);
        this.state.entity(target).skip = true;
        await this.showItemPopup(item, [`${target === "player" ? "YOU" : "DEALER"}`, "SKIP NEXT"], 760);
      } else if (item === "phone") {
        const reveal = this.state.revealRandom(actor);
        const line = reveal ? `SHELL ${reveal.index + 1}` : "NO SIGNAL";
        const kind = reveal ? reveal.shell.toUpperCase() : "";
        await this.showItemPopup(item, [line, kind], 960, reveal ? reveal.shell : null);
      } else if (item === "adrenaline") {
        const stolen = this.state.stealRandom(actor);
        if (stolen) this.state.addItem(actor, stolen);
        await this.showItemPopup(item, stolen ? ["STOLEN", root.ITEM_DEFS[stolen].short] : ["NOTHING", "TO STEAL"], 860);
      } else if (item === "inverter") {
        const shell = this.state.invertCurrent(actor);
        await this.showItemPopup(item, ["CURRENT NOW", shell ? shell.toUpperCase() : "EMPTY"], 870, shell);
      } else if (item === "medicine") {
        if (Math.random() < 0.5) {
          const healed = this.state.heal(actor, 2);
          this.audio.play("heal", actor === "dealer" ? 6.5 : 6.3, actor === "dealer" ? 4.8 : 7.4, this.view);
          await this.showItemPopup(item, [healed > 0 ? "+2 HP" : "NO EFFECT"], 850);
        } else {
          this.state.damage(actor, 1);
          this.audio.play("hurt", actor === "dealer" ? 6.5 : 6.3, actor === "dealer" ? 4.8 : 7.4, this.view);
          if (actor === "dealer") this.dealerHitUntil = performance.now() + 420;
          else this.redFlash.setAlpha(0.42);
          await this.showItemPopup(item, ["BAD DOSE", "-1 HP"], 850);
          if (await this.resolveDeaths()) return;
        }
      }

      if (!this.state.shells.length && !this.gameEnding) {
        this.state.loadShells(false);
        await this.animateLoading();
      }

      if (this.gameEnding) return;
      if (actor === "player") {
        this.actionsEnabled = this.state.turn === "player";
        this.busy = !this.actionsEnabled;
        this.updateActionPrompts();
      }
    }

    soundForItem(item) {
      if (item === "handsaw") return "saw";
      if (item === "handcuffs") return "cuffs";
      if (item === "phone") return "phone";
      if (item === "cigarettes" || item === "medicine") return "heal";
      return "item";
    }

    async showItemPopup(item, lines, duration, shellKind) {
      const ctx = this.popupCtx;
      ctx.clearRect(0, 0, 160, 110);
      ctx.fillStyle = "rgba(5,5,5,0.92)";
      ctx.fillRect(7, 8, 146, 94);
      ctx.fillStyle = "#211b18";
      ctx.fillRect(11, 12, 138, 86);
      ctx.strokeStyle = "#6a5b4a";
      ctx.lineWidth = 2;
      ctx.strokeRect(11, 12, 138, 86);
      for (let i = 0; i < 18; i += 1) {
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.fillRect(U.randInt(12, 147), U.randInt(13, 96), U.randInt(1, 5), 1);
      }
      if (item && this.assets.items[item]) {
        ctx.drawImage(this.assets.items[item], 22, 31, 52, 52);
      }
      if (shellKind) {
        const shell = shellKind === "live" ? this.assets.shellLive : this.assets.shellBlank;
        ctx.drawImage(shell, 42, 33, 25, 42);
      }
      U.drawPixelText(ctx, lines[0] || "", 88, 36, { size: 8, color: "#f0e0b6", align: "center" });
      U.drawPixelText(ctx, lines[1] || "", 88, 56, { size: 8, color: shellKind === "live" ? "#f05d2f" : "#9ca6a5", align: "center" });
      this.popupTexture.refresh();
      this.popupImage.setVisible(true).setAlpha(1).setScale(1.75);
      if (window.gsap) {
        window.gsap.fromTo(this.popupImage, { scaleX: 1.55, scaleY: 1.55 }, { scaleX: 2, scaleY: 2, duration: 0.18, ease: "steps(3)" });
      } else {
        this.tweens.add({ targets: this.popupImage, scaleX: 2, scaleY: 2, duration: 180 });
      }
      await this.delay(duration || 650);
      if (window.gsap) {
        window.gsap.to(this.popupImage, { alpha: 0, duration: 0.18 });
      } else {
        this.tweens.add({ targets: this.popupImage, alpha: 0, duration: 180 });
      }
      await this.delay(190);
      this.popupImage.setVisible(false);
    }

    async shoot(actor, target) {
      if (this.gameEnding) return;
      this.actionsEnabled = false;
      this.busy = true;
      this.updateActionPrompts();
      if (!this.state.shells.length) {
        this.state.loadShells(false);
        await this.animateLoading();
      }
      const shell = this.state.popShell();
      if (!shell) {
        await this.beginTurn(actor);
        return;
      }
      const live = shell === "live";
      const damage = this.state.useDamage(actor);
      const shooter = this.state.entity(actor);
      const wasSawed = shooter.sawed;
      this.state.clearSawed(actor);
      if (wasSawed) this.weapon.consumeSaw();
      const actorLabel = actor === "player" ? "YOU" : "DEALER";
      const targetLabel = target === actor ? "SELF" : (target === "player" ? "YOU" : "DEALER");
      this.showChyron(`${actorLabel} SHOOT ${targetLabel}`, 550);
      await this.delay(240);
      this.audio.play(live ? "blast" : "blank", actor === "dealer" ? 6.5 : 6.4, actor === "dealer" ? 4.6 : 8.1, this.view);
      const fireAnim = this.weapon.fire(live);
      if (live) {
        this.whiteFlash.setAlpha(0.72);
        this.shake = wasSawed ? 18 : 12;
        this.state.damage(target, damage);
        if (target === "dealer") {
          this.dealerHitUntil = performance.now() + 520;
          this.addBloodDecal();
        } else {
          this.redFlash.setAlpha(wasSawed ? 0.72 : 0.48);
        }
        this.showChyron(`LIVE  ${damage} DAMAGE`, 950);
      } else {
        this.showChyron("BLANK", 850);
      }
      await fireAnim;
      this.audio.play("eject", 6.5, 7.3, this.view);
      await this.delay(300);
      if (await this.resolveDeaths()) return;
      const nextActor = (target === actor && !live) ? actor : this.state.opponent(actor);
      await this.beginTurn(nextActor);
    }

    addBloodDecal() {
      this.bloodDecals.push({
        x: 6.5 + (Math.random() - 0.5) * 0.9,
        y: 2.05,
        z: 0.02 + Math.random() * 0.05,
        age: 0
      });
      if (this.bloodDecals.length > 8) this.bloodDecals.shift();
    }

    async resolveDeaths() {
      if (this.state.player.hp <= 0) {
        this.gameEnding = true;
        this.actionsEnabled = false;
        this.busy = true;
        this.updateActionPrompts();
        this.audio.play("hurt", 6.5, 9.0, this.view);
        this.showChyron("YOU DIED", 1000);
        await this.delay(1100);
        this.scene.start("GameOverScene", { won: false, round: this.state.round, audio: this.audio });
        return true;
      }
      if (this.state.dealer.hp <= 0) {
        this.actionsEnabled = false;
        this.busy = true;
        this.updateActionPrompts();
        this.dealerDeathStart = performance.now();
        this.audio.play("hurt", 6.5, 4.2, this.view);
        this.showChyron("DEALER FALLS", 1200);
        await this.delay(1400);
        if (this.state.round >= this.state.maxRounds) {
          this.gameEnding = true;
          this.scene.start("GameOverScene", { won: true, round: this.state.round, audio: this.audio });
          return true;
        }
        this.bloodDecals.length = 0;
        this.dealerDeathStart = 0;
        this.state.startNextRound();
        await this.roundIntro();
        return true;
      }
      return false;
    }

    updateActionPrompts() {
      const visible = this.actionsEnabled && !this.busy && this.state.turn === "player";
      this.actionSelf.setVisible(visible);
      this.actionDealer.setVisible(visible);
      this.hint.setText(visible ? "CLICK YOUR TABLE ITEMS" : "");
      this.hint.setAlpha(visible ? 0.95 : 0);
    }

    drawBoard() {
      const ctx = this.board.ctx;
      const c = this.board.canvas;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#090b09";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#171f18";
      ctx.fillRect(5, 5, c.width - 10, c.height - 10);
      ctx.strokeStyle = "#493b2d";
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, c.width - 4, c.height - 4);
      const load = this.state.lastLoadInfo;
      const left = this.state.remainingCounts();
      U.drawPixelText(ctx, `ROUND ${this.state.round}`, 10, 9, { size: 7, color: "#d8cfad" });
      U.drawPixelText(ctx, `LOAD ${load.live}L ${load.blank}B`, 10, 23, { size: 7, color: "#e0d2aa" });
      U.drawPixelText(ctx, `LEFT ${left.live}L ${left.blank}B`, 10, 37, { size: 7, color: "#f0e0b6" });
      const known = Object.keys(this.state.knowledge.player).sort((a, b) => Number(a) - Number(b)).slice(0, 2);
      if (known.length) {
        const label = known.map((key) => `${Number(key) + 1}:${this.state.knowledge.player[key][0].toUpperCase()}`).join(" ");
        U.drawPixelText(ctx, label, 10, 54, { size: 6, color: "#9ca6a5" });
      } else {
        U.drawPixelText(ctx, "NO OMENS", 10, 54, { size: 6, color: "#6a5b4a" });
      }
    }

    drawHpBoard(target, holder) {
      const ctx = holder.ctx;
      const c = holder.canvas;
      const e = this.state.entity(target);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = "rgba(20,16,13,0.9)";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#322a25";
      ctx.fillRect(3, 3, c.width - 6, c.height - 6);
      U.drawPixelText(ctx, target === "player" ? "YOU" : "DEALER", 8, 7, { size: 7, color: target === "player" ? "#d8cfad" : "#c82b18" });
      U.drawTally(ctx, 9, 20, e.hp, "#e0d2aa");
      for (let i = e.hp; i < e.maxHp; i += 1) {
        const x = 9 + i * 6;
        ctx.fillStyle = "#5f0909";
        ctx.fillRect(x, 25, 4, 4);
        ctx.fillRect(x + 1, 20, 2, 12);
      }
    }

    buildSprites(time) {
      this.drawBoard();
      this.drawHpBoard("player", this.playerHpBoard);
      this.drawHpBoard("dealer", this.dealerHpBoard);
      const sprites = [];
      const torchFrame = Math.floor(time / 115) % this.assets.torch.length;
      sprites.push({ canvas: this.assets.torch[torchFrame], x: 2.15, y: 1.25, size: 0.75, z: -0.08 });
      sprites.push({ canvas: this.assets.torch[(torchFrame + 2) % this.assets.torch.length], x: 9.85, y: 1.25, size: 0.75, z: -0.08 });
      sprites.push({ canvas: this.board.canvas, x: 3.0, y: 3.0, size: 0.72, z: -0.06 });
      sprites.push({ canvas: this.playerHpBoard.canvas, x: 2.75, y: 4.8, size: 0.53, z: -0.03 });
      sprites.push({ canvas: this.dealerHpBoard.canvas, x: 9.25, y: 4.8, size: 0.53, z: -0.03 });

      for (let i = 0; i < this.bloodDecals.length; i += 1) {
        const b = this.bloodDecals[i];
        sprites.push({ canvas: this.assets.blood, x: b.x, y: b.y, size: 0.48, z: b.z });
      }

      const dealerCanvas = this.currentDealerCanvas(time);
      sprites.push({
        canvas: dealerCanvas,
        x: 6.5,
        y: 4.32,
        size: 1.06,
        z: -0.05,
        interactive: this.actionsEnabled ? "dealer" : null
      });

      if (this.dealerItem && performance.now() < this.dealerItemUntil) {
        sprites.push({ canvas: this.assets.items[this.dealerItem], x: 7.18, y: 4.82, size: 0.56, z: -0.05 });
      }

      this.addItemSprites(sprites, "dealer", this.state.dealer.items, 5.6, false);
      this.addItemSprites(sprites, "player", this.state.player.items, 6.85, true);
      return sprites;
    }

    currentDealerCanvas(time) {
      if (this.dealerDeathStart) {
        const index = U.clamp(Math.floor((performance.now() - this.dealerDeathStart) / 190), 0, this.assets.dealerDeathFrames.length - 1);
        return this.assets.dealerDeathFrames[index];
      }
      if (performance.now() < this.dealerHitUntil) {
        return this.assets.dealerHitFrames[Math.floor(time / 90) % this.assets.dealerHitFrames.length];
      }
      return this.assets.dealerFrames[Math.floor(time / 260) % this.assets.dealerFrames.length];
    }

    addItemSprites(sprites, owner, items, baseY, interactive) {
      for (let i = 0; i < items.length; i += 1) {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const x = 4.85 + col * 1.08;
        const y = baseY + row * 0.42;
        sprites.push({
          canvas: this.assets.items[items[i]],
          x,
          y,
          size: 0.42,
          z: -0.12,
          interactive: interactive ? "item" : null,
          owner,
          index: i,
          item: items[i]
        });
      }
    }

    update(time, delta) {
      this.weapon.update(time);
      if (this.state.player.hp <= 2 && !this.gameEnding) {
        this.audio.heartbeat((this.state.player.maxHp - this.state.player.hp + 1) / this.state.player.maxHp);
      }
      const shakeNow = this.shake > 0 ? this.shake : 0;
      if (this.shake > 0) this.shake *= 0.72;
      if (this.shake < 0.1) this.shake = 0;
      const effects = {
        turn: this.state.turn,
        shakeX: shakeNow ? (Math.random() - 0.5) * shakeNow : 0,
        shakeY: shakeNow ? (Math.random() - 0.5) * shakeNow : 0
      };
      this.renderer.render(this.view, this.buildSprites(time), effects);
      if (this.whiteFlash.alpha > 0) this.whiteFlash.setAlpha(Math.max(0, this.whiteFlash.alpha - delta / 280));
      if (this.redFlash.alpha > 0) this.redFlash.setAlpha(Math.max(0, this.redFlash.alpha - delta / 620));
      if (this.actionsEnabled && Math.floor(time / 420) % 2 === 0) {
        this.actionSelf.setAlpha(1);
        this.actionDealer.setAlpha(1);
      } else if (this.actionsEnabled) {
        this.actionSelf.setAlpha(0.72);
        this.actionDealer.setAlpha(0.72);
      }
    }
  }

  root.GameScene = GameScene;
})();
