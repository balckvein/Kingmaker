// Balance check: bots play each other.  Run: node sim.js [games]
const G = require('./game.js');

function play(seed, n, ending) {
  const heroes = Array.from({ length: n }, (_, i) => ({ name: 'Bot' + (i + 1), bot: true }));
  const s = G.newGame({ seed, heroes, ending });
  let guard = 0;
  while (!s.over && guard++ < 2000) G.botMove(s);
  return s;
}
module.exports = { play };

if (require.main === module) {
  const N = +process.argv[2] || 500;
  for (const ending of ['stone', 'seal', 'quest', 'battle']) {
    for (const n of [2, 3, 4]) {
      let rounds = 0, stalls = 0, seatWins = Array(n).fill(0), leaderLost = 0, rallies = 0, done = 0;
      for (let i = 1; i <= N; i++) {
        const s = play(i * 7 + n, n, ending);
        if (!s.over) { stalls++; continue; }
        rounds += s.round - 1;
        seatWins[s.ranking[0].i]++;
        // did the hero with the most gems at the end fail to win? (catch-up happened)
        const most = s.players.map((p, j) => [G.gems(p), j]).sort((a, b) => b[0] - a[0])[0][1];
        if (most !== s.ranking[0].i) leaderLost++;
        rallies += s.trophies ? 0 : s.players.reduce((n, p) => n + p.trophies.filter((id) => G.BY_ID[id].tier === 1).length, 0);
        done += s.players.filter((p) => p.doneAt !== null).length;
      }
      const g = N - stalls;
      console.log(`${ending.padEnd(6)} ${n}p: rounds ${(rounds / g).toFixed(1)}  stalls ${stalls}  seat wins ${seatWins.map((w) => Math.round(100 * w / g) + '%').join('/')}  most-gems-lost ${(100 * leaderLost / g).toFixed(0)}%  vermin hunted/game ${(rallies / g).toFixed(1)}  quest done/game ${(done / g).toFixed(1)}`);
    }
  }
}
