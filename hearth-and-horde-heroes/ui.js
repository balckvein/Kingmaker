/* Hearth & Horde: Heroes — the table. One landscape screen; every tap selects, the turn bar confirms. */
(function () {
  'use strict';
  const G = window.HHH;
  const SAVE = 'hearth-and-horde-heroes-save';
  const AB = { str: 'STR', dex: 'DEX', spd: 'SPD', wis: 'WIS', hp: 'HP' };
  const COIN_NAME = { iron: 'Iron', hide: 'Hide', feather: 'Feather', rune: 'Rune', grain: 'Grain', gold: 'Gold' };
  const CCLS = { iron: 'str', hide: 'dex', feather: 'spd', rune: 'wis', grain: 'hp', gold: 'gold' };
  const ROW_NAME = { 3: 'Horrors', 2: 'Brutes', 1: 'Vermin' };
  const SEAT_NAMES = ['Bryn', 'Ash', 'Corra', 'Dain'];
  let S = null, sel = null, coins = [], botTimer = null, flashId = null;
  let setup = { n: 2, names: SEAT_NAMES.slice(), bots: [false, true, true, true], ending: 'stone' };

  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const chip = (k, n, extra) => `<span class="chip c-${CCLS[k]} ${extra || ''}" title="${COIN_NAME[k]}"><b>${n}</b></span>`;
  const me = () => S.players[S.cur];
  const human = () => S && !S.over && !me().bot;

  // ── left: heroes ──
  function heroes() {
    return S.players.map((p, i) => {
      const a = G.attrs(p), active = i === S.cur && !S.over;
      return `<div class="hero ${active ? 'active' : ''}">
        <div class="top"><span class="ava c-${p.color}">${esc(p.name[0] || '?')}</span>
          <div style="min-width:0"><div class="name">${esc(p.name)}</div><div class="sub">${active ? (p.bot ? 'thinking…' : 'your turn') : p.bot ? 'computer' : 'hero'}${i === S.start && !S.over ? ' · <span class="first">first this round</span>' : ''}</div></div>
          <span class="score"><small title="Portal Stones">${G.stones(p) ? `<i class="stonei"></i>${G.stones(p)}` : ''}</small><span style="display:flex;align-items:center;gap:6px"><i class="gemi"></i><span class="num">${G.gems(p)}</span></span></span></div>
        <div class="attrs">${G.ATTRS.map((k) => `<div class="c-${k}"><b class="num">${a[k]}</b><span>${AB[k]}</span></div>`).join('')}</div>
        <div class="coins">${[...G.COLORS, 'gold'].map((k) => chip(k, p.tokens[k], p.tokens[k] ? '' : 'zero')).join('')}
          <span class="held" title="${p.held.length} held card${p.held.length === 1 ? '' : 's'}">${'<i></i>'.repeat(p.held.length)}</span></div>
        ${p.doneAt !== null || p.mercs.length ? `<div class="coins">${p.doneAt !== null ? '<span class="done">Quest complete</span>' : ''}<span class="sub" style="margin-left:auto">${p.mercs.length ? p.mercs.length + ' mercenar' + (p.mercs.length > 1 ? 'ies' : 'y') : ''}</span></div>` : ''}
      </div>`;
    }).join('');
  }

  // ── centre: cards ──
  function cardState(id) {
    if (!human()) return '';
    const c = G.BY_ID[id];
    if (c.kind === 'gear') return G.canBuy(S, id) ? 'can' : '';
    if (!G.canHunt(S, id)) return '';
    return G.huntPlan(me(), c).short ? 'rally' : 'can';
  }
  function mobCard(id, mini) {
    const c = G.BY_ID[id], a = G.attrs(me());
    const cls = `card mob ${c.tier === 3 ? 'horror' : ''} ${cardState(id)} ${sel === id ? 'sel' : ''} ${flashId === id ? 'flash' : ''}`;
    if (mini) return `<button class="mini ${cls}" data-act="pick" data-id="${id}"><span class="nm">${esc(c.name)}</span><span style="display:flex;gap:3px;align-items:center">${c.gems ? `<i class="gemi"></i>${c.gems}` : ''}${c.stone ? '<i class="stonei"></i>' : ''}</span></button>`;
    return `<button class="${cls}" data-act="pick" data-id="${id}" data-g="${esc(c.name[0])}" aria-label="${esc(c.name)}">
      <span class="hd"><span class="pts">${c.gems ? `<i class="gemi"></i>${c.gems}` : ''}${c.stone ? '<i class="stonei" title="Portal Stone"></i>' : ''}</span><span class="loot c-${c.loot}">+1 ${AB[c.loot]}</span></span>
      <span class="nm">${esc(c.name)}</span>
      <span class="reqs">${Object.entries(c.req).map(([k, v]) => `<span class="req c-${k} ${a[k] < v ? 'miss' : ''}"><i>${v}</i><span>${AB[k]}</span></span>`).join('')}</span></button>`;
  }
  function gearCard(id, mini) {
    const c = G.BY_ID[id], price = G.gearPrice(me(), c);
    const cls = `card gearc ${cardState(id)} ${sel === id ? 'sel' : ''} ${flashId === id ? 'flash' : ''}`;
    const fx = Object.entries(c.fx).map(([k, v]) => `<span class="loot c-${k}">+${v} ${AB[k]}</span>`).join('');
    if (mini) return `<button class="mini ${cls}" data-act="pick" data-id="${id}"><span class="nm">${esc(c.name)}</span><span style="display:flex;gap:3px">${fx}</span></button>`;
    const cost = G.COLORS.filter((k) => price.need[k]).map((k) => chip(k, price.need[k])).join('');
    return `<button class="${cls}" data-act="pick" data-id="${id}" aria-label="${esc(c.name)}">
      <span class="hd"><span class="tp">${c.type}</span><span class="fx">${fx}</span></span>
      <span class="nm">${esc(c.name)}</span>
      <span class="cost">${cost || '<span class="free">Free for you</span>'}</span></button>`;
  }
  function rows() {
    let h = '';
    for (const t of [3, 2, 1]) {
      const left = S.decks[t].length;
      h += `<div class="crow"><button class="deck ${left ? '' : 'empty'} ${sel === 'deck' + t ? 'sel' : ''}" data-act="pick" data-id="deck${t}" aria-label="${ROW_NAME[t]} deck">
        <span>${'◆'.repeat(t)}</span><span class="d">${ROW_NAME[t]}</span><span class="num">${left}</span></button>
        ${S.rows[t].map((id) => mobCard(id)).join('')}${'<span class="slot"></span>'.repeat(4 - S.rows[t].length)}</div>`;
    }
    h += `<div class="crow"><div class="deck gear"><span>✦</span><span class="d">Merchant</span><span class="num">${S.shopDeck.length}</span></div>
      ${S.shop.map((id) => gearCard(id)).join('')}${'<span class="slot"></span>'.repeat(4 - S.shop.length)}</div>`;
    return h;
  }
  function bank() {
    return [...G.COLORS, 'gold'].map((k) => {
      const n = S.supply[k], picked = coins.filter((x) => x === k).length;
      const can = human() && k !== 'gold' && n > 0;
      return `<button class="stack ${picked ? 'picked' : ''} ${n ? '' : 'out'}" style="position:relative" data-act="coin" data-k="${k}" ${can ? '' : 'disabled'} aria-label="${COIN_NAME[k]}, ${n} left">
        ${picked ? `<span class="pick">${picked}</span>` : ''}<span class="pile">${[0, 1, 2].map((j) => `<span class="chip c-${CCLS[k]}" style="top:${6 - j * 3}px"><b>${j === 2 ? n : ''}</b></span>`).join('')}</span>
        <small>${COIN_NAME[k]}</small></button>`;
    }).join('');
  }

  // ── right: quest, mercenaries, held cards, turn bar ──
  function quest() {
    const q = G.QUESTS[S.quest];
    return `<span class="label" style="color:#e6c8ff">The quest</span><span class="nm">${esc(q.name)}</span><span class="txt">${esc(q.text)}</span>
      ${S.gatewright ? `<span class="gw">Gatewright: ${Object.entries(S.gatewright).map(([k, v]) => `<span class="loot c-${k}">${v} ${AB[k]}</span>`).join('')}</span>` : ''}`;
  }
  function mercs() {
    const a = G.attrs(me());
    return S.mercRow.map((id) => {
      const m = G.BY_ID[id];
      return `<div class="merc"><div class="t"><span class="f">${esc(m.name[0])}</span><span class="nm">${esc(m.name)}</span><span class="p"><i class="gemi"></i>${m.gems}</span></div>
        <div class="rq">${Object.entries(m.req).map(([k, v]) => `<span class="c-${k} ${a[k] < v ? 'miss' : ''}">${v} ${AB[k]}</span>`).join('')}</div></div>`;
    }).join('') || '<span class="label">All hired</span>';
  }
  function myHeld() {
    const p = me(), out = p.held.map((id) => (G.BY_ID[id].kind === 'mob' ? mobCard(id, true) : gearCard(id, true)));
    while (out.length < G.HOLD_MAX) out.push('<span class="mini empty"></span>');
    return out.join('');
  }
  function turnbar() {
    const p = me();
    let what = '', why = '', btns = '';
    if (S.over) { what = 'The portal is shut.'; why = 'See the results.'; }
    else if (p.bot) { what = `${esc(p.name)} is thinking…`; why = 'Computer heroes take their turn on their own.'; }
    else if (coins.length) {
      const ok = G.canTake(S, coins);
      what = 'Take ' + coins.map((k) => COIN_NAME[k]).join(', ') + '?';
      why = ok ? 'This uses your turn.' : coinHint();
      btns = `<button class="btn go" data-act="take" ${ok ? '' : 'disabled'}>Take</button><button class="btn" data-act="clear">Cancel</button>`;
    } else if (typeof sel === 'string') {
      const t = +sel.slice(4);
      what = `Hold the top ${ROW_NAME[t]} card?`;
      why = 'Take it unseen into your hand and a gold coin if any are left. Max ' + G.HOLD_MAX + ' held.';
      btns = `<button class="btn go" data-act="hold" ${G.canHold(S, sel) ? '' : 'disabled'}>Hold</button><button class="btn" data-act="clear">Cancel</button>`;
    } else if (sel) {
      const c = G.BY_ID[sel], heldIt = p.held.includes(sel);
      if (c.kind === 'gear') {
        const price = G.gearPrice(p, c), cost = G.COLORS.filter((k) => price.need[k]).map((k) => `${price.need[k]} ${COIN_NAME[k]}`).join(', ');
        what = `Buy ${esc(c.name)}?`;
        why = `${cost ? 'Costs <b>' + cost + '</b> after your skill discounts' : '<b>Free</b> with your skill'}${price.coins.gold ? ` (gold covers ${price.coins.gold})` : ''}. ${G.canBuy(S, sel) ? '' : 'You can’t afford it yet.'}`;
        btns = `<button class="btn go" data-act="buy" ${G.canBuy(S, sel) ? '' : 'disabled'}>Buy</button>`;
      } else {
        const plan = G.huntPlan(p, c), a = G.attrs(p);
        const miss = Object.entries(c.req).filter(([k, v]) => a[k] < v).map(([k, v]) => `${v - a[k]} ${AB[k]}`).join(', ');
        what = `Hunt the ${esc(c.name)}?`;
        if (!plan.short) why = 'Your attributes meet every number. It falls.';
        else if (plan.ok) why = `Short by <b>${miss}</b>. Your coins can cover it: pay <b>${Object.entries(plan.coins).filter(([, v]) => v).map(([k, v]) => v + ' ' + COIN_NAME[k]).join(', ')}</b>.`;
        else if (plan.short <= G.RALLY_MAX) why = `Short by <b>${miss}</b>. You need ${G.RALLY_COST} matching coins (or gold) per missing point.`;
        else why = `Short by <b>${miss}</b>. Coins can only make up ${G.RALLY_MAX} missing points.`;
        btns = `<button class="btn go" data-act="hunt" ${G.canHunt(S, sel) ? '' : 'disabled'}>Hunt</button>`;
      }
      btns += heldIt ? '' : `<button class="btn" data-act="hold" ${G.canHold(S, sel) ? '' : 'disabled'}>Hold</button>`;
      btns += '<button class="btn" data-act="clear">Cancel</button>';
    } else {
      what = `${esc(p.name)}, your turn`;
      why = 'Take coins from the bank, or tap one card to hunt, buy or hold it. One action per turn.';
      if (!G.legalMoves(S).length) btns = '<button class="btn" data-act="pass">Pass</button>';
    }
    const log = S.log.slice(-3).reverse().map((l) => `<span class="${l.kind}">${esc(l.text)}</span>`).join('');
    return `<span class="label">${S.finalRound && !S.over ? 'Final round · ' : ''}Round ${S.round}</span><span class="what">${what}</span><span class="why">${why}</span>
      ${btns ? `<div class="btns">${btns}</div>` : ''}<div class="log">${log}</div>`;
  }
  function coinHint() {
    const p = me();
    if (G.coinCount(p) + coins.length > G.PURSE) return `Your purse holds ${G.PURSE}.`;
    if (coins.length === 2 && coins[0] === coins[1]) return 'Two of one colour only when that pile has 4 or more.';
    return 'Pick 3 different colours, or 2 of the same colour.';
  }

  // ── overlays ──
  function setupSheet() {
    const seats = Array.from({ length: setup.n }, (_, i) => `<div class="seat"><span class="ava c-${G.ATTRS[i]}">${i + 1}</span>
      <input id="name${i}" value="${esc(setup.names[i])}" maxlength="14" aria-label="Hero ${i + 1} name">
      <span class="seg"><button data-act="seatbot" data-i="${i}" data-v="0" aria-pressed="${!setup.bots[i]}">Player</button><button data-act="seatbot" data-i="${i}" data-v="1" aria-pressed="${setup.bots[i]}">Computer</button></span></div>`).join('');
    return `<div class="overlay"><div class="sheet"><h2>Hearth &amp; Horde: Heroes</h2>
      <div class="row" style="display:flex;gap:10px;align-items:center"><span class="label">Heroes</span><span class="seg">${[2, 3, 4].map((n) => `<button data-act="seats" data-n="${n}" aria-pressed="${setup.n === n}">${n}</button>`).join('')}</span></div>
      <div class="seats">${seats}</div>
      <span class="label">How the portal is shut</span>
      <div class="endings">${Object.entries(G.ENDINGS).map(([k, v]) => `<button data-act="ending" data-k="${k}" aria-pressed="${setup.ending === k}">${esc(v)}</button>`).join('')}</div>
      <button class="go" data-act="start">Start</button></div></div>`;
  }
  function endSheet() {
    const q = G.QUESTS[S.quest];
    return `<div class="overlay"><div class="sheet"><h2>${esc(S.players[S.ranking[0].i].name)} shuts the portal</h2>
      <span class="label">${esc(q.name)} · ${S.round - 1} rounds</span>
      <div class="podium">${S.ranking.map((r, k) => { const p = S.players[r.i]; return `<div><span>${k + 1}.</span><span class="ava c-${p.color}">${esc(p.name[0])}</span><span>${esc(p.name)}</span>
        <span class="r">${r.done ? '<span class="done">Quest complete</span>' : ''}<span style="display:flex;align-items:center;gap:5px"><i class="gemi"></i>${r.gems}</span><span style="font-weight:600">${r.cards} cards</span></span></div>`; }).join('')}</div>
      <span style="font-size:12px;color:var(--ink-soft)">Heroes who completed the quest rank first, then most portal gems, then fewest cards.</span>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="go" style="background:#fff8;box-shadow:none" data-act="look">Look at the table</button><button class="go" data-act="setup">New game</button></div></div></div>`;
  }

  // ── render ──
  let showSetup = false, hideEnd = false;
  function render() {
    $('heroes').innerHTML = heroes();
    $('rows').innerHTML = rows();
    $('bank').innerHTML = bank();
    $('quest').innerHTML = quest();
    $('mercs').innerHTML = mercs();
    $('myheld').innerHTML = myHeld();
    $('heldlabel').textContent = `${me().name}'s held cards`;
    $('turnbar').innerHTML = turnbar();
    $('overlay').innerHTML = showSetup ? setupSheet() : S.over && !hideEnd ? endSheet() : '';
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
  function act(fn) { if (fn()) { flashId = null; sel = null; coins = []; } render(); }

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
      showSetup = false; hideEnd = false; sel = null; coins = [];
      if (S.players.every((p) => p.bot)) S.players[0].bot = false;
      return render();
    }
    if (a === 'setup' || a === 'new') { showSetup = true; return render(); }
    if (a === 'look') { hideEnd = true; return render(); }
    if (!human()) return;
    if (a === 'coin') {
      const k = b.dataset.k, n = coins.filter((x) => x === k).length;
      sel = null;
      if (n === 0 && coins.length < 3 && new Set(coins).size === coins.length) coins.push(k);
      else if (n === 1 && coins.length === 1) coins.push(k);
      else coins = coins.filter((x) => x !== k);
      return render();
    }
    if (a === 'pick') { coins = []; const id = b.dataset.id; sel = id.startsWith('deck') ? id : +id; if (sel === 'deck0') sel = null; return render(); }
    if (a === 'clear') { sel = null; coins = []; return render(); }
    if (a === 'take') return act(() => G.take(S, coins));
    if (a === 'buy') return act(() => G.buy(S, sel));
    if (a === 'hunt') return act(() => G.hunt(S, sel));
    if (a === 'hold') return act(() => G.hold(S, sel));
    if (a === 'pass') return act(() => G.pass(S));
  });
  function readNames() { for (let i = 0; i < setup.n; i++) { const el = $('name' + i); if (el) setup.names[i] = el.value; } }

  function fit() {
    const k = Math.min(innerWidth / 1280, innerHeight / 720);
    $('stage').style.transform = `translate(-50%, -50%) scale(${k})`;
  }
  addEventListener('resize', fit);

  function start(data) {
    S = data && data.state;
    if (!S) { try { S = JSON.parse(localStorage.getItem(SAVE)); } catch (e) { S = null; } }
    if (!S || !S.players || !S.supply || S.start === undefined) {
      // open on a sample game so the table is never empty; the setup sheet sits on top
      S = G.newGame({ seed: 12, heroes: [{ name: 'Bryn' }, { name: 'Ash', bot: true }, { name: 'Corra', bot: true }] });
      showSetup = true;
    }
    fit(); render();
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ state: S }));
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
