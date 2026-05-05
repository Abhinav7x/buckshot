// Defines all usable items and their effects on the GameState.

import { AudioManager } from "../utils/Audio.js";
import { ASSETS } from "../utils/Assets.js";

export const ITEMS = {
    BEER: {
        name: 'Beer',
        description: 'Racks the shotgun, ejecting the current shell.',
        key: ASSETS.sprites.ITEM_BEER.key,
        use: (gameState) => {
            const ejectedShell = gameState.shotgun.rack();
            AudioManager.play(ASSETS.audio.SHOTGUN_RACK.key);
            // Show player what was ejected
            const shellType = ejectedShell === 1 ? 'LIVE' : 'BLANK';
            gameState.ui.updateText('info', `Ejected a ${shellType} shell.`, 320, 350, { font: '24px DoomFont', fill: '#ff0000' }, 2000);
            return { used: true, endsTurn: false };
        }
    },
    SAW: {
        name: 'Handsaw',
        description: 'The next shot deals double damage.',
        key: ASSETS.sprites.ITEM_SAW.key,
        use: (gameState) => {
            gameState.shotgun.isSawedOff = true;
            gameState.ui.updateText('info', 'Shotgun deals DOUBLE DAMAGE.', 320, 350, { font: '24px DoomFont', fill: '#ff0000' }, 2000);
            return { used: true, endsTurn: false };
        }
    },
    CIGS: {
        name: 'Cigarettes',
        description: 'Heal 1 charge (health).',
        key: ASSETS.sprites.ITEM_CIGS.key,
        use: (gameState) => {
            if (gameState.isPlayerTurn) {
                gameState.playerHealth = Math.min(gameState.maxHealth, gameState.playerHealth + 1);
            } else {
                gameState.dealerHealth = Math.min(gameState.maxHealth, gameState.dealerHealth + 1);
            }
            gameState.ui.updateText('info', 'Healed 1 charge.', 320, 350, { font: '24px DoomFont', fill: '#00ff00' }, 2000);
            return { used: true, endsTurn: true };
        }
    },
    GLASS: {
        name: 'Magnifying Glass',
        description: 'Peek at the current shell in the chamber.',
        key: ASSETS.sprites.ITEM_GLASS.key,
        use: (gameState) => {
            const currentShell = gameState.shotgun.peek();
            const shellType = currentShell === 1 ? 'LIVE' : 'BLANK';
            gameState.ui.updateText('info', `The current shell is ${shellType}.`, 320, 350, { font: '24px DoomFont', fill: '#ffff00' }, 2000);
            if (!gameState.isPlayerTurn) { // AI hint
                gameState.dealerAi.knowsNextShell = true;
            }
            return { used: true, endsTurn: false };
        }
    },
    CUFFS: {
        name: 'Handcuffs',
        description: 'The opponent skips their next turn.',
        key: ASSETS.sprites.ITEM_CUFFS.key,
        use: (gameState) => {
            if (gameState.isPlayerTurn) {
                gameState.dealerCuffed = true;
            } else {
                gameState.playerCuffed = true;
            }
            gameState.ui.updateText('info', 'Opponent will skip next turn.', 320, 350, { font: '24px DoomFont', fill: '#ff00ff' }, 2000);
            return { used: true, endsTurn: false };
        }
    },
    // Round 2+ Items
    PHONE: {
        name: 'Burner Phone',
        description: 'A voice from the future tells you if a shell from later in the loadout is live or blank.',
        key: ASSETS.sprites.ITEM_PHONE.key,
        use: (gameState) => {
            const futureShellIndex = Math.floor(Math.random() * gameState.shotgun.shells.length);
            const futureShell = gameState.shotgun.shells[futureShellIndex];
            const shellType = futureShell === 1 ? 'LIVE' : 'BLANK';
            gameState.ui.updateText('info', `A voice whispers... shell #${futureShellIndex + 1} is ${shellType}.`, 320, 350, { font: '24px DoomFont', fill: '#00ffff' }, 2000);
            return { used: true, endsTurn: false };
        }
    },
    INVERTER: {
        name: 'Inverter',
        description: 'Flips the polarity of the current shell in the chamber (Live <-> Blank).',
        key: ASSETS.sprites.ITEM_INVERTER.key,
        use: (gameState) => {
            gameState.shotgun.invert();
            gameState.ui.updateText('info', 'Current shell polarity inverted.', 320, 350, { font: '24px DoomFont', fill: '#ff8800' }, 2000);
             if (!gameState.isPlayerTurn) { // AI hint
                gameState.dealerAi.knowsNextShell = false;
            }
            return { used: true, endsTurn: false };
        }
    },
    ADRENALINE: {
        name: 'Adrenaline',
        description: 'Steal one of the opponents items and use it immediately.',
        key: ASSETS.sprites.ITEM_ADRENALINE.key,
        use: (gameState) => {
            const targetItems = gameState.isPlayerTurn ? gameState.dealerItems : gameState.playerItems;
            if (targetItems.length > 0) {
                const stolenItemIndex = Math.floor(Math.random() * targetItems.length);
                const stolenItem = targetItems.splice(stolenItemIndex, 1)[0];
                gameState.ui.updateText('info', `Stole and used ${stolenItem.name}!`, 320, 300, { font: '24px DoomFont', fill: '#ff00ff' }, 2000);
                // Use the stolen item immediately
                return stolenItem.use(gameState);
            }
            gameState.ui.updateText('info', 'Opponent has no items to steal.', 320, 300, { font: '24px DoomFont', fill: '#888888' }, 2000);
            return { used: false, endsTurn: false }; // Failed use
        }
    },
     // Round 3+ Items
    MEDICINE: {
        name: 'Expired Medicine',
        description: 'Heal 2 charges, but with a 50% chance to lose 1 charge instead.',
        key: ASSETS.sprites.ITEM_MEDICINE.key,
        use: (gameState) => {
            const isPlayer = gameState.isPlayerTurn;
            if (Math.random() < 0.5) {
                if (isPlayer) gameState.playerHealth -= 1; else gameState.dealerHealth -=1;
                gameState.ui.updateText('info', 'Bad reaction! Lost 1 charge.', 320, 350, { font: '24px DoomFont', fill: '#ff0000' }, 2000);
                gameState.checkGameOver();
            } else {
                if (isPlayer) gameState.playerHealth = Math.min(gameState.maxHealth, gameState.playerHealth + 2); 
                else gameState.dealerHealth = Math.min(gameState.maxHealth, gameState.dealerHealth + 2);
                gameState.ui.updateText('info', 'Healed 2 charges.', 320, 350, { font: '24px DoomFont', fill: '#00ff00' }, 2000);
            }
            return { used: true, endsTurn: true };
        }
    },
};


export function getItemPool(round) {
    const baseItems = [ITEMS.BEER, ITEMS.SAW, ITEMS.CIGS, ITEMS.GLASS, ITEMS.CUFFS];
    if (round >= 2) {
        baseItems.push(ITEMS.PHONE, ITEMS.INVERTER, ITEMS.ADRENALINE);
    }
    if (round >= 3) {
        baseItems.push(ITEMS.MEDICINE);
    }
    return baseItems;
}

export function getRandomItems(round, count) {
    const pool = getItemPool(round);
    const shuffled = pool.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
}
