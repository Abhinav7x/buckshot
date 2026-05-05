(function () {
  "use strict";

  if (!window.Phaser) {
    const error = document.getElementById("cdn-error");
    if (error) error.hidden = false;
    return;
  }

  const root = window.DoomRoulette;
  const config = {
    type: Phaser.CANVAS,
    parent: "game",
    width: 640,
    height: 400,
    backgroundColor: "#050505",
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 640,
      height: 400
    },
    render: {
      antialias: false,
      pixelArt: true,
      roundPixels: true,
      powerPreference: "high-performance"
    },
    scene: [
      root.MenuScene,
      root.GameScene,
      root.GameOverScene
    ]
  };

  function boot() {
    if (window.doomRouletteGame) return;
    window.doomRouletteGame = new Phaser.Game(config);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
