# Hearth & Horde

A fast single-player economy-builder: Splendor-style coin and card buying, where what you buy is an RPG character,
and every night a horde comes out of a portal to test it. Separate app from Kingmaker; no build step.

**Play:** open `index.html` in a browser. **Balance check:** `node sim.js 2000` (a greedy bot plays seeded games).

## The day

1. **Dawn: gather.** Two actions. Each takes 3 different coins, or 2 of one kind, or patches the house (+3). Purse holds 10.
2. **Midday: merchant.** Three rows of four items (common, fine, relics). Every item you own takes 1 off later costs
   in its colour. Fine goods and relics also cost soul gems. Once a day, set one item aside and take a gold coin (wild).
3. **Night: horde.** Blips come down the path, each hiding 1 to 3 creatures. Step out to meet the nearest and it is
   revealed, or bar the door and let everything still outside damage the house.

Coins and what they mostly buy: Iron (Strength), Hide (Dexterity), Feather (Speed), Rune (Wisdom), Grain (Health).

## Fighting

| Thing | Rule |
|---|---|
| Weapon | Rolls low–high, plus Strength, minus enemy armor. Hit chance 75% + 5% × (Dexterity − enemy dodge), 35–95%. |
| Spell | Fixed damage plus Wisdom, minus enemy ward. Always lands. |
| Dexterity | +5% to hit and +6% dodge per point (dodge caps at 60%). |
| Speed | One extra attack per round for every 3 points. Enemies faster than you hit first when a fight opens, and again if you flee. |
| Wisdom | Also scouts: every 2 points shows the size of one more blip at dusk. |
| Armor | Comes off every hit you take (minimum 1). Only your best armor counts. |
| Meals | Raise max health and dawn recovery (base 20 health, 4 recovery). |

Only your best weapon, spell and armor are used, but attribute bonuses from every item you own stack.

Creatures: Imp (dodgy, fast), Ghoul (lots of health), Ironhide (armor, from night 3), Wraith (ward, from night 3).
They grow about 20% tougher each night. Each kill drops one soul gem.

## Retreat, defeat, victory

- Bar the door or flee: each creature left outside damages the house (1 each, rising every 5 nights). House has 24.
- Knocked out: same, plus 2, and you wake on half health.
- Clear every blip, then challenge the Gatewright (120 health, hits for 10, armor 3, ward 3). Kill him to win.
- From night 12 he marches with the horde and takes 8 off the house every dawn he survives.
- The house falling is the only way to lose.

## Files

- `game.js` rules engine, no DOM (all tunable numbers and the card list live here)
- `ui.js`, `style.css`, `index.html` the table
- `sim.js` balance bot
