# Hearth & Horde: Heroes

The multiplayer version: 2–4 heroes (players or computer) race to shut the portal, Splendor-style.
Open `index.html` in a browser, landscape. Balance check: `node sim.js 300` (bots play each other).

## Earning your stats
Every hero starts with 0 in each attribute, so nothing can be hunted until you have earned it with gear and trophies.

## A turn: exactly one action
- **Take coins:** 3 different colours, or 2 of one colour if that pile still has 4+. Purse holds 10: if taking puts
  you over, give the extra back to the bank (Splendor's rule), which keeps coins moving so the table can't lock up.
- **Buy one gear card** from the merchant row (or your held cards). Each attribute point takes 1 off that colour.
- **Hunt one mob card** whose requirements your stats meet. Stats only: coins can't be used on mobs.
- **Hold one card** (face up, or blind from a mob deck) and take a gold coin. Max 3 held.

Never coins *and* a card in the same turn. (Holding a card also gives a gold coin, as reserving does in Splendor.)
At the end of your turn a mercenary joins you automatically if you match one (3 portal gems); the move history
shows it on the same line as the move that earned it.

When two or more people share one device, a "Start turn" screen hands the device to the next player, and taps
are ignored for a moment after each action so a double tap can't act for the next player.

## Supply
Coins per colour: 5 (2 heroes), 6 (3), 7 (4); 5 gold. Mercenaries: heroes + 1.
**Turn order** is fixed, as in Splendor: hero 1, hero 2, and so on, every round. When a hero completes the quest the
round is finished, so everyone has had the same number of turns.

## Endings (pick at setup)
- **The Portal Stone** (default): 15 portal gems *and* a Portal Stone. Every Horror (top row) carries one.
- **Seal the Portal:** first to 15 gems, like Splendor.
- **Random quest:** one of Seal the Portal, The Portal Stone, Captain of Blades (12 gems + a mercenary),
  Clear Every Path (11 gems + a trophy from every row), The Rounded Hero (12 gems + 4 in every attribute).
- **Final Battle:** 15 gems; at the end every hero who matches the Gatewright gains 3 gems.

When a hero completes the quest, the round is finished so everyone has had equal turns. Heroes who completed
the quest rank first, then most gems, then fewest cards.

## Mob rewards
Every mob gives loot to one attribute: usually +1, sometimes +2 (2 of 20 Vermin, 5 of 15 Brutes, 5 of 12 Horrors). Only the priciest Vermin give a portal gem (as in Splendor's first row);
many cheap Vermin and a few Brutes and Horrors drop coins instead (from the bank, up to your purse limit).
Coins only buy gear from the merchant, where each stat point takes 1 off that colour.

The merchant's 48 gear cards are almost all +1 to one stat for 3 coins; only 8 are doubles (+2, or +1 to two
stats) at 5–6 coins. No gear asks for more than 4 coins of one colour.
If two full rounds pass where every hero only swaps coins at a full purse, the game ends there.

## Turn history
The scroll button (top left) lists every move of the game, newest first, grouped by round.

## Not getting stuck on the stone
Every Horror carries a stone, the 12 Horrors lean on one or two attributes so different builds each match some,
you can hold a Horror (or draw one blind) to keep it.
In bot tests about 40% of heroes who reach 15 gems without a stone never get one before the game ends,
and those who do wait 2–3 rounds on average: enough to let the others catch up.
