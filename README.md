# EBBLEDGER — a tide-table deckbuilder

![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Siriusbounty/ebbledger-deckbuilder-20261212/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Siriusbounty/ebbledger-deckbuilder-20261212/reward.svg)

Entry for the [make.fun roguelike deckbuilder bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

You are the Tide Clerk, climbing a drowned counting-house of 12 floors to
settle your account with the Undertow Auditor. Draft a deck of Tide, Salt,
Ink and Bell cards; chase the **Echo** (play a suit twice in a row and the
second card resonates ×1.5); mind the tide cycle — **Flood** turns swell
every attack, **Ebb** turns deepen Salt wards. Every foe telegraphs its
intent, elites carry relics, and the map spine, energy gauge, hand and
piles never leave the screen: hand vertical on the left, stepped tide
terraces in the centre, map on the right.

## Play

Serve `game/` with any static HTTP server and open `index.html` in a
desktop browser. No network requests, no build step.

- Click a card (or keys `1`–`9`) to play it on the marked foe
- `←` / `→` mark a different foe, `E` / `Enter` ends the turn, `D` shows the deck

## Layout

- `game/index.html`, `game/style.css` — the three-column tide-table layout
- `game/src/cards.js` — card library, suits, relics
- `game/src/enemies.js` — foes and their telegraphed intents
- `game/src/run-map.js` — the 12-floor branching map
- `game/src/combat.js` — Echo, tide cycle, turn rules
- `game/src/render.js` — hand column, terraces, tide gauge, map spine
- `game/src/audio.js` — synthesized harbour sounds
- `game/src/main.js` — run state machine (map, combat, reward, shop, rest, event)
- `main.ts` — hands `game/` + `screenshots/` in and writes `dossier.json`

MIT licensed. Original names, art (inline SVG) and sounds.
