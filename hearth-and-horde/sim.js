// Balance check: a simple greedy bot plays many seeded games.  Run: node sim.js [games]
const G = require('./game.js');

// How much the bot wants a card (rough combat value per effective coin).
function value(s, card) {
  const st = G.stats(s), f = card.fx;
  let v = (f.str || 0) * 3 + (f.dex || 0) * 2.5 + (f.spd || 0) * 2.5 + (f.wis || 0) * 3 + (f.hp || 0) * 0.5 + (f.rec || 0) * 1.5;
  if (f.w) v += Math.max(0, (f.w[0] + f.w[1]) / 2 - (st.weapon.min + st.weapon.max) / 2) * 3;
  if (f.s) v += Math.max(0, f.s - st.spell.dmg) * 2.5;
  if (f.def) v += Math.max(0, f.def - st.def) * 5;
  return v + 1; // every card is also a discount
}
function shortfall(s, card) {
  const p = G.price(s, card);
  return p.gold - s.tokens.gold + Math.max(0, card.gems - s.gems) * 3;
}
function offers(s) {
  return [...s.rows[1], ...s.rows[2], ...s.rows[3], ...s.reserved].map((id) => G.CARD_BY_ID[id]);
}
function target(s) {
  const pool = offers(s).filter((k) => k.gems <= s.gems + 1);
  if (G.tokenCount(s) >= 8) return pool.filter((k) => k.gems <= s.gems).sort((a, b) => shortfall(s, a) - shortfall(s, b))[0];
  return pool
    .sort((a, b) => value(s, b) / (shortfall(s, b) + 3) - value(s, a) / (shortfall(s, a) + 3))[0];
}
function dangerOf(s, enemies) {
  // rounds to clear × damage per round, crude
  const st = G.stats(s);
  let dmgTaken = 0, alive = enemies.filter((e) => e.hp > 0).map((e) => ({ ...e }));
  while (alive.length && dmgTaken < 999) {
    for (const [mode, k] of [['weapon', st.strikes], ['spell', st.casts]]) for (let a = 0; a < k && alive.length; a++) {
      alive.sort((x, y) => x.hp - y.hp);
      const e = alive[0];
      e.hp -= G.expected(st, e, mode);
      if (e.hp <= 0) alive.shift();
    }
    for (const e of alive) dmgTaken += (1 - st.dodge) * Math.max(1, e.dmg - st.def);
  }
  return dmgTaken;
}
function hitAll(s) {
  const st = G.stats(s);
  for (;;) {
    let best = null;
    for (const u of s.units) for (const m of ['weapon', 'spell']) {
      if (!G.canHit(s, u, m)) continue;
      const v = G.expected(st, u, m) + (G.expected(st, u, m) >= u.hp ? 50 : 0);
      if (!best || v > best.v) best = { v, m, id: u.id };
    }
    if (!best) return;
    G.attack(s, best.m, best.id);
    if (s.phase !== 'night') return;
  }
}
function walkToward(s, goal, stopAt) {
  const opts = G.reach(s);
  let best = null, bd = G.cheb(s.hero, goal);
  for (const path of Object.values(opts)) {
    const end = path[path.length - 1], d = G.cheb(end, goal);
    if (d >= stopAt && (d < bd || (d === bd && best && path.length < best.length))) { bd = d; best = path; }
  }
  if (best) for (const p of best) { const r = G.step(s, p.r, p.c); if (!r || r.revealed) break; }
}
function nightTurn(s, caution) {
  const st = G.stats(s);
  if (s.clear) {
    if (!s.bossTried && (dangerOf(s, [G.makeBoss()]) < s.hp * 0.95 || s.day >= G.BOSS_MARCH_DAY)) G.challengeBoss(s);
    else G.barDoor(s);
    return;
  }
  const foes = s.units.filter((u) => u.kind === 'foe');
  const home = G.isHome(s.hero.r, s.hero.c);
  const incoming = foes.filter((u) => G.cheb(u, s.hero) <= 3).reduce((a, u) => a + Math.max(1, u.dmg - st.def), 0);
  if ((s.hp < st.maxHp * caution * 0.4 || incoming >= s.hp) && !foes.some((u) => u.boss)) {
    if (home) { G.barDoor(s); return; }
    walkToward(s, G.HOME, 0);
    if (G.isHome(s.hero.r, s.hero.c) && s.hp < st.maxHp * caution * 0.3) { G.barDoor(s); return; }
    hitAll(s); if (s.phase === 'night') G.endTurn(s); return;
  }
  hitAll(s);
  if (s.phase !== 'night') return;
  const targets = s.units.slice().sort((a, b) => G.cheb(a, s.hero) - G.cheb(b, s.hero));
  if (targets.length) walkToward(s, targets[0], targets[0].kind === 'foe' ? 1 : 0);
  hitAll(s);
  if (s.phase === 'night' && !s.clear) G.endTurn(s);
}
function play(seed, caution) {
  const s = G.newGame(seed);
  let guard = 0;
  while (s.phase !== 'over' && guard++ < 5000) {
    if (s.phase === 'gather') {
      const t = target(s);
      const need = t ? G.price(s, t).need : {};
      const want = G.COLORS.map((k) => [k, (need[k] || 0) - s.tokens[k]]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
      let colors;
      if (s.house <= 8) { if (G.repair(s)) continue; }
      if (want.length === 1 && want[0][1] >= 2) colors = [want[0][0], want[0][0]];
      else {
        colors = want.slice(0, 3).map((x) => x[0]);
        for (const k of G.COLORS) if (colors.length < 3 && !colors.includes(k)) colors.push(k);
      }
      while (colors.length && !G.gatherOk(s, colors)) colors.pop();
      if (!colors.length || !G.gather(s, colors)) G.skipGather(s);
    } else if (s.phase === 'merchant') {
      const can = offers(s).filter((k) => G.price(s, k).ok).sort((a, b) => value(s, b) - value(s, a))[0];
      if (can) { G.buy(s, can.id); continue; }
      const t = target(s);
      if (t && !s.reservedToday && !s.reserved.includes(t.id) && s.reserved.length < 3) G.reserve(s, t.id);
      G.endMerchant(s);
    } else if (s.phase === 'night') nightTurn(s, caution);
  }
  return s;
}

if (require.main === module) main();
module.exports = { play };
function main() {
const N = +process.argv[2] || 2000;
for (const caution of [0.5, 0.75, 0.9]) {
  let wins = 0, days = 0, loseDays = 0, owned = 0;
  const hist = {};
  for (let i = 0; i < N; i++) {
    const s = play(i + 1, caution);
    if (s.result === 'win') { wins++; days += s.day; hist[s.day] = (hist[s.day] || 0) + 1; } else loseDays += s.day;
    owned += s.owned.length;
  }
  console.log(`caution ${caution}: win ${(100 * wins / N).toFixed(1)}%  avg win night ${(days / wins).toFixed(1)}  avg loss day ${(loseDays / (N - wins)).toFixed(1)}  items ${(owned / N).toFixed(1)}`);
  console.log('  win nights:', JSON.stringify(hist));
}
}
