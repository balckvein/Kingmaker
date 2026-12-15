# Hearth & Horde

A fast single-player economy-builder: Splendor-style coin and card buying, where what you buy is an RPG character,
and every night a horde comes out of a portal to test it. Separate app from Kingmaker; no build step.

**Play:** open `index.html` in a browser. It is laid out as a tabletop: chip bank and merchant's market by day,
the path board with sliding tokens by night, and your player mat on the right. **Balance check:** `node sim.js 2000` (a greedy bot plays seeded games).

## The day

1. **Dawn: gather.** Two actions. Each takes 3 different coins, or 2 of one kind, or patches the house (+3). Purse holds 10.
2. **Midday: merchant.** Three rows of four items (common, fine, relics). Every item you own takes 1 off later costs
   in its colour. Fine goods and relics also cost soul gems. Once a day, set one item aside and take a gold coin (wild).
3. **Night: the board.** A 5×7 grid of path cards: the portal at the top, your house at the bottom, a few rocks.
   Blips come out of the portal one per turn and creep toward the house. Each hides 1 to 3 creatures, which
   appear the moment you can see the blip (3 squares; rocks block sight). A blip that reaches the house
   smashes in for damage and leaves.

Each night is played in turns. **Your turn:** walk your moves, make one weapon strike (any of the 8 squares
around you) and one spell cast (3 squares, needs line of sight), in any order. **Horde turn:** creatures move
1 square (fast ones 2) toward you and everything next to you attacks; blips step toward the house.

Coins and what they mostly buy: Iron (Strength), Hide (Dexterity), Feather (Speed), Rune (Wisdom), Grain (Health).

## Fighting

| Thing | Rule |
|---|---|
| Weapon | Rolls low–high, plus Strength, minus enemy armor. Hit chance 75% + 5% × (Dexterity − enemy dodge), 35–95%. |
| Spell | Fixed damage plus Wisdom, minus enemy ward. Always lands. |
| Dexterity | +5% to hit and +6% dodge per point (dodge caps at 60%). |
| Speed | 2 moves a turn, +1 for every 2 points; +1 strike for every 4 points. |
| Wisdom | Every 2 points shows the size of one more blip; every 4 points gives one more cast a turn. |
| Armor | Comes off every hit you take (minimum 1). Only your best armor counts. |
| Meals | Raise max health and dawn recovery (base 20 health, 4 recovery). |

Only your best weapon, spell and armor are used, but attribute bonuses from every item you own stack.

Creatures: Imp (dodgy, fast), Ghoul (lots of health), Ironhide (armor, from night 3), Wraith (ward, from night 3).
They grow about 20% tougher each night. Each kill drops one soul gem.

## Retreat, defeat, victory

- Bar the door (only from your doorstep): each creature still on the board damages the house (1 each, rising every 5 nights). House has 24.
- Knocked out: same, plus 2, and you wake on half health.
- Clear the board, then challenge the Gatewright (120 health, hits for 10, armor 3, ward 3). Kill him to win.
- From night 12 he marches with the horde and takes 8 off the house every dawn he survives.
- The house falling is the only way to lose.

## Files

- `game.js` rules engine, no DOM (all tunable numbers and the card list live here)
- `ui.js`, `style.css`, `index.html` the table
- `sim.js` balance bot
