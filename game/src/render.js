// Rendering: vertical hand column (left), stepped tide terraces (centre),
// tide gauge + piles + map spine (right). Every screen keeps all three, so
// deck, hand, energy, intents and the map are never out of sight.
import { SUITS, RELICS } from './cards.js';
import { NODE_KINDS } from './run-map.js';
import { tideOfTurn, resonance } from './combat.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Original inline-SVG portraits, one silhouette per foe.
export function portraitSvg(art) {
  const body = {
    wraith: '<path d="M60 8 L92 44 L86 112 L72 96 L60 114 L48 96 L34 112 L28 44 Z" fill="#274b63"/><circle cx="48" cy="46" r="5" fill="#ffe9b8"/><circle cx="72" cy="46" r="5" fill="#ffe9b8"/><rect x="44" y="66" width="32" height="22" rx="3" fill="#c9962e"/><text x="60" y="82" font-size="15" text-anchor="middle" fill="#3a2a00">§</text>',
    crab: '<path d="M28 88 L8 104 M34 96 L20 114 M92 88 L112 104 M86 96 L100 114" stroke="#8c3b2e" stroke-width="7" stroke-linecap="round"/><ellipse cx="60" cy="76" rx="40" ry="27" fill="#8c3b2e"/><path d="M6 30 Q26 18 30 40 Q16 52 4 44 Z" fill="#c2543e"/><path d="M114 30 Q94 18 90 40 Q104 52 116 44 Z" fill="#c2543e"/><path d="M30 44 Q22 58 30 66 M90 44 Q98 58 90 66" stroke="#a84a38" stroke-width="8" fill="none"/><rect x="43" y="58" width="34" height="25" rx="3" fill="#f3e5c3"/><path d="M49 66h22M49 74h22" stroke="#8a6d3b" stroke-width="3"/><path d="M48 52 L46 38 M72 52 L74 38" stroke="#5d2318" stroke-width="4"/><circle cx="46" cy="35" r="6" fill="#fff"/><circle cx="74" cy="35" r="6" fill="#fff"/><circle cx="46" cy="35" r="2.5" fill="#000"/><circle cx="74" cy="35" r="2.5" fill="#000"/>',
    diver: '<circle cx="60" cy="42" r="30" fill="#c9962e"/><circle cx="60" cy="42" r="19" fill="#123c4d"/><circle cx="53" cy="38" r="4" fill="#aee9f7"/><circle cx="67" cy="38" r="4" fill="#aee9f7"/><path d="M38 70 L82 70 L90 114 L30 114 Z" fill="#5d4a2f"/><path d="M30 88h60" stroke="#c9962e" stroke-width="6"/>',
    eel: '<path d="M14 92 Q40 40 66 66 Q92 92 108 34" stroke="#3d2b63" stroke-width="19" fill="none" stroke-linecap="round"/><circle cx="106" cy="32" r="13" fill="#4c3780"/><circle cx="110" cy="28" r="3.5" fill="#ffe9b8"/><path d="M104 40 l8 6 M112 38 l6 8" stroke="#fff" stroke-width="3"/>',
    nun: '<path d="M60 4 Q92 22 88 62 L96 116 L24 116 L32 62 Q28 22 60 4 Z" fill="#e9e4d8"/><path d="M60 4 Q92 22 88 62 L78 64 Q80 30 60 16 Q40 30 42 64 L32 62 Q28 22 60 4 Z" fill="#b8b0a0"/><ellipse cx="60" cy="48" rx="16" ry="20" fill="#e8c39a"/><path d="M44 42 Q60 28 76 42 L76 34 Q60 20 44 34 Z" fill="#8a8272"/><circle cx="53" cy="48" r="3" fill="#2b2118"/><circle cx="67" cy="48" r="3" fill="#2b2118"/><path d="M54 60 Q60 64 66 60" stroke="#8c5a3b" stroke-width="3" fill="none"/><rect x="46" y="82" width="28" height="22" rx="2" fill="#5d4a2f"/><path d="M60 82v22" stroke="#c9962e" stroke-width="3"/>',
    auditor: '<path d="M60 4 L98 36 L92 116 L28 116 L22 36 Z" fill="#10222e"/><path d="M22 36 L98 36 L92 52 L28 52 Z" fill="#c0392b"/><circle cx="46" cy="66" r="6" fill="#ffd166"/><circle cx="74" cy="66" r="6" fill="#ffd166"/><path d="M38 92 Q60 80 82 92" stroke="#ffd166" stroke-width="4" fill="none"/><rect x="40" y="98" width="40" height="14" fill="#f3e5c3"/><text x="60" y="109" font-size="11" text-anchor="middle" fill="#7c1d12">DUE</text>',
    clerk: '<circle cx="60" cy="34" r="20" fill="#e8c39a"/><path d="M36 30 Q60 4 84 30 L84 22 Q60 0 36 22 Z" fill="#0e4d5c"/><path d="M34 116 L40 62 Q60 50 80 62 L86 116 Z" fill="#0e4d5c"/><rect x="46" y="74" width="28" height="34" rx="3" fill="#f3e5c3" transform="rotate(-6 60 90)"/><path d="M52 84h16M52 92h16" stroke="#8a6d3b" stroke-width="3"/>',
  }[art] || '';
  return `<svg class="portrait" viewBox="0 0 120 120" role="img" aria-label="${esc(art)}">${body}</svg>`;
}

export function cardHtml(card, index, run, combat) {
  const mult = combat ? resonance(run, combat, card) : 1;
  const affordable = !combat || card.cost <= combat.energy;
  return `<button class="card suit-${card.suit} ${mult > 1 ? 'resonates' : ''}"
    data-hand="${index}" ${affordable ? '' : 'disabled'}>
    <span class="cost">${card.cost}</span>
    <span class="suit">${SUITS[card.suit].glyph}</span>
    <span class="key">${index + 1}</span>
    <h3>${esc(card.name)}</h3>
    <div class="kind">${SUITS[card.suit].name} · ${card.kind}</div>
    <p>${esc(card.text)}</p>
  </button>`;
}

export function renderHand(el, run, combat) {
  if (!combat) {
    el.innerHTML = `<div style="color:#8fb8a9;font-style:italic;padding:6px">
      Your hand rests. The tide is deciding what you owe next.</div>`;
    return;
  }
  el.innerHTML = combat.hand.map((c, i) => cardHtml(c, i, run, combat)).join('')
    || '<div style="color:#8fb8a9;font-style:italic;padding:6px">Hand empty — end the turn.</div>';
}

export function renderEcho(el, combat) {
  if (!combat || !combat.echo) {
    el.textContent = 'ECHO — play a card; its suit echoes';
    el.className = '';
    return;
  }
  const suit = SUITS[combat.echo];
  el.innerHTML = `ECHO ${suit.glyph} <b>${suit.name}</b> — play ${suit.name} again to RESONATE`
    + (combat.echoChain ? ` · chain ×${combat.echoChain + 1}` : '');
  el.className = 'hot';
  el.id = 'echo-banner';
}

export function renderTopbar(el, run, combat) {
  const tide = combat ? tideOfTurn(combat.turn) : null;
  el.innerHTML = `
    <span class="stat">❤️ <b>${run.hp}/${run.maxHp}</b></span>
    <span class="stat">🛡️ Ward <b>${run.ward}</b></span>
    <span class="stat">💪 Might <b>${run.might}</b></span>
    <span class="stat">🪙 <b>${run.gold}</b></span>
    <span class="stat">🗂️ Deck <b>${run.deck.length}</b></span>
    <span class="spacer"></span>
    ${tide ? `<span id="tide-word" class="${tide === 'EBB' ? 'ebb' : ''}">${tide === 'FLOOD' ? '🌊 FLOOD' : '🏖️ EBB'} · turn ${combat.turn}</span>`
           : `<span id="tide-word">floor ${Math.min(run.floor + 1, 12)} / 12</span>`}`;
}

function foeHtml(foe, index, combat) {
  const pct = Math.max(0, Math.round((foe.hp / foe.maxHp) * 100));
  const chips = [
    foe.ward ? `<span class="chip good">🛡️ Ward ${foe.ward}</span>` : '',
    foe.soak ? `<span class="chip bad">💧 Soaked ${foe.soak} (+1/hit)</span>` : '',
    foe.weak ? `<span class="chip bad">🥀 Weak ${foe.weak}</span>` : '',
    foe.might ? `<span class="chip bad">💪 Might +${foe.might}</span>` : '',
  ].join('');
  const intentClass = foe.intent.kind === 'attack' || foe.intent.kind === 'multi'
    ? '' : foe.intent.kind === 'debuff' ? 'debuff' : 'buff';
  return `<div class="terrace t${index + 1}">
    <div class="foe ${combat.marked === index ? 'marked' : ''}" data-foe="${index}">
      ${portraitSvg(foe.art)}
      <div>
        ${combat.marked === index ? '<div class="mark-tag">▼ MARKED — your cards strike here</div>' : ''}
        <h2>${esc(foe.name)}</h2>
        <div class="flavour">${esc(foe.flavour)}</div>
        <div class="hpbar"><i style="width:${pct}%"></i></div>
        <div class="hptext">❤️ ${Math.max(0, foe.hp)} / ${foe.maxHp} HP</div>
        <span class="intent ${intentClass}">Intent: ${esc(foe.intent.label)}</span>
        <div class="chips">${chips}</div>
      </div>
    </div>
  </div>`;
}

export function renderTerraces(el, run, combat) {
  el.innerHTML = combat.foes.filter((f) => f.hp > 0)
    .map((f) => foeHtml(f, combat.foes.indexOf(f), combat)).join('')
    + `<div id="hero-row">${portraitSvg('clerk')}
        <div><h2>The Tide Clerk (you)</h2>
        <div>❤️ ${run.hp}/${run.maxHp} · <span class="ward">🛡️ Ward ${run.ward}</span>
        ${run.soak ? `· 💧 Soaked ${run.soak}` : ''}${run.might ? `· 💪 Might +${run.might}` : ''}</div>
        <div style="color:#9fc6b8;font-style:italic">Flood swells attacks; Ebb deepens Salt wards. Plan by the intents.</div>
        </div></div>`;
}

export function renderRail(run, combat, floors) {
  const gauge = document.getElementById('tide-gauge');
  const energy = combat ? combat.energy : 3;
  const maxE = combat ? combat.maxEnergy : 3;
  gauge.innerHTML = `<h4>⚡ ENERGY — TIDE GAUGE</h4>
    <div class="pips">${Array.from({ length: Math.max(maxE, energy) }, (_, i) =>
      `<span class="pip ${i < energy ? 'full' : ''}">⚡</span>`).join('')}</div>
    <div id="energy-num">${energy} / ${maxE} energy${combat ? ` · ${tideOfTurn(combat.turn)} turn` : ''}</div>`;

  document.getElementById('piles').innerHTML = `
    <div class="pile" data-pile="draw"><b>${combat ? combat.drawPile.length : run.deck.length}</b><span>DRAW</span></div>
    <div class="pile" data-pile="discard"><b>${combat ? combat.discard.length : 0}</b><span>DISCARD</span></div>
    <div class="pile" data-pile="deck"><b>${run.deck.length}</b><span>DECK</span></div>`;

  document.getElementById('relics').innerHTML = '<h4>RELICS</h4>' + (run.relics.length
    ? run.relics.map((id) => {
        const r = RELICS.find((x) => x.id === id);
        return `<div class="relic" title="${esc(r.text)}">${esc(r.name)}</div>`;
      }).join('')
    : '<div class="relic" style="color:#7fa89a">none yet — elites carry them</div>');

  const spine = document.getElementById('map-spine');
  spine.innerHTML = '<h4>🗺️ MAP — 12 FLOORS TO THE AUDITOR</h4>' + floors
    .map((row, i) => {
      const kinds = row.map((n) => NODE_KINDS[n.kind].glyph).join(' ');
      const cls = i < run.floor ? 'done' : i === run.floor ? 'here' : '';
      const label = i === floors.length - 1 ? 'AUDITOR' : `floor ${i + 1}`;
      return `<div class="spine-row ${cls}"><span class="dot">${kinds}</span>
        <span>${label}</span><span class="bar"></span>${i === run.floor ? '◀ you' : ''}</div>`;
    }).reverse().join('');
}

export function floater(text, cls = '') {
  const stage = document.getElementById('terraces');
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${38 + Math.random() * 30}%`;
  el.style.top = `${18 + Math.random() * 30}%`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1050);
}
