import { Player } from './Player.js';
import { MAP_LAYOUT, MAP_WIDTH, MAP_HEIGHT, TEXTURE_MAP } from './Map.js';
import { ASSETS } from '../utils/Assets.js';

/**
 * The core Raycaster engine. Renders walls and sprites in a pseudo-3D perspective.
 * This class is complex. It performs calculations for every vertical stripe of the screen.
 */
export class Raycaster {
    constructor(scene, player, map, sprites) {
        this.scene = scene;
        this.player = player;
        this.map = map;
        this.sprites = sprites;
        this.screenWidth = scene.cameras.main.width;
        this.screenHeight = scene.cameras.main.height;

        // Pre-create graphics objects for performance. One for each texture + floor/ceiling.
        this.graphics = {
            CEILING: scene.add.graphics(),
            FLOOR: scene.add.graphics(),
            WALL: scene.add.graphics(),
            TABLE: scene.add.graphics(),
        };

        // Z-buffer for sprite clipping. Stores the perpendicular wall distance for each screen column.
        this.zBuffer = new Array(this.screenWidth);
        
        // Sprite management
        this.spriteOrder = new Array(this.sprites.length);
        this.spriteDistance = new Array(this.sprites.length);
        
        // Phaser image objects for sprites
        this.spriteImages = {};
    }

    // Called every frame to draw the world.
    render() {
        this.clearBuffers();
        this.drawFloorAndCeiling();
        this.drawWalls();
        this.drawSprites();
    }

    clearBuffers() {
        // Clear all graphics objects to redraw the frame.
        Object.values(this.graphics).forEach(g => g.clear());
    }

    drawFloorAndCeiling() {
        // Simple solid color floor and ceiling.
        this.graphics.CEILING.fillStyle(0x333333); // Dark Grey
        this.graphics.CEILING.fillRect(0, 0, this.screenWidth, this.screenHeight / 2);
        this.graphics.FLOOR.fillStyle(0x666666); // Lighter Grey
        this.graphics.FLOOR.fillRect(0, this.screenHeight / 2, this.screenWidth, this.screenHeight / 2);
    }

    drawWalls() {
        for (let x = 0; x < this.screenWidth; x++) {
            // Calculate ray position and direction
            const cameraX = 2 * x / this.screenWidth - 1; // x-coordinate in camera space
            const rayDirX = this.player.dirX + this.player.planeX * cameraX;
            const rayDirY = this.player.dirY + this.player.planeY * cameraX;

            // Which box of the map we're in
            let mapX = Math.floor(this.player.x);
            let mapY = Math.floor(this.player.y);

            // Length of ray from current position to next x or y-side
            let sideDistX, sideDistY;

            // Length of ray from one x or y-side to next x or y-side
            const deltaDistX = (rayDirX === 0) ? 1e30 : Math.abs(1 / rayDirX);
            const deltaDistY = (rayDirY === 0) ? 1e30 : Math.abs(1 / rayDirY);

            // What direction to step in x or y-direction (either +1 or -1)
            let stepX, stepY;
            let hit = 0; // Was there a wall hit?
            let side; // Was a NS or a EW wall hit?

            // Calculate step and initial sideDist
            if (rayDirX < 0) {
                stepX = -1;
                sideDistX = (this.player.x - mapX) * deltaDistX;
            } else {
                stepX = 1;
                sideDistX = (mapX + 1.0 - this.player.x) * deltaDistX;
            }
            if (rayDirY < 0) {
                stepY = -1;
                sideDistY = (this.player.y - mapY) * deltaDistY;
            } else {
                stepY = 1;
                sideDistY = (mapY + 1.0 - this.player.y) * deltaDistY;
            }

            // Perform DDA (Digital Differential Analysis)
            while (hit === 0) {
                if (sideDistX < sideDistY) {
                    sideDistX += deltaDistX;
                    mapX += stepX;
                    side = 0; // EW wall
                } else {
                    sideDistY += deltaDistY;
                    mapY += stepY;
                    side = 1; // NS wall
                }
                // Check if ray has hit a wall
                if (this.map[mapY][mapX] > 0) hit = 1;
            }

            // Calculate distance to the point of impact
            const perpWallDist = (side === 0) ? (sideDistX - deltaDistX) : (sideDistY - deltaDistY);
            this.zBuffer[x] = perpWallDist; // Store distance for sprite clipping

            // Calculate height of line to draw on screen
            const lineHeight = Math.floor(this.screenHeight / perpWallDist);

            // Calculate lowest and highest pixel to fill in current stripe
            let drawStart = -lineHeight / 2 + this.screenHeight / 2;
            if (drawStart < 0) drawStart = 0;
            let drawEnd = lineHeight / 2 + this.screenHeight / 2;
            if (drawEnd >= this.screenHeight) drawEnd = this.screenHeight - 1;

            // Get texture for the wall
            const wallTextureId = this.map[mapY][mapX];
            const textureKey = ASSETS.textures[TEXTURE_MAP[wallTextureId]].key;

            // Wall shading based on side
            const tint = (side === 1) ? 0xCCCCCC : 0xFFFFFF;

            // This is a simplification. Instead of texture mapping, we draw colored lines.
            // For real textures, you'd calculate the texture coordinate here.
            const wallGraphic = this.graphics[TEXTURE_MAP[wallTextureId]] || this.graphics.WALL;
            
            // This is a fake texture rendering by varying brightness
            const colorVal = 200 - Math.min(perpWallDist * 20, 180);
            const wallColor = Phaser.Display.Color.GetColor(colorVal, colorVal, colorVal);
            const finalColor = Phaser.Display.Color.Interpolate.ColorWithColor(new Phaser.Display.Color.ValueToColor(tint), new Phaser.Display.Color.ValueToColor(wallColor), 100, 50);

            wallGraphic.lineStyle(1, finalColor.color, 1);
            wallGraphic.beginPath();
            wallGraphic.moveTo(x, drawStart);
            wallGraphic.lineTo(x, drawEnd);
            wallGraphic.stroke();
        }
    }

    drawSprites() {
        // Sort sprites from far to near
        for (let i = 0; i < this.sprites.length; i++) {
            this.spriteOrder[i] = i;
            this.spriteDistance[i] = ((this.player.x - this.sprites[i].x) ** 2 + (this.player.y - this.sprites[i].y) ** 2);
        }
        this.spriteOrder.sort((a, b) => this.spriteDistance[b] - this.spriteDistance[a]);

        // After sorting the sprites, do the projection and draw them
        for (let i = 0; i < this.sprites.length; i++) {
            const spriteIndex = this.spriteOrder[i];
            const spriteData = this.sprites[spriteIndex];
            
            // Ensure sprite has an image object
            if (!this.spriteImages[spriteData.key]) {
                 this.spriteImages[spriteData.key] = this.scene.add.image(-1000, -1000, spriteData.textureKey)
                    .setVisible(false)
                    .setOrigin(0.5, 0.5);
            }
            const spriteImage = this.spriteImages[spriteData.key];
            if (!spriteData.visible) {
                 spriteImage.setVisible(false);
                 continue;
            }


            // Translate sprite position to relative to camera
            const spriteX = spriteData.x - this.player.x;
            const spriteY = spriteData.y - this.player.y;

            // Transform sprite with the inverse camera matrix
            const invDet = 1.0 / (this.player.planeX * this.player.dirY - this.player.dirX * this.player.planeY);
            const transformX = invDet * (this.player.dirY * spriteX - this.player.dirX * spriteY);
            const transformY = invDet * (-this.player.planeY * spriteX + this.player.planeX * spriteY); // this is the z-depth inside the screen

            if (transformY <= 0) { // Don't draw if behind camera
                spriteImage.setVisible(false);
                continue;
            }

            const spriteScreenX = Math.floor((this.screenWidth / 2) * (1 + transformX / transformY));

            // Calculate height of the sprite on screen
            const spriteHeight = Math.abs(Math.floor(this.screenHeight / transformY));
            const spriteWidth = Math.abs(Math.floor(this.screenWidth / transformY));

            // Position and scale the Phaser image object
            spriteImage.x = spriteScreenX;
            spriteImage.y = this.screenHeight / 2;
            spriteImage.setDisplaySize(spriteWidth * (spriteData.scale || 1.0), spriteHeight * (spriteData.scale || 1.0));
            spriteImage.setDepth(this.sprites.length - i); // Use depth to sort sprites visually
            spriteImage.setVisible(true);

            // Clipping: Don't draw sprite pixels if a wall is in front.
            // This is imperfect with Phaser objects but gives a decent effect.
            // A more robust solution involves creating a mask.
            const mask = new Phaser.Display.Masks.BitmapMask(this.scene, this.createClippingMask(transformY, spriteScreenX, spriteWidth));
            //spriteImage.setMask(mask);
        }
    }
    
    // This is a helper for an advanced clipping effect we are not fully implementing
    // due to complexity with standard Phaser images. It shows the principle.
    createClippingMask(depth, screenX, width) {
        const graphics = this.scene.add.graphics();
        graphics.fillStyle(0xffffff);
        
        const startX = Math.floor(screenX - width / 2);
        const endX = Math.floor(screenX + width / 2);

        for (let stripe = startX; stripe < endX; stripe++) {
            if (stripe >= 0 && stripe < this.screenWidth && depth < this.zBuffer[stripe]) {
                graphics.fillRect(stripe, 0, 1, this.screenHeight);
            }
        }
        return graphics;
    }

    updateSprites(newSprites) {
        // Hide all old sprites before updating
        Object.values(this.spriteImages).forEach(img => img.destroy());
        this.spriteImages = {};

        this.sprites = newSprites;
        this.spriteOrder = new Array(this.sprites.length);
        this.spriteDistance = new Array(this.sprites.length);
    }
}
