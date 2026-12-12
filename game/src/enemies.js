// Foes of the drowned counting-house, and the intents they telegraph.
// Intent kinds: attack (hits for n), multi (n x times), buff, debuff, block.
export const FOES = {
  tollWraith: {
    name: 'Toll Wraith', hp: 27, art: 'wraith',
    flavour: 'It still collects the ferry fare. Exact change only.',
    pattern: [
      { kind: 'attack', n: 6, label: '⚔️ attacks for 6' },
      { kind: 'debuff', n: 1, label: '🖋️ marks you: +1 Soaked taken' },
      { kind: 'attack', n: 9, label: '⚔️ attacks for 9' },
    ],
  },
  ledgerCrab: {
    name: 'Ledger Crab', hp: 34, art: 'crab',
    flavour: 'Every claw holds a receipt. None of them are yours.',
    pattern: [
      { kind: 'block', n: 8, label: '🛡️ armours for 8' },
      { kind: 'attack', n: 6, label: '⚔️ snaps for 6' },
      { kind: 'multi', n: 3, times: 2, label: '⚔️⚔️ snaps 3 × 2' },
    ],
  },
  bellDiver: {
    name: 'Bell Diver', hp: 31, art: 'diver',
    flavour: 'Down there, the bell still rings. He rings back.',
    pattern: [
      { kind: 'attack', n: 7, label: '⚔️ attacks for 7' },
      { kind: 'buff', n: 2, label: '💪 gains 2 Might' },
      { kind: 'attack', n: 10, label: '⚔️ attacks for 10' },
    ],
  },
  inkEel: {
    name: 'Ink Eel', hp: 24, art: 'eel',
    flavour: 'It writes your name in the water, then underlines it.',
    pattern: [
      { kind: 'multi', n: 2, times: 3, label: '⚔️ bites 2 × 3' },
      { kind: 'attack', n: 8, label: '⚔️ attacks for 8' },
      { kind: 'debuff', n: 1, label: '🖋️ inks you: Weak next turn' },
    ],
  },
  saltNun: {
    name: 'Salt Nun', hp: 40, art: 'nun',
    flavour: 'She keeps the drowned in alphabetical order.',
    pattern: [
      { kind: 'buff', n: 2, label: '💪 gains 2 Might' },
      { kind: 'attack', n: 10, label: '⚔️ attacks for 10' },
      { kind: 'block', n: 11, label: '🛡️ veils for 11' },
      { kind: 'attack', n: 13, label: '⚔️ attacks for 13' },
    ],
  },
  auditor: {
    name: 'THE UNDERTOW AUDITOR', hp: 96, art: 'auditor',
    flavour: 'Final balance: everything you owe the sea, due now.',
    pattern: [
      { kind: 'attack', n: 11, label: '⚔️ audits for 11' },
      { kind: 'multi', n: 4, times: 3, label: '⚔️ strikes 4 × 3' },
      { kind: 'buff', n: 2, label: '💪 gains 2 Might' },
      { kind: 'attack', n: 16, label: '⚔️ FORECLOSES for 16' },
      { kind: 'debuff', n: 1, label: '🖋️ red-inks you: Weak + Soaked' },
    ],
  },
};

export function makeFoe(id, floor, rng) {
  const base = FOES[id];
  const scale = id === 'auditor' ? 1 : 1 + Math.max(0, floor - 1) * 0.045;
  const hp = Math.round(base.hp * scale * (0.92 + rng() * 0.16));
  return {
    id, name: base.name, art: base.art, flavour: base.flavour,
    hp, maxHp: hp, ward: 0, soak: 0, weak: 0, might: 0,
    pattern: base.pattern, step: Math.floor(rng() * base.pattern.length),
    intent: null,
  };
}

// Flood turns swell attack intents by 2; Ebb turns soften them by 2.
// The intent shown to the player already includes the tide, so planning is honest.
export function intentFor(foe, tide) {
  const raw = foe.pattern[foe.step % foe.pattern.length];
  const it = { ...raw };
  if (it.kind === 'attack' || it.kind === 'multi') {
    it.n = Math.max(1, it.n + foe.might + (tide === 'FLOOD' ? 1 : -2));
    if (foe.weak > 0) it.n = Math.floor(it.n * 0.75);
    it.label = it.kind === 'multi'
      ? `⚔️ strikes ${it.n} × ${it.times}`
      : `⚔️ attacks for ${it.n}`;
    if (tide === 'FLOOD') it.label += ' 🌊';
  }
  return it;
}

const EARLY = ['tollWraith', 'ledgerCrab', 'inkEel'];
const LATE = ['bellDiver', 'saltNun', 'ledgerCrab', 'inkEel', 'tollWraith'];

export function encounterFor(floor, kind, rng) {
  if (kind === 'boss') return [makeFoe('auditor', floor, rng), makeFoe('inkEel', floor, rng)];
  const pool = floor <= 5 ? EARLY : LATE;
  const pick = () => pool[Math.floor(rng() * pool.length)];
  if (kind === 'elite') {
    return [makeFoe(floor <= 6 ? 'saltNun' : 'bellDiver', floor + 2, rng),
            makeFoe(pick(), floor, rng)];
  }
  const count = floor <= 2 ? 1 : (rng() < 0.55 ? 2 : 1);
  const foes = [];
  for (let i = 0; i < count; i++) foes.push(makeFoe(pick(), floor, rng));
  return foes;
}
