/* Hearth & Horde: Cards — rules engine. No dice, no board: everything is a card you collect.
   Runs in the browser (window.HHC) and in Node (module.exports, see sim.js). */
(function (root) {
  'use strict';

  // Five attributes, each paired with a coin colour (the Splendor gem colours of this game).
  const ATTRS = ['str', 'dex', 'spd', 'wis', 'hp'];
  const COIN = { str: 'iron', dex: 'hide', spd: 'feather', wis: 'rune', hp: 'grain' };
  const COLORS = ['iron', 'hide', 'feather', 'rune', 'grain'];
  const ATTR_OF = { iron: 'str', hide: 'dex', feather: 'spd', rune: 'wis', grain: 'hp' };
  const TOKEN_CAP = 10, HOLD_CAP = 3, WIN_RENOWN = 15, HOUSE_MAX = 10, PATCH = 2, START_ATTR = 1;

  // ── deterministic card generation (same decks every game; only the shuffle changes) ──
  let gs = 20240611;
  const grand = () => { gs = (Math.imul(gs, 1103515245) + 12345) >>> 0; return gs / 4294967296; };
  const gpick = (arr) => arr[Math.floor(grand() * arr.length)];
  function gshuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(grand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

  // Requirement shapes per tier, as lists of amounts spread over different attributes, with renown.
  const MOB_SHAPES = {
    1: [[[2], 0], [[1, 1], 0], [[3], 0], [[2, 1], 0], [[1, 1, 1], 0], [[2, 2], 0], [[1, 1, 1, 1], 0], [[4], 1], [[3, 2], 1], [[2, 1, 1], 0]],
    2: [[[5], 2], [[3, 3], 1], [[4, 2], 1], [[3, 2, 2], 1], [[5, 3], 2], [[4, 4], 2], [[6], 3], [[3, 3, 2], 2], [[4, 2, 2], 1], [[2, 2, 2, 2], 2]],
    3: [[[7], 4], [[6, 3], 3], [[5, 5], 4], [[7, 3], 4], [[4, 4, 4], 4], [[6, 4, 2], 4], [[5, 3, 3, 2], 3], [[8], 5], [[6, 6], 5], [[7, 4, 2], 5]],
  };
  const MOB_NAMES = {
    1: ['Imp', 'Ghoul', 'Grave Rat', 'Bog Wisp', 'Cave Bat', 'Skulker', 'Mire Leech', 'Bone Crow', 'Gnasher', 'Ash Sprite',
      'Ditch Crawler', 'Hollow Hound', 'Tick Swarm', 'Mudling', 'Gloom Moth', 'Barrow Mite', 'Pit Toad', 'Thorn Imp', 'Cinder Rat', 'Scrap Goblin'],
    2: ['Ironhide', 'Wraith', 'Ghast', 'Bone Archer', 'Shade Wolf', 'Mire Troll', 'Hexer', 'Carrion Knight', 'Gloom Stalker', 'Plague Bearer',
      'Barrow Wight', 'Rust Golem', 'Night Hag', 'Ember Fiend', 'Howler'],
    3: ['Portal Warden', 'Bone Colossus', 'Lich Acolyte', 'Dread Rider', 'Abyss Maw', 'Storm Revenant', 'Soul Reaver', 'Iron Juggernaut', 'Ashen Drake', 'The Pale Choir'],
  };
  const MOB_COUNT = { 1: 20, 2: 15, 3: 10 };
  const MOBS = [];
  let nid = 1;
  for (const t of [1, 2, 3]) {
    for (let i = 0; i < MOB_COUNT[t]; i++) {
      const [amts, pts] = MOB_SHAPES[t][i % MOB_SHAPES[t].length];
      const attrs = gshuffle(ATTRS.slice());
      const loot = ATTRS[i % 5];                 // every attribute gets an even share of loot
      const req = {};
      amts.forEach((a, j) => { req[attrs[j]] = a; });
      MOBS.push({ id: nid++, kind: 'mob', tier: t, name: MOB_NAMES[t][i % MOB_NAMES[t].length], req, loot, points: pts });
    }
  }
  // Gear: bought with coins. Gives attribute points; no renown.
  const GEAR_DEF = [
    ['Hatchet', 'weapon', { iron: 3 }, { str: 1 }], ['Short Spear', 'weapon', { iron: 2, hide: 1 }, { str: 1 }],
    ['Longsword', 'weapon', { iron: 4, hide: 2 }, { str: 2 }], ['War Axe', 'weapon', { iron: 5, grain: 1 }, { str: 2, hp: 1 }],
    ['Hunting Bow', 'weapon', { hide: 3, feather: 2 }, { dex: 1, spd: 1 }], ['Twin Daggers', 'weapon', { hide: 3 }, { dex: 1 }],
    ['Sling', 'weapon', { feather: 2, hide: 1 }, { spd: 1 }], ['Rapier', 'weapon', { hide: 4, feather: 2 }, { dex: 2 }],
    ['Ember Wand', 'spell', { rune: 3 }, { wis: 1 }], ['Frost Charm', 'spell', { rune: 2, feather: 1 }, { wis: 1 }],
    ['Flame Staff', 'spell', { rune: 4, iron: 2 }, { wis: 2 }], ['Storm Orb', 'spell', { rune: 3, feather: 3 }, { wis: 1, spd: 1 }],
    ['Padded Coat', 'armor', { grain: 2, hide: 1 }, { hp: 1 }], ['Chainmail', 'armor', { iron: 3, grain: 3 }, { hp: 2 }],
    ['Ranger Cloak', 'armor', { hide: 3, grain: 2 }, { dex: 1, hp: 1 }], ['Swift Boots', 'trinket', { feather: 3 }, { spd: 1 }],
    ["Dancer's Sash", 'trinket', { feather: 4, rune: 2 }, { spd: 2 }], ["Sage's Circlet", 'trinket', { rune: 4, grain: 2 }, { wis: 2 }],
    ['Gauntlets', 'trinket', { iron: 3, rune: 2 }, { str: 1, wis: 1 }], ['Fox Mask', 'trinket', { hide: 4, feather: 2 }, { dex: 1, spd: 1 }],
    ['Hearty Stew', 'meal', { grain: 3 }, { hp: 1 }], ['Trail Bread', 'meal', { grain: 2, iron: 1 }, { hp: 1 }],
    ['Harvest Feast', 'meal', { grain: 5, hide: 1 }, { hp: 2 }], ['Troll Jerky', 'meal', { grain: 4, feather: 2 }, { hp: 1, spd: 1 }],
  ];
  const GEAR = GEAR_DEF.map(([name, type, cost, fx]) => ({ id: nid++, kind: 'gear', name, type, cost, fx }));
  // Mercenaries replace Splendor's nobles: they join you, for renown, once your attributes are high enough.
  const MERC_DEF = [
    ['Bram the Axe', { str: 5, hp: 5 }], ['Sister Vey', { wis: 5, hp: 5 }], ['Quill', { dex: 5, spd: 5 }],
    ['Old Harrow', { str: 5, wis: 5 }], ['The Twins', { dex: 5, str: 5 }], ['Moth', { spd: 5, wis: 5 }],
    ['Captain Ryn', { str: 4, dex: 4, spd: 4 }], ['Ilse of the Wood', { dex: 4, wis: 4, hp: 4 }],
    ['Greyfoot', { spd: 4, hp: 4, str: 4 }], ['Magus Orr', { wis: 4, spd: 4, dex: 4 }],
  ];
  const MERCS = MERC_DEF.map(([name, req]) => ({ id: nid++, kind: 'merc', name, req, points: 3 }));
  const BY_ID = Object.fromEntries([...MOBS, ...GEAR, ...MERCS].map((x) => [x.id, x]));

  // ── per-game rng ──
  function rnd(s) {
    s.seed = (s.seed + 0x6d2b79f5) | 0;
    let t = s.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(s, arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  const say = (s, text, kind) => { s.log.push({ night: s.night, text, kind: kind || '' }); };

  function newGame(seed) {
    const s = {
      seed: (seed === undefined ? Math.floor(Math.random() * 2 ** 31) : seed) | 0,
      night: 1, phase: 'day', house: HOUSE_MAX, result: null,
      tokens: { iron: 0, hide: 0, feather: 0, rune: 0, grain: 0, gold: 0 },
      gear: [], trophies: [], mercs: [], held: [],
      decks: {}, rows: {}, shop: [], shopDeck: [], mercRow: [], log: [],
    };
    for (const t of [1, 2, 3]) {
      s.decks[t] = shuffle(s, MOBS.filter((m) => m.tier === t).map((m) => m.id));
      s.rows[t] = s.decks[t].splice(0, 4);
    }
    s.shopDeck = shuffle(s, GEAR.map((g) => g.id));
    s.shop = s.shopDeck.splice(0, 4);
    s.mercRow = shuffle(s, MERCS.map((m) => m.id)).slice(0, 3);
    say(s, 'Night falls on your first day. Gather, gear up, and hunt what comes through the portal.', 'phase');
    return s;
  }

  // ── derived ──
  function attrs(s) {
    const a = { str: START_ATTR, dex: START_ATTR, spd: START_ATTR, wis: START_ATTR, hp: START_ATTR };
    for (const id of s.gear) for (const [k, v] of Object.entries(BY_ID[id].fx)) a[k] += v;
    for (const id of s.trophies) a[BY_ID[id].loot]++;
    return a;
  }
  const renown = (s) => s.trophies.reduce((n, id) => n + BY_ID[id].points, 0) + s.mercs.length * 3;
  const tokenCount = (s) => COLORS.reduce((n, k) => n + s.tokens[k], 0) + s.tokens.gold;
  const raidDmg = (n) => 1 + Math.floor((n - 1) / 5);
  const meets = (a, req) => Object.entries(req).every(([k, v]) => a[k] >= v);
  const shortBy = (a, req) => Object.entries(req).reduce((n, [k, v]) => n + Math.max(0, v - a[k]), 0);
  // Gear costs 1 less of a colour for every point you have in its attribute above your starting 1.
  function price(s, card) {
    const a = attrs(s), pay = {}, need = {};
    let short = 0;
    for (const k of COLORS) {
      need[k] = Math.max(0, (card.cost[k] || 0) - (a[ATTR_OF[k]] - START_ATTR));
      pay[k] = Math.min(need[k], s.tokens[k]);
      short += need[k] - pay[k];
    }
    return { need, pay, gold: short, ok: short <= s.tokens.gold };
  }
  const onTable = (s, id) => s.held.includes(id) || s.shop.includes(id) || [1, 2, 3].some((t) => s.rows[t].includes(id));
  function remove(s, id) {
    let i = s.shop.indexOf(id);
    if (i >= 0) { if (s.shopDeck.length) s.shop[i] = s.shopDeck.shift(); else s.shop.splice(i, 1); return; }
    for (const t of [1, 2, 3]) {
      i = s.rows[t].indexOf(id);
      if (i >= 0) { if (s.decks[t].length) s.rows[t][i] = s.decks[t].shift(); else s.rows[t].splice(i, 1); return; }
    }
    i = s.held.indexOf(id);
    if (i >= 0) s.held.splice(i, 1);
  }

  // ── day: exactly one action ──
  function canTake(s, colors) {
    if (s.phase !== 'day' || !colors.length || colors.some((k) => !COLORS.includes(k))) return false;
    const distinct = new Set(colors).size;
    const shape = (distinct === colors.length && colors.length <= 3) || (colors.length === 2 && distinct === 1);
    return shape && tokenCount(s) + colors.length <= TOKEN_CAP;
  }
  function toNight(s) { s.phase = 'night'; }
  function take(s, colors) {
    if (!canTake(s, colors)) return false;
    for (const k of colors) s.tokens[k]++;
    say(s, 'Gathered ' + colors.join(', ') + '.');
    toNight(s); return true;
  }
  function buy(s, id) {
    const g = BY_ID[id];
    if (s.phase !== 'day' || !g || g.kind !== 'gear' || !onTable(s, id)) return false;
    const p = price(s, g);
    if (!p.ok) return false;
    for (const k of COLORS) s.tokens[k] -= p.pay[k];
    s.tokens.gold -= p.gold;
    remove(s, id); s.gear.push(id);
    say(s, 'Bought ' + g.name + '.', 'good');
    toNight(s); return true;
  }
  function hold(s, id) {
    if (s.phase !== 'day' || s.held.length >= HOLD_CAP || s.held.includes(id) || !onTable(s, id)) return false;
    remove(s, id); s.held.push(id);
    const gold = tokenCount(s) < TOKEN_CAP;
    if (gold) s.tokens.gold++;
    say(s, 'Held ' + BY_ID[id].name + (gold ? ' and took a gold coin.' : '.'));
    toNight(s); return true;
  }
  function patch(s) {
    if (s.phase !== 'day' || s.house >= HOUSE_MAX) return false;
    s.house = Math.min(HOUSE_MAX, s.house + PATCH);
    say(s, 'Patched the house (+' + PATCH + ').');
    toNight(s); return true;
  }

  // ── night: hunt one mob you match, or the horde hits the house ──
  const canHunt = (s, id) => { const m = BY_ID[id]; return s.phase === 'night' && m && m.kind === 'mob' && onTable(s, id) && meets(attrs(s), m.req); };
  const canChallenge = (s) => s.phase === 'night' && renown(s) >= WIN_RENOWN;
  function hunt(s, id) {
    if (!canHunt(s, id)) return false;
    const m = BY_ID[id];
    remove(s, id); s.trophies.push(id);
    say(s, 'You hunt down the ' + m.name + ': +1 ' + m.loot.toUpperCase() + (m.points ? ', +' + m.points + ' renown' : '') + '.', 'good');
    dawn(s); return true;
  }
  function challenge(s) {
    if (!canChallenge(s)) return false;
    s.phase = 'over'; s.result = 'win';
    say(s, 'Your name carries to the portal. The Gatewright steps out, and falls. The portal folds shut.', 'phase');
    return true;
  }
  function hide(s) {
    if (s.phase !== 'night') return false;
    const d = raidDmg(s.night);
    s.house = Math.max(0, s.house - d);
    say(s, 'You bar the door. The horde batters the house for ' + d + '.', 'bad');
    if (s.house <= 0) { s.phase = 'over'; s.result = 'lose'; say(s, 'The house comes down. The horde has your land.', 'phase'); return true; }
    dawn(s); return true;
  }
  function dawn(s) {
    const a = attrs(s);
    const m = s.mercRow.find((id) => meets(a, BY_ID[id].req)); // one mercenary a night, like nobles
    if (m) { s.mercRow.splice(s.mercRow.indexOf(m), 1); s.mercs.push(m); say(s, BY_ID[m].name + ' hears of you and signs on: +3 renown.', 'good'); }
    s.night++; s.phase = 'day';
    say(s, 'Day ' + s.night + '.', 'phase');
  }

  const api = { ATTRS, COIN, COLORS, ATTR_OF, TOKEN_CAP, HOLD_CAP, WIN_RENOWN, HOUSE_MAX, PATCH, START_ATTR, MOBS, GEAR, MERCS, BY_ID,
    newGame, attrs, renown, tokenCount, raidDmg, meets, shortBy, price, canTake, take, buy, hold, patch, canHunt, canChallenge, hunt, challenge, hide };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HHC = api;
})(typeof self !== 'undefined' ? self : this);
