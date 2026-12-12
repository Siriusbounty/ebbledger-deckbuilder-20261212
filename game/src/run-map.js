// The run map: twelve floors up the drowned counting-house, three columns
// of rooms, one Auditor at the top. The right rail always shows this spine.
export const NODE_KINDS = {
  battle: { glyph: '⚔️', name: 'Battle' },
  elite:  { glyph: '👑', name: 'Elite — relic' },
  rest:   { glyph: '🕯️', name: 'Rest / Upgrade' },
  shop:   { glyph: '⚖️', name: 'Tide Market' },
  event:  { glyph: '❓', name: 'Strange Ledger' },
  boss:   { glyph: '🌊', name: 'THE AUDITOR' },
};

export const FLOORS = 12;

export function buildRunMap(rng) {
  const floors = [];
  for (let f = 1; f <= FLOORS; f++) {
    if (f === FLOORS) { floors.push([{ kind: 'boss', col: 1 }]); continue; }
    const row = [];
    for (let col = 0; col < 3; col++) {
      let kind = 'battle';
      const roll = rng();
      if (f === 1) kind = 'battle';
      else if (f === FLOORS - 1) kind = col === 1 ? 'rest' : (roll < 0.5 ? 'shop' : 'rest');
      else if (roll < 0.14) kind = 'elite';
      else if (roll < 0.30) kind = 'event';
      else if (roll < 0.42) kind = 'shop';
      else if (roll < 0.54) kind = 'rest';
      row.push({ kind, col });
    }
    // Guarantee at least one plain battle per early floor so runs can breathe.
    if (f <= 6 && !row.some((n) => n.kind === 'battle')) row[1].kind = 'battle';
    floors.push(row);
  }
  return floors;
}

// From a room you may climb to the same column or one either side.
export function reachableFrom(col, floorIndex, floors) {
  if (floorIndex >= floors.length) return [];
  return floors[floorIndex].filter((n) => Math.abs(n.col - col) <= 1);
}
