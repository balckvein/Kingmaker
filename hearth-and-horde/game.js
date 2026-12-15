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
      units: [], queue: [], board: null, hero: null, turn: null, nextUnit: 1, clear: false, result: null, log: [],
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
    st.moves = 2 + Math.floor(st.spd / 2);
    st.strikes = 1 + Math.floor(st.spd / 4);
    st.casts = 1 + Math.floor(st.wis / 4);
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

  // ── night: a 5×7 board of path cards. Portal on the top row, house on the bottom row. ──
  const ROWS = 7, COLS = 5, PORTAL = { r: 0, c: 2 }, HOME = { r: 6, c: 2 }, SIGHT = 3, SPELL_RANGE = 3;
  const DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const key = (r, c) => r * COLS + c;
  const inside = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;
  const cheb = (a, b) => Math.max(Math.abs(a.r - b.r), Math.abs(a.c - b.c));
  const isRock = (s, r, c) => s.board.rocks.includes(key(r, c));
  const unitAt = (s, r, c) => s.units.find((u) => u.r === r && u.c === c);
  const heroOn = (s, r, c) => s.hero.r === r && s.hero.c === c;
  const isHome = (r, c) => r === HOME.r && c === HOME.c;
  const living = (u) => (u.kind === 'blip' ? u.enemies.length : u.boss ? 0 : 1);

  // Breadth-first distances over orthogonal steps from `from`, through tiles `ok` allows.
  function bfs(from, ok) {
    const dist = new Map([[key(from.r, from.c), 0]]), prev = new Map(), q = [[from.r, from.c]];
    while (q.length) {
      const [r, c] = q.shift(), d = dist.get(key(r, c));
      for (const [dr, dc] of DIRS4) {
        const nr = r + dr, nc = c + dc, k = key(nr, nc);
        if (!inside(nr, nc) || dist.has(k) || !ok(nr, nc)) continue;
        dist.set(k, d + 1); prev.set(k, key(r, c)); q.push([nr, nc]);
      }
    }
    return { dist, prev };
  }
  // Line of sight: within SIGHT squares and no rock on the line between the two tile centres.
  function sees(s, a, b) {
    const n = cheb(a, b);
    if (n > SIGHT) return false;
    for (let i = 1; i < n * 4; i++) {
      const t = i / (n * 4), r = Math.round(a.r + (b.r - a.r) * t), c = Math.round(a.c + (b.c - a.c) * t);
      if (!(r === a.r && c === a.c) && !(r === b.r && c === b.c) && isRock(s, r, c)) return false;
    }
    return true;
  }
  const heroFree = (s) => (r, c) => !isRock(s, r, c) && !unitAt(s, r, c);
  function reach(s) { // tiles the hero can walk to this turn, with the path to each
    const { dist, prev } = bfs(s.hero, heroFree(s)), out = {};
    for (const [k, d] of dist) {
      if (d === 0 || d > s.turn.moves) continue;
      const path = [];
      for (let x = k; x !== key(s.hero.r, s.hero.c); x = prev.get(x)) path.unshift({ r: Math.floor(x / COLS), c: x % COLS });
      out[k] = path;
    }
    return out;
  }
  function canHit(s, u, mode) {
    if (!u || u.kind !== 'foe' || !s.turn || (mode === 'spell' ? s.turn.casts : s.turn.strikes) <= 0) return false;
    return mode === 'spell' ? cheb(s.hero, u) <= SPELL_RANGE && sees(s, s.hero, u) : cheb(s.hero, u) <= 1;
  }

  function makeEnemy(s, type, n) {
    const b = ENEMY_TYPES[type];
    const hp = Math.round(b.hp * (1 + 0.2 * (n - 1)));
    return { type, name: b.name, hint: b.hint, hp, maxHp: hp, dmg: b.dmg + Math.floor((n - 1) / 3),
      armor: b.armor ? b.armor + Math.floor((n - 1) / 5) : 0, ward: b.ward ? b.ward + Math.floor((n - 1) / 5) : 0,
      dodge: b.dodge + Math.floor((n - 1) / 5), spd: b.spd + Math.floor((n - 1) / 4) };
  }
  function makeBoss() {
    return { type: 'boss', name: 'The Gatewright', hint: 'Master of the portal', hp: 120, maxHp: 120, dmg: 10, armor: 3, ward: 3, dodge: 2, spd: 1, boss: true };
  }
  const houseDmgPer = (n) => 1 + Math.floor((n - 1) / 5);
  const stride = (u) => (u.kind === 'foe' && !u.boss && u.spd >= 2 ? 2 : 1);

  function makeBoard(s) {
    for (;;) {
      const rocks = [];
      while (rocks.length < 4) {
        const r = rint(s, 1, ROWS - 2), c = rint(s, 0, COLS - 1), k = key(r, c);
        if (!rocks.includes(k) && cheb({ r, c }, HOME) > 1 && cheb({ r, c }, PORTAL) > 1) rocks.push(k);
      }
      const { dist } = bfs(PORTAL, (r, c) => !rocks.includes(key(r, c)));
      if (dist.size === ROWS * COLS - rocks.length) return { rocks };
    }
  }
  function newTurn(s) {
    const st = stats(s);
    s.turn = { n: (s.turn ? s.turn.n : 0) + 1, moves: st.moves, strikes: st.strikes, casts: st.casts };
  }
  function endMerchant(s) {
    if (s.phase !== 'merchant') return false;
    const n = s.day, st = stats(s);
    const count = Math.min(6, 2 + Math.floor(n / 3));
    const types = n >= 3 ? ['imp', 'ghoul', 'ironhide', 'wraith'] : ['imp', 'ghoul'];
    const sizes = n <= 3 ? [1, 1, 1, 2, 2, 3] : n <= 7 ? [1, 1, 2, 2, 3] : [1, 2, 2, 3, 3];
    s.queue = [];
    for (let i = 0; i < count; i++) {
      const size = pick(s, sizes), enemies = [];
      for (let j = 0; j < size; j++) enemies.push(makeEnemy(s, pick(s, types), n));
      s.queue.push({ enemies, scouted: i < st.scout });
    }
    s.board = makeBoard(s); s.units = []; s.hero = { ...HOME }; s.turn = null; s.clear = false; s.bossTried = false;
    s.phase = 'night';
    say(s, 'Night ' + n + '. The portal stirs: ' + count + ' shapes will come through.' + (n >= BOSS_MARCH_DAY ? ' The Gatewright marches with them.' : ''), 'phase');
    newTurn(s); spawn(s);
    return true;
  }
  function spawn(s) {
    if (!s.queue.length || unitAt(s, PORTAL.r, PORTAL.c) || heroOn(s, PORTAL.r, PORTAL.c)) return;
    const b = s.queue.shift();
    s.units.push({ id: 'u' + s.nextUnit++, kind: 'blip', r: PORTAL.r, c: PORTAL.c, enemies: b.enemies, scouted: b.scouted });
    say(s, 'A blip slides out of the portal.');
    reveal(s);
  }
  // Any blip the hero can see resolves into the creatures it was hiding.
  function reveal(s) {
    for (const u of s.units.slice()) {
      if (u.kind !== 'blip' || !sees(s, s.hero, u)) continue;
      s.units.splice(s.units.indexOf(u), 1);
      const spots = [...bfs(u, (r, c) => !isRock(s, r, c) && !unitAt(s, r, c) && !heroOn(s, r, c)).dist.keys()];
      u.enemies.forEach((e, i) => {
        if (i >= spots.length) return;
        s.units.push({ id: 'u' + s.nextUnit++, kind: 'foe', r: Math.floor(spots[i] / COLS), c: spots[i] % COLS, ...e });
      });
      say(s, 'In sight: ' + u.enemies.map((e) => e.name).join(', ') + '.', 'bad');
    }
  }
  function step(s, r, c) {
    if (s.phase !== 'night' || !s.turn || s.turn.moves <= 0 || cheb(s.hero, { r, c }) !== 1 ||
      (r !== s.hero.r && c !== s.hero.c) || !inside(r, c) || isRock(s, r, c) || unitAt(s, r, c)) return false;
    const before = s.units.length;
    s.hero = { r, c }; s.turn.moves--;
    reveal(s);
    return { ok: true, revealed: s.units.filter((u) => u.kind === 'foe').length > 0 && s.units.length !== before };
  }
  function attack(s, mode, id) {
    const u = s.units.find((x) => x.id === id);
    if (s.phase !== 'night' || !canHit(s, u, mode)) return false;
    const st = stats(s);
    if (mode === 'spell') s.turn.casts--; else s.turn.strikes--;
    if (mode === 'spell') {
      const d = Math.max(1, st.spell.dmg + st.wis - u.ward);
      u.hp -= d; say(s, st.spell.name + ' burns the ' + u.name + ' for ' + d + '.', 'good');
    } else if (rnd(s) < hitChance(st, u)) {
      const d = Math.max(1, rint(s, st.weapon.min, st.weapon.max) + st.str - u.armor);
      u.hp -= d; say(s, st.weapon.name + ' hits the ' + u.name + ' for ' + d + '.', 'good');
    } else say(s, 'Your ' + st.weapon.name + ' misses the ' + u.name + '.');
    s.lastHit = { id, t: s.log.length };
    if (u.hp <= 0) {
      s.units.splice(s.units.indexOf(u), 1);
      if (u.boss) { s.phase = 'over'; s.result = 'win'; say(s, 'The Gatewright falls and the portal folds shut. Your land is safe.', 'phase'); return true; }
      s.gems++; s.kills++;
      say(s, u.name + ' dies and leaves a soul gem.', 'good');
      checkClear(s);
    }
    return true;
  }
  function checkClear(s) {
    if (!s.clear && !s.queue.length && !s.units.length) { s.clear = true; say(s, 'The path is quiet. The portal still hums.', 'phase'); }
  }
  // The horde's turn: every creature closes on the hero and strikes; blips creep toward the house.
  function endTurn(s) {
    if (s.phase !== 'night' || !s.turn) return false;
    const st = stats(s);
    const order = s.units.slice().sort((a, b) => (a.kind === 'blip') - (b.kind === 'blip') || cheb(a, s.hero) - cheb(b, s.hero));
    for (const u of order) {
      if (!s.units.includes(u) || s.phase !== 'night') continue;
      const goal = u.kind === 'blip' ? HOME : s.hero;
      const ok = (r, c) => !isRock(s, r, c) && (!unitAt(s, r, c) || unitAt(s, r, c) === u) && (u.kind !== 'blip' || !heroOn(s, r, c));
      for (let m = 0; m < stride(u); m++) {
        if (u.kind === 'foe' && cheb(u, s.hero) <= 1) break;
        const { dist } = bfs(goal, (r, c) => ok(r, c) || (r === goal.r && c === goal.c));
        let best = null, bd = dist.get(key(u.r, u.c)) ?? 99;
        for (const [dr, dc] of DIRS4) {
          const nr = u.r + dr, nc = u.c + dc;
          if (!inside(nr, nc) || !ok(nr, nc) || heroOn(s, nr, nc)) continue;
          const d = dist.get(key(nr, nc)) ?? 99;
          if (d < bd) { bd = d; best = [nr, nc]; }
        }
        if (!best) break;
        u.r = best[0]; u.c = best[1];
        if (u.kind === 'blip' && isHome(u.r, u.c)) {
          const d = u.enemies.length * houseDmgPer(s.day);
          s.house = Math.max(0, s.house - d);
          s.units.splice(s.units.indexOf(u), 1);
          say(s, 'Something forces the shutters and batters the house for ' + d + ', then slinks off.', 'bad');
          if (s.house <= 0) return endNight(s), true;
          checkClear(s);
          break;
        }
      }
      if (u.kind === 'foe' && s.units.includes(u) && cheb(u, s.hero) <= 1) {
        if (rnd(s) < st.dodge) say(s, 'You dodge the ' + u.name + '.');
        else {
          const d = Math.max(1, u.dmg - st.def);
          s.hp = Math.max(0, s.hp - d); say(s, u.name + ' hits you for ' + d + '.', 'bad');
          if (s.hp <= 0) return knockout(s), true;
        }
      }
    }
    reveal(s);
    spawn(s);
    newTurn(s);
    checkClear(s);
    return true;
  }
  function challengeBoss(s) {
    if (s.phase !== 'night' || !s.clear || s.bossTried) return false;
    s.bossTried = true; s.clear = false;
    const spot = heroOn(s, PORTAL.r, PORTAL.c) ? { r: 1, c: 2 } : PORTAL;
    s.units.push({ id: 'u' + s.nextUnit++, kind: 'foe', r: spot.r, c: spot.c, ...makeBoss() });
    say(s, 'The Gatewright steps out of the portal.', 'bad');
    return true;
  }
  // Everything still out there takes it out on the house.
  function ransack(s, extra) {
    const n = s.units.reduce((a, u) => a + living(u), 0); // blips still in the portal stay there at dawn
    let d = n * houseDmgPer(s.day) + (extra || 0);
    if (s.day >= BOSS_MARCH_DAY) d += BOSS_HOUSE_DMG;
    if (d > 0) { s.house = Math.max(0, s.house - d); say(s, 'The horde batters your house for ' + d + '.', 'bad'); }
    endNight(s);
  }
  function knockout(s) {
    say(s, 'You go down and crawl home through the dark.', 'bad');
    s.hp = Math.ceil(stats(s).maxHp / 2) - stats(s).rec; // dawn recovery brings this back to half
    ransack(s, 2);
  }
  function barDoor(s) {
    if (s.phase !== 'night' || !(s.clear || isHome(s.hero.r, s.hero.c))) return false;
    say(s, s.clear ? 'You head home to bed.' : 'You bar the door and wait for dawn.');
    ransack(s, 0); return true;
  }
  function endNight(s) {
    s.units = []; s.queue = []; s.turn = null; s.clear = false;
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
    ROWS, COLS, PORTAL, HOME, SIGHT, SPELL_RANGE, key, cheb, sees, reach, canHit, isRock, unitAt, isHome,
    newGame, stats, hitChance, expected, tokenCount, price, gatherOk, gather, repair, skipGather,
    buy, reserve, endMerchant, step, attack, endTurn, challengeBoss, barDoor, houseDmgPer, makeBoss };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HH = api;
})(typeof self !== 'undefined' ? self : this);
