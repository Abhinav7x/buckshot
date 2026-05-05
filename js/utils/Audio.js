// Manages playing audio with Tone.js fallbacks.

let isToneStarted = false;

// Function to initialize Tone.js on user interaction
async function startTone() {
    if (!isToneStarted) {
        await Tone.start();
        console.log('Audio context started');
        isToneStarted = true;
    }
}

// Store sound players to avoid creating them repeatedly
const soundPlayers = {};

// Fallback sound generator using Tone.js
function createFallbackSound(key) {
    if (key.includes('music')) {
        // A simple synth loop for background music
        return new Tone.Loop(time => {
            const synth = new Tone.MembraneSynth().toDestination();
            synth.triggerAttackRelease("C1", "8n", time);
        }, "4n");
    }
    if (key.includes('fire')) {
        const noise = new Tone.NoiseSynth({
            noise: { type: 'white' },
            envelope: { attack: 0.001, decay: 0.1, sustain: 0 }
        }).toDestination();
        return () => noise.triggerAttackRelease("0.1");
    }
    if (key.includes('rack') || key.includes('shell')) {
        const metal = new Tone.MetalSynth({
            frequency: 150,
            envelope: { attack: 0.001, decay: 0.1, release: 0.01 },
            harmonicity: 8.1,
            modulationIndex: 40,
            resonance: 4000,
            octaves: 1.5
        }).toDestination();
        return () => metal.triggerAttackRelease("C4", "32n");
    }
    // Default UI sound
    const synth = new Tone.Synth().toDestination();
    return (note = "C4") => synth.triggerAttackRelease(note, "8n");
}

export const AudioManager = {
    sounds: {},
    music: null,

    init(scene) {
        // A single event listener to start Tone.js
        scene.input.once('pointerdown', startTone, this);
    },

    add(scene, key, asset) {
        // Attempt to load the sound from Phaser's cache
        const sound = scene.sound.add(key);
        if (sound && sound.key === key) {
            this.sounds[key] = sound;
        } else {
            // If it fails (e.g., loading error), create a fallback
            console.warn(`Audio asset '${key}' failed to load. Creating programmatic fallback.`);
            this.sounds[key] = {
                isFallback: true,
                play: createFallbackSound(key)
            };
        }
    },

    play(key, options = {}) {
        if (!isToneStarted) {
            console.warn("Tone.js not started. Click/tap the screen to enable audio.");
            return;
        }
        const sound = this.sounds[key];
        if (sound) {
            if (sound.isFallback) {
                sound.play();
            } else {
                sound.play(options);
            }
        } else {
            console.error(`Sound with key '${key}' not found.`);
        }
    },

    playMusic(key) {
        if (!isToneStarted) return;
        if (this.music) this.music.stop();

        const music = this.sounds[key];
        if (music) {
            this.music = music;
            if (music.isFallback) {
                this.music.start(0).stop("2m"); // Play for a while
                Tone.Transport.start();
            } else {
                this.music.play({ loop: true, volume: 0.5 });
            }
        }
    },

    stopMusic() {
        if (this.music) {
            if (this.music.isFallback) {
                this.music.stop();
                Tone.Transport.stop();
            } else {
                this.music.stop();
            }
            this.music = null;
        }
    }
};
