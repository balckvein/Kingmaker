/* Hearth & Horde: Cards — the tabletop. Re-renders from state after every action. */
(function () {
  'use strict';
  const G = window.HHC, app = document.getElementById('app');
  const SAVE = 'hearth-and-horde-cards-save';
  const COIN_NAME = { iron: 'Iron', hide: 'Hide', feather: 'Feather', rune: 'Rune', grain: 'Grain', gold: 'Gold' };
  const ATTR_NAME = { str: 'Strength', dex: 'Dexterity', spd: 'Speed', wis: 'Wisdom', hp: 'Health' };
  const AB = { str: 'STR', dex: 'DEX', spd: 'SPD', wis: 'WIS', hp: 'HP' };
  const ICON = {
    weapon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 4l6 0 0 6-9 9-3-3z"/><path d="M5 14l5 5M3 21l3-3"/></svg>',
    spell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 21L15 9"/><path d="M17 3l1.2 2.8L21 7l-2.8 1.2L17 11l-1.2-2.8L13 7l2.8-1.2z"/></svg>',
    armor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
    trinket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="14" r="6"/><path d="M9 5l3 3 3-3-3-2z"/></svg>',
    meal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z"/></svg>',
  };
  let S, sel = [], seen = new Set();

  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const chip = (k, n) => `<span class="chip ${k}" title="${COIN_NAME[k]}"><b>${n}</b></span>`;
  const badge = (attr, n, state) => `<span class="badge ${attr} ${state || ''}" title="${ATTR_NAME[attr]} ${n}"><small>${AB[attr]}</small>${n}</span>`;
  function reqBadges(req, a) {
    return Object.entries(req).map(([k, v]) => badge(k, v, a[k] >= v ? 'met' : 'miss')).join('');
  }

  function hud() {
    const step = (k, n, ic) => `<span class="${S.phase === k ? 'on' : ''}">${ICON[ic]}${n}</span>`;
    return `<header class="hud"><div><div class="label">${S.phase === 'over' ? 'Game over' : (S.phase === 'day' ? 'Day ' : 'Night ') + S.night}</div><h1>Hearth &amp; Horde</h1></div>
      <div class="tracker" aria-label="Phase">${step('day', 'Day: one action', 'sun')}${step('night', 'Night: one hunt', 'moon')}</div>
      <button class="btn link" data-act="new">New game</button></header>`;
  }

  function prompt() {
    if (S.phase === 'over') {
      const win = S.result === 'win';
      return `<div class="banner"><h2>${win ? `The portal is shut. You won on night ${S.night}.` : `Your house fell on night ${S.night}.`}</h2>
        <div class="small">${G.renown(S)} renown · ${S.trophies.length} mobs hunted · ${S.mercs.length} mercenaries · ${S.gear.length} gear</div>
        <button class="btn brass" data-act="new">Play again</button></div>`;
    }
    if (S.phase === 'day') {
      return `<div class="prompt"><div><h2>Day ${S.night}: take one action</h2><div class="small">Take coins, buy one piece of gear, hold any card for later (and take a gold coin), or patch the house.</div></div>
        <button class="btn" data-act="patch" ${S.house >= G.HOUSE_MAX ? 'disabled' : ''}>Patch the house +${G.PATCH}</button></div>`;
    }
    const any = [1, 2, 3].some((t) => S.rows[t].some((id) => G.canHunt(S, id))) || S.held.some((id) => G.canHunt(S, id));
    return `<div class="prompt"><div><h2>Night ${S.night}: the horde comes</h2><div class="small">${any ? 'Hunt one glowing mob card: your attributes meet everything it asks, so it falls, no dice.' : 'Nothing out there is weak enough for you to hunt tonight.'} If you hunt nothing, bar the door and the house takes ${G.raidDmg(S.night)}.</div></div>
      <button class="btn danger" data-act="hide">Bar the door (house −${G.raidDmg(S.night)})</button></div>`;
  }

  function enter(id) { const fresh = !seen.has(id); seen.add(id); return fresh ? ' enter' : ''; }
  function mobCard(id, held) {
    const m = G.BY_ID[id], a = G.attrs(S), ready = G.canHunt(S, id), able = !ready && G.meets(a, m.req), close = !ready && !able && G.shortBy(a, m.req) <= 1;
    return `<article class="card mob ${ready ? 'ready' : able ? 'able' : close ? 'close' : ''}${enter(id)}" data-glyph="${esc(m.name[0])}">
      <div class="top"><span class="pts" title="Renown">${m.points || ''}</span>
        <span class="loot"><span class="label">loot</span>${badge(m.loot, '+1')}</span></div>
      <div class="name">${esc(m.name)}</div>
      <div class="label tier-label">${'◆'.repeat(m.tier)} needs</div>
      <div class="reqs">${reqBadges(m.req, a)}</div>
      <div class="acts"><button class="go" data-act="hunt" data-id="${id}" ${ready ? '' : 'disabled'}>Hunt</button>
        ${held ? '' : `<button data-act="hold" data-id="${id}" ${S.phase === 'day' && S.held.length < G.HOLD_CAP ? '' : 'disabled'}>Hold</button>`}</div></article>`;
  }
  function gearCard(id, held) {
    const g = G.BY_ID[id], p = G.price(S, g), day = S.phase === 'day';
    const cost = G.COLORS.filter((k) => p.need[k]).map((k) => chip(k, p.need[k])).join('');
    return `<article class="card gear ${G.COLORS.find((k) => g.cost[k] === Math.max(...Object.values(g.cost)))} ${day && p.ok ? 'ready' : ''}${enter(id)}">
      <div class="band"><span class="label">${g.type}</span>${ICON[g.type]}</div>
      <div class="name">${esc(g.name)}</div>
      <div class="fx">${Object.entries(g.fx).map(([k, v]) => badge(k, '+' + v)).join('')}</div>
      <div class="cost">${cost || '<span class="free">Free with your skill</span>'}</div>
      <div class="acts"><button class="go" data-act="buy" data-id="${id}" ${day && p.ok ? '' : 'disabled'}>Buy</button>
        ${held ? '' : `<button data-act="hold" data-id="${id}" ${day && S.held.length < G.HOLD_CAP ? '' : 'disabled'}>Hold</button>`}</div></article>`;
  }

  function mercRow() {
    const a = G.attrs(S), rn = G.renown(S), ready = G.canChallenge(S);
    return `<div class="section-label"><span class="label">Mercenaries · join you automatically at dawn when you match them · 3 renown each</span></div>
      <div class="mercs">${S.mercRow.map((id) => {
        const m = G.BY_ID[id];
        return `<div class="merc"><span class="face">${esc(m.name[0])}</span><div class="body"><span class="name">${esc(m.name)}</span><span class="reqs">${reqBadges(m.req, a)}</span></div><span class="pts">3</span></div>`;
      }).join('')}
      <div class="boss ${ready ? 'ready' : ''}"><span class="label" style="color:#e6c8ff">Master of the portal</span><span class="name">The Gatewright</span>
        <span class="small" style="color:#dcc7ea">Steps out for a hero of ${G.WIN_RENOWN} renown. Face him at night to win.</span>
        <button class="btn brass" data-act="challenge" ${ready ? '' : 'disabled'}>${ready ? 'Challenge him' : `${rn} / ${G.WIN_RENOWN} renown`}</button></div></div>`;
  }
  function mobRows() {
    const names = { 3: 'Horrors', 2: 'Brutes', 1: 'Vermin' };
    return [3, 2, 1].map((t) => `<div class="crow"><div class="deck mobdeck" title="${names[t]}"><span class="pips">${'◆'.repeat(t)}</span><span class="label">${names[t]}</span><span class="label">${S.decks[t].length} left</span></div>
      ${S.rows[t].map((id) => mobCard(id)).join('')}</div>`).join('');
  }
  function shopRow() {
    return `<div class="section-label"><span class="label">The merchant · gear costs 1 less of a colour per point above 1 in its attribute</span></div>
      <div class="crow"><div class="deck"><span class="pips">✦</span><span class="label">Gear</span><span class="label">${S.shopDeck.length} left</span></div>${S.shop.map((id) => gearCard(id)).join('')}</div>`;
  }
  function heldRow() {
    if (!S.held.length) return '';
    return `<div class="section-label"><span class="label">Held cards · only you can take these</span></div>
      <div class="crow"><div class="deck"><span class="label">Held</span><span class="label">${S.held.length} / ${G.HOLD_CAP}</span></div>
      ${S.held.map((id) => (G.BY_ID[id].kind === 'mob' ? mobCard(id, true) : gearCard(id, true))).join('')}</div>`;
  }
  function bank() {
    const ok = G.canTake(S, sel), day = S.phase === 'day';
    return `<div class="section-label"><span class="label">The bank · take 3 different, or 2 of one colour · purse holds ${G.TOKEN_CAP}</span></div>
      <div class="bank">${G.COLORS.map((k) => {
        const n = sel.filter((x) => x === k).length;
        return `<button class="stack ${k}" data-act="sel" data-k="${k}" aria-pressed="${n > 0}" ${day ? '' : 'disabled'} aria-label="${COIN_NAME[k]} coin">
          <span class="pile">${[0, 1, 2].map((i) => `<span class="chip ${k}" style="top:${-i * 4 + 6}px"><b></b></span>`).join('')}</span>
          <b class="n">${COIN_NAME[k]}</b><span class="small">${ATTR_NAME[G.ATTR_OF[k]]}</span></button>`;
      }).join('')}</div>
      <div class="row between"><div class="hand"><span class="label">In hand</span>${sel.map((k) => chip(k, '')).join('') || '<span class="small">tap stacks to pick</span>'}</div>
        <button class="btn brass" data-act="take" ${ok ? '' : 'disabled'}>Take coins</button></div>`;
  }

  function mat() {
    const a = G.attrs(S), rn = G.renown(S);
    const loot = {}, gearBy = {};
    for (const id of S.trophies) loot[G.BY_ID[id].loot] = (loot[G.BY_ID[id].loot] || 0) + 1;
    for (const id of S.gear) for (const k of Object.keys(G.BY_ID[id].fx)) gearBy[k] = (gearBy[k] || 0) + 1;
    const stacks = (by, cls) => G.ATTRS.filter((k) => by[k]).map((k) => `<div class="ostack ${k}" title="${by[k]} ${ATTR_NAME[k]}">${Array.from({ length: Math.min(4, by[k]) }, (_, i) => `<i class="${cls}" style="top:${i * 2}px;left:${i * 2}px"></i>`).join('')}<b>${by[k]}</b></div>`).join('');
    return `<aside class="mat" aria-label="Your player mat">
      <div class="herocard">
        <div class="row between"><h2>The Warden</h2><div class="renown"><b class="num">${rn}</b><span class="small">/ ${G.WIN_RENOWN} renown</span></div></div>
        <div class="track">${Array.from({ length: G.WIN_RENOWN }, (_, i) => `<i class="${i < rn ? 'on' : ''}"></i>`).join('')}</div>
        <div class="attrs">${G.ATTRS.map((k) => `<div class="attr ${k}" title="${ATTR_NAME[k]}"><b class="num">${a[k]}</b><span>${AB[k]}</span></div>`).join('')}</div>
        <div class="small">Attributes come from gear and from the loot on mobs you hunt. You meet a card when every number on it is at or below yours.</div>
      </div>
      <div class="panel"><div class="row between"><span class="label">House</span><b class="num">${S.house} / ${G.HOUSE_MAX}</b></div><div class="meter"><i style="width:${(100 * S.house) / G.HOUSE_MAX}%"></i></div>
        <span class="small">Every night you hunt nothing, the horde hits it for ${G.raidDmg(S.night)} (more as nights pass).</span></div>
      <div class="panel"><div class="row between"><span class="label">Purse</span><span class="small num">${G.tokenCount(S)} / ${G.TOKEN_CAP}</span></div>
        <div class="purse">${[...G.COLORS, 'gold'].map((k) => chip(k, S.tokens[k])).join('')}</div></div>
      <div class="panel"><span class="label">Trophies · ${S.trophies.length} hunted</span><div class="tableau">${stacks(loot, 'm') || '<span class="small">None yet.</span>'}</div>
        <span class="label">Gear · ${S.gear.length} owned</span><div class="tableau">${stacks(gearBy, 'g') || '<span class="small">None yet.</span>'}</div>
        ${S.mercs.length ? `<span class="label">Mercenaries</span><div class="small">${S.mercs.map((id) => esc(G.BY_ID[id].name)).join(', ')}</div>` : ''}</div>
      <div class="panel"><span class="label">Chronicle</span><ul class="log">${S.log.slice(-60).reverse().map((l) => `<li class="${l.kind}">${esc(l.text)}</li>`).join('')}</ul></div>
    </aside>`;
  }

  const RULES = `<details class="rules"><summary>How to play</summary><div class="cols">
    <div><h3>Each round</h3><ul>
      <li><b>Day, one action:</b> take 3 coins of different colours or 2 of one colour; buy one piece of gear; hold any card for later and take a gold coin (wild); or patch the house.</li>
      <li><b>Night, one hunt:</b> take one mob card whose every number you meet or beat. There are no dice. If you can't or won't, bar the door and the house takes damage.</li></ul>
      <h3>Cards</h3><ul>
      <li><b>Gear</b> is bought with coins and raises attributes. Each point you have in an attribute (above your starting 1) takes 1 off gear costs in its coin colour.</li>
      <li><b>Mob cards</b> come in three rows: vermin, brutes and horrors. Each one you hunt gives +1 to its loot attribute, and many give renown.</li>
      <li><b>Mercenaries</b> sign on at dawn when your attributes match theirs, for 3 renown each. One per night.</li></ul></div>
    <div><h3>Winning</h3><p>Reach ${G.WIN_RENOWN} renown, then challenge the Gatewright at night to close the portal. You lose if the house falls. It starts at ${G.HOUSE_MAX}, and each night you hunt nothing costs 1 (2 from night 6, 3 from night 11).</p>
      <h3>Attributes</h3><p>Strength, Dexterity, Speed, Wisdom and Health. Iron coins buy strength gear, Hide dexterity, Feather speed, Rune wisdom, Grain health.</p></div>
  </div></details>`;

  function render() {
    if (!document.getElementById('play')) app.innerHTML = '<div id="hud"></div><div class="table"><section id="play" class="felt"></section><div id="mat"></div></div>' + RULES;
    document.getElementById('hud').innerHTML = hud();
    const play = document.getElementById('play');
    play.className = 'felt' + (S.phase === 'night' ? ' night' : '');
    play.innerHTML = prompt() + mercRow() + mobRows() + heldRow() + shopRow() + bank();
    document.getElementById('mat').innerHTML = mat();
    try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) { /* storage is optional */ }
  }

  app.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const a = b.dataset.act, id = +b.dataset.id;
    if (a === 'sel') {
      const k = b.dataset.k, n = sel.filter((x) => x === k).length;
      if (n === 0 && sel.length < 3 && new Set(sel).size === sel.length) sel.push(k);
      else if (n === 1 && sel.length === 1) sel.push(k);
      else sel = sel.filter((x) => x !== k);
    } else if (a === 'take') { if (G.take(S, sel)) sel = []; }
    else if (a === 'buy') { if (G.buy(S, id)) sel = []; }
    else if (a === 'hold') { if (G.hold(S, id)) sel = []; }
    else if (a === 'patch') { if (G.patch(S)) sel = []; }
    else if (a === 'hunt') G.hunt(S, id);
    else if (a === 'hide') G.hide(S);
    else if (a === 'challenge') G.challenge(S);
    else if (a === 'new') { S = G.newGame(); sel = []; seen = new Set(); }
    render();
  });

  function start(data) {
    S = data && data.state;
    if (!S) { try { S = JSON.parse(localStorage.getItem(SAVE)); } catch (e) { S = null; } }
    if (!S || !S.rows || !S.mercRow) S = G.newGame();
    // cards already on the table at load are not "dealt"
    for (const t of [1, 2, 3]) S.rows[t].forEach((id) => seen.add(id));
    S.shop.forEach((id) => seen.add(id)); S.held.forEach((id) => seen.add(id));
    render();
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ state: S }));
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
