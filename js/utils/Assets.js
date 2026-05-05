// The central repository for all asset paths and keys.
// This makes it easy to manage assets and helps avoid typos.

export const ASSETS = {
    // --- TEXTURES ---
    textures: {
        WALL: { key: 'tex_wall', path: 'assets/textures/wall.png' },
        FLOOR: { key: 'tex_floor', path: 'assets/textures/floor.png' },
        CEILING: { key: 'tex_ceiling', path: 'assets/textures/ceiling.png' },
        TABLE: { key: 'tex_table', path: 'assets/textures/table.png' },
    },
    // --- SPRITES ---
    sprites: {
        DEALER: { key: 'sprite_dealer', path: 'assets/sprites/dealer.png', frames: 4 },
        SHOTGUN: { key: 'sprite_shotgun', path: 'assets/sprites/shotgun.png', frames: 5 },
        PLAYER_HEALTH: { key: 'sprite_player_health', path: 'assets/sprites/player_health.png' },
        DEALER_HEALTH: { key: 'sprite_dealer_health', path: 'assets/sprites/dealer_health.png' },
        SHELL_LIVE: { key: 'sprite_shell_live', path: 'assets/sprites/shell_live.png' },
        SHELL_BLANK: { key: 'sprite_shell_blank', path: 'assets/sprites/shell_blank.png' },

        // Items
        ITEM_BEER: { key: 'item_beer', path: 'assets/sprites/item_beer.png' },
        ITEM_SAW: { key: 'item_saw', path: 'assets/sprites/item_saw.png' },
        ITEM_CIGS: { key: 'item_cigs', path: 'assets/sprites/item_cigs.png' },
        ITEM_GLASS: { key: 'item_glass', path: 'assets/sprites/item_glass.png' },
        ITEM_CUFFS: { key: 'item_cuffs', path: 'assets/sprites/item_cuffs.png' },
        ITEM_PHONE: { key: 'item_phone', path: 'assets/sprites/item_phone.png' },
        ITEM_ADRENALINE: { key: 'item_adrenaline', path: 'assets/sprites/item_adrenaline.png' },
        ITEM_INVERTER: { key: 'item_inverter', path: 'assets/sprites/item_inverter.png' },
        ITEM_MEDICINE: { key: 'item_medicine', path: 'assets/sprites/item_medicine.png' },
    },
    // --- AUDIO ---
    audio: {
        SHOTGUN_RACK: { key: 'audio_rack', path: 'assets/sounds/rack.wav' },
        SHOTGUN_FIRE: { key: 'audio_fire', path: 'assets/sounds/fire.wav' },
        SHELL_LIVE: { key: 'audio_shell_live', path: 'assets/sounds/shell_live.wav' },
        SHELL_BLANK: { key: 'audio_shell_blank', path: 'assets/sounds/shell_blank.wav' },
        ITEM_USE: { key: 'audio_item', path: 'assets/sounds/item.wav' },
        DEALER_LAUGH: { key: 'audio_dealer_laugh', path: 'assets/sounds/dealer_laugh.wav' },
        GAME_MUSIC: { key: 'audio_music', path: 'assets/sounds/music.mp3' },
        UI_SELECT: { key: 'audio_select', path: 'assets/sounds/select.wav' },
    },
    // --- FONTS ---
    fonts: {
        DOOM: `'Press Start 2P'`
    }
};
