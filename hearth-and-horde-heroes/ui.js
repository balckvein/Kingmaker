/* Hearth & Horde: Heroes — the table. One landscape screen; tap to select, the turn bar confirms.
   Pictures and numbers wherever words aren't needed. */
(function () {
  'use strict';
  const G = window.HHH;
  const SAVE = 'hearth-and-horde-heroes-save';
  const ATTR_NAME = { str: 'Strength', dex: 'Dexterity', spd: 'Speed', wis: 'Wisdom', hp: 'Health' };
  const COIN_NAME = { iron: 'Iron', hide: 'Hide', feather: 'Feather', rune: 'Rune', grain: 'Grain', gold: 'Gold' };
  const CCLS = { iron: 'str', hide: 'dex', feather: 'spd', rune: 'wis', grain: 'hp', gold: 'gold' };
  const ROW_NAME = { 3: 'Horrors', 2: 'Brutes', 1: 'Vermin' };
  const SEAT_NAMES = ['Bryn', 'Ash', 'Corra', 'Dain'];
  const sv = (body, fill) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const IC = {
    str: sv('<path d="M3.5 9.5l6-6 4.5 4.5-6 6z" fill="currentColor"/><path d="M11.5 11.5l8.5 8.5"/>'),
    dex: sv('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
    spd: sv('<path d="M4 5.5l6.5 6.5L4 18.5M12 5.5l6.5 6.5-6.5 6.5"/>'),
    wis: sv('<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/>'),
    hp: sv('<path d="M12 20.5s-8-5-8-11a4.4 4.4 0 0 1 8-2.6 4.4 4.4 0 0 1 8 2.6c0 6-8 11-8 11z"/>', true),
    weapon: sv('<path d="M14 4h6v6l-9 9-3-3z"/><path d="M5 14l5 5M3 21l3-3"/>'),
    spell: sv('<path d="M5 21L15 9"/><path d="M17 3l1.2 2.8L21 7l-2.8 1.2L17 11l-1.2-2.8L13 7l2.8-1.2z" fill="currentColor"/>'),
    armor: sv('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'),
    trinket: sv('<circle cx="12" cy="14" r="6"/><path d="M9 5l3 3 3-3-3-2z" fill="currentColor"/>'),
    meal: sv('<path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4"/>'),
    cart: sv('<path d="M3 6h3l2 10h11l2-7H7"/><circle cx="10" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/>'),
    merc: sv('<path d="M4 15a8 8 0 0 1 16 0v2.5H4z"/><path d="M12 7v10.5M9 21h6"/>'),
    hold: sv('<path d="M6 3h12v18l-6-4.5L6 21z"/>'),
    coins: sv('<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>'),
    bot: sv('<rect x="4.5" y="8" width="15" height="11" rx="3"/><path d="M12 4v4"/><circle cx="9" cy="13.5" r="1.2" fill="currentColor"/><circle cx="15" cy="13.5" r="1.2" fill="currentColor"/>'),
    first: sv('<path d="M6 21V4"/><path d="M6 4h12l-2.5 4L18 12H6z" fill="currentColor"/>'),
    wait: sv('<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>'),
    x: sv('<path d="M6 6l12 12M18 6L6 18"/>'),
    check: sv('<path d="M4.5 12.5l5 5L19.5 7"/>'),
    moon: sv('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="currentColor"/>'),
    portal: sv('<circle cx="12" cy="12" r="9"/><path d="M12 7.5a4.5 4.5 0 1 1-4.5 4.5"/>'),
    card: sv('<rect x="6" y="3" width="12" height="18" rx="2"/>'),
    plus: sv('<path d="M12 5v14M5 12h14"/>'),
    arrow: sv('<path d="M4 12h15M13 6l6 6-6 6"/>'),
    scroll: sv('<path d="M7 3h11a2 2 0 0 1 2 2v2h-4"/><path d="M16 7v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2h10"/><path d="M7 3a2 2 0 0 0-2 2v12M9 8h4M9 12h4"/>'),
    skull: sv('<path d="M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14z"/><circle cx="9" cy="11" r="1.6" fill="currentColor"/><circle cx="15" cy="11" r="1.6" fill="currentColor"/>'),
  };
  let S = null, sel = null, coins = [], back = [], botTimer = null, flashId = null;
  let setup = { n: 2, names: SEAT_NAMES.slice(), bots: [false, true, true, true], ending: 'stone' };

  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const chip = (k, n, extra) => `<span class="chip c-${CCLS[k]} ${extra || ''}" title="${COIN_NAME[k]}"><b>${n}</b></span>`;
  const gem = (n) => `<span class="gemn"><i class="gemi"></i>${n}</span>`;
  const stone = (n) => `<span class="gemn"><i class="stonei"></i>${n === undefined ? '' : n}</span>`;
  // a coloured attribute pill: icon + number (state: '', 'miss')
  const pill = (k, n, state) => `<span class="pill c-${k} ${state || ''}" title="${ATTR_NAME[k]} ${n}">${IC[k]}<b>${n}</b></span>`;
  const ava = (p) => `<span class="ava c-${p.color}" title="${esc(p.name)}">${esc(p.name[0] || '?')}</span>`;
  const me = () => S.players[S.cur];
  const human = () => S && !S.over && !me().bot;

  // ── left: heroes ──
  function heroes() {
    return S.players.map((p, i) => {
      const a = G.attrs(p), active = i === S.cur && !S.over;
      const marks = (i === S.start && !S.over ? `<span class="mark first" title="First player">${IC.first}</span>` : '') +
        (p.bot ? `<span class="mark" title="Computer">${IC.bot}</span>` : '') +
        (active && p.bot ? `<span class="mark spin" title="Thinking">${IC.wait}</span>` : '') +
        (p.doneAt !== null ? `<span class="mark done" title="Quest complete">${IC.portal}</span>` : '') +
        (p.mercs.length ? `<span class="mercn" title="Mercenaries">${IC.merc}${p.mercs.length}</span>` : '');
      return `<div class="hero ${active ? 'active' : ''}">
        <div class="top">${ava(p)}<div class="name">${esc(p.name)}</div>${marks}
          <span class="score">${G.stones(p) ? stone(G.stones(p)) : ''}${gem(G.gems(p))}</span></div>
        <div class="attrs">${G.ATTRS.map((k) => `<div class="c-${k}" title="${ATTR_NAME[k]}">${IC[k]}<b class="num">${a[k]}</b></div>`).join('')}</div>
        <div class="coins">${[...G.COLORS, 'gold'].map((k) => chip(k, p.tokens[k], p.tokens[k] ? '' : 'zero')).join('')}
          <span class="held" title="${p.held.length} held">${'<i></i>'.repeat(p.held.length)}</span></div>
      </div>`;
    }).join('');
  }

  // ── centre: cards ──
  function cardState(id) {
    if (!human()) return '';
    const c = G.BY_ID[id];
    if (c.kind === 'gear') return G.canBuy(S, id) ? 'can' : '';
    if (!G.canHunt(S, id)) return '';
    return 'can';
  }
  const dropChips = (c) => (c.drop ? Object.entries(c.drop).map(([k, n]) => `<span class="drop" title="Drops ${n} ${COIN_NAME[k]}">${chip(k, '+' + n)}</span>`).join('') : '');
  const lootPill = (k, n) => `<span class="loot c-${k}" title="+${n} ${ATTR_NAME[k]}">+${n}${IC[k]}</span>`;
  function mobCard(id, mini) {
    const c = G.BY_ID[id], a = G.attrs(me());
    const cls = `card mob ${c.tier === 3 ? 'horror' : ''} ${cardState(id)} ${sel === id ? 'sel' : ''} ${flashId === id ? 'flash' : ''}`;
    if (mini) return `<button class="mini ${cls}" data-act="pick" data-id="${id}"><span class="nm">${esc(c.name)}</span><span class="row1">${c.gems ? gem(c.gems) : ''}${c.stone ? stone() : ''}${dropChips(c)}${lootPill(c.loot, 1)}</span></button>`;
    return `<button class="${cls}" data-act="pick" data-id="${id}" data-g="${esc(c.name[0])}" aria-label="${esc(c.name)}">
      <span class="hd"><span class="pts">${c.gems ? gem(c.gems) : ''}${c.stone ? '<i class="stonei big" title="Portal Stone"></i>' : ''}</span><span class="rew">${lootPill(c.loot, 1)}${dropChips(c)}</span></span>
      <span class="nm">${esc(c.name)}</span>
      <span class="reqs">${Object.entries(c.req).map(([k, v]) => pill(k, v, a[k] < v ? 'miss' : '')).join('')}</span></button>`;
  }
  // Per colour on a gear card: the coins you still pay, with a badge for what your stat in that colour covers.
  function costParts(c) {
    const p = me(), a = G.attrs(p);
    return Object.entries(c.cost).map(([k, n]) => {
      const at = G.ATTR_OF[k], cov = Math.min(n, Math.max(0, a[at] - G.START)), pay = n - cov;
      const short = pay > p.tokens[k]; // red ring: you don't hold enough of this colour (gold may still cover it)
      return `<span class="costc ${short ? 'short' : ''}" title="${n} ${COIN_NAME[k]}${cov ? `, ${cov} covered by ${ATTR_NAME[at]}` : ''}${short ? `, you have ${p.tokens[k]}` : ''}">${pay ? chip(k, pay) : `<span class="paid c-${at}">${IC.check}</span>`}${cov ? `<span class="cov c-${at}">${IC[at]}${cov}</span>` : ''}</span>`;
    }).join('');
  }
  function gearCard(id, mini) {
    const c = G.BY_ID[id], price = G.gearPrice(me(), c);
    const cls = `card gearc ${cardState(id)} ${sel === id ? 'sel' : ''} ${flashId === id ? 'flash' : ''}`;
    const fx = Object.entries(c.fx).map(([k, v]) => lootPill(k, v)).join('');
    if (mini) return `<button class="mini ${cls}" data-act="pick" data-id="${id}"><span class="nm">${esc(c.name)}</span><span class="row1">${fx}</span></button>`;
    return `<button class="${cls}" data-act="pick" data-id="${id}" aria-label="${esc(c.name)}">
      <span class="hd"><span class="tp" title="${c.type}">${IC[c.type]}</span><span class="fx">${fx}</span></span>
      <span class="nm">${esc(c.name)}</span>
      <span class="cost">${costParts(c)}</span></button>`;
  }
  function rows() {
    let h = '';
    for (const t of [3, 2, 1]) {
      const left = S.decks[t].length;
      h += `<div class="crow"><button class="deck ${left ? '' : 'empty'} ${sel === 'deck' + t ? 'sel' : ''}" data-act="pick" data-id="deck${t}" aria-label="${ROW_NAME[t]} deck, ${left} left" title="${ROW_NAME[t]}">
        <span class="pips">${'<i></i>'.repeat(t)}</span>${IC.skull}<span class="num">${left}</span></button>
        ${S.rows[t].map((id) => mobCard(id)).join('')}${'<span class="slot"></span>'.repeat(4 - S.rows[t].length)}</div>`;
    }
    h += `<div class="crow"><div class="deck gear" title="Merchant">${IC.cart}<span class="num">${S.shopDeck.length}</span></div>
      ${S.shop.map((id) => gearCard(id)).join('')}${'<span class="slot"></span>'.repeat(4 - S.shop.length)}</div>`;
    return h;
  }
  function bank() {
    return [...G.COLORS, 'gold'].map((k) => {
      const n = S.supply[k], picked = coins.filter((x) => x === k).length;
      const can = human() && k !== 'gold' && n > 0;
      return `<button class="stack ${picked ? 'picked' : ''} ${n ? '' : 'out'}" data-act="coin" data-k="${k}" ${can ? '' : 'disabled'} aria-label="${COIN_NAME[k]}, ${n} left" title="${COIN_NAME[k]}">
        ${picked ? `<span class="pick">${picked}</span>` : ''}<span class="pile">${[0, 1, 2].map((j) => `<span class="chip c-${CCLS[k]}" style="top:${6 - j * 3}px"><b>${j === 2 ? n : ''}</b></span>`).join('')}</span>
        <span class="sym c-${CCLS[k]}">${k === 'gold' ? IC.plus : IC[CCLS[k]]}</span></button>`;
    }).join('');
  }

  // ── right: quest, mercenaries, held cards, turn bar ──
  function questFormula() {
    const q = G.QUESTS[S.quest], plus = `<span class="op">${IC.plus}</span>`;
    let f = gem(q.gems);
    if (q.stones) f += plus + stone(q.stones);
    if (q.mercs) f += plus + `<span class="gemn">${IC.merc}${q.mercs}</span>`;
    if (q.everyRow) f += plus + `<span class="gemn">${IC.skull}<span class="pips">${[1, 2, 3].map((t) => '<i></i>'.repeat(t)).join(' ')}</span></span>`;
    if (q.allAttr) f += plus + G.ATTRS.map((k) => pill(k, q.allAttr)).join('');
    return f;
  }
  function quest() {
    const q = G.QUESTS[S.quest];
    return `<span class="qhead">${IC.portal}<span class="nm">${esc(q.name)}</span></span><span class="formula">${questFormula()}</span>
      ${S.gatewright ? `<span class="formula small">${IC.skull}${Object.entries(S.gatewright).map(([k, v]) => pill(k, v)).join('')}<span class="op">${IC.arrow}</span>${gem('+3')}</span>` : ''}`;
  }
  function mercs() {
    const a = G.attrs(me());
    return S.mercRow.map((id) => {
      const m = G.BY_ID[id];
      return `<div class="merc" title="${esc(m.name)}"><div class="t"><span class="f">${esc(m.name[0])}</span><span class="nm">${esc(m.name)}</span>${gem(m.gems)}</div>
        <div class="rq">${Object.entries(m.req).map(([k, v]) => pill(k, v, a[k] < v ? 'miss' : '')).join('')}</div></div>`;
    }).join('');
  }
  function myHeld() {
    const p = me(), out = p.held.map((id) => (G.BY_ID[id].kind === 'mob' ? mobCard(id, true) : gearCard(id, true)));
    while (out.length < G.HOLD_MAX) out.push('<span class="mini empty"></span>');
    return out.join('');
  }
  // One line per turn: the action, then anything that followed from it automatically (a mercenary, quest complete).
  function evGroup(g) {
    const extra = g.slice(1).map((e) => e.what === 'merc'
      ? `<span class="auto">${IC.merc}${gem(3)}</span>` : `<span class="auto">${IC.portal}${IC.check}</span>`).join('');
    return evRow(g[0]).replace(/<\/div>$/, extra + '</div>');
  }
  function evRow(e) {
    const p = S.players[e.who];
    if (!p) return '';
    let body = '';
    if (e.what === 'take') body = IC.coins + e.colors.map((k) => chip(k, '')).join('') + (e.back && e.back.length ? `<span class="op">${IC.arrow}</span>` + e.back.map((k) => `<span class="gave">${chip(k, '−')}</span>`).join('') : '');
    else if (e.what === 'buy') body = IC.cart + `<span class="evn">${esc(G.BY_ID[e.id].name)}</span>`;
    else if (e.what === 'hunt') { const c = G.BY_ID[e.id]; body = IC.weapon + `<span class="evn">${esc(c.name)}</span>` + (c.gems ? gem(c.gems) : '') + Object.entries(e.got || {}).map(([k, n]) => chip(k, '+' + n)).join('') + (c.stone ? stone() : ''); }
    else if (e.what === 'hold') body = IC.hold + (e.blind ? IC.card : `<span class="evn">${esc(G.BY_ID[e.id].name)}</span>`);
    else if (e.what === 'merc') body = IC.merc + `<span class="evn">${esc(G.BY_ID[e.id].name)}</span>` + gem(3);
    else if (e.what === 'done') body = IC.portal + IC.check;
    else body = IC.x;
    return `<div class="ev">${ava(p)}${body}</div>`;
  }
  function turnbar() {
    const p = me();
    let what = '', why = '', btns = '';
    const head = `<span class="rnd">${IC.moon}<b class="num">${S.round}</b>${S.finalRound && !S.over ? `<span class="final" title="Final round">${IC.wait}</span>` : ''}</span>`;
    if (S.over) {
      const w = S.players[S.ranking[0].i];
      what = `${IC.portal}${ava(w)}<span class="evn">${esc(w.name)}</span>`;
      btns = `<button class="btn go" data-act="setup">${IC.plus}New game</button><button class="btn" data-act="results">${IC.scroll}Results</button>`;
    }
    else if (p.bot) { what = `${ava(p)}<span class="spin">${IC.wait}</span>`; }
    else if (coins.length) {
      // Over the purse limit: tap coins to give back (purse + the ones being taken).
      const over = G.overBy(p, coins), shape = G.canTake(S, coins), ok = shape && G.canTake(S, coins, back);
      what = `${ava(p)}${IC.coins}${coins.map((k) => chip(k, '')).join('')}`;
      if (!shape) why = coinHint();
      else if (over) {
        const have = { ...p.tokens }; for (const k of coins) have[k]++; for (const k of back) have[k]--;
        why = `<span class="formula giveback"><span class="op">${IC.arrow}</span><b class="${back.length === over ? '' : 'no'}">${back.length}/${over}</b>
          ${[...G.COLORS, 'gold'].filter((k) => have[k] > 0 || back.includes(k)).map((k) => `<button class="gb" data-act="back" data-k="${k}" aria-label="Give back ${COIN_NAME[k]}">${chip(k, have[k])}${back.filter((x) => x === k).length ? `<span class="pick">−${back.filter((x) => x === k).length}</span>` : ''}</button>`).join('')}</span>`;
      }
      btns = `<button class="btn go" data-act="take" ${ok ? '' : 'disabled'}>${IC.check}Take</button><button class="btn icon" data-act="clear" aria-label="Cancel">${IC.x}</button>`;
    } else if (typeof sel === 'string') {
      const t = +sel.slice(4);
      what = `${ava(p)}${IC.hold}<span class="pips">${'<i></i>'.repeat(t)}</span>${IC.card}<span class="op">${IC.plus}</span>${chip('gold', 1)}`;
      btns = `<button class="btn go" data-act="hold" ${G.canHold(S, sel) ? '' : 'disabled'}>${IC.hold}Hold</button><button class="btn icon" data-act="clear" aria-label="Cancel">${IC.x}</button>`;
    } else if (sel) {
      const c = G.BY_ID[sel], heldIt = p.held.includes(sel);
      if (c.kind === 'gear') {
        // price − what your stats cover = coins to pay → what the gear gives
        const price = G.gearPrice(p, c), a = G.attrs(p);
        const printed = Object.entries(c.cost).map(([k, n]) => chip(k, n)).join('');
        const covered = Object.entries(c.cost).map(([k, n]) => [G.ATTR_OF[k], Math.min(n, Math.max(0, a[G.ATTR_OF[k]] - G.START))]).filter(([, v]) => v).map(([at, v]) => pill(at, v)).join('');
        const pay = G.COLORS.filter((k) => price.need[k]).map((k) => chip(k, price.need[k])).join('') + (price.coins.gold && price.ok ? `<span class="op">(</span>${chip('gold', price.coins.gold)}<span class="op">)</span>` : '');
        what = `${ava(p)}<span class="evn">${esc(c.name)}</span>`;
        why = `<span class="formula buyf">${printed}${covered ? `<span class="op">−</span>${covered}<span class="op">=</span>${pay || `<span class="free">${IC.check}</span>`}` : ''}<span class="op">${IC.arrow}</span>${Object.entries(c.fx).map(([k, v]) => lootPill(k, v)).join('')}</span>`;
        if (!G.canBuy(S, sel)) {
          const missing = G.COLORS.map((k) => [k, Math.max(0, price.need[k] - p.tokens[k])]).filter(([, n]) => n);
          const lack = missing.reduce((n, [, m]) => n + m, 0) - p.tokens.gold;
          why += `<span class="formula short-line"><span class="no">${IC.x}</span>${missing.map(([k, n]) => `<span class="costc short">${chip(k, '−' + n)}</span>`).join('')}${p.tokens.gold ? `<span class="op">${IC.plus}</span>${chip('gold', p.tokens.gold)}<span class="op">=</span><b class="no">−${lack}</b>` : ''}</span>`;
        }
        btns = `<button class="btn go" data-act="buy" ${G.canBuy(S, sel) ? '' : 'disabled'}>${IC.cart}Buy</button>`;
      } else {
        const plan = G.huntPlan(p, c), a = G.attrs(p);
        const miss = Object.entries(c.req).filter(([k, v]) => a[k] < v).map(([k, v]) => pill(k, '−' + (v - a[k]), 'miss')).join('');
        what = `${ava(p)}<span class="evn">${esc(c.name)}</span>`;
        why = plan.ok
          ? `<span class="formula">${IC.check}<span class="op">${IC.arrow}</span>${lootPill(c.loot, 1)}${c.gems ? gem(c.gems) : ''}${dropChips(c)}${c.stone ? stone() : ''}</span>`
          : `<span class="formula">${miss}<span class="no">${IC.x}</span></span>`;
        btns = `<button class="btn go" data-act="hunt" ${G.canHunt(S, sel) ? '' : 'disabled'}>${IC.weapon}Hunt</button>`;
      }
      btns += heldIt ? '' : `<button class="btn" data-act="hold" ${G.canHold(S, sel) ? '' : 'disabled'}>${IC.hold}Hold</button>`;
      btns += `<button class="btn icon" data-act="clear" aria-label="Cancel">${IC.x}</button>`;
    } else {
      what = `${ava(p)}<span class="evn">${esc(p.name)}</span>`;
      why = `<span class="formula">${IC.coins}<span class="op">/</span>${IC.card}</span>`;
      if (!G.legalMoves(S).length) btns = `<button class="btn" data-act="pass">${IC.x}Pass</button>`;
    }
    return `${head}<div class="what">${what}</div><div class="why">${why}</div>${btns ? `<div class="btns">${btns}</div>` : ''}`;
  }
  function coinHint() {
    const p = me();
    if (coins.length === 2 && coins[0] === coins[1]) return `<span class="formula">${chip(coins[0], '')}<b class="no">${S.supply[coins[0]]}</b><span class="op">&lt;</span><b>4</b></span>`;
    return `<span class="formula">${chip('iron', '')}${chip('hide', '')}${chip('feather', '')}<span class="op">/</span>${chip('rune', '')}${chip('rune', '')}</span>`;
  }

  // ── overlays ──
  function setupSheet() {
    const seats = Array.from({ length: setup.n }, (_, i) => `<div class="seat"><span class="ava c-${G.ATTRS[i]}">${i + 1}</span>
      <input id="name${i}" value="${esc(setup.names[i])}" maxlength="14" aria-label="Hero ${i + 1} name">
      <span class="seg"><button data-act="seatbot" data-i="${i}" data-v="0" aria-pressed="${!setup.bots[i]}">Player</button><button data-act="seatbot" data-i="${i}" data-v="1" aria-pressed="${setup.bots[i]}">${IC.bot}</button></span></div>`).join('');
    return `<div class="overlay"><div class="sheet"><h2>Hearth &amp; Horde: Heroes</h2>
      <div style="display:flex;gap:10px;align-items:center"><span class="seg">${[2, 3, 4].map((n) => `<button data-act="seats" data-n="${n}" aria-pressed="${setup.n === n}">${n} heroes</button>`).join('')}</span></div>
      <div class="seats">${seats}</div>
      <div class="endings">${Object.entries(G.ENDINGS).map(([k, v]) => `<button data-act="ending" data-k="${k}" aria-pressed="${setup.ending === k}">${esc(v)}</button>`).join('')}</div>
      <button class="go" data-act="start">Start</button></div></div>`;
  }
  function handoverSheet() {
    const p = me();
    return `<div class="overlay"><div class="sheet handover"><span class="rnd">${IC.moon}<b>${S.round}</b></span>
      <div class="who">${ava(p)}<h2>${esc(p.name)}</h2></div>
      <button class="go" data-act="begin">${IC.first}Start turn</button></div></div>`;
  }
  // Every move of the game, newest first, grouped by round, so you can follow what the computer heroes did.
  // Moves grouped one per turn: the action, then anything automatic it caused (a mercenary joining, quest complete).
  function turnGroups() {
    const groups = [];
    for (const e of S.events || []) {
      const g = groups[groups.length - 1];
      if ((e.what === 'merc' || e.what === 'done') && g && g[0].who === e.who) g.push(e); else groups.push([e]);
    }
    return groups;
  }
  // The strip under the merchant: newest move first, with a round marker where the round changes.
  function feed() {
    let h = '', round = null;
    for (const g of turnGroups().slice(-24).reverse()) {
      if (g[0].round !== round) { round = g[0].round; h += `<span class="fround">${IC.moon}<b>${round}</b></span>`; }
      h += evGroup(g);
    }
    return `<button class="fopen" data-act="hist" aria-label="Full history">${IC.scroll}</button><div class="fitems">${h || '<span class="small">—</span>'}</div>`;
  }
  function historySheet() {
    const groups = [];
    for (const e of S.events || []) {
      const g = groups[groups.length - 1];
      if ((e.what === 'merc' || e.what === 'done') && g && g[0].who === e.who) g.push(e); else groups.push([e]);
    }
    let h = '', round = null;
    for (const g of groups.slice().reverse()) {
      if (g[0].round !== round) { round = g[0].round; h += `<div class="hround">${IC.moon}<b>${round}</b></div>`; }
      h += evGroup(g);
    }
    return `<div class="overlay" data-act="hist"><div class="sheet history" data-stop="1"><div class="hhead">${IC.scroll}<span class="grow"></span>
      <button class="btn icon" data-act="hist" aria-label="Close">${IC.x}</button></div><div class="hlist">${h || '<span class="small">—</span>'}</div></div></div>`;
  }
  function endSheet() {
    return `<div class="overlay"><div class="sheet"><h2>${IC.portal} ${esc(S.players[S.ranking[0].i].name)}</h2>
      <div class="podium">${S.ranking.map((r, k) => { const p = S.players[r.i]; return `<div><b>${k + 1}</b>${ava(p)}<span>${esc(p.name)}</span>
        <span class="r">${r.done ? `<span class="done">${IC.portal}${IC.check}</span>` : ''}${G.stones(p) ? stone(G.stones(p)) : ''}${gem(r.gems)}<span class="gemn">${IC.card}${r.cards}</span></span></div>`; }).join('')}</div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="go" style="background:#fff8;box-shadow:none" data-act="look">${IC.card}Table</button><button class="go" data-act="setup">New game</button></div></div></div>`;
  }

  // ── render ──
  let showSetup = false, hideEnd = false, showHistory = false, tab = 'merc', lastHuman = null, lockUntil = 0;
  const needHandover = () => S && !S.over && !showSetup && !me().bot && S.players.filter((p) => !p.bot).length > 1 && lastHuman !== S.cur;
  // If drawing the table ever fails, start over from the setup sheet instead of leaving a frozen screen.
  let recovering = false;
  function render() {
    try { draw(); recovering = false; }
    catch (e) {
      console.error(e);
      if (recovering) throw e;
      recovering = true; freshTable(); render();
    }
  }
  function draw() {
    document.querySelector('.histbtn').innerHTML = IC.scroll;
    $('heroes').innerHTML = heroes();
    $('rows').innerHTML = rows();
    $('bank').innerHTML = bank();
    $('quest').innerHTML = quest();
    $('mercs').innerHTML = mercs();
    $('myheld').innerHTML = myHeld();
    $('heldlabel').innerHTML = `${IC.hold}${ava(me())}`;
    $('merclabel').innerHTML = IC.merc;
    $('tabs').innerHTML = `<button data-act="tab" data-t="merc" aria-pressed="${tab === 'merc'}" aria-label="Mercenaries">${IC.merc}<b>${S.mercRow.length}</b></button><button data-act="tab" data-t="held" aria-pressed="${tab === 'held'}" aria-label="Held cards">${IC.hold}<b>${me().held.length}</b></button>`;
    $('side').dataset.tab = tab;
    $('turnbar').innerHTML = turnbar();
    $('feed').innerHTML = feed();
    $('overlay').innerHTML = showSetup ? setupSheet() : showHistory ? historySheet() : S.over && !hideEnd ? endSheet() : needHandover() ? handoverSheet() : '';
    try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) { /* optional */ }
    scheduleBot();
  }
  function scheduleBot() {
    clearTimeout(botTimer);
    if (!S || S.over || showSetup || !me().bot) return;
    botTimer = setTimeout(() => {
      G.botMove(S);
      flashId = S.last && S.last.id;
      sel = null; coins = [];
      render();
      setTimeout(() => { flashId = null; }, 1300);
    }, 900);
  }
  function act(fn) { if (fn()) { flashId = null; sel = null; coins = []; back = []; lockUntil = Date.now() + 600; } render(); }

  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const a = b.dataset.act;
    if (a === 'seats') { readNames(); setup.n = +b.dataset.n; return render(); }
    if (a === 'seatbot') { readNames(); setup.bots[+b.dataset.i] = b.dataset.v === '1'; return render(); }
    if (a === 'ending') { readNames(); setup.ending = b.dataset.k; return render(); }
    if (a === 'start') {
      readNames();
      S = G.newGame({ ending: setup.ending, heroes: Array.from({ length: setup.n }, (_, i) => ({ name: setup.names[i].trim() || SEAT_NAMES[i], bot: setup.bots[i] })) });
      showSetup = false; hideEnd = false; sel = null; coins = []; lastHuman = null;
      if (S.players.every((p) => p.bot)) S.players[0].bot = false;
      return render();
    }
    if (a === 'setup' || a === 'new') { showSetup = true; return render(); }
    if (a === 'look') { hideEnd = true; return render(); }
    if (a === 'results') { hideEnd = false; showHistory = false; return render(); }
    if (a === 'begin') { lastHuman = S.cur; lockUntil = Date.now() + 300; return render(); }
    if (Date.now() < lockUntil || needHandover()) return;
    if (a === 'tab') { tab = b.dataset.t; return render(); }
    if (a === 'hist') { if (b.classList.contains('overlay') && ev.target.closest('[data-stop]')) return; showHistory = !showHistory; return render(); }
    if (!human()) return;
    if (a === 'coin') {
      const k = b.dataset.k, n = coins.filter((x) => x === k).length;
      sel = null;
      if (n === 0 && coins.length < 3 && new Set(coins).size === coins.length) coins.push(k);
      else if (n === 1 && coins.length === 1) coins.push(k);
      else coins = coins.filter((x) => x !== k);
      back = [];
      return render();
    }
    if (a === 'pick') { coins = []; const id = b.dataset.id; sel = id.startsWith('deck') ? id : +id; return render(); }
    if (a === 'clear') { sel = null; coins = []; back = []; return render(); }
    if (a === 'take') return act(() => G.take(S, coins, back));
    if (a === 'back') {
      const k = b.dataset.k, have = { ...me().tokens }; for (const c of coins) have[c]++; for (const c of back) have[c]--;
      if (have[k] > 0 && back.length < G.overBy(me(), coins)) back.push(k); else { const i = back.indexOf(k); if (i >= 0) back.splice(i, 1); }
      return render();
    }
    if (a === 'buy') return act(() => G.buy(S, sel));
    if (a === 'hunt') return act(() => G.hunt(S, sel));
    if (a === 'hold') return act(() => G.hold(S, sel));
    if (a === 'pass') return act(() => G.pass(S));
  });
  function readNames() { for (let i = 0; i < setup.n; i++) { const el = $('name' + i); if (el) setup.names[i] = el.value; } }

  // Phones get their own smaller table (800×380) so everything is drawn about twice as large on screen.
  function fit() {
    const box = document.querySelector('.fit'), w = box.clientWidth, h = box.clientHeight;
    const phone = h < 560 || w < 960;
    document.body.classList.toggle('phone', phone);
    // On a phone the table is 380 tall and as wide as the screen's shape allows, so nothing is wasted at the sides.
    const H = phone ? 380 : 720, W = phone ? Math.max(860, Math.min(1000, Math.round((H * w) / h))) : 1280;
    $('stage').style.width = phone ? W + 'px' : '';
    $('stage').style.transform = `translate(-50%, -50%) scale(${Math.min(w / W, h / H)})`;
  }
  addEventListener('resize', fit);
  addEventListener('orientationchange', () => setTimeout(fit, 250));

  // A sample table under the setup sheet, so the screen is never empty.
  function freshTable() {
    try { localStorage.removeItem(SAVE); } catch (e) { /* optional */ }
    S = G.newGame({ seed: 12, heroes: [{ name: 'Bryn' }, { name: 'Ash', bot: true }, { name: 'Corra', bot: true }] });
    showSetup = true; showHistory = false; hideEnd = false; sel = null; coins = []; back = []; lastHuman = null;
  }
  function start(data) {
    S = data && data.state;
    if (!S) { try { S = JSON.parse(localStorage.getItem(SAVE)); } catch (e) { S = null; } }
    if (!G.validSave(S)) freshTable();
    fit(); render();
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ state: S }));
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
