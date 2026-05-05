// The UI scene runs on top of the GameScene to display non-diegetic UI elements
// or to manage the display of diegetic elements in a centralized way.

export class UIScene extends Phaser.Scene {
    constructor() {
        super({ key: 'UIScene', active: false });
        this.textOverlays = {};
    }

    create() {
        this.gameScene = this.scene.get('GameScene');

        // Listen for events from the GameScene to update the UI
        this.gameScene.events.on('updateText', this.updateText, this);
        this.gameScene.events.on('clearText', this.clearText, this);
        this.gameScene.events.on('clearAllText', this.clearAllText, this);
    }
    
    /**
     * Displays or updates a text overlay on the screen.
     * @param {string} key - A unique key for the text object.
     * @param {string} text - The text content to display.
     * @param {number} x - The x position.
     * @param {number} y - The y position.
     * @param {object} style - Phaser text style object.
     * @param {number} [duration=0] - How long to show the text in ms. 0 means it stays forever.
     */
    updateText(key, text, x, y, style, duration = 0) {
        // If text for this key already exists, update it
        if (this.textOverlays[key]) {
            this.textOverlays[key].setText(text).setStyle(style).setPosition(x, y);
        } else {
            // Otherwise, create a new text object
            this.textOverlays[key] = this.add.text(x, y, text, style).setOrigin(0.5);
        }

        this.textOverlays[key].setVisible(true);

        // If a duration is set, schedule the text to be cleared
        if (duration > 0) {
            this.time.delayedCall(duration, () => {
                this.clearText(key);
            });
        }
    }

    /**
     * Hides a specific text overlay.
     * @param {string} key - The key of the text object to clear.
     */
    clearText(key) {
        if (this.textOverlays[key]) {
            this.textOverlays[key].setVisible(false);
        }
    }

    /**
     * Hides all text overlays.
     */
    clearAllText() {
        for (const key in this.textOverlays) {
            this.clearText(key);
        }
    }
}
