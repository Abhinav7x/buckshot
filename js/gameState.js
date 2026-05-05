(function () {
  "use strict";

  const root = window.DoomRoulette = window.DoomRoulette || {};
  const U = root.Utils;

  const ITEM_DEFS = {
    magnifier: { name: "MAGNIFIER", short: "GLASS" },
    beer: { name: "BEER", short: "BEER" },
    handsaw: { name: "HANDSAW", short: "SAW" },
    cigarettes: { name: "CIGARETTES", short: "SMOKE" },
    handcuffs: { name: "HANDCUFFS", short: "CUFFS" },
    phone: { name: "BURNER PHONE", short: "PHONE" },
    adrenaline: { name: "ADRENALINE", short: "ADREN" },
    inverter: { name: "INVERTER", short: "FLIP" },
    medicine: { name: "EXPIRED MEDS", short: "MEDS" }
  };

  const ITEM_POOL = [
    "magnifier", "beer", "handsaw", "cigarettes", "handcuffs",
    "phone", "adrenaline", "inverter", "medicine"
  ];

  class GameState {
    constructor() {
      this.maxRounds = 3;
      this.round = 0;
      this.player = this.makeEntity("player");
      this.dealer = this.makeEntity("dealer");
      this.shells = [];
      this.lastLoadInfo = { total: 0, live: 0, blank: 0 };
      this.knowledge = { player: {}, dealer: {} };
      this.turn = "player";
      this.phase = "menu";
      this.log = [];
    }

    makeEntity(id) {
      return {
        id,
        hp: 4,
        maxHp: 4,
        items: [],
        sawed: false,
        skip: false,
        alive: true,
        wins: 0
      };
    }

    resetGame() {
      this.round = 0;
      this.player = this.makeEntity("player");
      this.dealer = this.makeEntity("dealer");
      this.shells = [];
      this.knowledge = { player: {}, dealer: {} };
      this.phase = "chapter";
      this.turn = "player";
      this.log.length = 0;
    }

    startNextRound() {
      this.round += 1;
      const playerHp = U.randInt(4, 6);
      const dealerHp = U.randInt(4, 6);
      this.player.maxHp = playerHp;
      this.player.hp = playerHp;
      this.player.alive = true;
      this.player.sawed = false;
      this.player.skip = false;
      this.dealer.maxHp = dealerHp + (this.round === 3 ? 1 : 0);
      this.dealer.hp = this.dealer.maxHp;
      this.dealer.alive = true;
      this.dealer.sawed = false;
      this.dealer.skip = false;
      this.player.items = this.rollItems(this.itemCountForRound());
      this.dealer.items = this.rollItems(this.itemCountForRound());
      this.turn = "player";
      this.phase = "loading";
      this.loadShells(true);
    }

    itemCountForRound() {
      return U.clamp(2 + this.round, 2, 4);
    }

    shellCountForRound() {
      return 4 + this.round + (this.round === 3 ? 2 : 0);
    }

    loadShells(roundStart) {
      const total = this.shellCountForRound() + (roundStart ? 0 : U.randInt(0, 1));
      const minLive = this.round >= 2 ? 2 : 1;
      const maxLive = total - 1;
      const live = U.randInt(minLive, maxLive);
      const shells = [];
      for (let i = 0; i < live; i += 1) shells.push("live");
      while (shells.length < total) shells.push("blank");
      U.shuffle(shells);
      this.shells = shells;
      this.knowledge = { player: {}, dealer: {} };
      this.lastLoadInfo = {
        total,
        live,
        blank: total - live
      };
      return this.lastLoadInfo;
    }

    rollItems(count) {
      const out = [];
      for (let i = 0; i < count; i += 1) {
        out.push(U.pick(ITEM_POOL));
      }
      return out;
    }

    entity(actor) {
      return actor === "player" ? this.player : this.dealer;
    }

    opponent(actor) {
      return actor === "player" ? "dealer" : "player";
    }

    remainingCounts() {
      let live = 0;
      for (let i = 0; i < this.shells.length; i += 1) {
        if (this.shells[i] === "live") live += 1;
      }
      return {
        live,
        blank: this.shells.length - live,
        total: this.shells.length
      };
    }

    liveProbability() {
      const counts = this.remainingCounts();
      return counts.total ? counts.live / counts.total : 0;
    }

    knows(actor, index) {
      const key = String(index || 0);
      return this.knowledge[actor] && Object.prototype.hasOwnProperty.call(this.knowledge[actor], key)
        ? this.knowledge[actor][key]
        : null;
    }

    reveal(actor, index) {
      if (!this.shells[index]) return null;
      this.knowledge[actor][String(index)] = this.shells[index];
      return this.shells[index];
    }

    revealRandom(actor) {
      if (!this.shells.length) return null;
      const index = U.randInt(0, this.shells.length - 1);
      const shell = this.reveal(actor, index);
      return { index, shell };
    }

    removeItem(actor, index) {
      const e = this.entity(actor);
      if (!e.items[index]) return null;
      return e.items.splice(index, 1)[0];
    }

    firstItem(actor, type) {
      return this.entity(actor).items.indexOf(type);
    }

    addItem(actor, type) {
      if (!type) return;
      const e = this.entity(actor);
      if (e.items.length < 8) e.items.push(type);
    }

    stealRandom(thief) {
      const victim = this.entity(this.opponent(thief));
      if (!victim.items.length) return null;
      const index = U.randInt(0, victim.items.length - 1);
      return victim.items.splice(index, 1)[0];
    }

    heal(actor, amount) {
      const e = this.entity(actor);
      const before = e.hp;
      e.hp = U.clamp(e.hp + amount, 0, e.maxHp);
      e.alive = e.hp > 0;
      return e.hp - before;
    }

    damage(actor, amount) {
      const e = this.entity(actor);
      const before = e.hp;
      e.hp = U.clamp(e.hp - amount, 0, e.maxHp);
      e.alive = e.hp > 0;
      return before - e.hp;
    }

    shiftKnowledgeAfterShellRemoved() {
      ["player", "dealer"].forEach((actor) => {
        const next = {};
        Object.keys(this.knowledge[actor]).forEach((key) => {
          const index = Number(key);
          if (index > 0) next[String(index - 1)] = this.knowledge[actor][key];
        });
        this.knowledge[actor] = next;
      });
    }

    popShell() {
      if (!this.shells.length) return null;
      const shell = this.shells.shift();
      this.shiftKnowledgeAfterShellRemoved();
      return shell;
    }

    ejectShell() {
      return this.popShell();
    }

    invertCurrent(actor) {
      if (!this.shells.length) return null;
      this.shells[0] = this.shells[0] === "live" ? "blank" : "live";
      ["player", "dealer"].forEach((owner) => {
        if (this.knows(owner, 0)) this.knowledge[owner]["0"] = this.shells[0];
      });
      this.knowledge[actor]["0"] = this.shells[0];
      return this.shells[0];
    }

    setSawed(actor) {
      this.entity(actor).sawed = true;
    }

    clearSawed(actor) {
      this.entity(actor).sawed = false;
    }

    useDamage(actor) {
      return this.entity(actor).sawed ? 2 : 1;
    }

    chapterName() {
      const names = ["THE BASEMENT", "THE CHAPEL", "THE LAST TABLE"];
      return `ROUND ${["I", "II", "III"][this.round - 1] || this.round}: ${names[this.round - 1] || "THE PIT"}`;
    }

    dealerPlan() {
      const known = this.knows("dealer", 0);
      const pLive = this.liveProbability();
      const dealer = this.dealer;
      const player = this.player;
      const has = (type) => this.firstItem("dealer", type);

      if (known === "blank") {
        if (has("inverter") >= 0 && player.hp <= 2) return { type: "item", item: "inverter", index: has("inverter") };
        return { type: "shoot", target: "dealer" };
      }

      if (known === "live") {
        if (!dealer.sawed && has("handsaw") >= 0) return { type: "item", item: "handsaw", index: has("handsaw") };
        return { type: "shoot", target: "player" };
      }

      if (dealer.hp <= 2 && has("beer") >= 0 && pLive >= 0.42) {
        return { type: "item", item: "beer", index: has("beer") };
      }

      if (dealer.hp < dealer.maxHp && has("cigarettes") >= 0) {
        return { type: "item", item: "cigarettes", index: has("cigarettes") };
      }

      if (dealer.hp <= 2 && has("medicine") >= 0) {
        return { type: "item", item: "medicine", index: has("medicine") };
      }

      if (has("magnifier") >= 0 && pLive > 0.35 && pLive < 0.7) {
        return { type: "item", item: "magnifier", index: has("magnifier") };
      }

      if (has("phone") >= 0 && Object.keys(this.knowledge.dealer).length < 2 && this.shells.length > 2) {
        return { type: "item", item: "phone", index: has("phone") };
      }

      if (!dealer.sawed && has("handsaw") >= 0 && pLive > 0.5) {
        return { type: "item", item: "handsaw", index: has("handsaw") };
      }

      if (!player.skip && has("handcuffs") >= 0 && (pLive >= 0.5 || player.hp <= 2)) {
        return { type: "item", item: "handcuffs", index: has("handcuffs") };
      }

      if (has("adrenaline") >= 0 && player.items.length > 0 && dealer.items.length < 7) {
        return { type: "item", item: "adrenaline", index: has("adrenaline") };
      }

      if (pLive > 0.5) return { type: "shoot", target: "player" };
      return { type: "shoot", target: "dealer" };
    }
  }

  root.ITEM_DEFS = ITEM_DEFS;
  root.ITEM_POOL = ITEM_POOL;
  root.GameState = GameState;
})();
