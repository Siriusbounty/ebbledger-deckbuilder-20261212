// The card library: four suits, and the Echo rule that ties them together.
// Suits: tide (flow), salt (ward), ink (debt/status), bell (tempo).
export const SUITS = {
  tide: { glyph: '🌊', name: 'Tide' },
  salt: { glyph: '🧂', name: 'Salt' },
  ink:  { glyph: '🖋️', name: 'Ink' },
  bell: { glyph: '🔔', name: 'Bell' },
};

// fx fields: dmg, hits, block, draw, energy, soak, weak, might, heal,
//            all (hits every foe), exhaust, strengthDown
export const CARDS = {
  undertow:    { name: 'Undertow',     suit: 'tide', cost: 1, kind: 'Attack', fx: { dmg: 7 },
                 text: 'Deal 7 damage. The river always collects.' },
  siltShield:  { name: 'Silt Shield',  suit: 'salt', cost: 1, kind: 'Skill',  fx: { block: 8 },
                 text: 'Gain 8 Ward.' },
  ledgerMark:  { name: 'Ledger Mark',  suit: 'ink',  cost: 0, kind: 'Skill',  fx: { soak: 2 },
                 text: 'Apply 2 Soaked. Soaked foes take +1 from every hit.' },
  harbourBell: { name: 'Harbour Bell', suit: 'bell', cost: 1, kind: 'Skill',  fx: { draw: 2 },
                 text: 'Draw 2 cards. Somewhere, a boat answers.' },
  riptide:     { name: 'Riptide',      suit: 'tide', cost: 2, kind: 'Attack', fx: { dmg: 5, hits: 3 },
                 text: 'Deal 5 damage 3 times.' },
  breakwater:  { name: 'Breakwater',   suit: 'salt', cost: 2, kind: 'Skill',  fx: { block: 14 },
                 text: 'Gain 14 Ward.' },
  redInk:      { name: 'Red Ink',      suit: 'ink',  cost: 1, kind: 'Attack', fx: { dmg: 6, soak: 2 },
                 text: 'Deal 6 damage. Apply 2 Soaked.' },
  secondBell:  { name: 'Second Bell',  suit: 'bell', cost: 0, kind: 'Skill',  fx: { energy: 1 },
                 text: 'Gain 1 Energy. Exhaust.', exhaust: true },
  floodgate:   { name: 'Floodgate',    suit: 'tide', cost: 2, kind: 'Attack', fx: { dmg: 11, all: true },
                 text: 'Deal 11 damage to ALL foes.' },
  saltCrust:   { name: 'Salt Crust',   suit: 'salt', cost: 1, kind: 'Skill',  fx: { block: 6, draw: 1 },
                 text: 'Gain 6 Ward. Draw 1 card.' },
  audit:       { name: 'The Audit',    suit: 'ink',  cost: 2, kind: 'Attack', fx: { dmg: 9, weak: 2 },
                 text: 'Deal 9 damage. Apply 2 Weak (foe deals 25% less).' },
  foghorn:     { name: 'Foghorn',      suit: 'bell', cost: 1, kind: 'Skill',  fx: { weak: 2, all: true, draw: 1 },
                 text: 'Apply 2 Weak to ALL foes. Draw 1 card.' },
  springTide:  { name: 'Spring Tide',  suit: 'tide', cost: 1, kind: 'Power',  fx: { might: 2 },
                 text: 'Gain 2 Might. Your attacks deal +2. Exhaust.', exhaust: true },
  brineBath:   { name: 'Brine Bath',   suit: 'salt', cost: 1, kind: 'Skill',  fx: { heal: 5, block: 5 },
                 text: 'Heal 5. Gain 5 Ward.' },
  compoundDebt:{ name: 'Compound Debt',suit: 'ink',  cost: 1, kind: 'Attack', fx: { dmg: 4, debtScale: true },
                 text: 'Deal 4 damage, +3 for each Soaked on the foe.' },
  tolling:     { name: 'Tolling',      suit: 'bell', cost: 2, kind: 'Attack', fx: { dmg: 13 },
                 text: 'Deal 13 damage. The bell counts for the drowned.' },
  slackWater:  { name: 'Slack Water',  suit: 'tide', cost: 0, kind: 'Skill',  fx: { block: 4, draw: 1 },
                 text: 'Gain 4 Ward. Draw 1 card.' },
  whitewash:   { name: 'Whitewash',    suit: 'salt', cost: 0, kind: 'Skill',  fx: { block: 5 },
                 text: 'Gain 5 Ward.' },
  footnote:    { name: 'Footnote',     suit: 'ink',  cost: 0, kind: 'Skill',  fx: { draw: 2, exhaust: true },
                 text: 'Draw 2 cards. Exhaust. Small print, big mercy.', exhaust: true },
  changeRing:  { name: 'Change Ring',  suit: 'bell', cost: 1, kind: 'Skill',  fx: { draw: 1, energy: 1 },
                 text: 'Gain 1 Energy. Draw 1 card.' },
  maelstrom:   { name: 'Maelstrom',    suit: 'tide', cost: 3, kind: 'Attack', fx: { dmg: 8, hits: 2, all: true },
                 text: 'Deal 8 damage twice to ALL foes.' },
  bastion:     { name: 'Bastion of Salt', suit: 'salt', cost: 3, kind: 'Skill', fx: { block: 24 },
                 text: 'Gain 24 Ward. The sea knocks; nobody answers.' },
  foreclosure: { name: 'Foreclosure',  suit: 'ink',  cost: 3, kind: 'Attack', fx: { dmg: 24 },
                 text: 'Deal 24 damage. The house was never yours.' },
  lastBell:    { name: 'The Last Bell',suit: 'bell', cost: 3, kind: 'Attack', fx: { dmg: 18, draw: 2 },
                 text: 'Deal 18 damage. Draw 2 cards.' },
};

let uid = 0;
export function makeCard(id, upgraded = false) {
  const base = CARDS[id];
  const fx = { ...base.fx };
  if (upgraded) {
    if (fx.dmg) fx.dmg += 3;
    if (fx.block) fx.block += 4;
    if (fx.soak) fx.soak += 1;
    if (fx.draw && !fx.dmg) fx.draw += 1;
  }
  return {
    uid: ++uid, id, upgraded, suit: base.suit, kind: base.kind,
    name: base.name + (upgraded ? '+' : ''),
    cost: base.cost, fx, exhaust: !!base.exhaust,
    text: upgraded ? base.text.replace(/\d+/, (n) => String(+n + (fx.dmg ? 3 : 4))) : base.text,
  };
}

export function starterDeck() {
  const ids = ['undertow', 'undertow', 'undertow', 'undertow',
               'siltShield', 'siltShield', 'siltShield', 'siltShield',
               'ledgerMark', 'harbourBell'];
  return ids.map((id) => makeCard(id));
}

export const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => !['undertow', 'siltShield'].includes(id));

export const RELICS = [
  { id: 'brassKey',  name: '🗝️ Brass Tide-Key',  text: '+1 Energy on turn 1 of each fight.' },
  { id: 'wetLedger', name: '📒 Waterproof Ledger', text: 'Draw +1 card each turn.' },
  { id: 'saltHeart', name: '🤍 Salt Heart',       text: 'Heal 4 after each fight.' },
  { id: 'echoStone', name: '🪨 Echo Stone',       text: 'Resonance multiplies by 2 instead of 1.5.' },
  { id: 'tollCoin',  name: '🪙 Toll Coin',        text: 'Gain 25% more gold.' },
  { id: 'diverLamp', name: '🏮 Diver\u2019s Lamp', text: 'Start each fight with 8 Ward.' },
];
