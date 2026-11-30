/* Hearth & Horde — browser UI. Renders the whole table from state after every action. */
(function () {
  'use strict';
  const G = window.HH, app = document.getElementById('app');
  const SAVE = 'hearth-and-horde-save';
  const NAME = { iron: 'Iron', hide: 'Hide', feather: 'Feather', rune: 'Rune', grain: 'Grain', gold: 'Gold' };
  const BOOSTS = { iron: 'Strength', hide: 'Dexterity', feather: 'Speed', rune: 'Wisdom', grain: 'Health' };
  let S, sel = [];

  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const coin = (k, n) => `<span class="coin ${k}" title="${k === 'gem' ? 'Soul gem' : NAME[k]}"><span>${n}</span></span>`;
  const pct = (x) => Math.round(x * 100) + '%';
  const bar = (v, max, cls) => `<div class="bar ${cls || ''}"><i style="width:${Math.max(0, Math.min(100, 100 * v / max))}%"></i></div>`;

  function fxText(card) {
    const f = card.fx, out = [];
    if (f.w) out.push(`Weapon ${f.w[0]}–${f.w[1]}`);
    if (f.s) out.push(`Spell ${f.s}`);
    if (f.def) out.push(`Armor ${f.def}`);
    if (f.str) out.push(`+${f.str} Strength`);
    if (f.dex) out.push(`+${f.dex} Dexterity`);
    if (f.spd) out.push(`+${f.spd} Speed`);
    if (f.wis) out.push(`+${f.wis} Wisdom`);
    if (f.hp) out.push(`+${f.hp} max health`);
    if (f.rec) out.push(`+${f.rec} recovery`);
    return out.join(' · ');
  }

  function top() {
    const steps = [['gather', 'Gather'], ['merchant', 'Merchant'], ['night', 'Night']];
    const cur = S.phase === 'combat' ? 'night' : S.phase;
    return `<header class="top">
      <div><div class="label">Day ${S.day}${S.day >= G.BOSS_MARCH_DAY ? ' · the Gatewright marches' : ` · he marches on night ${G.BOSS_MARCH_DAY}`}</div><h1>Hearth &amp; Horde</h1></div>
      <div class="clock">${steps.map(([k, n]) => `<span class="step ${cur === k ? 'on' : ''}">${n}</span>`).join('')}</div>
      <div class="tools"><button class="quiet" data-act="new">New game</button></div>
    </header>`;
  }

  function sheet() {
    const st = G.stats(S);
    return `<section class="sheet" aria-label="Your character">
      <div>
        <div class="row between"><span class="label">Health</span><b class="num">${S.hp} / ${st.maxHp}</b></div>${bar(S.hp, st.maxHp)}
        <div class="row between"><span class="label">House</span><b class="num">${S.house} / ${G.HOUSE_MAX}</b></div>${bar(S.house, G.HOUSE_MAX, 'house')}
        <div class="small">Recover ${st.rec} health each dawn</div>
      </div>
      <div>
        <div class="row">
          <span class="stat"><span class="label">Str</span><b class="num">${st.str}</b></span>
          <span class="stat"><span class="label">Dex</span><b class="num">${st.dex}</b></span>
          <span class="stat"><span class="label">Spd</span><b class="num">${st.spd}</b></span>
          <span class="stat"><span class="label">Wis</span><b class="num">${st.wis}</b></span>
          <span class="stat"><span class="label">Armor</span><b class="num">${st.def}</b></span>
        </div>
        <div class="small">${esc(st.weapon.name)}: ${st.weapon.min + st.str}–${st.weapon.max + st.str} damage, can miss</div>
        <div class="small">${esc(st.spell.name)}: ${st.spell.dmg + st.wis} damage, always lands</div>
        <div class="small">${st.attacks} attack${st.attacks > 1 ? 's' : ''} a round · dodge ${pct(st.dodge)}${st.scout ? ` · scouts ${st.scout} blip${st.scout > 1 ? 's' : ''}` : ''}</div>
      </div>
      <div>
        <div class="row between"><span class="label">Purse</span><span class="small num">${G.tokenCount(S)} / ${G.TOKEN_CAP} coins</span></div>
        <div class="purse">${[...G.COLORS, 'gold'].map((k) => `<span class="t">${coin(k, S.tokens[k])}${NAME[k]}</span>`).join('')}</div>
        <div class="purse"><span class="t">${coin('gem', S.gems)}Soul gems</span></div>
        <div class="small">Discounts from items owned: ${G.COLORS.filter((k) => st.bonus[k]).map((k) => `${st.bonus[k]} ${NAME[k]}`).join(', ') || 'none yet'}</div>
      </div>
    </section>`;
  }

  function stage() {
    const st = G.stats(S);
    if (S.phase === 'gather') {
      const ok = G.gatherOk(S, sel);
      return `<section class="stage"><div class="row between"><h2>Dawn: gather</h2><span class="label">${S.picks} of 2 actions left</span></div>
        <div class="small">Each action: take 3 different coins, or 2 of one kind, or patch the house. Tap a coin twice to take two.</div>
        <div class="picker">${G.COLORS.map((k) => {
          const n = sel.filter((x) => x === k).length;
          return `<button data-act="sel" data-k="${k}" aria-pressed="${n > 0}"><span class="pips">${coin(k, '').repeat(n)}</span><b>${NAME[k]}</b><span class="small">${BOOSTS[k]}</span></button>`;
        }).join('')}</div>
        <div class="row"><button class="primary" data-act="take" ${ok ? '' : 'disabled'}>Take ${sel.length || ''} coin${sel.length === 1 ? '' : 's'}</button>
          <button data-act="repair" ${S.house >= G.HOUSE_MAX ? 'disabled' : ''}>Patch the house +${G.REPAIR}</button>
          <button class="quiet" data-act="skip">Skip to merchant</button></div></section>`;
    }
    if (S.phase === 'merchant') {
      return `<section class="stage"><div class="row between"><h2>Midday: the merchant</h2><span class="label">buy as much as you can afford</span></div>
        <div class="small">Every item you own takes 1 off future costs in its colour. Once a day you may set one item aside and get a gold coin, which pays for anything.</div>
        <div class="row"><button class="primary" data-act="dusk">Wait for nightfall</button></div></section>`;
    }
    if (S.phase === 'night') {
      const per = G.houseDmgPer(S.day), n = S.blips.length, marching = S.day >= G.BOSS_MARCH_DAY;
      if (n) {
        const known = S.blips.reduce((a, b) => a + (b.scouted ? b.enemies.length : 0), 0), hidden = S.blips.filter((b) => !b.scouted).length;
        const lo = (known + hidden) * per + (marching ? G.BOSS_HOUSE_DMG : 0), hi = (known + hidden * 3) * per + (marching ? G.BOSS_HOUSE_DMG : 0);
        return `<section class="stage"><div class="row between"><h2>Night ${S.day}: blips on the path</h2><span class="label">each hides 1 to 3 creatures</span></div>
          <div class="blips">${S.blips.map((b, i) => `<div class="blip ${i ? '' : 'front'}"><b>${b.scouted ? b.enemies.length : '?'}</b><span class="small">${i ? '' : 'nearest'}</span></div>`).join('')}</div>
          <div class="small">Barring the door now costs the house ${lo === hi ? lo : lo + ' to ' + hi}. Every creature you kill drops a soul gem.</div>
          <div class="row"><button class="primary" data-act="engage">Step out and fight the nearest</button><button data-act="retreat">Bar the door</button></div></section>`;
      }
      return `<section class="stage"><h2>Night ${S.day}: the path is clear</h2>
        <div class="small">The Gatewright waits at the portal: 120 health, hits for 10, armor 3, ward 3. ${marching ? `If he still stands at dawn he tears ${G.BOSS_HOUSE_DMG} off your house.` : 'Beat him to win. You can try once a night.'}</div>
        <div class="row"><button class="primary" data-act="boss" ${S.bossTried ? 'disabled' : ''}>Challenge the Gatewright</button><button data-act="retreat">Go home to bed</button></div></section>`;
    }
    if (S.phase === 'combat') {
      const cb = S.combat;
      return `<section class="stage"><div class="row between"><h2>${cb.boss ? 'The portal' : 'In your line of sight'}</h2><span class="label">round ${cb.round} · ${cb.attacksLeft} attack${cb.attacksLeft > 1 ? 's' : ''} left</span></div>
        <div class="foes">${cb.enemies.map((e, i) => {
          const lo = Math.max(1, st.weapon.min + st.str - e.armor), hi = Math.max(1, st.weapon.max + st.str - e.armor), sp = Math.max(1, st.spell.dmg + st.wis - e.ward);
          return `<div class="foe ${e.hp <= 0 ? 'dead' : ''}"><div class="row between"><h3>${esc(e.name)}</h3><b class="num">${e.hp} / ${e.maxHp}</b></div>${bar(e.hp, e.maxHp, 'enemy')}
            <div class="small">Hits for ${Math.max(1, e.dmg - st.def)}${e.armor ? ` · armor ${e.armor}` : ''}${e.ward ? ` · ward ${e.ward}` : ''} · speed ${e.spd}${e.spd > st.spd ? ' (faster than you)' : ''}</div>
            <div class="small">${esc(e.hint)}</div>
            ${e.hp > 0 ? `<div class="acts"><button data-act="hit" data-m="weapon" data-i="${i}">Strike ${lo}–${hi} · ${pct(G.hitChance(st, e))}</button><button data-act="hit" data-m="spell" data-i="${i}">Cast ${sp}</button></div>` : '<div class="small">Dead</div>'}</div>`;
        }).join('')}</div>
        <div class="row"><button class="primary" data-act="auto">Auto-fight this round</button><button class="danger" data-act="flee">Flee home</button>
          <span class="small">Fleeing: anything faster than you gets a parting hit${cb.boss ? '.' : ', and the horde reaches the house.'}</span></div></section>`;
    }
    const win = S.result === 'win';
    return `<section class="stage"><h2>${win ? `The portal is shut. You won on night ${S.day}.` : `Your house fell on night ${S.day}.`}</h2>
      <div class="small">${S.kills} creatures killed · ${S.owned.length} items bought.</div>
      <div class="row"><button class="primary" data-act="new">Play again</button></div></section>`;
  }

  function cardHtml(id, reserved) {
    const k = G.CARD_BY_ID[id], p = G.price(S, k), open = S.phase === 'merchant';
    const cost = G.COLORS.filter((x) => p.need[x]).map((x) => coin(x, p.need[x])).join('') + (k.gems ? coin('gem', k.gems) : '');
    return `<div class="card ${k.color} ${open && p.ok ? 'can' : ''}"><div class="label">${k.type} · ${NAME[k.color]}</div><h3>${esc(k.name)}</h3>
      <div class="fx">${fxText(k)}</div><div class="cost">${cost || '<span class="small">Free</span>'}</div>
      <div class="acts"><button data-act="buy" data-id="${id}" ${open && p.ok ? '' : 'disabled'}>Buy</button>
      ${reserved ? '' : `<button data-act="reserve" data-id="${id}" ${open && !S.reservedToday && S.reserved.length < 3 ? '' : 'disabled'}>Set aside</button>`}</div></div>`;
  }
  function shop() {
    const names = { 3: 'Relics', 2: 'Fine goods', 1: 'Common goods' };
    let h = '';
    if (S.reserved.length) h += `<div class="tier"><span class="label">Set aside for you</span><div class="shoprow">${S.reserved.map((id) => cardHtml(id, true)).join('')}</div></div>`;
    for (const t of [1, 2, 3]) {
      h += `<div class="tier"><span class="label">${names[t]} · ${S.decks[t].length} more in the cart</span><div class="shoprow">${S.rows[t].map((id) => cardHtml(id)).join('') || '<span class="small">Sold out</span>'}</div></div>`;
    }
    return h;
  }
  const log = () => `<ul class="log" aria-label="What happened">${S.log.slice(-40).reverse().map((l) => `<li class="${l.kind}">${esc(l.text)}</li>`).join('')}</ul>`;

  const RULES = `<details class="rules"><summary>How to play</summary><div class="cols">
    <div><h3>The day</h3><p>Each day has three phases.</p><ul>
      <li><b>Dawn.</b> Two actions. Each one takes 3 different coins, or 2 of one kind, or patches the house. You can hold 10 coins.</li>
      <li><b>Midday.</b> The merchant shows three rows of four items. Each item you own takes 1 off later costs in its colour, so early buys pay for late ones. The better rows also cost soul gems.</li>
      <li><b>Night.</b> Blips come down the path. Each hides 1 to 3 creatures, and you only learn which when you step out to meet it.</li></ul>
      <h3>Winning and losing</h3><p>Clear every blip, then challenge the Gatewright at the portal and kill him. You lose when the house falls. From night 12 he marches with the horde and hits the house every dawn he survives.</p></div>
    <div><h3>Fighting</h3><ul>
      <li><b>Weapons</b> roll between a low and a high number and add Strength. They can miss, and enemy armor takes a bite out of every hit.</li>
      <li><b>Spells</b> do one fixed number plus Wisdom and always land. Enemy wards reduce them.</li>
      <li><b>Dexterity</b> adds 5% to hit and 6% to dodge per point.</li>
      <li><b>Speed</b> gives an extra attack each round for every 3 points. Enemies faster than you hit first when a fight opens and again if you flee.</li>
      <li><b>Wisdom</b> also scouts: every 2 points shows the size of one more blip at dusk.</li>
      <li><b>Armor</b> comes off every hit you take. <b>Meals</b> raise max health and how much you recover each dawn.</li></ul>
      <h3>Retreating</h3><p>Bar the door and every creature still outside damages the house. Get knocked out and they do the same, plus 2, and you wake on half health.</p></div>
  </div></details>`;

  function render() {
    document.documentElement.dataset.time = S.phase === 'night' || S.phase === 'combat' ? 'night' : 'day';
    const rulesOpen = app.querySelector('details.rules')?.open;
    app.innerHTML = top() + sheet() + stage() + log() + shop() + RULES;
    if (rulesOpen) app.querySelector('details.rules').open = true;
    try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) { /* storage is optional */ }
  }

  app.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-act]');
    if (!b || b.disabled) return;
    const a = b.dataset.act;
    if (a === 'sel') {
      const k = b.dataset.k, n = sel.filter((x) => x === k).length;
      if (n === 0 && sel.length < 3 && new Set(sel).size === sel.length) sel.push(k);
      else if (n === 1 && sel.length === 1) sel.push(k);
      else sel = sel.filter((x) => x !== k);
    } else if (a === 'take') { if (G.gather(S, sel)) sel = []; }
    else if (a === 'repair') { G.repair(S); sel = []; }
    else if (a === 'skip') { G.skipGather(S); sel = []; }
    else if (a === 'buy') G.buy(S, +b.dataset.id);
    else if (a === 'reserve') G.reserve(S, +b.dataset.id);
    else if (a === 'dusk') G.endMerchant(S);
    else if (a === 'engage') G.engage(S);
    else if (a === 'retreat') G.retreat(S);
    else if (a === 'boss') G.challengeBoss(S);
    else if (a === 'hit') G.attack(S, b.dataset.m, +b.dataset.i);
    else if (a === 'flee') G.flee(S);
    else if (a === 'auto') {
      const round = S.combat.round;
      while (S.phase === 'combat' && S.combat.round === round) { const x = G.bestAttack(S); G.attack(S, x.mode, x.target); }
    } else if (a === 'new') { S = G.newGame(); sel = []; }
    render();
  });

  function start(data) {
    S = data && data.state;
    if (!S) { try { S = JSON.parse(localStorage.getItem(SAVE)); } catch (e) { S = null; } }
    if (!S || !S.rows || !S.tokens) S = G.newGame();
    render();
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ state: S }));
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
