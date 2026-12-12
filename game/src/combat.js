// Combat rules: the Echo, the tide cycle, and honest telegraphed intents.
// FLOOD turns: Tide cards hit harder, foe attacks swell by 2.
// EBB turns: Salt cards ward deeper, foe attacks soften by 2.
// ECHO: the suit of your last card played. Play that suit again to
// RESONATE — its numbers multiply (x1.5, or x2 with the Echo Stone).
import { intentFor } from './enemies.js';

export function tideOfTurn(turn) {
  return turn % 2 === 1 ? 'FLOOD' : 'EBB';
}

export function shuffle(deck, rng) {
  const a = [...deck];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createCombat(run, foes, rng) {
  const combat = {
    foes, turn: 1, energy: 3, maxEnergy: 3, echo: null, echoChain: 0,
    drawPile: shuffle(run.deck, rng), hand: [], discard: [], exhausted: [],
    marked: 0, log: [],
  };
  if (run.relics.includes('brassKey')) combat.energy += 1;
  if (run.relics.includes('diverLamp')) run.ward += 8;
  drawCards(run, combat, handSize(run), rng);
  refreshIntents(combat);
  return combat;
}

export function handSize(run) {
  return 5 + (run.relics.includes('wetLedger') ? 1 : 0);
}

export function refreshIntents(combat) {
  const tide = tideOfTurn(combat.turn);
  for (const foe of combat.foes) foe.intent = intentFor(foe, tide);
}

export function drawCards(run, combat, n, rng) {
  for (let i = 0; i < n; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discard.length === 0) return;
      combat.drawPile = shuffle(combat.discard, rng);
      combat.discard = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function resonance(run, combat, card) {
  if (combat.echo !== card.suit) return 1;
  return run.relics.includes('echoStone') ? 2 : 1.5;
}

function scaled(value, mult) {
  return Math.max(0, Math.round(value * mult));
}

// Returns a list of events {type, foe?, amount} for the renderer to animate.
export function playCard(run, combat, handIndex, rng) {
  const card = combat.hand[handIndex];
  if (!card || card.cost > combat.energy) return null;
  const events = [];
  const mult = resonance(run, combat, card);
  const tide = tideOfTurn(combat.turn);
  combat.energy -= card.cost;
  combat.hand.splice(handIndex, 1);

  const targets = card.fx.all
    ? combat.foes.filter((f) => f.hp > 0)
    : [combat.foes[combat.marked]].filter((f) => f && f.hp > 0);

  if (card.fx.dmg) {
    let per = card.fx.dmg + run.might;
    if (card.suit === 'tide' && tide === 'FLOOD') per += 2;
    per = scaled(per, mult);
    const hits = card.fx.hits || 1;
    for (const foe of targets) {
      let total = 0;
      for (let h = 0; h < hits; h++) {
        let dmg = per + (foe.soak > 0 ? 1 : 0);
        if (card.fx.debtScale) dmg += foe.soak * 3;
        const through = Math.max(0, dmg - foe.ward);
        foe.ward = Math.max(0, foe.ward - dmg);
        foe.hp -= through;
        total += through;
      }
      events.push({ type: 'damage', foe, amount: total });
      if (foe.hp <= 0) events.push({ type: 'slain', foe });
    }
  }
  for (const foe of targets) {
    if (card.fx.soak) foe.soak += scaled(card.fx.soak, mult);
    if (card.fx.weak) foe.weak += card.fx.weak;
  }
  if (card.fx.block) {
    let ward = card.fx.block;
    if (card.suit === 'salt' && tide === 'EBB') ward += 3;
    ward = scaled(ward, mult);
    run.ward += ward;
    events.push({ type: 'ward', amount: ward });
  }
  if (card.fx.heal) {
    const healed = Math.min(run.maxHp - run.hp, scaled(card.fx.heal, mult));
    run.hp += healed;
    events.push({ type: 'heal', amount: healed });
  }
  if (card.fx.might) run.might += card.fx.might;
  if (card.fx.energy) combat.energy += card.fx.energy;
  if (card.fx.draw) drawCards(run, combat, card.fx.draw, rng);

  combat.echoChain = mult > 1 ? combat.echoChain + 1 : 0;
  combat.echo = card.suit;
  if (card.exhaust) combat.exhausted.push(card);
  else combat.discard.push(card);
  if (combat.foes[combat.marked]?.hp <= 0) {
    const next = combat.foes.findIndex((f) => f.hp > 0);
    if (next >= 0) combat.marked = next;
  }
  events.push({ type: 'played', card, mult });
  return events;
}

// Foes act on the intents they showed. Returns events; run.hp may hit 0.
export function endTurn(run, combat, rng) {
  const events = [];
  for (const foe of combat.foes) {
    if (foe.hp <= 0) continue;
    const it = foe.intent;
    if (it.kind === 'attack' || it.kind === 'multi') {
      const times = it.times || 1;
      let total = 0;
      for (let h = 0; h < times; h++) {
        let dmg = it.n + (run.soak > 0 ? 1 : 0);
        const through = Math.max(0, dmg - run.ward);
        run.ward = Math.max(0, run.ward - dmg);
        run.hp -= through;
        total += through;
      }
      events.push({ type: 'hurt', foe, amount: total });
    } else if (it.kind === 'buff') {
      foe.might += it.n;
      events.push({ type: 'foeBuff', foe, amount: it.n });
    } else if (it.kind === 'block') {
      foe.ward += it.n;
      events.push({ type: 'foeWard', foe, amount: it.n });
    } else if (it.kind === 'debuff') {
      run.soak += 1;
      if (foe.id === 'auditor' || foe.id === 'inkEel') run.weakNext = true;
      events.push({ type: 'debuffed', foe });
    }
    foe.step += 1;
    if (foe.weak > 0) foe.weak -= 1;
    if (foe.soak > 0) foe.soak -= 1;
  }
  combat.discard.push(...combat.hand);
  combat.hand = [];
  combat.turn += 1;
  combat.energy = combat.maxEnergy;
  run.ward = 0;
  if (run.soak > 0) run.soak -= 1;
  drawCards(run, combat, handSize(run), rng);
  refreshIntents(combat);
  return events;
}

export function combatWon(combat) {
  return combat.foes.every((f) => f.hp <= 0);
}
