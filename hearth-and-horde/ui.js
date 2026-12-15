/* Hearth & Horde — the tabletop. Day phases re-render from state; the night board keeps its token
   elements between renders so pieces slide from square to square. */
(function () {
  'use strict';
  const G = window.HH, app = document.getElementById('app');
  const SAVE = 'hearth-and-horde-save-v2';
  const NAME = { iron: 'Iron', hide: 'Hide', feather: 'Feather', rune: 'Rune', grain: 'Grain', gold: 'Gold' };
  const BOOSTS = { iron: 'Strength', hide: 'Dexterity', feather: 'Speed', rune: 'Wisdom', grain: 'Health' };
  const ICON = {
    weapon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 4l6 0 0 6-9 9-3-3z"/><path d="M5 14l5 5M3 21l3-3"/></svg>',
    spell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 21L15 9"/><path d="M17 3l1.2 2.8L21 7l-2.8 1.2L17 11l-1.2-2.8L13 7l2.8-1.2z"/></svg>',
    armor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
    trinket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="14" r="6"/><path d="M9 5l3 3 3-3-3-2z"/></svg>',
    meal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 6h3l2 10h11l2-7H7"/><circle cx="10" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z"/></svg>',
    hero: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M12 8v8M8.5 11.5h7"/></svg>',
    rock: '<svg viewBox="0 0 24 24"><path d="M3 19l3-8 4-3 4 2 3-1 4 10z" fill="#8b8782" stroke="#2c2a28" stroke-width="1.2" stroke-linejoin="round"/><path d="M10 8l1 5 3-3M17 9l-1 5" fill="none" stroke="#2c2a28" stroke-width="1"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7" fill="none" stroke="#2a1d14" stroke-width="2" stroke-linejoin="round"/><path d="M5 10h14v10H5z" fill="#d9b27a" stroke="#2a1d14" stroke-width="1.4"/><path d="M10 20v-6h4v6" fill="#6b4524" stroke="#2a1d14" stroke-width="1.2"/><path d="M3 11l9-7 9 7" fill="#a5432f" stroke="#2a1d14" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  };
  let S, sel = [], mode = 'weapon', busy = false, nightKey = null;

  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const chip = (k, n, sm) => `<span class="chip ${k}${sm ? ' sm' : ''}" title="${NAME[k]}"><b>${n}</b></span>`;
  const gem = (n) => `<span class="gem" title="Soul gems"><b>${n}</b></span>`;
  const pct = (x) => Math.round(x * 100) + '%';
  const meter = (v, max, cls) => `<div class="meter ${cls || ''}"><i style="width:${Math.max(0, Math.min(100, (100 * v) / max))}%"></i></div>`;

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
    return out.join('<br>');
  }

  // ── header ──
  function hud() {
    const cur = S.phase === 'over' ? '' : S.phase;
    const step = (k, n, ic) => `<span class="${cur === k ? 'on' : ''}">${ICON[ic]}${n}</span>`;
    return `<header class="hud">
      <div><div class="label">Day ${S.day} · ${S.day >= G.BOSS_MARCH_DAY ? 'the Gatewright marches' : `he marches on night ${G.BOSS_MARCH_DAY}`}</div><h1>Hearth &amp; Horde</h1></div>
      <div class="tracker" aria-label="Phase of the day">${step('gather', 'Dawn', 'sun')}${step('merchant', 'Merchant', 'cart')}${step('night', 'Night', 'moon')}</div>
      <button class="btn link" data-act="new">New game</button></header>`;
  }

  // ── player mat ──
  function mat() {
    const st = G.stats(S);
    const owned = {};
    for (const id of S.owned) { const c = G.CARD_BY_ID[id].color; owned[c] = (owned[c] || 0) + 1; }
    return `<aside class="mat" aria-label="Your player mat">
      <div class="herocard">
        <div class="row between"><h2>The Warden</h2><span class="small num">${S.kills} kills</span></div>
        <div class="attrs">${[['STR', st.str], ['DEX', st.dex], ['SPD', st.spd], ['WIS', st.wis], ['ARM', st.def]].map(([k, v]) => `<div><b class="num">${v}</b><span>${k}</span></div>`).join('')}</div>
        <div class="row between"><span class="label" style="color:var(--ink-soft)">Health</span><b class="num">${S.hp} / ${st.maxHp}</b></div>${meter(S.hp, st.maxHp)}
        <div class="small">${esc(st.weapon.name)}: ${st.weapon.min + st.str}–${st.weapon.max + st.str}, can miss<br>${esc(st.spell.name)}: ${st.spell.dmg + st.wis}, range ${G.SPELL_RANGE}, never misses</div>
        <div class="small">Each turn: ${st.moves} moves · ${st.strikes} strike${st.strikes > 1 ? 's' : ''} · ${st.casts} cast${st.casts > 1 ? 's' : ''} · dodge ${pct(st.dodge)} · recover ${st.rec} at dawn${st.scout ? ` · scout ${st.scout}` : ''}</div>
      </div>
      <div class="panel"><div class="row between"><span class="label">House</span><b class="num">${S.house} / ${G.HOUSE_MAX}</b></div>${meter(S.house, G.HOUSE_MAX, 'house')}</div>
      <div class="panel"><div class="row between"><span class="label">Purse</span><span class="small num">${G.tokenCount(S)} / ${G.TOKEN_CAP}</span></div>
        <div class="purse">${[...G.COLORS, 'gold'].map((k) => `<span>${chip(k, S.tokens[k], true)}</span>`).join('')}<span>${gem(S.gems)}</span></div></div>
      <div class="panel"><span class="label">Your cards · each is a permanent discount</span>
        <div class="owned">${G.COLORS.filter((k) => owned[k]).map((k) => `<div class="ostack ${k}" title="${owned[k]} ${NAME[k]}">${Array.from({ length: Math.min(4, owned[k]) }, (_, i) => `<i style="top:${i * 2}px;left:${i * 2}px"></i>`).join('')}<b>${owned[k]}</b></div>`).join('') || '<span class="small">None yet. Buy from the merchant.</span>'}</div></div>
      <div class="panel"><span class="label">Chronicle</span><ul class="log">${S.log.slice(-60).reverse().map((l) => `<li class="${l.kind}">${esc(l.text)}</li>`).join('')}</ul></div>
    </aside>`;
  }

  // ── day: bank + market ──
  function bank() {
    const ok = G.gatherOk(S, sel);
    return `<div class="area-title"><h2>Dawn: gather</h2><span class="label">${S.picks} of 2 actions left</span></div>
      <div class="small">Take 3 different coins, or 2 of one kind, or spend the action patching the house. Tap a stack twice for two.</div>
      <div class="bank">${G.COLORS.map((k) => {
        const n = sel.filter((x) => x === k).length;
        return `<button class="stack" data-act="sel" data-k="${k}" aria-pressed="${n > 0}" aria-label="${NAME[k]} coin">
          <span class="pile">${[0, 1, 2, 3].map((i) => `<span class="chip ${k}" style="top:${-i * 4 + 12}px"><b></b></span>`).join('')}</span>
          <b class="n">${NAME[k]}</b><span class="small">${BOOSTS[k]}</span></button>`;
      }).join('')}</div>
      <div class="row between"><div class="hand"><span class="label">In hand</span>${sel.map((k) => chip(k, '')).join('') || '<span class="small">nothing yet</span>'}</div>
        <div class="row"><button class="btn brass" data-act="take" ${ok ? '' : 'disabled'}>Take coins</button>
        <button class="btn" data-act="repair" ${S.house >= G.HOUSE_MAX ? 'disabled' : ''}>Patch house +${G.REPAIR}</button>
        <button class="btn link" data-act="skip">Skip to merchant</button></div></div>`;
  }
  function cardHtml(id, reserved) {
    const k = G.CARD_BY_ID[id], p = G.price(S, k), open = S.phase === 'merchant';
    const cost = G.COLORS.filter((x) => p.need[x]).map((x) => chip(x, p.need[x], true)).join('') + (k.gems ? gem(k.gems) : '');
    return `<article class="card ${k.color} ${open && p.ok ? 'can' : ''} ${open ? '' : 'dim'}">
      <div class="band"><span class="label">${k.type}</span>${ICON[k.type]}</div>
      <div class="name">${esc(k.name)}</div><div class="fx">${fxText(k)}</div>
      <div class="cost">${cost || '<span class="free">Free with your discounts</span>'}</div>
      ${open ? `<div class="acts"><button class="buy" data-act="buy" data-id="${id}" ${p.ok ? '' : 'disabled'}>Buy</button>${reserved ? '' : `<button data-act="reserve" data-id="${id}" ${!S.reservedToday && S.reserved.length < 3 ? '' : 'disabled'} title="Set aside for later and take a gold coin">Hold</button>`}</div>` : ''}
    </article>`;
  }
  function market() {
    const names = { 3: 'Relics', 2: 'Fine goods', 1: 'Common goods' };
    let h = `<div class="area-title"><h2>${S.phase === 'merchant' ? 'Midday: the merchant' : 'The merchant’s cart'}</h2>
      ${S.phase === 'merchant' ? '<button class="btn brass" data-act="dusk">Wait for nightfall</button>' : '<span class="label">arrives at midday</span>'}</div>`;
    if (S.phase === 'merchant') h += '<div class="small">Buy as many as you can afford. Each card you own takes 1 off later costs of its colour. Once a day you may hold a card and take a gold coin, which pays for any colour.</div>';
    h += '<div class="market">';
    for (const t of [3, 2, 1]) {
      h += `<div class="mrow"><div class="deck" title="${names[t]}"><span class="pips">${'◆'.repeat(t)}</span><span class="label" style="color:inherit">${S.decks[t].length} left</span></div>
        ${S.rows[t].map((id) => cardHtml(id)).join('')}</div>`;
    }
    if (S.reserved.length) h += `<div class="mrow"><div class="deck"><span class="label" style="color:inherit">Held</span></div>${S.reserved.map((id) => cardHtml(id, true)).join('')}</div>`;
    return h + '</div>';
  }

  // ── night: board + action bar ──
  function boardShell() {
    return `<div class="area-title"><h2 id="nighttitle"></h2><span class="label" id="turnlabel"></span></div>
      <div class="boardwrap"><div class="board" id="board"><div class="tiles" id="tiles"></div><div class="tokens" id="tokens"></div></div></div>
      <div class="actions" id="actions"></div>`;
  }
  function renderTiles(reach) {
    const tiles = document.getElementById('tiles');
    let h = '';
    for (let r = 0; r < G.ROWS; r++) for (let c = 0; c < G.COLS; c++) {
      const k = G.key(r, c), rock = G.isRock(S, r, c), portal = r === G.PORTAL.r && c === G.PORTAL.c, home = G.isHome(r, c);
      const fog = !G.sees(S, S.hero, { r, c }) && !home;
      const tilt = (((r * 7 + c * 13) % 5) - 2) * 0.6;
      const can = reach && reach[k] && !busy;
      h += `<button class="tile ${rock ? 'rock' : ''} ${portal ? 'portal' : ''} ${home ? 'home' : ''} ${fog ? 'fog' : ''} ${can ? 'reach' : ''}"
        style="--tilt:${tilt}deg" ${can ? `data-act="walk" data-k="${k}" aria-label="Walk here (${reach[k].length} step${reach[k].length > 1 ? 's' : ''})"` : 'tabindex="-1" aria-hidden="true"'}>${rock ? ICON.rock : home ? ICON.home : ''}</button>`;
    }
    tiles.innerHTML = h;
  }
  function place(el, r, c) { el.style.left = (c * 100) / G.COLS + '%'; el.style.top = (r * 100) / G.ROWS + '%'; }
  function renderTokens() {
    const layer = document.getElementById('tokens'), seen = new Set();
    const want = [{ id: 'hero', kind: 'hero', r: S.hero.r, c: S.hero.c }].concat(S.units);
    for (const u of want) {
      seen.add(u.id);
      let el = layer.querySelector(`[data-uid="${u.id}"]`);
      if (!el) {
        el = document.createElement(u.kind === 'foe' ? 'button' : 'div');
        el.dataset.uid = u.id;
        el.className = 'tok spawn';
        place(el, u.r, u.c);
        layer.appendChild(el);
        setTimeout(() => el.classList.remove('spawn'), 400);
      }
      const strike = u.kind === 'foe' && G.canHit(S, u, 'weapon'), cast = u.kind === 'foe' && G.canHit(S, u, 'spell');
      const useMode = mode === 'spell' ? (cast ? 'cast' : strike ? 'strike' : '') : strike ? 'strike' : cast ? 'cast' : '';
      el.className = `tok ${u.kind} ${u.kind === 'foe' ? (u.boss ? 'boss' : u.type) : ''} ${useMode && !busy ? 'target ' + useMode : ''}${el.classList.contains('spawn') ? ' spawn' : ''}`;
      if (u.kind === 'hero') el.innerHTML = `<span class="disc" title="You">${ICON.hero}</span>`;
      else if (u.kind === 'blip') el.innerHTML = `<span class="disc" title="A blip: 1 to 3 creatures">${u.scouted ? u.enemies.length : '?'}</span>`;
      else {
        el.innerHTML = `<span class="disc">${u.boss ? 'G' : u.name[0]}<span class="hpbar"><i style="width:${(100 * u.hp) / u.maxHp}%"></i></span></span>`;
        el.setAttribute('aria-label', `${u.name}, ${u.hp} of ${u.maxHp} health${useMode ? ', attack' : ''}`);
        el.title = `${u.name}: ${u.hp}/${u.maxHp} health`;
        if (useMode && !busy) { el.dataset.act = 'hit'; el.dataset.m = useMode === 'cast' ? 'spell' : 'weapon'; } else delete el.dataset.act;
      }
      place(el, u.r, u.c);
    }
    for (const el of [...layer.children]) if (!seen.has(el.dataset.uid)) el.remove();
  }
  function float(uid, text, cls) {
    const el = document.querySelector(`#tokens [data-uid="${uid}"]`);
    if (!el) return;
    const f = document.createElement('span');
    f.className = 'floater ' + (cls || ''); f.textContent = text;
    el.appendChild(f);
    if (cls === 'bad') { el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt'); }
    setTimeout(() => f.remove(), 950);
  }
  function renderActions() {
    const st = G.stats(S), t = S.turn, home = G.isHome(S.hero.r, S.hero.c);
    const foes = S.units.filter((u) => u.kind === 'foe');
    const outside = S.units.reduce((a, u) => a + (u.kind === 'blip' ? u.enemies.length : u.boss ? 0 : 1), 0);
    const barCost = outside * G.houseDmgPer(S.day) + (S.day >= G.BOSS_MARCH_DAY ? G.BOSS_HOUSE_DMG : 0);
    document.getElementById('nighttitle').textContent = S.clear ? `Night ${S.day}: the path is quiet` : `Night ${S.day}: the horde`;
    document.getElementById('turnlabel').textContent = S.clear ? '' : `turn ${t.n} · ${S.queue.length} still in the portal`;
    const ctr = (n, label) => `<span class="counter ${n ? '' : 'zero'}"><i class="num">${n}</i>${label}</span>`;
    let h;
    if (S.clear) {
      h = `<div class="small">Every creature is dead or gone. The Gatewright waits at the portal: 120 health, hits for 10, armor 3, ward 3. ${S.bossTried ? 'You have already faced him tonight.' : 'Kill him to win. You can try once a night.'}</div>
        <div class="row"><button class="btn brass" data-act="boss" ${S.bossTried ? 'disabled' : ''}>Challenge the Gatewright</button><button class="btn" data-act="bar">Go home to bed</button></div>`;
    } else {
      h = `<div class="row between"><div class="counters">${ctr(t.moves, 'moves')}${ctr(t.strikes, `strike · ${esc(st.weapon.name)}`)}${ctr(t.casts, `cast · ${esc(st.spell.name)}`)}</div>
          <div class="seg" role="group" aria-label="Attack with"><button data-act="mode" data-m="weapon" aria-pressed="${mode === 'weapon'}">Weapon</button><button data-act="mode" data-m="spell" aria-pressed="${mode === 'spell'}">Spell</button></div></div>
        <div class="small">Tap a lit square to walk. Tap a ringed creature to attack: weapons reach the 8 squares around you, spells reach ${G.SPELL_RANGE} squares in line of sight. Creatures in a blip appear when you can see them.</div>
        <div class="row"><button class="btn brass" data-act="end" ${busy ? 'disabled' : ''}>End turn</button>
          <button class="btn danger" data-act="bar" ${home && !busy ? '' : 'disabled'} title="Only from your doorstep">Bar the door${home ? ` (house −${barCost})` : ': walk home first'}</button></div>`;
      if (foes.length) {
        h += `<div class="foelist">${foes.map((e) => `<div class="foeline ${e.boss ? 'boss' : e.type}"><span class="dot"></span><span><b>${esc(e.name)}</b> ${e.hp}/${e.maxHp} · hits ${Math.max(1, e.dmg - st.def)}${e.armor ? ` · armor ${e.armor}` : ''}${e.ward ? ` · ward ${e.ward}` : ''} · ${pct(G.hitChance(st, e))} to hit<br><span class="small">${esc(e.hint)}</span></span></div>`).join('')}</div>`;
      }
    }
    document.getElementById('actions').innerHTML = h;
  }
  function renderNight() {
    const play = document.getElementById('play');
    const k = 'n' + S.day + ':' + G.key(G.PORTAL.r, G.PORTAL.c) + ':' + S.board.rocks.join(',');
    if (nightKey !== k || !document.getElementById('board')) { play.innerHTML = boardShell(); nightKey = k; }
    play.className = 'felt night';
    renderTiles(S.clear ? null : G.reach(S));
    renderTokens();
    renderActions();
  }

  function endBanner() {
    const win = S.result === 'win';
    return `<div class="banner"><h2>${win ? `The portal is shut. You won on night ${S.day}.` : `Your house fell on night ${S.day}.`}</h2>
      <div class="small">${S.kills} creatures killed · ${S.owned.length} cards bought.</div><button class="btn brass" data-act="new">Play again</button></div>`;
  }

  const RULES = `<details class="rules"><summary>How to play</summary><div class="cols">
    <div><h3>Dawn and midday</h3><ul>
      <li><b>Dawn:</b> two actions. Each takes 3 different coins, 2 of one kind, or patches the house. You can hold 10 coins.</li>
      <li><b>Midday:</b> the merchant lays out three rows of four cards. Each card you own takes 1 off later costs of its colour, so early buys pay for late ones. Fine goods and relics also cost soul gems. Hold a card to keep it for later and take a gold coin.</li></ul>
      <h3>Night</h3><p>Blips come out of the portal one at a time and creep toward your house. Each hides 1 to 3 creatures that appear the moment you can see them (3 squares, rocks block sight). A blip that reaches the house smashes in for damage and slinks off, so meet them on the path.</p>
      <p>On your turn you get moves, a weapon strike and a spell cast, in any order. Then the horde moves and every creature next to you attacks.</p></div>
    <div><h3>Your attributes</h3><ul>
      <li><b>Strength</b> adds to weapon damage. Weapons roll a range and can miss; armor blunts them.</li>
      <li><b>Wisdom</b> adds to spell damage. Spells hit for a fixed amount from range and never miss; wards blunt them. Every 2 Wisdom scouts one more blip; every 4 grants an extra cast.</li>
      <li><b>Dexterity</b> adds 5% to hit and 6% to dodge.</li>
      <li><b>Speed</b> gives an extra move for every 2 points and an extra strike for every 4.</li>
      <li><b>Armor</b> comes off every hit you take. <b>Meals</b> raise max health and dawn recovery.</li></ul>
      <h3>Ending the night</h3><p>From your doorstep you can bar the door: every creature still on the board damages the house. If you go down, the same happens plus 2. Clear the board to challenge the Gatewright. From night 12 he hits your house each dawn he lives. The house falling is the only way to lose.</p></div>
  </div></details>`;

  function render() {
    if (!document.getElementById('play')) {
      app.innerHTML = '<div id="hud"></div><div class="table"><section id="play" class="felt"></section><div id="mat"></div></div>' + RULES;
    }
    document.getElementById('hud').innerHTML = hud();
    document.getElementById('mat').innerHTML = mat();
    const play = document.getElementById('play');
    if (S.phase === 'night') renderNight();
    else {
      nightKey = null;
      play.className = 'felt';
      play.innerHTML = S.phase === 'over' ? endBanner() + market() : (S.phase === 'gather' ? bank() : '') + market();
    }
    try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) { /* storage is optional */ }
  }

  const wait = (ms) => new Promise((res) => setTimeout(res, ms));
  async function walk(path) {
    busy = true; render();
    for (const p of path) {
      const r = G.step(S, p.r, p.c);
      render();
      if (!r || r.revealed) break;
      await wait(190);
    }
    busy = false; render();
  }
  function hit(uid, m) {
    const u = S.units.find((x) => x.id === uid);
    if (!u) return;
    const before = u.hp, wasNight = S.phase;
    if (!G.attack(S, m, uid)) return;
    const after = S.units.find((x) => x.id === uid);
    const dmg = before - (after ? after.hp : 0);
    float(uid, dmg > 0 ? '−' + dmg : 'miss', dmg > 0 ? '' : 'miss');
    if (!after) { const el = document.querySelector(`#tokens [data-uid="${uid}"]`); if (el) { el.style.transition = 'opacity .4s, transform .4s'; el.style.opacity = '0'; el.style.transform = 'scale(.4)'; } }
    if (wasNight === 'night' && S.phase !== 'night') { render(); return; }
    setTimeout(render, after ? 0 : 380);
  }
  async function endTurn() {
    busy = true;
    const hp = S.hp, house = S.house;
    G.endTurn(S);
    if (S.phase !== 'night') { busy = false; render(); return; }
    render();
    if (S.hp < hp) float('hero', '−' + (hp - S.hp), 'bad');
    if (S.house < house) float('hero', 'house −' + (house - S.house), 'bad');
    await wait(260);
    busy = false; render();
  }

  app.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const a = b.dataset.act;
    if (busy && a !== 'new') return;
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
    else if (a === 'dusk') { G.endMerchant(S); mode = 'weapon'; }
    else if (a === 'walk') { const path = G.reach(S)[+b.dataset.k]; if (path) walk(path); return; }
    else if (a === 'hit') { hit(b.dataset.uid, b.dataset.m); return; }
    else if (a === 'mode') mode = b.dataset.m;
    else if (a === 'end') { endTurn(); return; }
    else if (a === 'bar') G.barDoor(S);
    else if (a === 'boss') G.challengeBoss(S);
    else if (a === 'new') { S = G.newGame(); sel = []; busy = false; }
    render();
  });

  function start(data) {
    S = data && data.state;
    if (!S) { try { S = JSON.parse(localStorage.getItem(SAVE)); } catch (e) { S = null; } }
    if (!S || !S.rows || !Array.isArray(S.units)) S = G.newGame();
    render();
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ state: S }));
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
