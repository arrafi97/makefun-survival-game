# FERNHOLLOW — a pocket survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/arrafi97/makefun-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/arrafi97/makefun-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Entry for the make.fun bounty [Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200): an original top-down survival game in plain JavaScript and Canvas — no libraries, no network, all art and sound drawn and synthesised in code.

You are Wren, a wanderer stranded in Fernhollow Vale. Survive **5 days and nights**: gather wood, stone, fibre, berries and herbs by day; craft a campfire, a spear, log walls, a tent and a warm cloak; eat when hungry and stay warm by the fire. When dusk falls the **Gloomfangs** hunt — wolves fear firelight, but from day 3 hunger beats fear. Thorn boars charge by day and drop meat worth roasting. Rain comes and goes; a tent lets you sleep the night away, if no wolf is near.

**v2 (1 Dec 2026):** the vale now has rolling hills with shaded elevation, taller trees on high ground, a ring of rune-carved standing stones between the pond and camp, glowcap mushrooms and fireflies after dark, a larger Wren (with a name tag) and bigger Gloomfangs, larger HUD type and a live minimap of the vale. The loop, recipes and controls are unchanged.

## Play

Serve `game/` and open it in a desktop browser:

    node serve.ts

or open `game/index.html` from any static server. Keyboard + mouse:

- **WASD / arrows** — move (slow in the pond)
- **Mouse** — aim; **click** — gather, attack, place a building
- **E** — gather the nearest tree, rock, bush, mushroom or fern
- **B** — crafting menu (campfire, torch, spear, wall, tent, bandage, cloak, meals)
- **Q** — build with the selected placeable; **right-click** cancels
- **1–8** — pack slots (press again, or Space, to use food / a bandage)
- **F** — sleep in a nearby tent until dawn
- **P** — pause, **M** — mute, **R** — restart after death or victory

## The loop

Gathering leads to crafting that answers a danger: wood + stone become a campfire, and the fire is what keeps the wolves circling instead of lunging. Hunger and warmth both drain health when empty, so every day is a choice — spend wood on walls, or save it for the fire; spend berries now, or cook a meal worth twice as much. Days end at dawn: survive five of them and the vale lets you go.

## Screenshots

`?shot=day|night|gather|threat&seed=<n>` stages one deterministic frame of the real game (see `shots.json`):

1. **Day** — a lived-in camp: fire, walls, tent, stocked pack, a wolf watching from the treeline.
2. **Night** — firelight in the dark, torch lit, two Gloomfangs closing in.
3. **Gather** — chopping a pine with the crafting menu open: gathering leading to crafting.
4. **Threat** — dusk, three wolves around Wren, spear mid-swing.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` with the vendored make.fun library:

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
