(function () {
  "use strict";

  const root = window.DoomRoulette = window.DoomRoulette || {};
  const U = root.Utils;

  class WeaponView {
    constructor(scene, assets) {
      this.scene = scene;
      this.assets = assets;
      this.width = 320;
      this.height = 120;
      this.textureKey = `weapon-view-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
      this.texture = scene.textures.createCanvas(this.textureKey, this.width, this.height);
      this.canvas = this.texture.getSourceImage();
      this.ctx = this.canvas.getContext("2d", { alpha: true });
      this.ctx.imageSmoothingEnabled = false;
      this.image = scene.add.image(320, 400, this.textureKey).setOrigin(0.5, 1).setScale(2);
      this.image.setDepth(20);
      this.mode = "raise";
      this.modeStart = performance.now();
      this.duration = 700;
      this.sawed = false;
      this.flash = 0;
      this.shellCount = 0;
      this.reloadLive = false;
    }

    start(mode, duration, data) {
      this.mode = mode;
      this.modeStart = performance.now();
      this.duration = duration || 500;
      this.data = data || {};
      return new Promise((resolve) => {
        this.scene.time.delayedCall(this.duration, resolve);
      });
    }

    raise() {
      return this.start("raise", 620);
    }

    fire(live) {
      this.flash = live ? 1 : 0.18;
      return this.start(live ? "fireLive" : "fireBlank", live ? 620 : 430, { live });
    }

    reload(count, live) {
      this.shellCount = count;
      this.reloadLive = !!live;
      return this.start("reload", Math.max(800, count * 330), { count });
    }

    saw() {
      return this.start("saw", 760).then(() => {
        this.sawed = true;
      });
    }

    consumeSaw() {
      this.sawed = false;
    }

    update(time) {
      const ctx = this.ctx;
      const elapsed = performance.now() - this.modeStart;
      const t = U.clamp(elapsed / this.duration, 0, 1);
      ctx.clearRect(0, 0, this.width, this.height);

      let x = 76;
      let y = 46 + Math.sin(time * 0.006) * 1.5;
      let angle = 0;
      let frame = this.sawed ? this.assets.shotgunFrames.short : this.assets.shotgunFrames.long;

      if (this.mode === "raise") {
        y = U.lerp(142, 48, 1 - Math.pow(1 - t, 3));
      } else if (this.mode === "fireLive" || this.mode === "fireBlank") {
        const kick = Math.sin(Math.PI * U.clamp(t * 2, 0, 1));
        x -= kick * (this.mode === "fireLive" ? 18 : 7);
        y -= kick * (this.mode === "fireLive" ? 12 : 4);
        angle = -kick * 0.05;
        frame = this.sawed ? this.assets.shotgunFrames.shortRecoil : this.assets.shotgunFrames.recoil;
        if (this.mode === "fireLive" && t < 0.18) this.drawMuzzle(ctx, 217 - (this.sawed ? 50 : 0), 43);
        if (t > 0.22 && t < 0.65) this.drawSmoke(ctx, 214 - (this.sawed ? 50 : 0), 38, t);
        if (t > 0.32 && t < 0.62) this.drawEject(ctx, 138 + t * 34, 40 - t * 22, t);
      } else if (this.mode === "reload") {
        y = 57;
        const count = this.data.count || 1;
        const shellIndex = Math.min(count - 1, Math.floor(t * count));
        const local = (t * count) % 1;
        this.drawReloadShell(ctx, 132, 98 - local * 42, shellIndex);
      } else if (this.mode === "saw") {
        y = 50;
        const sawX = U.lerp(205, 125, t);
        this.drawSaw(ctx, sawX, 32 + Math.sin(t * Math.PI * 12) * 3);
        if (t > 0.76) frame = this.assets.shotgunFrames.short;
      }

      ctx.save();
      ctx.translate(x + 90, y + 36);
      ctx.rotate(angle);
      ctx.drawImage(frame, -90, -36);
      ctx.restore();

      if (this.flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.25})`;
        ctx.fillRect(0, 0, this.width, this.height);
        this.flash *= 0.82;
      }
      this.texture.refresh();
    }

    drawMuzzle(ctx, x, y) {
      ctx.fillStyle = "#fff3b0";
      ctx.fillRect(x, y, 18, 8);
      ctx.fillStyle = "#f05d2f";
      ctx.fillRect(x + 7, y - 6, 26, 20);
      ctx.fillStyle = "#c82b18";
      ctx.fillRect(x + 14, y - 10, 12, 28);
    }

    drawSmoke(ctx, x, y, t) {
      ctx.fillStyle = `rgba(156,166,165,${0.4 * (1 - t)})`;
      ctx.fillRect(x + Math.floor(t * 22), y - 7, 10, 6);
      ctx.fillRect(x + Math.floor(t * 16), y - 13, 7, 5);
      ctx.fillRect(x + Math.floor(t * 29), y - 2, 6, 4);
    }

    drawEject(ctx, x, y, t) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 8);
      ctx.drawImage(this.assets.shellBlank, -6, -10, 12, 20);
      ctx.restore();
    }

    drawReloadShell(ctx, x, y, index) {
      const shell = (index % 2 === 0 || this.reloadLive) ? this.assets.shellLive : this.assets.shellBlank;
      ctx.drawImage(shell, x, y, 18, 30);
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(x - 3, y + 27, 24, 4);
    }

    drawSaw(ctx, x, y) {
      ctx.fillStyle = "#8e5b34";
      ctx.fillRect(x - 9, y + 19, 16, 7);
      ctx.fillStyle = "#d8dfdc";
      ctx.beginPath();
      ctx.moveTo(x, y + 18);
      ctx.lineTo(x + 45, y);
      ctx.lineTo(x + 38, y + 13);
      ctx.lineTo(x + 4, y + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#050505";
      for (let i = 0; i < 10; i += 1) ctx.fillRect(x + 8 + i * 3, y + 18 - i, 2, 4);
    }
  }

  root.WeaponView = WeaponView;
})();
