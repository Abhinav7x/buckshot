import { Shotgun } from './Shotgun.js';
import { getRandomItems } from './Items.js';
import { DealerAI } from './DealerAI.js';
import { AudioManager } from '../utils/Audio.js';
import { ASSETS } from '../utils/Assets.js';

const ROUND_CONFIGS = [
    { round: 1, totalShells: 3, itemsPerSide: 2, minHealth: 2, maxHealth: 3 },
    { round: 2, totalShells: 5, itemsPerSide: 4, minHealth: 4, maxHealth: 4 },
    { round: 3, totalShells: 8, itemsPerSide: 4, minHealth: 5, maxHealth: 6 },
];

/**
 * Manages the entire state of the game session.
 */
export class GameState {
    constructor(scene) {
        this.scene = scene;
        this.ui = scene.scene.get('UIScene');
        this.shotgun = new Shotgun();
        this.dealerAi = new DealerAI(this);
        this.round = 0;
        this.initNewGame();
    }

    initNewGame() {
        this.round = 1;
        this.setupRound();
    }

    setupRound() {
        const config = ROUND_CONFIGS[Math.min(this.round - 1, ROUND_CONFIGS.length - 1)];

        this.maxHealth = Phaser.Math.Between(config.minHealth, config.maxHealth);
        this.playerHealth = this.maxHealth;
        this.dealerHealth = this.maxHealth;

        this.playerItems = getRandomItems(this.round, config.itemsPerSide);
        this.dealerItems = getRandomItems(this.round, config.itemsPerSide);

        this.playerCuffed = false;
        this.dealerCuffed = false;

        this.isPlayerTurn = Math.random() < 0.5;

        this.scene.events.emit('roundStart', this);

        this.loadNextShells();
    }

    loadNextShells() {
        this.dealerAi.reset();
        const config = ROUND_CONFIGS[Math.min(this.round - 1, ROUND_CONFIGS.length - 1)];
        const totalShells = config.totalShells;

        // Ensure at least one live and one blank if possible
        const liveCount = Phaser.Math.Between(1, totalShells - 1);
        const blankCount = totalShells - liveCount;

        this.shotgun.loadShells(liveCount, blankCount);

        // Announce shells
        const text = `${liveCount} LIVE, ${blankCount} BLANK`;
        this.ui.updateText('shellCount', text, 320, 100, { font: '32px DoomFont', fill: '#ffffff' }, 3000);
        
        // Show shell sprites on table (visual feedback)
        this.scene.events.emit('showShells', { live: liveCount, blank: blankCount });

        this.time.delayedCall(3000, this.startTurn, [], this);
    }
    
    startTurn() {
        this.scene.events.emit('turnChange', this.isPlayerTurn);
        
        if (this.isPlayerTurn) {
             if (this.playerCuffed) {
                this.playerCuffed = false;
                this.ui.updateText('info', 'You are cuffed! Turn skipped.', 320, 200, { font: '24px DoomFont', fill: '#ff00ff' }, 2000);
                this.endTurn();
                return;
            }
            this.ui.updateText('turn', 'YOUR TURN', 320, 50, { font: '32px DoomFont', fill: '#00ff00' }, 0);
        } else {
             if (this.dealerCuffed) {
                this.dealerCuffed = false;
                this.ui.updateText('info', 'Dealer is cuffed! Turn skipped.', 320, 200, { font: '24px DoomFont', fill: '#ff00ff' }, 2000);
                this.endTurn();
                return;
            }
            this.ui.updateText('turn', "DEALER'S TURN", 320, 50, { font: '32px DoomFont', fill: '#ff0000' }, 0);
            this.dealerAi.takeTurn();
        }
    }

    useItem(itemIndex) {
        const items = this.isPlayerTurn ? this.playerItems : this.dealerItems;
        const item = items[itemIndex];

        if (item) {
            AudioManager.play(ASSETS.audio.ITEM_USE.key);
            const result = item.use(this);
            if (result.used) {
                items.splice(itemIndex, 1);
                this.scene.events.emit('itemsChanged', this);
            }
            if (result.endsTurn) {
                this.endTurn();
            }
        }
    }

    shoot(target) { // target is 'player' or 'dealer'
        const result = this.shotgun.fire();
        if (result === null) {
            this.loadNextShells();
            return;
        }

        const { shell, damage } = result;

        this.scene.events.emit('gunshot', { target, shell, damage });

        if (shell === 1) { // Live round
            AudioManager.play(ASSETS.audio.SHOTGUN_FIRE.key);
            if (target === 'player') {
                this.playerHealth -= damage;
            } else {
                this.dealerHealth -= damage;
                AudioManager.play(ASSETS.audio.DEALER_LAUGH.key);
            }
            this.scene.events.emit('healthChanged', this);
            this.checkGameOver();
            this.endTurn();
        } else { // Blank round
            AudioManager.play(ASSETS.audio.SHELL_BLANK.key);
            // If you shoot yourself with a blank, you get another turn.
            const shooterGetsAnotherTurn = (this.isPlayerTurn && target === 'player') || (!this.isPlayerTurn && target === 'dealer');
            if (!shooterGetsAnotherTurn) {
                this.endTurn();
            } else {
                // If it's a blank and we shot ourselves, start the same turn over
                this.startTurn();
            }
        }
    }

    endTurn() {
        if (this.shotgun.getShellCount().total === 0) {
            this.loadNextShells();
            return;
        }
        this.isPlayerTurn = !this.isPlayerTurn;
        this.startTurn();
    }

    checkGameOver() {
        if (this.playerHealth <= 0) {
            this.scene.scene.start('GameOverScene', { round: this.round });
        } else if (this.dealerHealth <= 0) {
            this.ui.updateText('info', 'The Dealer is dead. You win this round.', 320, 200, { font: '32px DoomFont', fill: '#00ff00' }, 3000);
            this.round++;
            this.time.delayedCall(3000, this.setupRound, [], this);
        }
    }
    
    // Getter for scene context to allow delayed calls
    get time() {
        return this.scene.time;
    }
}
