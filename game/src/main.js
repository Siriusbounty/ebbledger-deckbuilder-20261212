// EBBLEDGER — run state machine: title → map → combat → reward → … → Auditor.
// You are the Tide Clerk, climbing a drowned counting-house to settle the
// one account the sea never closes: yours.
import { CARDS, REWARD_POOL, RELICS, makeCard, starterDeck, SUITS } from './cards.js';
import { encounterFor } from './enemies.js';
import { buildRunMap, NODE_KINDS, reachableFrom } from './run-map.js';
import { createCombat, playCard, endTurn, combatWon, tideOfTurn } from './combat.js';
import {
  renderHand, renderEcho, renderTopbar, renderTerraces, renderRail,
  cardHtml, floater, portraitSvg,
} from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed')) || (Date.now() % 2147483647);
function rng() {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
}
const pick = (arr) => arr[Math.floor(rng() * arr.length)];

let run = null;
let floors = [];
let combat = null;
let screen = 'title';
let pendingNode = null;
let rewardChoices = [];
let shopStock = [];

const $ = (id) => document.getElementById(id);

function newRun() {
  run = {
    hp: 80, maxHp: 80, ward: 0, might: 0, soak: 0, weakNext: false,
    gold: 60, deck: starterDeck(), relics: [], floor: 0, col: 1,
    fightsWon: 0, cardsPlayed: 0, bestChain: 0,
  };
  floors = buildRunMap(rng);
  combat = null;
  pendingNode = null;
}

function log(text) { $('logbar').innerHTML = text; }

function render() {
  renderTopbar($('topbar'), run, combat);
  renderEcho($('echo-banner'), combat);
  renderHand($('hand'), run, combat);
  renderRail(run, combat, floors);
  $('end-turn').disabled = screen !== 'combat';
  const terraces = $('terraces');
  const scr = $('screen');
  if (screen === 'combat' && combat) {
    terraces.style.display = '';
    scr.style.display = 'none';
    renderTerraces(terraces, run, combat);
  } else {
    terraces.style.display = 'none';
    scr.style.display = '';
    scr.innerHTML = screenHtml();
  }
  bind();
}

function screenHtml() {
  if (screen === 'title') return `
    <h2>The sea keeps books.</h2>
    <p class="lead">You are the <b>Tide Clerk</b>, last employee of a counting-house
    that drowned with its ledgers open. Climb <b>12 floors</b> of toll wraiths,
    ledger crabs and bell divers. Draft a deck, chase the <b>Echo</b> — play a
    suit twice in a row and the second card <b>resonates ×1.5</b> — and mind the
    tide: <b>🌊 Flood</b> swells every attack, <b>🏖️ Ebb</b> deepens Salt wards.
    At the top, <b>the Undertow Auditor</b> waits to close your account.</p>
    <p class="lead" style="margin-top:12px">Every foe shows its <b>intent</b> before it
    strikes. Your hand lives on the left, the map spine on the right — nothing
    you need ever leaves the screen.</p>
    <button class="bigbtn" data-act="start">▶ BEGIN THE CLIMB</button>`;

  if (screen === 'map') {
    const open = reachableFrom(run.col, run.floor, floors);
    const rows = floors.map((row, fi) => row.map((node) => {
      const isOpen = fi === run.floor && open.includes(node);
      const cls = fi < run.floor ? 'done' : isOpen ? 'open' : '';
      return `<button class="mapnode ${cls} ${node.kind === 'boss' ? 'boss-node' : ''}" data-node="${fi}:${node.col}"
        ${isOpen ? '' : 'disabled'}>
        <span class="glyph">${NODE_KINDS[node.kind].glyph}</span>
        ${NODE_KINDS[node.kind].name}<br><small>floor ${fi + 1}</small></button>`;
    }).join('')).reverse().join('');
    return `<h2>🗺️ Choose your next room</h2>
      <p class="lead">Floor ${run.floor + 1} of 12. Elites carry relics; rests heal or
      upgrade; the market sells cards. The Auditor keeps the top floor.</p>
      <div class="mapgrid">${rows}</div>`;
  }

  if (screen === 'reward') return `
    <h2>🏆 The room is settled</h2>
    <p class="lead">Take one card for your deck, or leave the page blank.</p>
    <div class="choices">${rewardChoices.map((c, i) =>
      `<div style="width:212px">${cardHtml(c, i, run, null)
        .replace('data-hand', 'data-reward')}</div>`).join('')}
    </div>
    <button class="bigbtn" data-act="skip-reward">Skip — keep the deck lean</button>`;

  if (screen === 'rest') return `
    <h2>🕯️ A dry ledge</h2>
    <p class="lead">For one hour, the water forgets you. HP ${run.hp}/${run.maxHp}.</p>
    <div class="choices">
      <button class="choice" data-act="rest-heal"><h3>🛌 Rest</h3>
        <p>Heal ${Math.round(run.maxHp * 0.3)} HP (30% of max).</p></button>
      <button class="choice" data-act="rest-upgrade"><h3>🖋️ Annotate</h3>
        <p>Upgrade a random card in your deck (+damage / +ward, marked +).</p></button>
    </div>`;

  if (screen === 'shop') return `
    <h2>⚖️ The Tide Market</h2>
    <p class="lead">Everything here washed up from someone else\u2019s run. Gold: 🪙 ${run.gold}</p>
    <div class="choices">${shopStock.map((item, i) => `
      <button class="choice" data-shop="${i}" ${run.gold < item.price ? 'disabled style="opacity:.45"' : ''}>
        <h3>${item.label}</h3><p>${item.text}</p><p><b>🪙 ${item.price}</b></p></button>`).join('')}
    </div>
    <button class="bigbtn" data-act="leave">Leave the market</button>`;

  if (screen === 'event') return `
    <h2>❓ A ledger with your name in it</h2>
    <p class="lead">Every page is a day you don\u2019t remember, itemised. The last line
    is blank, and the pen is warm.</p>
    <div class="choices">
      <button class="choice" data-act="event-sign"><h3>✍️ Sign it</h3>
        <p>Gain a random relic. Lose 8 HP — the ink is not only ink.</p></button>
      <button class="choice" data-act="event-tear"><h3>🔥 Tear the page</h3>
        <p>Remove a random starter card from your deck. Gain 40 gold in loose change.</p></button>
      <button class="choice" data-act="event-walk"><h3>🚶 Walk away</h3>
        <p>Heal 6 HP. Some debts age into folklore.</p></button>
    </div>`;

  if (screen === 'victory') return `
    <h2>🌅 ACCOUNT CLOSED</h2>
    <p class="lead">The Auditor stamps your page <b>PAID IN FULL</b> and, for the first
    time in a century, the tide goes out and stays out. You climbed 12 floors,
    won ${run.fightsWon} fights, played ${run.cardsPlayed} cards, and your longest
    Echo chain ran ×${run.bestChain + 1}.</p>
    <button class="bigbtn" data-act="again">▶ NEW RUN</button>`;

  if (screen === 'defeat') return `
    <h2>🌊 The sea collects</h2>
    <p class="lead">On floor ${run.floor + 1}, your name joins the alphabetical drowned.
    You won ${run.fightsWon} fights and played ${run.cardsPlayed} cards. The ledger
    closes — but a new clerk is already drying their boots.</p>
    <button class="bigbtn" data-act="again">▶ TRY AGAIN</button>`;

  return '';
}

function gainRelic() {
  const owned = new Set(run.relics);
  const pool = RELICS.filter((r) => !owned.has(r.id));
  if (!pool.length) { run.gold += 75; return '75 gold (no relics left)'; }
  const relic = pick(pool);
  run.relics.push(relic.id);
  return `${relic.name} — ${relic.text}`;
}

function enterNode(node) {
  pendingNode = node;
  run.col = node.col;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    run.ward = 0; run.might = 0; run.soak = 0;
    const foes = encounterFor(run.floor + 1, node.kind, rng);
    combat = createCombat(run, foes, rng);
    screen = 'combat';
    log(`⚔️ Floor ${run.floor + 1}: ${foes.map((f) => f.name).join(' + ')}. `
      + `${tideOfTurn(1)} turn — intents are shown, plan by them.`);
    sfx.bell();
  } else if (node.kind === 'rest') {
    screen = 'rest'; log('🕯️ A dry ledge. Rest, or annotate a card.');
  } else if (node.kind === 'shop') {
    shopStock = [0, 1, 2].map(() => {
      const card = makeCard(pick(REWARD_POOL));
      return { kind: 'card', card, price: 45 + Math.floor(rng() * 40),
               label: `${SUITS[card.suit].glyph} ${card.name}`, text: card.text };
    });
    shopStock.push({ kind: 'remove', price: 60, label: '✂️ Strike a card',
                     text: 'Remove a random starter card from your deck.' });
    shopStock.push({ kind: 'heal', price: 40, label: '🍵 Brine tea',
                     text: 'Heal 18 HP.' });
    screen = 'shop'; log('⚖️ The Tide Market. Spend, or save for a better tide.');
  } else {
    screen = 'event'; log('❓ A ledger with your name in it…');
  }
  render();
}

function afterRoom() {
  combat = null;
  run.floor += 1;
  if (pendingNode?.kind === 'boss') { screen = 'victory'; sfx.win(); render(); return; }
  screen = 'map';
  log(`🗺️ Floor ${run.floor} settled. Choose the next room.`);
  render();
}

function winCombat() {
  const kind = pendingNode.kind;
  run.fightsWon += 1;
  let gold = 18 + Math.floor(rng() * 16) + run.floor * 2;
  if (kind === 'elite') gold += 35;
  if (run.relics.includes('tollCoin')) gold = Math.round(gold * 1.25);
  run.gold += gold;
  let extra = '';
  if (run.relics.includes('saltHeart')) {
    run.hp = Math.min(run.maxHp, run.hp + 4);
    extra = ' Salt Heart heals 4.';
  }
  if (kind === 'elite') extra += ` Relic: ${gainRelic()}`;
  log(`🏆 Settled! +${gold} gold.${extra} Draft a card:`);
  sfx.coin();
  rewardChoices = [0, 1, 2].map(() => makeCard(pick(REWARD_POOL), rng() < 0.12));
  combat = null;
  screen = 'reward';
  render();
}

function doPlay(index) {
  if (screen !== 'combat' || !combat) return;
  const events = playCard(run, combat, index, rng);
  if (!events) return;
  run.cardsPlayed += 1;
  run.bestChain = Math.max(run.bestChain, combat.echoChain);
  for (const ev of events) {
    if (ev.type === 'damage') { floater(`-${ev.amount}`); sfx.hit(); }
    if (ev.type === 'ward') { floater(`🛡️ +${ev.amount}`, 'heal'); sfx.ward(); }
    if (ev.type === 'heal') floater(`+${ev.amount} ❤️`, 'heal');
    if (ev.type === 'played') {
      if (ev.mult > 1) { floater(`RESONANCE ×${ev.mult}`); sfx.resonate(); }
      else sfx.play();
      log(`${SUITS[ev.card.suit].glyph} <b>${ev.card.name}</b>`
        + `${ev.mult > 1 ? ` resonates ×${ev.mult}` : ''} — Echo is now ${SUITS[ev.card.suit].name}.`);
    }
  }
  if (combatWon(combat)) { winCombat(); return; }
  render();
}

function doEndTurn() {
  if (screen !== 'combat' || !combat) return;
  const events = endTurn(run, combat, rng);
  const hurt = events.filter((e) => e.type === 'hurt')
    .reduce((sum, e) => sum + e.amount, 0);
  if (hurt) { floater(`-${hurt} ❤️`, 'hurt'); sfx.hurt(); }
  sfx.bell();
  if (run.hp <= 0) {
    run.hp = 0; screen = 'defeat'; combat = null; sfx.lose(); render(); return;
  }
  log(`🔔 ${tideOfTurn(combat.turn)} turn ${combat.turn}. `
    + (hurt ? `You took ${hurt}. ` : 'Your Ward held. ')
    + 'New intents shown — Echo still holds.');
  render();
}

function showDeck(title, cards) {
  const overlay = $('overlay');
  overlay.hidden = false;
  overlay.innerHTML = `<h2>${title} (${cards.length}) — click anywhere to close</h2>
    <div class="deckgrid">${cards.map((c, i) => cardHtml(c, i, run, null)).join('')
      || '<p style="color:#cfe8dd">Empty.</p>'}</div>`;
  overlay.onclick = () => { overlay.hidden = true; };
}

function bind() {
  document.querySelectorAll('[data-hand]').forEach((el) => {
    el.onclick = () => doPlay(Number(el.dataset.hand));
  });
  document.querySelectorAll('[data-foe]').forEach((el) => {
    el.onclick = () => { combat.marked = Number(el.dataset.foe); render(); };
  });
  document.querySelectorAll('[data-reward]').forEach((el) => {
    el.onclick = () => {
      const card = rewardChoices[Number(el.dataset.reward)];
      run.deck.push(card);
      log(`🗂️ <b>${card.name}</b> joins your deck (${run.deck.length} cards).`);
      afterRoom();
    };
  });
  document.querySelectorAll('[data-node]').forEach((el) => {
    el.onclick = () => {
      const [fi, col] = el.dataset.node.split(':').map(Number);
      enterNode(floors[fi].find((n) => n.col === col));
    };
  });
  document.querySelectorAll('[data-shop]').forEach((el) => {
    el.onclick = () => {
      const item = shopStock[Number(el.dataset.shop)];
      if (!item || run.gold < item.price) return;
      run.gold -= item.price;
      if (item.kind === 'card') run.deck.push(item.card);
      if (item.kind === 'heal') run.hp = Math.min(run.maxHp, run.hp + 18);
      if (item.kind === 'remove') removeStarter();
      shopStock = shopStock.filter((s) => s !== item);
      sfx.coin();
      log(`⚖️ Bought: ${item.label}. Gold left: ${run.gold}.`);
      render();
    };
  });
  document.querySelectorAll('[data-pile]').forEach((el) => {
    el.onclick = () => {
      const which = el.dataset.pile;
      if (which === 'deck') showDeck('🗂️ Your deck', run.deck);
      else if (combat) showDeck(which === 'draw' ? '🎴 Draw pile' : '🗑️ Discard',
        which === 'draw' ? combat.drawPile : combat.discard);
    };
  });
  document.querySelectorAll('[data-act]').forEach((el) => {
    el.onclick = () => act(el.dataset.act);
  });
}

function removeStarter() {
  const i = run.deck.findIndex((c) => ['undertow', 'siltShield'].includes(c.id));
  if (i >= 0) run.deck.splice(i, 1);
}

function act(name) {
  if (name === 'start' || name === 'again') {
    if (name === 'again') newRun();
    screen = 'map';
    log('🗺️ Twelve floors. The Auditor keeps the top one. Choose a room.');
  } else if (name === 'skip-reward') afterRoom();
  else if (name === 'leave') afterRoom();
  else if (name === 'rest-heal') {
    run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
    log(`🛌 Rested. HP ${run.hp}/${run.maxHp}.`);
    afterRoom();
  } else if (name === 'rest-upgrade') {
    const candidates = run.deck.filter((c) => !c.upgraded);
    if (candidates.length) {
      const old = pick(candidates);
      const idx = run.deck.indexOf(old);
      run.deck[idx] = makeCard(old.id, true);
      log(`🖋️ Annotated: <b>${run.deck[idx].name}</b>.`);
    }
    afterRoom();
  } else if (name === 'event-sign') {
    run.hp -= 8;
    log(`✍️ Signed. Relic: ${gainRelic()} (−8 HP)`);
    if (run.hp <= 0) { run.hp = 0; screen = 'defeat'; render(); return; }
    afterRoom();
  } else if (name === 'event-tear') {
    removeStarter(); run.gold += 40;
    log('🔥 Page torn. A starter card is gone; +40 gold.');
    afterRoom();
  } else if (name === 'event-walk') {
    run.hp = Math.min(run.maxHp, run.hp + 6);
    log('🚶 You walk away, 6 HP the wiser.');
    afterRoom();
  }
  render();
}

$('end-turn').onclick = doEndTurn;
$('mute').onclick = () => {
  setMuted(!isMuted());
  $('mute').textContent = `sound: ${isMuted() ? 'off' : 'on'}`;
};

document.addEventListener('keydown', (e) => {
  if (!$('overlay').hidden) { $('overlay').hidden = true; return; }
  if (e.key >= '1' && e.key <= '9') doPlay(Number(e.key) - 1);
  else if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
    if (screen === 'combat') doEndTurn();
    else if (screen === 'title') act('start');
  } else if (e.key === 'd' || e.key === 'D') showDeck('🗂️ Your deck', run.deck);
  else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && combat) {
    const alive = combat.foes.map((f, i) => (f.hp > 0 ? i : -1)).filter((i) => i >= 0);
    const pos = alive.indexOf(combat.marked);
    const step = e.key === 'ArrowRight' ? 1 : -1;
    combat.marked = alive[(pos + step + alive.length) % alive.length];
    render();
  }
});

// Deterministic screenshot states (?shot=…): real renders of this same code,
// staged mid-run so the mechanics are visible in a still frame.
function stageShot(kind) {
  newRun();
  run.floor = 4;
  run.gold = 137;
  run.hp = 54;
  run.relics = ['brassKey', 'echoStone'];
  run.deck.push(makeCard('riptide'), makeCard('floodgate'), makeCard('audit', true),
    makeCard('breakwater'), makeCard('secondBell'));
  if (kind === 'map') {
    screen = 'map';
    log('🗺️ Floor 5 of 12 — elite 👑 for a relic, rest 🕯️ to heal, or the market ⚖️.');
    render();
    return;
  }
  if (kind === 'reward') {
    run.floor = 5;
    rewardChoices = [makeCard('maelstrom'), makeCard('compoundDebt', true), makeCard('lastBell')];
    screen = 'reward';
    log('🏆 Elite settled! +68 gold. Relic: 🪨 Echo Stone. Draft a card:');
    render();
    return;
  }
  const boss = kind === 'boss';
  if (boss) run.floor = 11;
  pendingNode = { kind: boss ? 'boss' : 'elite', col: 1 };
  run.ward = 9; run.might = 2;
  const foes = encounterFor(run.floor + 1, pendingNode.kind, rng);
  combat = createCombat(run, foes, rng);
  combat.turn = 3;
  combat.energy = 2;
  combat.echo = 'tide';
  combat.echoChain = 1;
  combat.hand = [makeCard('riptide'), makeCard('siltShield'), makeCard('ledgerMark'),
    makeCard('harbourBell'), makeCard('floodgate')];
  combat.foes[0].soak = 2;
  combat.foes[0].hp = Math.round(combat.foes[0].maxHp * 0.62);
  if (combat.foes[1]) combat.foes[1].weak = 1;
  combat.discard = [makeCard('undertow'), makeCard('undertow')];
  screen = 'combat';
  log('🌊 FLOOD turn 3 — Echo Tide: Riptide & Floodgate RESONATE ×2. Marked foe Soaked.');
  render();
}

newRun();
const shot = params.get('shot');
if (shot) stageShot(shot);
else {
  screen = 'title';
  log('🌊 EBBLEDGER — a tide-table deckbuilder. Press Enter or BEGIN THE CLIMB.');
  render();
}
