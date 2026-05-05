import { ASSETS } from "../utils/Assets.js";
import { AudioManager } from "../utils/Audio.js";
import { AnimationManager } from "../utils/Animations.js";

// This scene is responsible for loading all assets and creating programmatic fallbacks.
export class PreloaderScene extends Phaser.Scene {
    constructor() {
        super('PreloaderScene');
    }

    preload() {
        this.createLoadingBar();

        // Load Textures
        Object.values(ASSETS.textures).forEach(tex => this.load.image(tex.key, tex.path));

        // Load Spritesheets
        Object.values(ASSETS.sprites).forEach(sprite => {
            if (sprite.frames) {
                this.load.spritesheet(sprite.key, sprite.path, { frameWidth: 64, frameHeight: 64 }); // Assuming 64x64 sprites
            } else {
                this.load.image(sprite.key, sprite.path);
            }
        });

        // Load Audio
        Object.values(ASSETS.audio).forEach(aud => this.load.audio(aud.key, aud.path));

        // Handle file load errors to create fallbacks
        this.load.on('fileerror', this.handleLoadError, this);
    }

    create() {
        // All assets are loaded or have fallbacks, now create global anims
        AnimationManager.create(this);
        
        // Initialize the audio manager with all loaded/fallback sounds
        AudioManager.init(this);
        Object.values(ASSETS.audio).forEach(aud => AudioManager.add(this, aud.key, aud));

        // Move to the main menu
        this.scene.start('MainMenuScene');
    }

    createLoadingBar() {
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        const progressBar = this.add.graphics();
        const progressBox = this.add.graphics();
        progressBox.fillStyle(0x222222, 0.8);
        progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

        const loadingText = this.make.text({
            x: width / 2,
            y: height / 2 - 50,
            text: 'Loading...',
            style: {
                font: '20px ' + ASSETS.fonts.DOOM,
                fill: '#ffffff'
            }
        }).setOrigin(0.5, 0.5);

        const percentText = this.make.text({
            x: width / 2,
            y: height / 2,
            text: '0%',
            style: {
                font: '18px ' + ASSETS.fonts.DOOM,
                fill: '#ffffff'
            }
        }).setOrigin(0.5, 0.5);

        this.load.on('progress', (value) => {
            percentText.setText(parseInt(value * 100) + '%');
            progressBar.clear();
            progressBar.fillStyle(0xff0000, 1);
            progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
        });

        this.load.on('complete', () => {
            progressBar.destroy();
            progressBox.destroy();
            loadingText.destroy();
            percentText.destroy();
        });
    }

    handleLoadError(file) {
        console.warn(`Failed to load asset: ${file.key}. Creating procedural fallback.`);

        const key = file.key;
        const type = file.type;

        if (type === 'image' || type === 'spritesheet') {
            const texture = this.textures.get(key);
            // If texture is already processed (e.g., by a different error for the same key), skip
            if (texture && texture.key !== '__MISSING' && texture.key !== key) return;

            const canvas = this.textures.createCanvas(`${key}_fallback`, 64, 64);
            const context = canvas.getContext('2d');
            const color1 = this.getRandomColor();
            const color2 = this.getRandomColor();
            
            // Create a procedural pattern (e.g., checkerboard)
            for (let y = 0; y < 8; y++) {
                for (let x = 0; x < 8; x++) {
                    context.fillStyle = ((x + y) % 2 === 0) ? color1 : color2;
                    context.fillRect(x * 8, y * 8, 8, 8);
                }
            }
            
            // Add a letter to identify the asset
            context.fillStyle = '#FFF';
            context.font = '32px ' + ASSETS.fonts.DOOM;
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillText(key.substring(0, 1).toUpperCase(), 32, 32);

            canvas.refresh();
            
            // If a texture with this key already exists (e.g. the __MISSING texture), remove it.
            if (this.textures.exists(key)) {
                this.textures.remove(key);
            }
            
            // Add the new canvas texture with the original key
            this.textures.addCanvas(key, canvas.getSourceImage());

            // Flag that this asset is a fallback so other systems can handle it.
            if (type === 'spritesheet') {
                this.registry.set('fallback_' + key, true);
            }
        }
        // Audio fallbacks are handled by the AudioManager after all load attempts are finished.
    }

    getRandomColor() {
        const letters = '0123456789ABCDEF';
        let color = '#';
        for (let i = 0; i < 6; i++) {
            color += letters[Math.floor(Math.random() * 16)];
        }
        return color;
    }
}
