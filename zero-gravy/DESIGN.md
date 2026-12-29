# Spoonspell: Zero Gravy. Design and engineering contract

A full-size 3D platform adventure for computers and phones (browser and desktop app), played with keyboard + mouse, keyboard + trackpad, two thumbs, or a PlayStation 5 controller. A separate game from Spoonspell (the lite one in the parent folder), sharing its world and cast.

## Premise and tone
The cook of Clatterby Academy left the gravy on. It thickened until it developed its own gravity ("gravy-ty"), folded the school up like a napkin and put it in orbit. Down is now a matter of opinion. Collect the golden **Ladles** to bail out the gravy and unfold the school.
Tone: warm, dry, very silly British school comedy. The narrator is a goose in a monocle and top hat, deadpan and slightly put upon. Short lines (under 110 characters). Jokes about kitchens, school rules, stairs, lunch. Good for a three-year-old watching and an adult playing.
**Everything original.** No names, music, characters or designs from any existing game, film, book or toy, and never mention them in game text, code comments or docs.

## Look
Glossy handmade toy theatre in space: chunky rounded shapes, porcelain, enamel, brass, toast, jelly, velvet night skies with nebulae the colour of soup. Saturated, warm key light, coloured rim light, bloom. Every level has its own sky and 4-6 colour palette and must be recognisable from one screenshot. The hero is 1.7 m tall, runs 8.4 m/s, jumps 2.6 m (about 4.5 m with the mid-air whisk-hop, longer with hat glide).

## How to work here
- No build step, no npm packages, no network assets. Plain ES modules plus `vendor/three.module.min.js` (r180). Everything (art, music, effects) is made in code. The one exception is the goose's recorded voice in `assets/voice/`: after changing or adding spoken lines run `tools/voice.mjs` (see README); a line without a recording falls back to babble.
- Several people edit this folder **at the same time**. Only edit files you own (below). Keep every save runnable: `node --check` what you write, and **create a new file before anything imports it** (one missing import stops the page for everybody). If you need a change in someone else's file, make the smallest additive edit, never reformat or rename, and mention it in your report. Re-read a shared file immediately before editing it.
- Never commit, push, deploy, delete others' files, or touch anything outside `zero-gravy/`. Never put personal details in files. Temporary files and screenshots go in your own scratch directory.
- Write readable code: short functions, plain-English comments that say why. Lines can be long but one idea per line.
- All motion must scale with `dt` (the display may run at 60, 120 or 144 Hz). Smoothing is `1 - Math.exp(-rate * dt)`, chances are `Math.random() < rate * dt`. Avoid allocating in per-frame code.
- **Look at your work.** `node tests/shot.mjs <level> <out.png> [--at x,y,z] [--fwd x,y,z] [--secs n] [--cam x,y,z --look x,y,z] [--run "js"]` then Read the png. Do it often, from the player's view and from overview cameras. Judge it as a demanding art director and a first-time player would, and fix what is ugly, confusing or empty.
- **Prove it plays.** Every level has `tests/routes/<id>.js`, a bot route through normal inputs that collects all three ladles. `node tests/run.mjs <id>` must pass. See `tests/bot.js` for go / leap / whisk / fight / heap / ladle. Headless physics: `node tests/walk.test.mjs`, shapes: `node tests/sdf.test.mjs`.
- The browser tests need Playwright. Set `PLAYWRIGHT_CORE` to the folder of an installed `playwright-core`.

## Engine in one page
- `engine/sdf.js`: shapes `sphere box cyl capsule torus cone egg shell pipe bowl room prism ramp union`. Collision, gravity and mesh all come from the same shape.
- `engine/space.js`: `Body` (a pose that may move, spin, fold; holds solids and gravity fields in **local space**), `Space`, `Mover` (walks on any surface). A body with `update(body, time, dt)` is dynamic: set `body.group.position / quaternion` in it and everything standing on it, its pull and its buttons go along. Bodies can have a `parent`, so folds can chain.
  - `body.add(shape, { pos, rot, color, mat, solid, visible, cam, surface })`, `body.deco(shapeOrGeometry, {...})`, `body.gravity({ kind, shape, ... })`, `body.setEnabled(bool)`, `toWorld`, `toLocal`.
  - Gravity kinds: `point` (balls), `surface` (walk on the whole skin; round cubes by 1.2 m or more so corners feel good), `inside` (walk on all inner walls), `dir` (ordinary room), `axis` (inside of a drum), `fn`, `zero`. Highest `priority` wins, then nearest. `flip: true` lets the Spatula turn the hero onto the ceiling.
  - `surface: { bounce, hurt, ice, conveyor, tag: 'unsafe', onTouch, onSlam, onZap }` on a solid.
- `game/builder.js`: the `L` that `build(L)` receives. Read it fully before writing a level.
- `game/actor.js`: `Actor` (update, hit, touch), `Walker` (an actor on legs). `G.strike({ at, r, dmg, dir, force, kind, from })` hits everything in range.
- `game/game.js`: `G.p` hero, `G.cam`, `G.fx`, `G.space`, `G.say`, `G.prompt`, `G.after`, `G.add`, `G.spawn`, `G.spill`, `G.flag`, `G.freeze`, `G.slow` (time scale), `G.emit(name, pos)` (also plays the sound of that name), `G.on(name, fn)`, `G.cam.cut({ pos, look, time, blend, done })`, `G.cam.shake`.
- Materials by name (`mat`): `toy` matte painted, `glaze` porcelain, `metal`, `brass`, `wood`, `stone`, `crumb` toast and biscuit, `jelly` see-through wobble, `cloth`, `glass`, `gravy` flowing liquid, `soup` liquid, `glow` unlit bright, `chalk`. Unknown names fall back to `toy`.
- `look` of a level: `{ sky: [top, middle, bottom], nebula: [colorA, colorB], stars: 0..1, fog: [color, near, far], hemi: [sky, ground, strength], sun: [color, strength], rim, grade }`.

## Controls (actions)
move, look, `jump` (again in the air: whisk-hop, hold: hat glide), `zap` (tap: bolt or 3-hit combo up close, hold: big zap), `tool` (current utensil), `dash` (in the air: slam), `use` (talk, tidy, launch), `aim`, `next`/`prev` utensil, `recenter`, `photo`, pause. Text shown to players must use `{jump}`, `{zap}` and so on so the right key or PlayStation symbol appears.

## Utensils
Spoon always. Won during the game and then usable everywhere: **Spatula** (Folding Quad): slap things over; kind `flip`; in `flip: true` gravity it turns the hero onto the ceiling. **Fork** (Department of Stairs): grapples to `hook` anchors and yanks things; kind `fork`. **Rolling Pin** (Spin Cycle): ride it fast, flatten things, smash walls; kind `roll`. **Whisk** (Soup): a small whirlwind that lifts and carries; kind `whisk`. `L.grant("fork", at)` places a pickup, `L.hook(at)` a grapple anchor. Levels must stay finishable with only the utensils won so far (ladles 1 and 2 may need later ones only if the level says so).

## Levels and what makes each one special
Each level: 8-12 minutes for a first-time player, 3 ladles (0 = finish, ends the level; 1 = hidden or optional; 2 = skill or puzzle), 100+ buttons, 2-4 checkpoints, a clear landmark to head for, one idea taught safely, tested, then twisted, and at least one jaw-drop moment. Text prompts only when needed.
0. `hub` The Floating Refectory: long tables, chandeliers and a cracked dome around a slow whirlpool of gravy. Doors (serving hatches on plates) to each level; more of the school floats back as ladles are won. The goose's hat stall. Safe and pretty.
1. `breakfast` Breakfast in Orbit: ball, cube, ring and egg planets. Teaches everything. Boss: The Toasterrible, on its own round planet.
2. `quad` The Folding Quad: a school courtyard street whose far end lifts, folds overhead and comes down on you; walk up walls that were roads; pages of the world turning like a pop-up book.
3. `stairs` Department of Stairs: impossible staircases, each with its own down; cupboard doors that open onto elsewhere (portals); a bureaucracy run by filing cabinets.
4. `spin` The Spin Cycle: a school corridor inside a turning dishwasher drum. Fights in a corridor where the floor becomes the wall. Boss: The Rinse Kraken.
5. `soup` Soup Within Soup: a pot in a pot in a pot. Each level down you are smaller, the last kitchen is now the sky, and time runs slower above. A tabletop model of the room moves the real room.
6. `pantry` The Upside-Down Pantry: ceilings are floors; flip between shelves; jelly, jars, syrup, weightless ice box.
7. `drawer` The Cutlery Drawer: a skyline of giant knives, forks and spoons; magnets, grinds, grapples, rolling-pin races.
8. `gravy` The Gravy Boat: everything at once on a ship sailing the rim of a gravy black hole. Boss: Big Gravy.

## Set pieces (`L.set(name, body, {...})`)
Kitchen: teapot teacup saucer plate fork spoon knife ladlebig whiskbig rollingpin saucepan stockpot fryingpan toaster kettle jar jamjar peppermill saltshaker eggcup friedegg toast baguette cheese pea carrot jellymould cookie sugarcube butter chandelier.
School: tower bricks arch window door lamp bookcase desk chair chalkboard bench tree hedge fountain stairs banner clock globe statue gargoyle railing cabinet locker trophy signpost flag chimney rooftop column candle rug longtable.
Space: rock crumbs cloud moon ringdust.

## Creatures (`L.enemy(type, at)`)
bunny (dust bunny, hops), bigbunny (splits), kettle (lobs steam), forkupine (prickly on top, zap it), egghead (marches, shell cracks, runs), toastghost (pops out of slots, drifts), grinder (pepper mill, spins, sneezes), whiskspider (drops from ceilings), mitt (oven glove, grabs and throws you), brolly (blocks small zaps, bouncy on top), pea (rolls in packs, `n: 5`), gumshoe (walks on the ceiling above you and stomps), satellite (orbits a small planet, drops olives), cake (upside-down cake: flips gravity in a bubble round itself). Options for all: `sleepy, patrol: [points], guard: radius, small, n, onDead, face, buttons`; see enemies/base.js, and levels/zoo.js for examples. Bosses: `toasterrible`, `kraken`, `biggravy`.

## Sounds (events)
jump hop land dash slam slamStart bounce zap mega zapHit whack swish charged pop smash button ladle hurt faint fall respawn check launch arrive ding plate built honk win gate fold flip hook roll portal boil splash ui uiBack open. Songs: `title hub breakfast quad stairs spin soup pantry drawer gravy boss final`.

## Who owns what
| Area | Files |
| --- | --- |
| Look | engine/materials.js, render.js, post.js, sky.js, fx.js |
| Set | game/set.js (and game/set/) |
| Hero | game/player.js, tools.js, things.js, engine/camera.js, game/hook.js |
| Cast | game/models.js (heroes, hats, goose), game/goose.js |
| Creatures | game/enemies/* |
| Bosses | game/bosses/* |
| Sound | engine/audio.js |
| Interface | index.html, style.css, main.js, ui/*, engine/input.js |
| Desktop | desktop/*, tools/*, package.json, README.md |
| Levels | levels/<id>.js, tests/routes/<id>.js, and any helper the level needs in levels/kit/ |
| Core (lead) | engine/sdf.js, space.js, game/game.js, actor.js, builder.js, levels/index.js |

## Phones, codes and carrying on (1.1)
- One game, one address. `HAND` (engine/input.js) is true when the main pointer is a finger; `input.device` is `'keys' | 'touch' | 'ps' | 'xbox'` and follows whatever was used last. Use `onPad()` for "is a controller in use". Never treat "not keys" as "controller".
- Thumbs: engine/touch.js. Anything with `data-act="jump"` is a button. Sizes are in points, not rem. The computer version must not change when phone styles do: keep them behind `.touch` or `(pointer: coarse)`.
- Phone graphics: the same tiers with smaller caps (engine/render.js, `HAND`). On auto a phone stops at the middle tier.
- Tray codes: ui/code.js. The lists there are part of the format: a new hero, hat or level goes at the **end** of its list, and tests/code.test.mjs fails until it does.
- Checkpoints: `resume` in levels/index.js. Only add it to a level after `node tests/resume.mjs <level>` passes.
