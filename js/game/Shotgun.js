// Represents the shotgun, its state, and its ammunition.

export class Shotgun {
    constructor() {
        this.shells = []; // Array of 1s (live) and 0s (blank)
        this.isSawedOff = false; // For the handsaw item
    }

    /**
     * Loads a random sequence of live and blank shells.
     * @param {number} liveCount - Number of live shells.
     * @param {number} blankCount - Number of blank shells.
     */
    loadShells(liveCount, blankCount) {
        this.shells = [];
        for (let i = 0; i < liveCount; i++) this.shells.push(1);
        for (let i = 0; i < blankCount; i++) this.shells.push(0);

        // Shuffle the shells
        for (let i = this.shells.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.shells[i], this.shells[j]] = [this.shells[j], this.shells[i]];
        }
    }

    /**
     * Fires the next shell from the chamber.
     * @returns {object} - An object containing the shell type (1 or 0) and damage dealt.
     */
    fire() {
        if (this.shells.length === 0) {
            return null; // No shells left
        }

        const shell = this.shells.shift();
        const damage = this.isSawedOff ? shell * 2 : shell;
        
        // Reset sawed-off status after firing
        this.isSawedOff = false;

        return { shell, damage };
    }

    /**
     * Ejects the current shell without firing. (Beer item)
     * @returns {number|null} - The ejected shell type, or null if empty.
     */
    rack() {
        if (this.shells.length === 0) {
            return null;
        }
        return this.shells.shift();
    }
    
    /**
     * Peeks at the current shell. (Magnifying glass item)
     * @returns {number|null} - The current shell type, or null if empty.
     */
    peek() {
         if (this.shells.length === 0) {
            return null;
        }
        return this.shells[0];
    }
    
    /**
     * Inverts the current shell. (Inverter item)
     */
    invert() {
        if (this.shells.length > 0) {
            this.shells[0] = this.shells[0] === 1 ? 0 : 1;
        }
    }

    getShellCount() {
        return {
            live: this.shells.filter(s => s === 1).length,
            blank: this.shells.filter(s => s === 0).length,
            total: this.shells.length,
        };
    }
}
