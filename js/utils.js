(function () {
  "use strict";

  const root = window.DoomRoulette = window.DoomRoulette || {};

  const Utils = {
    TAU: Math.PI * 2,
    clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    },
    lerp(a, b, t) {
      return a + (b - a) * t;
    },
    randInt(min, max) {
      return Math.floor(Math.random() * (max - min + 1)) + min;
    },
    chance(probability) {
      return Math.random() < probability;
    },
    pick(list) {
      return list[Math.floor(Math.random() * list.length)];
    },
    shuffle(list) {
      for (let i = list.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = list[i];
        list[i] = list[j];
        list[j] = tmp;
      }
      return list;
    },
    angleWrap(angle) {
      while (angle < -Math.PI) angle += Math.PI * 2;
      while (angle > Math.PI) angle -= Math.PI * 2;
      return angle;
    },
    shadeColor(hex, factor) {
      const c = hex.replace("#", "");
      const r = parseInt(c.slice(0, 2), 16);
      const g = parseInt(c.slice(2, 4), 16);
      const b = parseInt(c.slice(4, 6), 16);
      const nr = Utils.clamp(Math.floor(r * factor), 0, 255).toString(16).padStart(2, "0");
      const ng = Utils.clamp(Math.floor(g * factor), 0, 255).toString(16).padStart(2, "0");
      const nb = Utils.clamp(Math.floor(b * factor), 0, 255).toString(16).padStart(2, "0");
      return `#${nr}${ng}${nb}`;
    },
    makeCanvas(width, height) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d", { alpha: true });
      ctx.imageSmoothingEnabled = false;
      return { canvas, ctx };
    },
    drawPixelText(ctx, text, x, y, options) {
      const opts = Object.assign({
        size: 8,
        color: "#e8dfb7",
        align: "left",
        baseline: "top",
        shadow: "#220000"
      }, options || {});
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.font = `${opts.size}px "Press Start 2P", monospace`;
      ctx.textAlign = opts.align;
      ctx.textBaseline = opts.baseline;
      if (opts.shadow) {
        ctx.fillStyle = opts.shadow;
        ctx.fillText(text, x + 1, y + 1);
      }
      ctx.fillStyle = opts.color;
      ctx.fillText(text, x, y);
      ctx.restore();
    },
    scratchedLine(ctx, x1, y1, x2, y2, color, width) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width || 1;
      ctx.beginPath();
      const steps = 4;
      ctx.moveTo(x1, y1);
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        const nx = Utils.lerp(x1, x2, t) + (Math.random() - 0.5) * 1.5;
        const ny = Utils.lerp(y1, y2, t) + (Math.random() - 0.5) * 1.5;
        ctx.lineTo(nx, ny);
      }
      ctx.stroke();
      ctx.restore();
    },
    drawTally(ctx, x, y, count, color) {
      ctx.save();
      ctx.strokeStyle = color || "#d8cfad";
      ctx.lineWidth = 2;
      for (let i = 0; i < count; i += 1) {
        const group = Math.floor(i / 5);
        const local = i % 5;
        const gx = x + group * 28;
        if (local < 4) {
          Utils.scratchedLine(ctx, gx + local * 5, y, gx + local * 5 - 2, y + 20, ctx.strokeStyle, 2);
        } else {
          Utils.scratchedLine(ctx, gx - 3, y + 18, gx + 18, y + 2, ctx.strokeStyle, 2);
        }
      }
      ctx.restore();
    },
    pulse(scene, target, props) {
      if (window.gsap) {
        return window.gsap.to(target, props);
      }
      return scene.tweens.add(Object.assign({ targets: target }, props));
    }
  };

  root.Utils = Utils;
})();
