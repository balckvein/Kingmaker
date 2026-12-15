/* Hearth & Horde: Heroes — rules engine for 2–4 heroes racing to shut the portal.
   No DOM, no dice. Browser: window.HHH. Node: module.exports (see sim.js). */
(function (root) {
  'use strict';

  const ATTRS = ['str', 'dex', 'spd', 'wis', 'hp'];
  const COLORS = ['iron', 'hide', 'feather', 'rune', 'grain'];
  const COIN_OF = { str: 'iron', dex: 'hide', spd: 'feather', wis: 'rune', hp: 'grain' };
  const ATTR_OF = { iron: 'str', hide: 'dex', feather: 'spd', rune: 'wis', grain: 'hp' };
  const SUPPLY = { 2: 5, 3: 6, 4: 7 }, GOLD = 5;
  const PURSE = 10, HOLD_MAX = 3, START = 0, MERC_GEMS = 5, GOAL = 30;

  // ── card lists (fixed; only the shuffle changes between games) ──
  let gs = 7331;
  const grand = () => { gs = (Math.imul(gs, 1103515245) + 12345) >>> 0; return gs / 4294967296; };
  function gshuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(grand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // [requirement amounts over different attributes, portal gems, coins dropped]
  // Like Splendor's first row, only the priciest Vermin give a gem; cheap ones pay out in coins instead.
  // [requirement amounts over different attributes, portal gems, coins dropped, loot (+1 or +2)]
  // Like Splendor's first row, only the priciest Vermin give a gem; cheap ones pay out in coins instead.
  // Double loot (+2) is rare among Vermin (2 of 20), more common among Brutes (5 of 15) and Horrors (5 of 12).
  const SHAPES = {
    1: [[[1], 0, 0, 1], [[2], 0, 1, 1], [[1, 1], 0, 1, 1], [[2], 0, 0, 1], [[1, 1], 0, 0, 1], [[2, 1], 0, 2, 1], [[3], 0, 1, 1], [[2, 2], 0, 2, 1], [[4], 1, 0, 2], [[2, 1], 0, 0, 1]],
    2: [[[6], 4, 0, 2], [[4, 3], 3, 1, 1], [[5, 2], 3, 1, 1], [[3, 3, 2], 3, 2, 1], [[6, 3], 5, 0, 2], [[5, 4], 4, 0, 1], [[7], 5, 0, 2], [[4, 3, 2], 4, 0, 1], [[5, 2, 2], 3, 2, 1], [[3, 2, 2, 2], 4, 0, 1]],
    // Horrors lean on one or two attributes so that very different builds can each find one they match.
    3: [[[8], 8, 0, 2], [[7, 3], 8, 0, 1], [[6, 5], 8, 0, 1], [[8, 3], 9, 0, 2], [[5, 5, 4], 8, 0, 1], [[7, 4], 8, 0, 2], [[9], 9, 0, 2], [[6, 3, 3], 7, 2, 1], [[7, 6], 9, 0, 2], [[8, 2], 7, 0, 1], [[6, 4], 7, 2, 1], [[7, 3, 2], 8, 0, 1]],
  };
  const NAMES = {
    1: ['Imp', 'Ghoul', 'Grave Rat', 'Bog Wisp', 'Cave Bat', 'Skulker', 'Mire Leech', 'Bone Crow', 'Gnasher', 'Ash Sprite',
      'Ditch Crawler', 'Hollow Hound', 'Tick Swarm', 'Mudling', 'Gloom Moth', 'Barrow Mite', 'Pit Toad', 'Thorn Imp', 'Cinder Rat', 'Scrap Goblin'],
    2: ['Ironhide', 'Wraith', 'Ghast', 'Bone Archer', 'Shade Wolf', 'Mire Troll', 'Hexer', 'Carrion Knight', 'Gloom Stalker', 'Plague Bearer',
      'Barrow Wight', 'Rust Golem', 'Night Hag', 'Ember Fiend', 'Howler'],
    3: ['Portal Warden', 'Bone Colossus', 'Lich Acolyte', 'Dread Rider', 'Abyss Maw', 'Storm Revenant', 'Soul Reaver', 'Iron Juggernaut',
      'Ashen Drake', 'The Pale Choir', 'Void Herald', 'Gate Hound'],
  };
  const COUNT = { 1: 20, 2: 15, 3: 12 };
  const CARDS = [];
  let nid = 1;
  for (const t of [1, 2, 3]) {
    for (let i = 0; i < COUNT[t]; i++) {
      const [amts, gems, dropN, lootN] = SHAPES[t][i % SHAPES[t].length];
      const pickAttrs = gshuffle(ATTRS.slice()), req = {};
      // Heroes start at 0, so every point a card asks for must be earned.
      amts.forEach((a, j) => { req[pickAttrs[j]] = a + START; });
      const drop = dropN ? { [COIN_OF[ATTRS[(i + 2) % 5]]]: dropN } : null;
      CARDS.push({ id: nid++, kind: 'mob', tier: t, name: NAMES[t][i], req, loot: ATTRS[i % 5], lootN, gems, drop, stone: t === 3 });
    }
  }
  // Gear: [name, type, fx, cost]. One piece of gear per turn, like one development card.
  // Gear: [name, type, fx, cost]. Almost all gear is +1 to one stat; doubles (+2, or +1 to two stats) are rare.
  const SINGLE = {
    str: [['Hatchet', 'weapon'], ['Short Spear', 'weapon'], ['Cudgel', 'weapon'], ['Iron Knuckles', 'weapon'], ['Hand Axe', 'weapon'], ['Mace', 'weapon'], ['Whetstone', 'trinket'], ['Spiked Club', 'weapon']],
    dex: [['Twin Daggers', 'weapon'], ['Hunting Knife', 'weapon'], ['Throwing Stars', 'weapon'], ['Leather Gloves', 'armor'], ['Short Bow', 'weapon'], ['Leather Vest', 'armor'], ['Climbing Hook', 'trinket'], ['Dart Pouch', 'weapon']],
    spd: [['Sling', 'weapon'], ['Swift Boots', 'trinket'], ['Riding Spurs', 'trinket'], ['Windchime', 'trinket'], ['Quick Draw Holster', 'trinket'], ['Feather Cloak', 'armor'], ['Light Saddle', 'trinket'], ["Runner's Wrap", 'trinket']],
    wis: [['Ember Wand', 'spell'], ['Frost Charm', 'spell'], ['Apprentice Tome', 'spell'], ['Spell Scroll', 'spell'], ['Rune Stone', 'trinket'], ['Candle of Insight', 'trinket'], ['Herb Satchel', 'trinket'], ['Star Chart', 'spell']],
    hp: [['Padded Coat', 'armor'], ['Hearty Stew', 'meal'], ['Trail Bread', 'meal'], ['Iron Rations', 'meal'], ['Wooden Shield', 'armor'], ['Healing Salve', 'meal'], ['Wool Cloak', 'armor'], ['Smoked Ham', 'meal']],
  };
  // Price patterns for a +1 card: m = the stat's own colour, a–d = the other colours in order.
  const PRICES = [{ m: 3 }, { m: 2, a: 1 }, { m: 2, b: 1 }, { m: 1, a: 1, b: 1 }, { m: 1, c: 1, d: 1 }, { m: 2, c: 1 }, { m: 2, d: 1 }, { m: 1, a: 1, c: 1 }];
  const GEAR_DEF = [];
  for (const [at, list] of Object.entries(SINGLE)) {
    const m = COIN_OF[at], others = COLORS.filter((k) => k !== m);
    list.forEach(([name, type], i) => {
      const cost = {};
      for (const [slot, n] of Object.entries(PRICES[i])) { const k = slot === 'm' ? m : others['abcd'.indexOf(slot)]; cost[k] = (cost[k] || 0) + n; }
      GEAR_DEF.push([name, type, { [at]: 1 }, cost]);
    });
  }
  GEAR_DEF.push(
    ['Longsword', 'weapon', { str: 2 }, { iron: 4, hide: 2, grain: 2 }], ['Rapier', 'weapon', { dex: 2 }, { hide: 4, feather: 2, iron: 2 }],
    ['Winged Boots', 'trinket', { spd: 2 }, { feather: 4, rune: 2, hide: 2 }], ['Flame Staff', 'spell', { wis: 2 }, { rune: 4, grain: 2, feather: 2 }],
    ['Chainmail', 'armor', { hp: 2 }, { grain: 4, iron: 2, rune: 2 }], ['Hunting Bow', 'weapon', { dex: 1, spd: 1 }, { hide: 3, feather: 3, grain: 1 }],
    ['Gauntlets', 'armor', { str: 1, wis: 1 }, { iron: 3, rune: 3, hide: 1 }], ['Ranger Cloak', 'armor', { hp: 1, dex: 1 }, { grain: 3, hide: 3, feather: 1 }],
  );
  // Relics: the merchant's top tier. +2 to one stat, +1 to another, and portal gems, for about 10 coins.
  const RELIC_DEF = [
    ['Dragonbone Blade', 'weapon', { str: 2, dex: 1 }, { iron: 5, hide: 3, grain: 2 }], ['Titan Maul', 'weapon', { str: 2, hp: 1 }, { iron: 5, grain: 3, rune: 2 }],
    ['Elven Longbow', 'weapon', { dex: 2, spd: 1 }, { hide: 5, feather: 3, iron: 2 }], ['Shadow Cloak', 'armor', { dex: 2, wis: 1 }, { hide: 5, rune: 3, grain: 2 }],
    ['Winged Helm', 'armor', { spd: 2, str: 1 }, { feather: 5, iron: 3, hide: 2 }], ['Storm Greaves', 'trinket', { spd: 2, dex: 1 }, { feather: 5, hide: 3, rune: 2 }],
    ['Archmage Staff', 'spell', { wis: 2, spd: 1 }, { rune: 5, feather: 3, grain: 2 }], ['Crown of Insight', 'trinket', { wis: 2, hp: 1 }, { rune: 5, grain: 3, iron: 2 }],
    ['Dragonscale Plate', 'armor', { hp: 2, str: 1 }, { grain: 5, iron: 3, feather: 2 }], ['Royal Feast', 'meal', { hp: 2, wis: 1 }, { grain: 5, rune: 3, hide: 2 }],
  ];
  for (const [name, type, fx, cost] of GEAR_DEF) CARDS.push({ id: nid++, kind: 'gear', name, type, fx, cost, gems: 0 });
  for (const [name, type, fx, cost] of RELIC_DEF) CARDS.push({ id: nid++, kind: 'gear', name, type, fx, cost, gems: 2, relic: true });
  const MERC_DEF = [
    ['Bram the Axe', { str: 5, hp: 5 }], ['Sister Vey', { wis: 5, hp: 5 }], ['Quill', { dex: 5, spd: 5 }], ['Old Harrow', { str: 5, wis: 5 }],
    ['The Twins', { dex: 5, str: 5 }], ['Moth', { spd: 5, wis: 5 }], ['Captain Ryn', { str: 4, dex: 4, spd: 4 }], ['Ilse of the Wood', { dex: 4, wis: 4, hp: 4 }],
    ['Greyfoot', { spd: 4, hp: 4, str: 4 }], ['Magus Orr', { wis: 4, spd: 4, dex: 4 }],
  ];
  for (const [name, base] of MERC_DEF) {
    const req = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v + START]));
    CARDS.push({ id: nid++, kind: 'merc', name, req, gems: MERC_GEMS });
  }
  const BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
  // A fingerprint of the card list. Saved games carry it, so a save made with different cards is never loaded.
  const CARDSET = (() => { let h = 0; for (const c of CARDS) for (const ch of c.kind + c.name + JSON.stringify(c.req || c.cost || '') + (c.gems || 0) + JSON.stringify(c.drop || '')) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0; return 'c' + (h >>> 0).toString(36); })();

  // ── endings ──
  const QUESTS = {
    seal: { name: 'Seal the Portal', text: 'Reach 30 portal gems.', gems: GOAL },
    stone: { name: 'The Portal Stone', text: 'Reach 30 portal gems and carry a Portal Stone (from any Horror).', gems: GOAL, stones: 1 },
    blades: { name: 'Captain of Blades', text: 'Reach 25 portal gems with a mercenary at your side.', gems: 25, mercs: 1 },
    paths: { name: 'Clear Every Path', text: 'Reach 24 portal gems with a trophy from every row.', gems: 24, everyRow: true },
    rounded: { name: 'The Rounded Hero', text: 'Reach 24 portal gems with at least 5 in every attribute.', gems: 24, allAttr: 5 },
    battle: { name: 'Final Battle', text: 'Reach 30 portal gems. When the game ends, every hero who matches the Gatewright gains 6 gems.', gems: GOAL, battle: true },
  };
  const ENDINGS = {
    stone: 'The Portal Stone: 30 gems and a stone from a Horror',
    seal: 'Seal the Portal: first to 30 gems',
    quest: 'Random quest card: a different target each game',
    battle: 'Final Battle: 30 gems, then the Gatewright judges every hero',
  };

  // ── rng ──
  function rnd(s) {
    s.seed = (s.seed + 0x6d2b79f5) | 0;
    let t = s.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(s, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const say = (s, text, kind) => { s.log.push({ turn: s.turn, text, kind: kind || '' }); };
  // Structured events for the table's picture log: { who, what: take|buy|hunt|hold|merc|pass|first|done, id?, colors? }
  const ev = (s, e) => { e.round = s.round; (s.events = s.events || []).push(e); if (s.events.length > 600) s.events.shift(); };

  function newGame(opts) {
    const o = opts || {}, heroes = o.heroes || [{ name: 'Bryn' }, { name: 'Ash', bot: true }];
    const n = heroes.length;
    const s = {
      seed: (o.seed === undefined ? Math.floor(Math.random() * 2 ** 31) : o.seed) | 0,
      cardset: CARDSET, ending: o.ending || 'stone', quest: null, gatewright: null,
      players: heroes.map((h, i) => ({ name: h.name || 'Hero ' + (i + 1), bot: !!h.bot, color: ATTRS[i % 5],
        tokens: { iron: 0, hide: 0, feather: 0, rune: 0, grain: 0, gold: 0 }, gear: [], trophies: [], mercs: [], held: [], doneAt: null })),
      cur: 0, turn: 1, round: 1, finalRound: false, triggeredBy: null, over: false, ranking: null,
      supply: { iron: SUPPLY[n], hide: SUPPLY[n], feather: SUPPLY[n], rune: SUPPLY[n], grain: SUPPLY[n], gold: GOLD },
      decks: {}, rows: {}, shopDeck: [], shop: [], mercRow: [], log: [], last: null,
    };
    for (const t of [1, 2, 3]) {
      s.decks[t] = shuffle(s, CARDS.filter((c) => c.kind === 'mob' && c.tier === t).map((c) => c.id));
      s.rows[t] = s.decks[t].splice(0, 4);
    }
    // Relics are shuffled into the merchant's deck below its first dozen cards, so they show up from mid-game.
    const plain = shuffle(s, CARDS.filter((c) => c.kind === 'gear' && !c.relic).map((c) => c.id));
    s.shopDeck = plain.slice(0, 12).concat(shuffle(s, plain.slice(12).concat(CARDS.filter((c) => c.relic).map((c) => c.id))));
    s.shop = s.shopDeck.splice(0, 4);
    s.mercRow = shuffle(s, CARDS.filter((c) => c.kind === 'merc').map((c) => c.id)).slice(0, n + 1);
    s.start = 0; // hero 1 starts every round; play goes around the table in seat order, as in Splendor
    if (s.ending === 'quest') { const keys = ['seal', 'stone', 'blades', 'paths', 'rounded']; s.quest = keys[Math.floor(rnd(s) * keys.length)]; }
    else s.quest = s.ending;
    if (QUESTS[s.quest].battle) { const a = shuffle(s, ATTRS.slice()); s.gatewright = { [a[0]]: 9, [a[1]]: 6, [a[2]]: 5 }; }
    say(s, 'The portal hums. Quest: ' + QUESTS[s.quest].name + '. ' + QUESTS[s.quest].text, 'phase');
    return s;
  }

  // ── derived ──
  const P = (s) => s.players[s.cur];
  function attrs(p) {
    const a = { str: START, dex: START, spd: START, wis: START, hp: START };
    for (const id of p.gear) for (const [k, v] of Object.entries(BY_ID[id].fx)) a[k] += v;
    for (const id of p.trophies) a[BY_ID[id].loot] += BY_ID[id].lootN;
    return a;
  }
  const gems = (p) => p.trophies.reduce((n, id) => n + BY_ID[id].gems, 0) + p.gear.reduce((n, id) => n + (BY_ID[id].gems || 0), 0) + p.mercs.length * MERC_GEMS;
  const stones = (p) => p.trophies.filter((id) => BY_ID[id].stone).length;
  const coinCount = (p) => COLORS.reduce((n, k) => n + p.tokens[k], 0) + p.tokens.gold;
  const cardCount = (p) => p.gear.length + p.trophies.length;
  const meets = (a, req) => Object.entries(req).every(([k, v]) => a[k] >= v);
  const shortBy = (a, req) => Object.entries(req).reduce((n, [k, v]) => n + Math.max(0, v - a[k]), 0);
  function questDone(s, p) {
    const q = QUESTS[s.quest], a = attrs(p);
    if (gems(p) < q.gems) return false;
    if (q.stones && stones(p) < q.stones) return false;
    if (q.mercs && p.mercs.length < q.mercs) return false;
    if (q.everyRow && ![1, 2, 3].every((t) => p.trophies.some((id) => BY_ID[id].tier === t))) return false;
    if (q.allAttr && !ATTRS.every((k) => a[k] >= q.allAttr)) return false;
    return true;
  }
  const onTable = (s, id) => s.shop.includes(id) || [1, 2, 3].some((t) => s.rows[t].includes(id));
  const ownHeld = (s, id) => P(s).held.includes(id);
  function removeCard(s, id) {
    let i = s.shop.indexOf(id);
    if (i >= 0) { if (s.shopDeck.length) s.shop[i] = s.shopDeck.shift(); else s.shop.splice(i, 1); return; }
    for (const t of [1, 2, 3]) {
      i = s.rows[t].indexOf(id);
      if (i >= 0) { if (s.decks[t].length) s.rows[t][i] = s.decks[t].shift(); else s.rows[t].splice(i, 1); return; }
    }
    const h = P(s).held; i = h.indexOf(id); if (i >= 0) h.splice(i, 1);
  }
  function pay(s, p, coins) {
    for (const [k, v] of Object.entries(coins)) { p.tokens[k] -= v; s.supply[k] += v; }
  }

  // Gear price: each attribute point takes 1 off that colour. Gold covers any gap.
  function gearPrice(p, card) {
    const a = attrs(p), coins = {}, need = {};
    let gold = 0;
    for (const k of COLORS) {
      need[k] = Math.max(0, (card.cost[k] || 0) - (a[ATTR_OF[k]] - START));
      coins[k] = Math.min(need[k], p.tokens[k]);
      gold += need[k] - coins[k];
    }
    coins.gold = gold;
    return { need, coins, ok: gold <= p.tokens.gold };
  }
  // Mobs are taken with stats alone: no coins can make up the difference.
  function huntPlan(p, card) {
    const a = attrs(p);
    const short = Object.entries(card.req).reduce((n, [k, v]) => n + Math.max(0, v - a[k]), 0);
    return { ok: short === 0, short };
  }

  // ── actions: exactly one per turn ──
  // Splendor's purse rule: you may always take coins; if that puts you over PURSE you give back the extra.
  // `back` lists the coins returned. Left out (computer heroes), the engine returns the coins you hold most of.
  const overBy = (p, colors) => Math.max(0, coinCount(p) + colors.length - PURSE);
  function autoBack(p, colors) {
    const left = { ...p.tokens }; for (const k of colors) left[k]++;
    const back = [];
    for (let n = overBy(p, colors); n > 0; n--) {
      const k = [...COLORS, 'gold'].filter((c) => left[c] > 0 && c !== 'gold').sort((x, y) => left[y] - left[x] - (colors.includes(y) - colors.includes(x)))[0] || 'gold';
      left[k]--; back.push(k);
    }
    return back;
  }
  function canTake(s, colors, back) {
    if (s.over || !colors.length) return false;
    const p = P(s), distinct = new Set(colors).size;
    if (colors.some((k) => !COLORS.includes(k) || s.supply[k] < 1)) return false;
    if (colors.length === 2 && distinct === 1) { if (s.supply[colors[0]] < 4) return false; }
    else {
      if (distinct !== colors.length || colors.length > 3) return false;
      // fewer than 3 only when fewer colours are left in the bank
      if (colors.length < 3 && colors.length !== Math.min(3, COLORS.filter((k) => s.supply[k] > 0).length)) return false;
    }
    if (back === undefined) return true;
    if (back.length !== overBy(p, colors)) return false;
    const have = { ...p.tokens }; for (const k of colors) have[k]++;
    for (const k of back) if (!(have[k]-- > 0)) return false;
    return true;
  }
  function take(s, colors, back) {
    if (!canTake(s, colors, back)) return false;
    const p = P(s);
    const ret = back === undefined ? autoBack(p, colors) : back;
    for (const k of colors) { p.tokens[k]++; s.supply[k]--; }
    for (const k of ret) { p.tokens[k]--; s.supply[k]++; }
    say(s, p.name + ' took ' + colors.join(', ') + (ret.length ? ' and gave back ' + ret.join(', ') : '') + '.');
    s.last = { who: s.cur, what: 'take', colors, back: ret }; ev(s, s.last);
    return endTurn(s);
  }
  function canBuy(s, id) {
    const c = BY_ID[id];
    return !s.over && c && c.kind === 'gear' && (onTable(s, id) || ownHeld(s, id)) && gearPrice(P(s), c).ok;
  }
  function buy(s, id) {
    if (!canBuy(s, id)) return false;
    const p = P(s), c = BY_ID[id];
    pay(s, p, gearPrice(p, c).coins);
    removeCard(s, id); p.gear.push(id);
    say(s, p.name + ' bought ' + c.name + '.', 'good');
    s.last = { who: s.cur, what: 'buy', id }; ev(s, s.last);
    return endTurn(s);
  }
  function canHunt(s, id) {
    const c = BY_ID[id];
    return !s.over && c && c.kind === 'mob' && (onTable(s, id) || ownHeld(s, id)) && huntPlan(P(s), c).ok;
  }
  function hunt(s, id) {
    if (!canHunt(s, id)) return false;
    const p = P(s), c = BY_ID[id];
    removeCard(s, id); p.trophies.push(id);
    // coins dropped come from the bank, up to what is left and what your purse can hold
    const got = {};
    if (c.drop) for (const [k, n] of Object.entries(c.drop)) {
      const g = Math.min(n, s.supply[k], PURSE - coinCount(p));
      if (g > 0) { p.tokens[k] += g; s.supply[k] -= g; got[k] = g; }
    }
    say(s, p.name + ' hunted the ' + c.name + ': +' + c.lootN + ' ' + c.loot.toUpperCase() + (c.gems ? ', ' + c.gems + ' gem' + (c.gems > 1 ? 's' : '') : '') +
      Object.entries(got).map(([k, g]) => ', ' + g + ' ' + k).join('') + (c.stone ? ', and a Portal Stone' : '') + '.', 'good');
    s.last = { who: s.cur, what: 'hunt', id, got }; ev(s, s.last);
    return endTurn(s);
  }
  function canHold(s, id) {
    if (s.over || P(s).held.length >= HOLD_MAX) return false;
    if (typeof id === 'string') { const t = +id.slice(4); return id.startsWith('deck') && s.decks[t] && s.decks[t].length > 0; }
    return onTable(s, id);
  }
  function hold(s, id) {
    if (!canHold(s, id)) return false;
    const p = P(s);
    let card;
    if (typeof id === 'string') { card = s.decks[+id.slice(4)].shift(); } else { card = id; removeCard(s, id); }
    p.held.push(card);
    const gold = s.supply.gold > 0 && coinCount(p) < PURSE;
    if (gold) { p.tokens.gold++; s.supply.gold--; }
    say(s, p.name + ' held ' + (typeof id === 'string' ? 'a card from the deck' : BY_ID[card].name) + (gold ? ' and took a gold coin.' : '.'));
    s.last = { who: s.cur, what: 'hold', id: card, blind: typeof id === 'string' }; ev(s, s.last);
    return endTurn(s);
  }
  // Only if no other action is possible.
  function pass(s) {
    if (s.over || legalMoves(s).length) return false;
    say(s, P(s).name + ' has nothing to do and passes.');
    s.last = { who: s.cur, what: 'pass' }; ev(s, s.last);
    s.passes = (s.passes || 0) + 1;
    if (s.passes >= s.players.length) { say(s, 'Nobody can act. The night ends here.', 'phase'); finish(s); return true; }
    return endTurn(s);
  }

  function endTurn(s) {
    if (!s.last || s.last.what !== 'pass') s.passes = 0;
    // If two full rounds go by where every hero only swaps coins at a full purse (or passes), nothing can move any more:
    // the game ends there.
    const stuck = s.last && (s.last.what === 'pass' || (s.last.what === 'take' && s.last.back && s.last.back.length));
    s.idle = stuck ? (s.idle || 0) + 1 : 0;
    if (s.idle >= 2 * s.players.length) { say(s, 'Two rounds of only swapping coins. The portal gutters out.', 'phase'); finish(s); return true; }
    const p = P(s), a = attrs(p);
    const m = s.mercRow.find((id) => meets(a, BY_ID[id].req));
    if (m) { s.mercRow.splice(s.mercRow.indexOf(m), 1); p.mercs.push(m); ev(s, { who: s.cur, what: 'merc', id: m }); say(s, BY_ID[m].name + ' joins ' + p.name + ': +' + MERC_GEMS + ' gems.', 'good'); }
    if (p.doneAt === null && questDone(s, p)) {
      p.doneAt = s.turn; ev(s, { who: s.cur, what: 'done' });
      if (!s.finalRound) {
        s.finalRound = true; s.triggeredBy = s.cur;
        say(s, p.name + ' completes the quest! Everyone else finishes this round.', 'phase');
      } else say(s, p.name + ' completes the quest too.', 'phase');
    }
    s.turn++;
    s.cur = (s.cur + 1) % s.players.length;
    if (s.cur === s.start) {
      s.round++;
      if (s.finalRound) return finish(s), true;
    }
    return true;
  }
  function finish(s) {
    s.over = true;
    if (s.gatewright) {
      for (const p of s.players) if (meets(attrs(p), s.gatewright)) { p.bonus = 6; say(s, 'The Gatewright yields to ' + p.name + ': +6 gems.', 'good'); }
    }
    const score = (p) => gems(p) + (p.bonus || 0);
    // Heroes who completed the quest rank first; then most gems; then fewest cards (Splendor's tiebreak).
    s.ranking = s.players.map((p, i) => ({ i, done: p.doneAt !== null, gems: score(p), cards: cardCount(p) }))
      .sort((x, y) => (y.done - x.done) || (y.gems - x.gems) || (x.cards - y.cards));
    say(s, s.players[s.ranking[0].i].name + ' shuts the portal and wins.', 'phase');
  }

  function legalMoves(s) {
    if (s.over) return [];
    const out = [], p = P(s);
    for (const id of [...s.shop, ...[1, 2, 3].flatMap((t) => s.rows[t]), ...p.held]) {
      if (canBuy(s, id)) out.push({ act: 'buy', id });
      if (canHunt(s, id)) out.push({ act: 'hunt', id });
    }
    const avail = COLORS.filter((k) => s.supply[k] > 0);
    const n = Math.min(3, avail.length);
    if (n > 0) out.push({ act: 'take', colors: avail.slice(0, n) });
    for (const k of COLORS) if (canTake(s, [k, k])) out.push({ act: 'take', colors: [k, k] });
    if (p.held.length < HOLD_MAX) for (const id of [...s.shop, ...[1, 2, 3].flatMap((t) => s.rows[t])]) out.push({ act: 'hold', id });
    return out;
  }

  // ── a simple computer hero, used by the table and by sim.js ──
  function botValueGear(p, c, target, s) {
    const a = attrs(p), floor = s && QUESTS[s.quest].allAttr;
    let v = 0;
    for (const [k, n] of Object.entries(c.fx)) {
      v += n + Math.min(n, Math.max(0, (target ? target.req[k] || 0 : 0) - a[k])) * 3;
      if (floor) v += Math.min(n, Math.max(0, floor - a[k])) * 3;
    }
    return v + (c.gems || 0) * 2;
  }
  function botTarget(s, p) {
    const a = attrs(p), needStone = QUESTS[s.quest].stones && !stones(p);
    const pool = [...[1, 2, 3].flatMap((t) => s.rows[t]), ...p.held].map((id) => BY_ID[id]).filter((c) => c.kind === 'mob');
    const val = (c) => (c.gems + 0.6 + (needStone && c.stone && gems(p) >= 8 ? 6 : 0)) / (shortBy(a, c.req) + 1);
    return pool.sort((x, y) => val(y) - val(x))[0];
  }
  function botMove(s) {
    if (s.over) return false;
    const p = P(s), target = botTarget(s, p);
    const hunts = legalMoves(s).filter((m) => m.act === 'hunt').map((m) => BY_ID[m.id]);
    const needStone = QUESTS[s.quest].stones && !stones(p);
    if (hunts.length) {
      const worth = (c) => (c.stone && needStone ? 10 : 0) + c.gems * 1.5 + (c.drop ? Object.values(c.drop)[0] * 0.4 : 0) + (c.lootN || 1) * 0.5;
      hunts.sort((x, y) => worth(y) - worth(x));
      return hunt(s, hunts[0].id);
    }
    const buys = legalMoves(s).filter((m) => m.act === 'buy').map((m) => BY_ID[m.id]).sort((x, y) => botValueGear(p, y, target, s) - botValueGear(p, x, target, s));
    if (buys.length && botValueGear(p, buys[0], target, s) >= 3) return buy(s, buys[0].id);
    // save coins toward useful gear it can actually finish paying for (the coins must exist in the bank or its purse)
    const missing = (c) => { const need = gearPrice(p, c).need; let m = 0, bad = false;
      for (const k of COLORS) { const lack = Math.max(0, need[k] - p.tokens[k]); m += lack; if (lack > s.supply[k] + p.tokens.gold) bad = true; }
      return bad ? 99 : Math.max(0, m - p.tokens.gold); };
    const want = [...s.shop, ...p.held].map((id) => BY_ID[id]).filter((c) => c.kind === 'gear' && missing(c) < 99)
      .sort((x, y) => botValueGear(p, y, target, s) / (1 + missing(y)) - botValueGear(p, x, target, s) / (1 + missing(x)))[0];
    if (want) {
      const need = gearPrice(p, want).need;
      // give back coins it holds beyond what this gear needs, never the ones it is taking
      const backFor = (cols) => { const left = { ...p.tokens }; for (const k of cols) left[k]++; const out = [];
        for (let n = overBy(p, cols); n > 0; n--) {
          const k = COLORS.filter((c) => left[c] > 0).sort((x, y) => ((left[y] - (need[y] || 0)) - (left[x] - (need[x] || 0))) || (cols.includes(x) - cols.includes(y)))[0] || 'gold';
          left[k]--; out.push(k);
        } return out; };
      const lack = COLORS.filter((k) => need[k] > p.tokens[k] && s.supply[k] > 0).sort((x, y) => (need[y] - p.tokens[y]) - (need[x] - p.tokens[x]));
      const useful = (cols) => { const back = backFor(cols); return cols.filter((k) => need[k] > p.tokens[k]).length > back.filter((k) => need[k] > 0).length; };
      if (lack.length === 1 && need[lack[0]] - p.tokens[lack[0]] >= 2 && canTake(s, [lack[0], lack[0]]) && useful([lack[0], lack[0]])) return take(s, [lack[0], lack[0]], backFor([lack[0], lack[0]]));
      const pick = lack.slice(0, 3);
      for (const k of shuffle(s, COLORS.slice())) if (pick.length < 3 && !pick.includes(k) && s.supply[k] > 0) pick.push(k);
      for (let n = pick.length; n > 0; n--) if (canTake(s, pick.slice(0, n)) && useful(pick.slice(0, n))) return take(s, pick.slice(0, n), backFor(pick.slice(0, n)));
    }
    if (buys.length) return buy(s, buys[0].id);
    if (hunts.length) return hunt(s, hunts[0].id);
    if (target && canHold(s, target.id) && !p.held.includes(target.id)) return hold(s, target.id);
    const any = legalMoves(s)[0];
    if (!any) return pass(s);
    return any.act === 'take' ? take(s, any.colors) : any.act === 'hold' ? hold(s, any.id) : any.act === 'buy' ? buy(s, any.id) : hunt(s, any.id);
  }

  // Is this saved game usable with the current cards and rules?
  function validSave(s) {
    try {
      if (!s || s.cardset !== CARDSET || !Array.isArray(s.players) || !s.supply || s.start === undefined || !QUESTS[s.quest]) return false;
      const is = (id, kind) => BY_ID[id] && BY_ID[id].kind === kind;
      const mobs = [1, 2, 3].flatMap((t) => s.rows[t].concat(s.decks[t]));
      if (!mobs.every((id) => is(id, 'mob')) || !s.shop.concat(s.shopDeck).every((id) => is(id, 'gear')) || !s.mercRow.every((id) => is(id, 'merc'))) return false;
      return s.players.every((p) => p.gear.every((id) => is(id, 'gear')) && p.trophies.every((id) => is(id, 'mob')) && p.mercs.every((id) => is(id, 'merc')) && p.held.every((id) => BY_ID[id]));
    } catch (e) { return false; }
  }

  const api = { CARDSET, validSave, ATTRS, COLORS, COIN_OF, ATTR_OF, PURSE, HOLD_MAX, START, MERC_GEMS, GOAL, CARDS, BY_ID, QUESTS, ENDINGS,
    newGame, P, attrs, overBy, autoBack, gems, stones, coinCount, cardCount, meets, shortBy, questDone, gearPrice, huntPlan,
    canTake, take, canBuy, buy, canHunt, hunt, canHold, hold, pass, legalMoves, botMove };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HHH = api;
})(typeof self !== 'undefined' ? self : this);
