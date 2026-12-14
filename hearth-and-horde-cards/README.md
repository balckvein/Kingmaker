# Hearth & Horde: Cards

A separate, dice-free version of Hearth & Horde played purely with cards, in the style of Splendor.
Open `index.html` in a browser. Balance check: `node sim.js 2000` (a greedy bot wins about 60%, around night 15).

## Each round
- **Day, one action:** take 3 coins of different colours or 2 of one colour (purse holds 10); buy one gear card;
  hold any card for later and take a gold coin (wild, max 3 held); or patch the house (+2).
- **Night, one hunt:** take one mob card whose requirements you meet. No dice: if every number on the card is at or
  below your attributes, it falls. If you hunt nothing, bar the door and the house takes 1 (2 from night 6, 3 from night 11).

## Cards
| Card | Like Splendor's | What it does |
|---|---|---|
| Mob cards (3 rows: vermin, brutes, horrors) | development cards | Same layout on every card: renown points (or none), a loot attribute (+1), and attribute requirements. |
| Gear (merchant's row) | bought with gems | Bought with coins; raises attributes. Each attribute point above 1 takes 1 off gear costs in its coin colour. |
| Mercenaries (3 face up) | nobles | Sign on at dawn when your attributes match theirs. 3 renown each, one per night. |
| The Gatewright | — | At 15 renown, challenge him at night to win. |

Attributes and their coins: Strength (Iron), Dexterity (Hide), Speed (Feather), Wisdom (Rune), Health (Grain).
You start with 1 in each. You lose if the house (10) falls.

Files: `game.js` rules and card lists, `ui.js` + `style.css` the table, `sim.js` balance bot.
