import { ASSETS } from "../utils/Assets.js";
import { AudioManager } from "../utils/Audio.js";

export class MainMenuScene extends Phaser.Scene {
    constructor() {
        super('MainMenuScene');
    }

    create() {
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        // Background - Could be a texture or a procedural one
        this.add.graphics()
            .fillStyle(0x8B0000) // Dark Red
            .fillRect(0, 0, width, height);

        this.add.graphics({ fillStyle: { color: 0x000000, alpha: 0.5 } })
            .fillRect(0, height - 100, width, 100);

        // Game Title
        this.add.text(width / 2, height / 2 - 100, "BUCKSHOT DOOM", {
            fontFamily: ASSETS.fonts.DOOM,
            fontSize: '64px',
            color: '#FF0000',
            stroke: '#000000',
            strokeThickness: 4,
            align: 'center'
        }).setOrigin(0.5);

        // Play Button
        const playButton = this.add.text(width / 2, height / 2 + 50, 'New Game', {
            fontFamily: ASSETS.fonts.DOOM,
            fontSize: '32px',
            color: '#FFFFFF',
            align: 'center'
        }).setOrigin(0.5).setInteractive();

        playButton.on('pointerover', () => {
            playButton.setColor('#FFC700'); // Yellow tint on hover
            AudioManager.play(ASSETS.audio.UI_SELECT.key);
        });

        playButton.on('pointerout', () => {
            playButton.setColor('#FFFFFF');
        });

        playButton.on('pointerdown', () => {
            AudioManager.play(ASSETS.audio.SHOTGUN_RACK.key);
            this.cameras.main.fadeOut(500, 0, 0, 0, (camera, progress) => {
                if (progress === 1) {
                    AudioManager.stopMusic();
                    this.scene.start('GameScene');
                }
            });
        });
        
        // Start background music
        AudioManager.playMusic(ASSETS.audio.GAME_MUSIC.key);
    }
}
