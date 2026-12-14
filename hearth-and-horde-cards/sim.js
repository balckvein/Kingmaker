// Balance check: a greedy bot plays seeded games.  Run: node sim.js [games]
const G = require('./game.js');

const allMobs = (s) => [...s.rows[1], ...s.rows[2], ...s.rows[3], ...s.held].filter((id) => G.BY_ID[id].kind === 'mob');
const allGear = (s) => [...s.shop, ...s.held].filter((id) => G.BY_ID[id].kind === 'gear');

// The mob the bot is working toward: best renown per missing attribute point.
function goal(s) {
  const a = G.attrs(s);
  return allMobs(s).map((id) => G.BY_ID[id])
    .sort((x, y) => (y.points + 0.5) / (G.shortBy(a, y.req) + 1) - (x.points + 0.5) / (G.shortBy(a, x.req) + 1))[0];
}
// How much a piece of gear closes the gap to the goal (and to mercenaries).
function gearValue(s, g, target) {
  const a = G.attrs(s);
  let v = 0;
  for (const [k, n] of Object.entries(g.fx)) {
    const gap = target ? Math.max(0, (target.req[k] || 0) - a[k]) : 0;
    v += Math.min(n, gap) * 3 + n;
  }
  return v;
}
function day(s) {
  const target = goal(s);
  if (s.house <= 2) { if (G.patch(s)) return; }
  const gear = allGear(s).map((id) => G.BY_ID[id]).filter((g) => G.price(s, g).ok).sort((x, y) => gearValue(s, y, target) - gearValue(s, x, target))[0];
  if (gear && gearValue(s, gear, target) >= 3) { G.buy(s, gear.id); return; }
  // save toward the most useful gear
  const want = allGear(s).map((id) => G.BY_ID[id]).sort((x, y) => gearValue(s, y, target) - gearValue(s, x, target))[0];
  const need = want ? G.price(s, want).need : {};
  const lack = G.COLORS.filter((k) => (need[k] || 0) > s.tokens[k]).sort((x, y) => (need[y] - s.tokens[y]) - (need[x] - s.tokens[x]));
  let pick = lack.slice(0, 3);
  if (pick.length === 1 && need[pick[0]] - s.tokens[pick[0]] >= 2) pick = [pick[0], pick[0]];
  for (const k of G.COLORS) if (pick.length < 3 && pick.length !== 2 && !pick.includes(k)) pick.push(k);
  while (pick.length && !G.canTake(s, pick)) pick.pop();
  if (pick.length && G.take(s, pick)) return;
  if (gear) { G.buy(s, gear.id); return; }
  if (want && G.hold(s, want.id)) return;
  if (!G.patch(s)) { s.phase = 'night'; }
}
function night(s) {
  if (G.canChallenge(s)) { G.challenge(s); return; }
  const best = allMobs(s).filter((id) => G.canHunt(s, id)).map((id) => G.BY_ID[id]).sort((x, y) => y.points - x.points || y.tier - x.tier)[0];
  if (best) G.hunt(s, best.id); else G.hide(s);
}
function play(seed) {
  const s = G.newGame(seed);
  for (let i = 0; i < 400 && s.phase !== 'over'; i++) s.phase === 'day' ? day(s) : night(s);
  return s;
}
module.exports = { play };
if (require.main === module) {
  const N = +process.argv[2] || 2000;
  let wins = 0, nights = 0, hunted = 0, mercs = 0, hides = 0;
  const hist = {};
  for (let i = 1; i <= N; i++) {
    const s = play(i);
    if (s.result === 'win') { wins++; nights += s.night; hist[s.night] = (hist[s.night] || 0) + 1; }
    hunted += s.trophies.length; mercs += s.mercs.length; hides += s.log.filter((l) => /bar the door/.test(l.text)).length;
  }
  console.log(`win ${(100 * wins / N).toFixed(1)}%  avg win night ${(nights / wins).toFixed(1)}  hunts ${(hunted / N).toFixed(1)}  mercs ${(mercs / N).toFixed(2)}  nights hidden ${(hides / N).toFixed(1)}`);
  console.log('win nights:', JSON.stringify(hist));
}
