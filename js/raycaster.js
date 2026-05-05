(function () {
  "use strict";

  const root = window.DoomRoulette = window.DoomRoulette || {};
  const U = root.Utils;

  class BSPNode {
    constructor(segments, depth) {
      this.segment = null;
      this.front = null;
      this.back = null;
      if (!segments.length || depth > 7) {
        this.leaf = segments.slice();
        return;
      }
      this.leaf = null;
      this.segment = segments[0];
      const front = [];
      const back = [];
      const vertical = this.segment.x1 === this.segment.x2;
      for (let i = 1; i < segments.length; i += 1) {
        const s = segments[i];
        const cx = (s.x1 + s.x2) * 0.5;
        const cy = (s.y1 + s.y2) * 0.5;
        const side = vertical ? cx - this.segment.x1 : cy - this.segment.y1;
        (side >= 0 ? front : back).push(s);
      }
      this.front = new BSPNode(front, depth + 1);
      this.back = new BSPNode(back, depth + 1);
    }

    collect(view, out) {
      if (this.leaf) {
        for (let i = 0; i < this.leaf.length; i += 1) out.push(this.leaf[i]);
        return;
      }
      const vertical = this.segment.x1 === this.segment.x2;
      const side = vertical ? view.x - this.segment.x1 : view.y - this.segment.y1;
      const first = side >= 0 ? this.back : this.front;
      const second = side >= 0 ? this.front : this.back;
      if (first) first.collect(view, out);
      out.push(this.segment);
      if (second) second.collect(view, out);
    }
  }

  class Raycaster {
    constructor(scene, assets) {
      this.scene = scene;
      this.assets = assets;
      this.width = 320;
      this.height = 200;
      this.depth = new Float32Array(this.width);
      this.textureKey = `ray-view-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
      this.texture = scene.textures.createCanvas(this.textureKey, this.width, this.height);
      this.canvas = this.texture.getSourceImage();
      this.ctx = this.canvas.getContext("2d", { alpha: false });
      this.ctx.imageSmoothingEnabled = false;
      this.image = scene.add.image(0, 0, this.textureKey).setOrigin(0, 0).setScale(2);
      this.image.setDepth(0);
      this.interactions = [];
      this.time = 0;
      this.bspScratch = [];
      this.map = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
      ];
      this.bsp = new BSPNode(this.buildWallSegments(), 0);
    }

    buildWallSegments() {
      const segments = [];
      const h = this.map.length;
      const w = this.map[0].length;
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          if (!this.map[y][x]) continue;
          if (y > 0 && !this.map[y - 1][x]) segments.push({ x1: x, y1: y, x2: x + 1, y2: y });
          if (y < h - 1 && !this.map[y + 1][x]) segments.push({ x1: x + 1, y1: y + 1, x2: x, y2: y + 1 });
          if (x > 0 && !this.map[y][x - 1]) segments.push({ x1: x, y1: y + 1, x2: x, y2: y });
          if (x < w - 1 && !this.map[y][x + 1]) segments.push({ x1: x + 1, y1: y, x2: x + 1, y2: y + 1 });
        }
      }
      return segments;
    }

    wallAt(x, y) {
      const ix = x | 0;
      const iy = y | 0;
      if (iy < 0 || iy >= this.map.length || ix < 0 || ix >= this.map[0].length) return 1;
      return this.map[iy][ix];
    }

    render(view, sprites, effects) {
      this.time += 1;
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const flicker = 0.86 + Math.sin(this.time * 0.21) * 0.07 + Math.random() * 0.04;
      const turnTint = effects && effects.turn === "dealer" ? "rgba(32,54,93,0.10)" : "rgba(110,28,16,0.10)";
      const shakeX = effects ? effects.shakeX || 0 : 0;
      const shakeY = effects ? effects.shakeY || 0 : 0;

      ctx.save();
      ctx.translate(shakeX, shakeY);
      ctx.fillStyle = "#141414";
      ctx.fillRect(-4, -4, w + 8, h * 0.5 + 4);
      ctx.fillStyle = "#25201c";
      ctx.fillRect(-4, h * 0.5, w + 8, h * 0.5 + 4);
      this.drawFloor(ctx, view, flicker);

      const dirX = Math.cos(view.dir);
      const dirY = Math.sin(view.dir);
      const planeLen = 0.66;
      const planeX = -dirY * planeLen;
      const planeY = dirX * planeLen;
      const wallTex = this.assets.wall;
      const metalTex = this.assets.doorWall;

      this.bspScratch.length = 0;
      this.bsp.collect(view, this.bspScratch);

      for (let x = 0; x < w; x += 2) {
        const cameraX = 2 * x / w - 1;
        const rayDirX = dirX + planeX * cameraX;
        const rayDirY = dirY + planeY * cameraX;
        let mapX = view.x | 0;
        let mapY = view.y | 0;
        const deltaDistX = rayDirX === 0 ? 1e30 : Math.abs(1 / rayDirX);
        const deltaDistY = rayDirY === 0 ? 1e30 : Math.abs(1 / rayDirY);
        let sideDistX;
        let sideDistY;
        let stepX;
        let stepY;
        let side = 0;
        if (rayDirX < 0) {
          stepX = -1;
          sideDistX = (view.x - mapX) * deltaDistX;
        } else {
          stepX = 1;
          sideDistX = (mapX + 1 - view.x) * deltaDistX;
        }
        if (rayDirY < 0) {
          stepY = -1;
          sideDistY = (view.y - mapY) * deltaDistY;
        } else {
          stepY = 1;
          sideDistY = (mapY + 1 - view.y) * deltaDistY;
        }
        let guard = 0;
        while (!this.wallAt(mapX, mapY) && guard < 48) {
          if (sideDistX < sideDistY) {
            sideDistX += deltaDistX;
            mapX += stepX;
            side = 0;
          } else {
            sideDistY += deltaDistY;
            mapY += stepY;
            side = 1;
          }
          guard += 1;
        }
        let perpWallDist;
        if (side === 0) {
          perpWallDist = (mapX - view.x + (1 - stepX) * 0.5) / rayDirX;
        } else {
          perpWallDist = (mapY - view.y + (1 - stepY) * 0.5) / rayDirY;
        }
        if (perpWallDist <= 0.001) perpWallDist = 0.001;
        this.depth[x] = perpWallDist;
        if (x + 1 < w) this.depth[x + 1] = perpWallDist;
        const lineHeight = Math.floor(h / perpWallDist);
        let drawStart = Math.floor(-lineHeight / 2 + h / 2);
        let drawEnd = Math.floor(lineHeight / 2 + h / 2);
        if (drawStart < 0) drawStart = 0;
        if (drawEnd >= h) drawEnd = h - 1;

        let wallX;
        if (side === 0) wallX = view.y + perpWallDist * rayDirY;
        else wallX = view.x + perpWallDist * rayDirX;
        wallX -= Math.floor(wallX);
        let texX = Math.floor(wallX * 64);
        if (side === 0 && rayDirX > 0) texX = 63 - texX;
        if (side === 1 && rayDirY < 0) texX = 63 - texX;
        const tex = (mapY === 0 && mapX > 4 && mapX < 8) ? metalTex : wallTex;
        ctx.drawImage(tex, texX, 0, 1, 64, x, drawStart, 2, Math.max(1, drawEnd - drawStart));
        const fog = U.clamp(perpWallDist / 8.8, 0, 0.78);
        ctx.fillStyle = `rgba(0,0,0,${fog + (side ? 0.08 : 0)})`;
        ctx.fillRect(x, drawStart, 2, drawEnd - drawStart + 1);
        if (flicker > 0.91 && perpWallDist < 6.5) {
          ctx.fillStyle = `rgba(188,89,35,${(1 - fog) * 0.055})`;
          ctx.fillRect(x, drawStart, 2, drawEnd - drawStart + 1);
        }
      }

      this.interactions.length = 0;
      this.drawSprites(ctx, view, sprites || [], dirX, dirY, planeX, planeY);
      ctx.fillStyle = turnTint;
      ctx.fillRect(-4, -4, w + 8, h + 8);
      this.drawVignette(ctx);
      ctx.restore();

      this.texture.refresh();
    }

    drawFloor(ctx, view, flicker) {
      const w = this.width;
      const h = this.height;
      for (let y = h >> 1; y < h; y += 2) {
        const rowDist = h / (2 * y - h + 1);
        const shade = U.clamp(0.58 - rowDist * 0.045, 0.16, 0.52) * flicker;
        const stripe = ((y >> 3) & 1) ? 0.83 : 1;
        const g = Math.floor(42 * shade * stripe);
        ctx.fillStyle = `rgb(${g + 8},${g + 5},${g + 2})`;
        ctx.fillRect(0, y, w, 2);
      }
      ctx.fillStyle = "rgba(70,10,8,0.18)";
      ctx.fillRect(116, 118, 88, 18);
      ctx.fillRect(135, 133, 47, 5);
    }

    drawSprites(ctx, view, sprites, dirX, dirY, planeX, planeY) {
      const sorted = sprites.slice().sort((a, b) => {
        const da = (a.x - view.x) * (a.x - view.x) + (a.y - view.y) * (a.y - view.y);
        const db = (b.x - view.x) * (b.x - view.x) + (b.y - view.y) * (b.y - view.y);
        return db - da;
      });
      const invDet = 1 / (planeX * dirY - dirX * planeY);
      for (let i = 0; i < sorted.length; i += 1) {
        const s = sorted[i];
        const img = s.canvas;
        if (!img) continue;
        const spriteX = s.x - view.x;
        const spriteY = s.y - view.y;
        const transformX = invDet * (dirY * spriteX - dirX * spriteY);
        const transformY = invDet * (-planeY * spriteX + planeX * spriteY);
        if (transformY <= 0.05) continue;
        const spriteScreenX = Math.floor((this.width / 2) * (1 + transformX / transformY));
        const baseHeight = Math.abs(Math.floor(this.height / transformY));
        const spriteHeight = Math.floor(baseHeight * (s.size || 1));
        const aspect = img.width / img.height;
        const spriteWidth = Math.floor(spriteHeight * aspect);
        const yOffset = Math.floor((s.z || 0) * spriteHeight);
        let drawStartY = Math.floor(-spriteHeight / 2 + this.height / 2 + yOffset);
        let drawEndY = Math.floor(spriteHeight / 2 + this.height / 2 + yOffset);
        let drawStartX = Math.floor(-spriteWidth / 2 + spriteScreenX);
        let drawEndX = Math.floor(spriteWidth / 2 + spriteScreenX);
        if (drawStartY < -this.height || drawEndY > this.height * 2) continue;
        const fog = U.clamp(transformY / 8.5, 0, 0.74);
        const leftClip = Math.max(0, drawStartX);
        const rightClip = Math.min(this.width - 1, drawEndX);
        for (let stripe = leftClip; stripe < rightClip; stripe += 2) {
          if (transformY < this.depth[stripe]) {
            const srcX = Math.floor((stripe - drawStartX) / Math.max(1, spriteWidth) * img.width);
            ctx.globalAlpha = s.alpha == null ? 1 : s.alpha;
            ctx.drawImage(img, srcX, 0, 1, img.height, stripe, drawStartY, 2, Math.max(1, drawEndY - drawStartY));
            if (fog > 0.02) {
              ctx.globalAlpha = 1;
              ctx.fillStyle = `rgba(0,0,0,${fog})`;
              ctx.fillRect(stripe, drawStartY, 2, Math.max(1, drawEndY - drawStartY));
            }
          }
        }
        ctx.globalAlpha = 1;
        if (s.interactive && rightClip > leftClip) {
          this.interactions.push({
            type: s.interactive,
            owner: s.owner,
            index: s.index,
            item: s.item,
            x: drawStartX * 2,
            y: drawStartY * 2,
            w: spriteWidth * 2,
            h: (drawEndY - drawStartY) * 2
          });
        }
      }
    }

    drawVignette(ctx) {
      const grad = ctx.createRadialGradient(160, 95, 38, 160, 100, 190);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(0.72, "rgba(0,0,0,0.25)");
      grad.addColorStop(1, "rgba(0,0,0,0.72)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  root.Raycaster = Raycaster;
})();
