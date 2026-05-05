(function () {
  "use strict";

  const root = window.DoomRoulette = window.DoomRoulette || {};
  const U = root.Utils;

  class AssetFactory {
    constructor() {
      this.palette = [
        "#050505", "#111111", "#211b18", "#322a25", "#4b3d33", "#6a5b4a",
        "#8e7c62", "#b6a482", "#e0d2aa", "#5f0909", "#92140d", "#c82b18",
        "#f05d2f", "#3c4850", "#59666d", "#9ca6a5", "#1a2c20", "#355533",
        "#6d7e3b", "#b9913d", "#d6ba63", "#e4dfca", "#22243e", "#37466d"
      ];
      this.wall = this.makeStoneWall();
      this.doorWall = this.makeMetalWall();
      this.torch = this.makeTorchFrames();
      this.dealerFrames = this.makeDealerFrames();
      this.dealerHitFrames = this.makeDealerHitFrames();
      this.dealerDeathFrames = this.makeDealerDeathFrames();
      this.shotgunFrames = this.makeShotgunFrames();
      this.shellLive = this.makeShell(true);
      this.shellBlank = this.makeShell(false);
      this.items = this.makeItems();
      this.faceFrames = this.makeFaceFrames();
      this.blood = this.makeBloodDecal();
    }

    makeStoneWall() {
      const { canvas, ctx } = U.makeCanvas(64, 64);
      ctx.fillStyle = "#2e2925";
      ctx.fillRect(0, 0, 64, 64);
      const rows = [0, 13, 27, 42, 64];
      for (let r = 0; r < rows.length - 1; r += 1) {
        const y = rows[r];
        const h = rows[r + 1] - rows[r];
        const offset = r % 2 ? 12 : 0;
        for (let x = -offset; x < 64; x += 24) {
          const shade = U.pick(["#3b342d", "#453a31", "#2a2623", "#524538"]);
          ctx.fillStyle = shade;
          ctx.fillRect(x + 1, y + 1, 22, h - 2);
          ctx.fillStyle = "rgba(255,255,255,0.04)";
          ctx.fillRect(x + 2, y + 2, 20, 2);
          ctx.fillStyle = "rgba(0,0,0,0.25)";
          ctx.fillRect(x + 2, y + h - 3, 20, 2);
          for (let n = 0; n < 12; n += 1) {
            ctx.fillStyle = U.pick(["#1c1816", "#665849", "#251f1c"]);
            ctx.fillRect(x + U.randInt(2, 20), y + U.randInt(2, Math.max(2, h - 3)), 1, 1);
          }
        }
        ctx.fillStyle = "#171412";
        ctx.fillRect(0, rows[r + 1] - 1, 64, 2);
      }
      ctx.fillStyle = "rgba(95,9,9,0.45)";
      ctx.fillRect(42, 22, 5, 12);
      ctx.fillRect(43, 34, 3, 9);
      ctx.fillRect(45, 43, 2, 8);
      return canvas;
    }

    makeMetalWall() {
      const { canvas, ctx } = U.makeCanvas(64, 64);
      ctx.fillStyle = "#1b1d1f";
      ctx.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 64; y += 8) {
        ctx.fillStyle = y % 16 ? "#2d3234" : "#25292c";
        ctx.fillRect(0, y, 64, 7);
        ctx.fillStyle = "#0f1011";
        ctx.fillRect(0, y + 7, 64, 1);
      }
      for (let x = 7; x < 64; x += 16) {
        for (let y = 4; y < 64; y += 16) {
          ctx.fillStyle = "#101010";
          ctx.fillRect(x, y, 3, 3);
          ctx.fillStyle = "#7e817d";
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = "rgba(146,20,13,0.5)";
      ctx.fillRect(24, 0, 4, 64);
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(29, 0, 2, 64);
      return canvas;
    }

    makeTorchFrames() {
      const frames = [];
      for (let i = 0; i < 4; i += 1) {
        const { canvas, ctx } = U.makeCanvas(32, 64);
        ctx.fillStyle = "rgba(0,0,0,0)";
        ctx.clearRect(0, 0, 32, 64);
        ctx.fillStyle = "#362413";
        ctx.fillRect(14, 30, 4, 26);
        ctx.fillStyle = "#7f4a20";
        ctx.fillRect(12, 27, 8, 8);
        ctx.fillStyle = U.pick(["#f2c14e", "#ffdd72"]);
        ctx.fillRect(13, 13 - i, 6, 14 + i);
        ctx.fillStyle = "#f05d2f";
        ctx.fillRect(10 + (i % 2), 19, 12, 11);
        ctx.fillStyle = "#92140d";
        ctx.fillRect(15, 23, 4, 9);
        ctx.fillStyle = "rgba(240,93,47,0.18)";
        ctx.fillRect(2, 9, 28, 26);
        frames.push(canvas);
      }
      return frames;
    }

    makeDealerFrames() {
      const frames = [];
      for (let f = 0; f < 5; f += 1) {
        const { canvas, ctx } = U.makeCanvas(80, 112);
        const bob = f === 1 || f === 4 ? 1 : 0;
        ctx.clearRect(0, 0, 80, 112);
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(18, 100, 44, 6);
        ctx.fillStyle = "#111111";
        ctx.fillRect(23, 38 + bob, 34, 60);
        ctx.fillStyle = "#1d1d1d";
        ctx.fillRect(18, 45 + bob, 44, 43);
        ctx.fillStyle = "#322a25";
        ctx.fillRect(26, 20 + bob, 28, 28);
        ctx.fillStyle = "#0c0c0c";
        ctx.fillRect(22, 25 + bob, 36, 18);
        ctx.fillStyle = "#d6ba63";
        ctx.fillRect(31, 31 + bob, 5, 3);
        ctx.fillRect(45, 31 + bob, 5, 3);
        ctx.fillStyle = "#92140d";
        ctx.fillRect(34, 40 + bob, 12, 2);
        ctx.fillStyle = "#171412";
        ctx.fillRect(20, 55 + bob, 12, 28);
        ctx.fillRect(48, 55 + bob, 12, 28);
        const handY = 79 + (f === 2 ? 3 : 0);
        ctx.fillStyle = "#8e7c62";
        ctx.fillRect(16, handY, 13, 7);
        ctx.fillRect(51, 78 + (f === 3 ? -2 : 0), 13, 7);
        ctx.fillStyle = "#050505";
        ctx.fillRect(28, 92 + bob, 24, 7);
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fillRect(26, 22 + bob, 26, 2);
        frames.push(canvas);
      }
      return frames;
    }

    makeDealerHitFrames() {
      return this.dealerFrames.map((source) => {
        const { canvas, ctx } = U.makeCanvas(source.width, source.height);
        ctx.drawImage(source, 0, 0);
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = "rgba(255,0,0,0.5)";
        ctx.fillRect(0, 0, source.width, source.height);
        ctx.globalCompositeOperation = "source-over";
        return canvas;
      });
    }

    makeDealerDeathFrames() {
      const frames = [];
      for (let f = 0; f < 6; f += 1) {
        const { canvas, ctx } = U.makeCanvas(96, 112);
        ctx.clearRect(0, 0, 96, 112);
        const slump = f * 7;
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(18, 100, 60, 6);
        ctx.save();
        ctx.translate(48, 62 + slump);
        ctx.rotate((f - 1) * 0.11);
        ctx.fillStyle = "#151515";
        ctx.fillRect(-28, -22, 56, 48 - f * 3);
        ctx.fillStyle = "#241d1b";
        ctx.fillRect(-18, -42, 36, 24);
        ctx.fillStyle = "#d6ba63";
        if (f < 4) {
          ctx.fillRect(-8, -33, 4, 2);
          ctx.fillRect(7, -33, 4, 2);
        }
        ctx.fillStyle = "#92140d";
        ctx.fillRect(-5, -21, 28, 5 + f);
        ctx.restore();
        ctx.fillStyle = "rgba(146,20,13,0.75)";
        ctx.fillRect(35, 91, 8 + f * 4, 4);
        ctx.fillRect(42, 96, 18 + f * 3, 3);
        frames.push(canvas);
      }
      return frames;
    }

    makeShotgunFrames() {
      const frames = {};
      frames.long = this.drawShotgun(false, 0);
      frames.short = this.drawShotgun(true, 0);
      frames.recoil = this.drawShotgun(false, -8);
      frames.shortRecoil = this.drawShotgun(true, -8);
      return frames;
    }

    drawShotgun(short, kick) {
      const { canvas, ctx } = U.makeCanvas(180, 72);
      ctx.clearRect(0, 0, 180, 72);
      const barrelEnd = short ? 105 : 154;
      const y = 27 + kick;
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.fillRect(24, y + 26, 120, 8);
      ctx.fillStyle = "#171412";
      ctx.fillRect(47, y + 11, barrelEnd - 45, 7);
      ctx.fillRect(51, y + 21, barrelEnd - 53, 5);
      ctx.fillStyle = "#59666d";
      ctx.fillRect(49, y + 9, barrelEnd - 49, 3);
      ctx.fillStyle = "#0a0a0a";
      ctx.fillRect(barrelEnd - 2, y + 10, 5, 11);
      ctx.fillStyle = "#5c3824";
      ctx.fillRect(18, y + 18, 46, 14);
      ctx.fillStyle = "#8e5b34";
      ctx.fillRect(21, y + 19, 39, 5);
      ctx.fillStyle = "#382115";
      ctx.fillRect(34, y + 32, 23, 22);
      ctx.fillStyle = "#21140d";
      ctx.fillRect(39, y + 45, 17, 8);
      ctx.fillStyle = "#6a5b4a";
      ctx.fillRect(60, y + 16, 22, 18);
      ctx.fillStyle = "#111";
      ctx.fillRect(65, y + 34, 12, 10);
      ctx.fillStyle = "#c82b18";
      ctx.fillRect(7, y + 30, 7, 8);
      ctx.fillStyle = "#8e7c62";
      ctx.fillRect(3, y + 32, 9, 16);
      if (short) {
        ctx.fillStyle = "#f05d2f";
        ctx.fillRect(barrelEnd - 1, y + 7, 3, 17);
      }
      return canvas;
    }

    makeShell(live) {
      const { canvas, ctx } = U.makeCanvas(24, 40);
      ctx.clearRect(0, 0, 24, 40);
      ctx.fillStyle = "#d6ba63";
      ctx.fillRect(7, 4, 10, 5);
      ctx.fillRect(7, 31, 10, 5);
      ctx.fillStyle = live ? "#c82b18" : "#59666d";
      ctx.fillRect(6, 8, 12, 24);
      ctx.fillStyle = live ? "#f05d2f" : "#9ca6a5";
      ctx.fillRect(8, 9, 3, 21);
      ctx.fillStyle = "#171412";
      ctx.fillRect(6, 32, 12, 2);
      return canvas;
    }

    makeItems() {
      const makers = {
        magnifier: (ctx) => {
          ctx.strokeStyle = "#d8dfdc";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(13, 13, 7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "#8e7c62";
          ctx.beginPath();
          ctx.moveTo(19, 19);
          ctx.lineTo(28, 28);
          ctx.stroke();
          ctx.fillStyle = "rgba(156,166,165,0.35)";
          ctx.fillRect(9, 9, 8, 8);
        },
        beer: (ctx) => {
          ctx.fillStyle = "#3a2413";
          ctx.fillRect(10, 7, 12, 22);
          ctx.fillStyle = "#b9913d";
          ctx.fillRect(12, 9, 8, 15);
          ctx.fillStyle = "#e4dfca";
          ctx.fillRect(12, 4, 8, 4);
          ctx.fillStyle = "#92140d";
          ctx.fillRect(13, 14, 6, 7);
        },
        handsaw: (ctx) => {
          ctx.fillStyle = "#5c3824";
          ctx.fillRect(5, 21, 10, 7);
          ctx.fillStyle = "#9ca6a5";
          ctx.beginPath();
          ctx.moveTo(10, 19);
          ctx.lineTo(30, 7);
          ctx.lineTo(27, 14);
          ctx.lineTo(13, 24);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#050505";
          for (let i = 0; i < 6; i += 1) ctx.fillRect(15 + i * 2, 17 - i, 1, 3);
        },
        cigarettes: (ctx) => {
          ctx.fillStyle = "#e4dfca";
          ctx.fillRect(8, 17, 18, 4);
          ctx.fillStyle = "#f05d2f";
          ctx.fillRect(24, 17, 3, 4);
          ctx.fillStyle = "#8e7c62";
          ctx.fillRect(5, 22, 12, 5);
          ctx.fillStyle = "rgba(180,180,180,0.65)";
          ctx.fillRect(24, 10, 2, 5);
          ctx.fillRect(26, 7, 2, 4);
        },
        handcuffs: (ctx) => {
          ctx.strokeStyle = "#9ca6a5";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(11, 16, 6, 0, Math.PI * 2);
          ctx.arc(22, 16, 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "#59666d";
          ctx.fillRect(15, 14, 3, 4);
        },
        phone: (ctx) => {
          ctx.fillStyle = "#101010";
          ctx.fillRect(9, 4, 15, 25);
          ctx.fillStyle = "#23304b";
          ctx.fillRect(11, 7, 11, 18);
          ctx.fillStyle = "#d6ba63";
          ctx.fillRect(13, 10, 7, 2);
          ctx.fillRect(13, 15, 5, 2);
          ctx.fillRect(13, 20, 6, 2);
        },
        adrenaline: (ctx) => {
          ctx.fillStyle = "#d8dfdc";
          ctx.fillRect(6, 15, 20, 5);
          ctx.fillStyle = "#c82b18";
          ctx.fillRect(10, 16, 8, 3);
          ctx.fillStyle = "#59666d";
          ctx.fillRect(3, 14, 4, 7);
          ctx.fillRect(26, 13, 3, 9);
        },
        inverter: (ctx) => {
          ctx.fillStyle = "#22243e";
          ctx.fillRect(9, 8, 14, 16);
          ctx.fillStyle = "#d6ba63";
          ctx.fillRect(14, 4, 4, 8);
          ctx.fillStyle = "#f05d2f";
          ctx.fillRect(12, 13, 8, 3);
          ctx.fillStyle = "#9ca6a5";
          ctx.fillRect(15, 16, 2, 7);
        },
        medicine: (ctx) => {
          ctx.fillStyle = "#1f2e21";
          ctx.fillRect(8, 7, 16, 21);
          ctx.fillStyle = "#6d7e3b";
          ctx.fillRect(10, 10, 12, 14);
          ctx.fillStyle = "#e4dfca";
          ctx.fillRect(14, 12, 4, 10);
          ctx.fillRect(11, 15, 10, 4);
          ctx.fillStyle = "#92140d";
          ctx.fillRect(10, 25, 12, 2);
        }
      };
      const out = {};
      Object.keys(makers).forEach((key) => {
        const { canvas, ctx } = U.makeCanvas(32, 32);
        ctx.clearRect(0, 0, 32, 32);
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(3, 27, 26, 3);
        makers[key](ctx);
        out[key] = canvas;
      });
      return out;
    }

    makeFaceFrames() {
      const frames = [];
      for (let f = 0; f < 4; f += 1) {
        const { canvas, ctx } = U.makeCanvas(72, 64);
        ctx.fillStyle = "#211b18";
        ctx.fillRect(10, 12, 52, 43);
        ctx.fillStyle = "#8e7c62";
        ctx.fillRect(16, 17, 40, 31);
        ctx.fillStyle = "#111";
        ctx.fillRect(24, 28, 7, 4 + f);
        ctx.fillRect(42, 28, 7, 4 + f);
        ctx.fillStyle = "#92140d";
        ctx.fillRect(28, 42, 17, 3 + f);
        if (f > 1) {
          ctx.fillRect(19, 35, 7, 8);
          ctx.fillRect(47, 20, 5, 12);
        }
        ctx.fillStyle = "#050505";
        ctx.fillRect(0, 55, 72, 9);
        frames.push(canvas);
      }
      return frames;
    }

    makeBloodDecal() {
      const { canvas, ctx } = U.makeCanvas(64, 48);
      ctx.clearRect(0, 0, 64, 48);
      ctx.fillStyle = "rgba(146,20,13,0.78)";
      for (let i = 0; i < 20; i += 1) {
        const r = U.randInt(1, 5);
        ctx.fillRect(29 + U.randInt(-23, 22), 20 + U.randInt(-15, 12), r, r);
      }
      ctx.fillRect(28, 18, 13, 11);
      ctx.fillRect(34, 28, 4, 14);
      ctx.fillRect(24, 26, 3, 9);
      return canvas;
    }
  }

  root.AssetFactory = AssetFactory;
})();
