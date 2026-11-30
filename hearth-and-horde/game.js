/* Hearth & Horde — rules engine. No DOM; runs in the browser and in Node (see sim.js). */
(function (root) {
  'use strict';

  const COLORS = ['iron', 'hide', 'feather', 'rune', 'grain'];
  const TOKEN_CAP = 10;
  const PICKS_PER_DAY = 2;
  const HOUSE_MAX = 24;
  const REPAIR = 3;
  const BOSS_MARCH_DAY = 12;
  const BOSS_HOUSE_DMG = 8;

  // fx keys: str dex spd wis (attributes) · hp rec (meals) · def (armor) · w:[min,max] (weapon) · s:n (spell)
  let nextId = 1;
  const c = (name, tier, type, color, cost, gems, fx) => ({ id: nextId++, name, tier, type, color, cost, gems, fx });
  const CARDS = [
    // ── Tier I: coins only ──
    c('Hatchet', 1, 'weapon', 'iron', { iron: 2, hide: 1 }, 0, { w: [4, 7] }),
    c('Short Spear', 1, 'weapon', 'hide', { hide: 2, iron: 2 }, 0, { w: [3, 8], dex: 1 }),
    c('Sling', 1, 'weapon', 'feather', { feather: 2, hide: 1 }, 0, { w: [3, 6], spd: 1 }),
    c('Ember Wand', 1, 'spell', 'rune', { rune: 2, feather: 1 }, 0, { s: 5 }),
    c('Frost Charm', 1, 'spell', 'rune', { rune: 3 }, 0, { s: 4, wis: 1 }),
    c('Padded Coat', 1, 'armor', 'hide', { hide: 2, grain: 1 }, 0, { def: 1 }),
    c('Wooden Shield', 1, 'armor', 'iron', { iron: 2, grain: 2 }, 0, { def: 1, hp: 3 }),
    c('Whetstone', 1, 'trinket', 'iron', { iron: 3 }, 0, { str: 1 }),
    c('Iron Band', 1, 'trinket', 'iron', { iron: 2, grain: 1 }, 0, { str: 1 }),
    c('Lucky Foot', 1, 'trinket', 'hide', { hide: 3 }, 0, { dex: 1 }),
    c('Swift Boots', 1, 'trinket', 'feather', { feather: 3 }, 0, { spd: 1 }),
    c('Windchime', 1, 'trinket', 'feather', { feather: 2, rune: 1 }, 0, { spd: 1 }),
    c('Apprentice Tome', 1, 'trinket', 'rune', { rune: 2, grain: 1 }, 0, { wis: 1 }),
    c('Hearty Stew', 1, 'meal', 'grain', { grain: 3 }, 0, { hp: 5, rec: 1 }),
    c('Trail Bread', 1, 'meal', 'grain', { grain: 2 }, 0, { hp: 3, rec: 1 }),
    c('Herb Pouch', 1, 'meal', 'grain', { grain: 2, hide: 1 }, 0, { hp: 2, rec: 2 }),
    // ── Tier II: coins + soul gems ──
    c('Longsword', 2, 'weapon', 'iron', { iron: 4, hide: 2 }, 1, { w: [6, 10], str: 1 }),
    c('War Axe', 2, 'weapon', 'iron', { iron: 5, grain: 1 }, 2, { w: [5, 14] }),
    c('Hunting Bow', 2, 'weapon', 'hide', { hide: 4, feather: 2 }, 1, { w: [5, 9], dex: 2 }),
    c('Flame Staff', 2, 'spell', 'rune', { rune: 4, feather: 2 }, 1, { s: 8 }),
    c('Storm Orb', 2, 'spell', 'rune', { rune: 3, feather: 3 }, 2, { s: 7, wis: 1, spd: 1 }),
    c('Chainmail', 2, 'armor', 'iron', { iron: 3, hide: 3 }, 1, { def: 2 }),
    c('Ranger Cloak', 2, 'armor', 'hide', { hide: 4, grain: 2 }, 1, { def: 1, dex: 2 }),
    c('Gauntlets', 2, 'trinket', 'iron', { iron: 4, rune: 1 }, 1, { str: 2 }),
    c("Dancer's Sash", 2, 'trinket', 'feather', { feather: 5 }, 1, { spd: 2 }),
    c('Fox Mask', 2, 'trinket', 'hide', { hide: 3, feather: 3 }, 2, { dex: 2, spd: 1 }),
    c("Sage's Circlet", 2, 'trinket', 'rune', { rune: 4, grain: 2 }, 1, { wis: 2 }),
    c('Harvest Feast', 2, 'meal', 'grain', { grain: 5 }, 1, { hp: 10, rec: 2 }),
    c('Troll Jerky', 2, 'meal', 'grain', { grain: 4, iron: 1 }, 1, { hp: 6, rec: 3 }),
    // ── Tier III: heavy costs, many gems ──
    c('Dragonfang Blade', 3, 'weapon', 'iron', { iron: 6, hide: 3 }, 4, { w: [8, 14], str: 2 }),
    c('Titan Maul', 3, 'weapon', 'iron', { iron: 7, grain: 3 }, 3, { w: [6, 20] }),
    c('Soulfire Scepter', 3, 'spell', 'rune', { rune: 7, feather: 2 }, 4, { s: 12, wis: 2 }),
    c('Voidglass Orb', 3, 'spell', 'rune', { rune: 6, grain: 3 }, 3, { s: 10, wis: 3 }),
    c('Dragonscale Plate', 3, 'armor', 'iron', { iron: 5, hide: 5 }, 4, { def: 4 }),
    c('Phantom Cloak', 3, 'armor', 'hide', { hide: 6, feather: 3 }, 3, { def: 2, dex: 3 }),
    c('Tempest Greaves', 3, 'trinket', 'feather', { feather: 7, rune: 2 }, 3, { spd: 4 }),
    c('Crown of Insight', 3, 'trinket', 'rune', { rune: 5, hide: 4 }, 4, { wis: 3, dex: 2 }),
    c('Berserker Totem', 3, 'trinket', 'iron', { iron: 6, feather: 3 }, 4, { str: 4, spd: 1 }),
    c('Ambrosia', 3, 'meal', 'grain', { grain: 8 }, 3, { hp: 18, rec: 4 }),
  ];
  const CARD_BY_ID = Object.fromEntries(CARDS.map((x) => [x.id, x]));

  const ENEMY_TYPES = {
    imp: { name: 'Imp', hp: 5, dmg: 2, armor: 0, ward: 0, dodge: 3, spd: 3, hint: 'Dodgy — magic never misses' },
    ghoul: { name: 'Ghoul', hp: 8, dmg: 3, armor: 0, ward: 0, dodge: 0, spd: 0, hint: 'Lots of health' },
    ironhide: { name: 'Ironhide', hp: 7, dmg: 3, armor: 2, ward: 0, dodge: 0, spd: 0, hint: 'Armor blunts weapons' },
    wraith: { name: 'Wraith', hp: 6, dmg: 3, armor: 0, ward: 2, dodge: 1, spd: 2, hint: 'Ward blunts magic' },
  };

  // ── rng (seed lives in state so games are reproducible) ──
  function rnd(s) {
    s.seed = (s.seed + 0x6d2b79f5) | 0;
    let t = s.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const rint = (s, a, b) => a + Math.floor(rnd(s) * (b - a + 1));
  const pick = (s, arr) => arr[Math.floor(rnd(s) * arr.length)];
  function shuffle(s, arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd(s) * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const say = (s, text, kind) => { s.log.push({ day: s.day, text, kind: kind || '' }); };

  // ── setup ──
  function newGame(seed) {
    const s = {
      seed: (seed === undefined ? Math.floor(Math.random() * 2 ** 31) : seed) | 0,
      day: 1, phase: 'gather', picks: PICKS_PER_DAY,
      tokens: { iron: 0, hide: 0, feather: 0, rune: 0, grain: 0, gold: 0 },
      gems: 0, kills: 0, owned: [], reserved: [], reservedToday: false,
      decks: {}, rows: {},
      hp: 20, house: HOUSE_MAX,
      blips: [], combat: null, result: null, log: [],
    };
    for (const t of [1, 2, 3]) {
      s.decks[t] = shuffle(s, CARDS.filter((x) => x.tier === t).map((x) => x.id));
      s.rows[t] = s.decks[t].splice(0, 4);
    }
    say(s, 'Day 1. A portal tears open beyond your fields. Gather what you can before dark.', 'phase');
    return s;
  }

  // ── derived character sheet ──
  function stats(s) {
    const st = { str: 0, dex: 0, spd: 0, wis: 0, maxHp: 20, rec: 4, def: 0,
      weapon: { name: 'Rusty Sword', min: 3, max: 5 }, spell: { name: 'Spark', dmg: 3 },
      armor: null, bonus: { iron: 0, hide: 0, feather: 0, rune: 0, grain: 0 } };
    for (const id of s.owned) {
      const k = CARD_BY_ID[id], f = k.fx;
      st.bonus[k.color]++;
      st.str += f.str || 0; st.dex += f.dex || 0; st.spd += f.spd || 0; st.wis += f.wis || 0;
      st.maxHp += f.hp || 0; st.rec += f.rec || 0;
      // best weapon / spell / armor is the one in hand; attribute bonuses from older gear still count
      if (f.w && f.w[0] + f.w[1] > st.weapon.min + st.weapon.max) st.weapon = { name: k.name, min: f.w[0], max: f.w[1] };
      if (f.s && f.s > st.spell.dmg) st.spell = { name: k.name, dmg: f.s };
      if (f.def && (!st.armor || f.def > st.armor.def)) st.armor = { name: k.name, def: f.def };
    }
    st.def = st.armor ? st.armor.def : 0;
    st.attacks = 1 + Math.floor(st.spd / 3);
    st.dodge = Math.min(0.6, 0.06 * st.dex);
    st.scout = Math.floor(st.wis / 2);
    return st;
  }
  const hitChance = (st, e) => clamp(0.75 + 0.05 * (st.dex - e.dodge), 0.35, 0.95);
  function expected(st, e, mode) {
    if (mode === 'spell') return Math.max(1, st.spell.dmg + st.wis - e.ward);
    const lo = Math.max(1, st.weapon.min + st.str - e.armor), hi = Math.max(1, st.weapon.max + st.str - e.armor);
    return hitChance(st, e) * (lo + hi) / 2;
  }
  // Auto-fight choice: finish whoever dies soonest, with whichever attack does more.
  function bestAttack(s) {
    const st = stats(s);
    let best = null;
    s.combat.enemies.forEach((e, i) => {
      if (e.hp <= 0) return;
      for (const mode of ['weapon', 'spell']) {
        const ex = expected(st, e, mode);
        const score = e.hp / ex - e.dmg * 0.05;
        if (!best || score < best.score) best = { mode, target: i, score };
      }
    });
    return best;
  }

  // ── economy ──
  const tokenCount = (s) => COLORS.reduce((n, k) => n + s.tokens[k], 0) + s.tokens.gold;
  function price(s, card) {
    const st = stats(s), pay = {};
    let short = 0;
    for (const k of COLORS) {
      const need = Math.max(0, (card.cost[k] || 0) - st.bonus[k]);
      pay[k] = Math.min(need, s.tokens[k]);
      short += need - pay[k];
    }
    return { pay, gold: short, gems: card.gems, need: Object.fromEntries(COLORS.map((k) => [k, Math.max(0, (card.cost[k] || 0) - st.bonus[k])])),
      ok: short <= s.tokens.gold && s.gems >= card.gems };
  }
  function gatherOk(s, colors) {
    if (s.phase !== 'gather' || !colors.length || colors.some((k) => !COLORS.includes(k))) return false;
    const distinct = new Set(colors).size;
    const shape = (distinct === colors.length && colors.length <= 3) || (colors.length === 2 && distinct === 1);
    return shape && tokenCount(s) + colors.length <= TOKEN_CAP;
  }
  function usePick(s) {
    if (--s.picks <= 0) { s.phase = 'merchant'; s.reservedToday = false; say(s, 'Midday. The merchant unrolls her blanket.', 'phase'); }
  }
  function gather(s, colors) {
    if (!gatherOk(s, colors)) return false;
    for (const k of colors) s.tokens[k]++;
    say(s, 'Gathered ' + colors.join(', ') + '.');
    usePick(s); return true;
  }
  function repair(s) {
    if (s.phase !== 'gather' || s.house >= HOUSE_MAX) return false;
    s.house = Math.min(HOUSE_MAX, s.house + REPAIR);
    say(s, 'Patched the house (+' + REPAIR + ').');
    usePick(s); return true;
  }
  function skipGather(s) {
    if (s.phase !== 'gather') return false;
    s.picks = 0; usePick(s); return true;
  }
  function takeFromShop(s, id) {
    for (const t of [1, 2, 3]) {
      const i = s.rows[t].indexOf(id);
      if (i >= 0) {
        if (s.decks[t].length) s.rows[t][i] = s.decks[t].shift(); else s.rows[t].splice(i, 1);
        return true;
      }
    }
    const r = s.reserved.indexOf(id);
    if (r >= 0) { s.reserved.splice(r, 1); return true; }
    return false;
  }
  const onOffer = (s, id) => s.reserved.includes(id) || [1, 2, 3].some((t) => s.rows[t].includes(id));
  function buy(s, id) {
    const card = CARD_BY_ID[id];
    if (s.phase !== 'merchant' || !card || !onOffer(s, id)) return false;
    const p = price(s, card);
    if (!p.ok) return false;
    for (const k of COLORS) s.tokens[k] -= p.pay[k];
    s.tokens.gold -= p.gold; s.gems -= p.gems;
    takeFromShop(s, id);
    s.owned.push(id);
    if (card.fx.hp) s.hp += card.fx.hp; // a meal fills you up as well as toughening you
    say(s, 'Bought ' + card.name + '.', 'good');
    return true;
  }
  function reserve(s, id) {
    if (s.phase !== 'merchant' || s.reservedToday || s.reserved.length >= 3 || s.reserved.includes(id) || !onOffer(s, id)) return false;
    takeFromShop(s, id);
    s.reserved.push(id); s.reservedToday = true;
    const gold = tokenCount(s) < TOKEN_CAP;
    if (gold) s.tokens.gold++;
    say(s, 'Set aside ' + CARD_BY_ID[id].name + (gold ? ' and pocketed a gold coin.' : '.'));
    return true;
  }

  // ── night ──
  function makeEnemy(s, type, n) {
    const b = ENEMY_TYPES[type];
    const hp = Math.round(b.hp * (1 + 0.2 * (n - 1)));
    return { type, name: b.name, hint: b.hint, hp, maxHp: hp, dmg: b.dmg + Math.floor((n - 1) / 3),
      armor: b.armor ? b.armor + Math.floor((n - 1) / 5) : 0, ward: b.ward ? b.ward + Math.floor((n - 1) / 5) : 0,
      dodge: b.dodge + Math.floor((n - 1) / 5), spd: b.spd + Math.floor((n - 1) / 4) };
  }
  function makeBoss() {
    return { type: 'boss', name: 'The Gatewright', hint: 'Master of the portal', hp: 120, maxHp: 120, dmg: 10, armor: 3, ward: 3, dodge: 2, spd: 4, boss: true };
  }
  const houseDmgPer = (n) => 1 + Math.floor((n - 1) / 5);
  function endMerchant(s) {
    if (s.phase !== 'merchant') return false;
    const n = s.day, st = stats(s);
    const count = Math.min(6, 2 + Math.floor(n / 3));
    const types = n >= 3 ? ['imp', 'ghoul', 'ironhide', 'wraith'] : ['imp', 'ghoul'];
    const sizes = n <= 3 ? [1, 1, 1, 2, 2, 3] : n <= 7 ? [1, 1, 2, 2, 3] : [1, 2, 2, 3, 3];
    s.blips = [];
    for (let i = 0; i < count; i++) {
      const size = pick(s, sizes), enemies = [];
      for (let j = 0; j < size; j++) enemies.push(makeEnemy(s, pick(s, types), n));
      s.blips.push({ enemies, scouted: i < st.scout });
    }
    s.phase = 'night'; s.bossTried = false;
    say(s, 'Night ' + n + '. ' + count + ' shapes drift out of the portal.' + (n >= BOSS_MARCH_DAY ? ' The Gatewright marches with them.' : ''), 'phase');
    return true;
  }
  function startCombat(s, enemies, isBoss) {
    const st = stats(s);
    s.combat = { enemies, attacksLeft: st.attacks, boss: !!isBoss, round: 1 };
    s.phase = 'combat';
    say(s, (isBoss ? 'You stand before ' : 'In sight: ') + enemies.map((e) => e.name).join(', ') + '.', 'bad');
    const fast = enemies.filter((e) => e.spd > st.spd);
    if (fast.length) { say(s, 'Too quick for you — ' + fast.length + ' strike first.'); enemiesStrike(s, fast); }
  }
  function engage(s) {
    if (s.phase !== 'night' || !s.blips.length) return false;
    startCombat(s, s.blips[0].enemies, false); return true;
  }
  function challengeBoss(s) {
    if (s.phase !== 'night' || s.blips.length || s.bossTried) return false;
    s.bossTried = true;
    startCombat(s, [makeBoss()], true); return true;
  }
  function enemiesStrike(s, list) {
    const st = stats(s);
    for (const e of list) {
      if (e.hp <= 0 || s.hp <= 0) continue;
      if (rnd(s) < st.dodge) { say(s, 'You dodge the ' + e.name + '.'); continue; }
      const d = Math.max(1, e.dmg - st.def);
      s.hp = Math.max(0, s.hp - d);
      say(s, e.name + ' hits you for ' + d + '.', 'bad');
    }
    if (s.hp <= 0) knockout(s);
  }
  function attack(s, mode, target) {
    if (s.phase !== 'combat') return false;
    const cb = s.combat, e = cb.enemies[target], st = stats(s);
    if (!e || e.hp <= 0) return false;
    if (mode === 'spell') {
      const d = Math.max(1, st.spell.dmg + st.wis - e.ward);
      e.hp -= d; say(s, st.spell.name + ' burns the ' + e.name + ' for ' + d + '.', 'good');
    } else if (rnd(s) < hitChance(st, e)) {
      const d = Math.max(1, rint(s, st.weapon.min, st.weapon.max) + st.str - e.armor);
      e.hp -= d; say(s, st.weapon.name + ' hits the ' + e.name + ' for ' + d + '.', 'good');
    } else say(s, 'Your ' + st.weapon.name + ' misses the ' + e.name + '.');
    if (e.hp <= 0) {
      e.hp = 0;
      if (e.boss) {
        s.combat = null; s.phase = 'over'; s.result = 'win';
        say(s, 'The Gatewright falls and the portal folds shut. Your land is safe.', 'phase');
        return true;
      }
      s.gems++; s.kills++;
      say(s, e.name + ' dies and leaves a soul gem.', 'good');
    }
    if (cb.enemies.every((x) => x.hp <= 0)) {
      s.blips.shift(); s.combat = null; s.phase = 'night';
      return true;
    }
    if (--cb.attacksLeft <= 0) {
      enemiesStrike(s, cb.enemies);
      if (s.phase === 'combat') { cb.attacksLeft = st.attacks; cb.round++; }
    }
    return true;
  }
  // Everything still standing outside takes it out on the house.
  function ransack(s, extra) {
    const n = s.blips.reduce((a, b) => a + b.enemies.filter((e) => e.hp > 0).length, 0);
    let d = n * houseDmgPer(s.day) + (extra || 0);
    if (s.day >= BOSS_MARCH_DAY) d += BOSS_HOUSE_DMG;
    if (d > 0) { s.house = Math.max(0, s.house - d); say(s, 'The horde batters your house for ' + d + '.', 'bad'); }
    s.blips = []; s.combat = null;
    endNight(s);
  }
  function knockout(s) {
    say(s, 'You go down and crawl home through the dark.', 'bad');
    s.hp = Math.ceil(stats(s).maxHp / 2) - stats(s).rec; // dawn recovery brings this back to half
    ransack(s, 2);
  }
  function flee(s) {
    if (s.phase !== 'combat') return false;
    const st = stats(s), fast = s.combat.enemies.filter((e) => e.hp > 0 && e.spd > st.spd);
    say(s, 'You break for the door.');
    if (fast.length) enemiesStrike(s, fast);
    if (s.phase === 'combat') ransack(s, 0);
    return true;
  }
  function retreat(s) {
    if (s.phase !== 'night') return false;
    say(s, s.blips.length ? 'You bar the door and wait for dawn.' : 'You head home.');
    ransack(s, 0); return true;
  }
  function endNight(s) {
    if (s.house <= 0) {
      s.phase = 'over'; s.result = 'lose';
      say(s, 'The house comes down. The horde has your land.', 'phase');
      return;
    }
    const st = stats(s);
    s.day++; s.picks = PICKS_PER_DAY; s.phase = 'gather';
    s.hp = clamp(s.hp + st.rec, 1, st.maxHp);
    say(s, 'Day ' + s.day + '. You rest and recover ' + st.rec + ' health.', 'phase');
  }

  const api = { COLORS, CARDS, CARD_BY_ID, ENEMY_TYPES, TOKEN_CAP, HOUSE_MAX, REPAIR, BOSS_MARCH_DAY, BOSS_HOUSE_DMG,
    newGame, stats, hitChance, expected, bestAttack, tokenCount, price, gatherOk, gather, repair, skipGather,
    buy, reserve, endMerchant, engage, challengeBoss, attack, flee, retreat, houseDmgPer, makeBoss };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HH = api;
})(typeof self !== 'undefined' ? self : this);
