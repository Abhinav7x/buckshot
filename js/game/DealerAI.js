import { ITEMS } from "./Items.js";

/**
 * The Dealer's AI logic.
 * Decides whether to shoot the player or self, and when to use items.
 */
export class DealerAI {
    constructor(gameState) {
        this.gameState = gameState;
        this.knowsNextShell = false; // Does the AI know the current shell type?
    }

    reset() {
        this.knowsNextShell = false;
    }

    /**
     * Main decision-making function for the AI's turn.
     */
    takeTurn() {
        const gs = this.gameState;
        const decisionDelay = 1000 + Math.random() * 1500; // Simulate thinking

        gs.ui.updateText('info', 'The Dealer is thinking...', 320, 50, { font: '24px DoomFont', fill: '#ffffff' }, decisionDelay);

        setTimeout(() => {
            // Step 1: Item usage logic
            const itemToUse = this.decideItemUsage();
            if (itemToUse) {
                gs.useItem(gs.dealerItems.indexOf(itemToUse));
                // If item use didn't end the turn, re-evaluate
                if (gs.isPlayerTurn === false) {
                    this.takeTurn();
                }
                return;
            }

            // Step 2: Shooting logic
            const target = this.decideShootingTarget();
            gs.shoot(target);

        }, decisionDelay);
    }

    /**
     * Decides which item to use, if any.
     * @returns {object|null} The item object from ITEMS, or null.
     */
    decideItemUsage() {
        const gs = this.gameState;

        // Priority 1: Use magnifying glass if shell is unknown
        if (!this.knowsNextShell && gs.dealerItems.some(item => item.name === 'Magnifying Glass')) {
            return gs.dealerItems.find(item => item.name === 'Magnifying Glass');
        }

        // Priority 2: Use saw if we know the next shell is live and we are shooting the player
        if (this.knowsNextShell && gs.shotgun.peek() === 1 && gs.dealerItems.some(item => item.name === 'Handsaw')) {
             return gs.dealerItems.find(item => item.name === 'Handsaw');
        }
        
        // Priority 3: Use cigarettes if low on health
        if (gs.dealerHealth <= 2 && gs.dealerItems.some(item => item.name === 'Cigarettes')) {
            return gs.dealerItems.find(item => item.name === 'Cigarettes');
        }

        // Add more complex item logic here...
        // For now, no other item use.
        return null;
    }

    /**
     * Decides who to shoot: 'player' or 'dealer'.
     * @returns {string}
     */
    decideShootingTarget() {
        const gs = this.gameState;
        const shellCount = gs.shotgun.getShellCount();
        const live = shellCount.live;
        const blank = shellCount.blank;

        // If the AI knows the shell, the choice is simple.
        if (this.knowsNextShell) {
            const nextShell = gs.shotgun.peek();
            if (nextShell === 1) {
                return 'player'; // It's live, shoot the player
            } else {
                // It's blank, shoot self to get another turn
                // But only if there are shells left for the next turn
                if (shellCount.total > 1) {
                    return 'dealer';
                } else {
                    // Last shell is a blank, no point shooting self
                    return 'player';
                }
            }
        }
        
        // If the shell is unknown, use probability.

        // If dealer has a significant health advantage, take a risk.
        if (gs.dealerHealth > gs.playerHealth + 1) {
            // If more blanks than lives, good chance to get another turn
            if (blank > live) {
                return 'dealer';
            }
        }
        
        // If low on health, play it safe.
        if (gs.dealerHealth <= 1 && live > 0) {
            return 'player';
        }

        // Default safe strategy: if there's any chance of it being live, shoot the player.
        if (live > 0) {
            return 'player';
        } else {
            // Only blanks are left, shoot self for a guaranteed extra turn (if not the last shell)
            return 'dealer';
        }
    }
}
