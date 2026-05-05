import { ASSETS } from './Assets.js';

export const AnimationManager = {

    create(scene) {
        this.createDealerAnims(scene);
        this.createShotgunAnims(scene);
    },

    createDealerAnims(scene) {
        const dealerKey = ASSETS.sprites.DEALER.key;
        if (scene.registry.get('fallback_' + dealerKey)) {
            // Create dummy single-frame animations if using fallback
            scene.anims.create({ key: 'dealer_idle', frames: [{ key: dealerKey, frame: 0 }] });
            scene.anims.create({ key: 'dealer_taunt', frames: [{ key: dealerKey, frame: 0 }] });
            return;
        }

        // --- Original Animations ---
        // Idle animation for the dealer
        scene.anims.create({
            key: 'dealer_idle',
            frames: scene.anims.generateFrameNumbers(dealerKey, { start: 0, end: 1 }),
            frameRate: 2,
            repeat: -1
        });

        // Dealer thinking/taunting animation
        scene.anims.create({
            key: 'dealer_taunt',
            frames: scene.anims.generateFrameNumbers(dealerKey, { start: 2, end: 3 }),
            frameRate: 4,
            repeat: -1
        });
    },

    createShotgunAnims(scene) {
        const shotgunKey = ASSETS.sprites.SHOTGUN.key;
        if (scene.registry.get('fallback_' + shotgunKey)) {
            // Create dummy single-frame animations if using fallback
            scene.anims.create({ key: 'shotgun_idle', frames: [{ key: shotgunKey, frame: 0 }] });
            scene.anims.create({ key: 'shotgun_rack', frames: [{ key: shotgunKey, frame: 0 }] });
            scene.anims.create({ key: 'shotgun_fire', frames: [{ key: shotgunKey, frame: 0 }] });
            return;
        }
        
        // --- Original Animations ---
        // Shotgun idle
        scene.anims.create({
            key: 'shotgun_idle',
            frames: [{ key: shotgunKey, frame: 0 }],
            frameRate: 1,
        });

        // Shotgun pump/rack animation
        scene.anims.create({
            key: 'shotgun_rack',
            frames: scene.anims.generateFrameNumbers(shotgunKey, { start: 1, end: 2 }),
            frameRate: 8,
            repeat: 0
        });

        // Shotgun fire animation
        scene.anims.create({
            key: 'shotgun_fire',
            frames: scene.anims.generateFrameNumbers(shotgunKey, { start: 3, end: 4 }),
            frameRate: 12,
            repeat: 0
        });
    }
};
