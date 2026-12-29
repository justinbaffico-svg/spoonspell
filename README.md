# Spoonspell

A 3D smash, battle and build adventure for phones and desktop browsers. Clatterby Academy's wand order never arrived, so its students cast with wooden spoons. At midnight the Junk Drawer burst open and the school fell to bits. Tidy it up, with force.

**Play:** https://spoonspell.baffico.me

![Spoonspell title screen](docs/title.jpg)

> **There is now a full-size game too, for computers and phones.** [Spoonspell: Zero Gravy](zero-gravy/) puts the same school in orbit: eight levels, three bosses, and gravity you cannot trust. Play it at https://zerogravy.baffico.me or [download the desktop app](https://github.com/justinbaffico-svg/spoonspell/releases).
>
> [![Zero Gravy: a street folding overhead](zero-gravy/docs/folding-quad.jpg)](zero-gravy/)

Original characters, world, art and music. Everything is drawn in code with three.js and every sound is synthesised in the browser. No accounts, no tracking, no server.

## Controls

| Move | Keyboard | Mouse or trackpad | Touch | Xbox-style pad | PlayStation pad |
| --- | --- | --- | --- | --- | --- |
| Run | WASD or arrows | | Drag on the left side | Left stick or D-pad | Left stick or D-pad |
| Jump, hold to glide | Space | | Jump | A | Cross |
| Zap, or spoon combo up close | J or X | Left button | Zap | X or RT | Square or R2 |
| Charged zap | Hold and release | Hold and release | Hold and release | Hold and release | Hold and release |
| Tidy a heap (hold), lift or place a box | E, K or C | Right button | Gold button | B or Y | Circle or Triangle |
| Throw a lifted box | J or X | Left button | Zap | X or RT | Square or R2 |
| Dash, or slam in the air | E, K or C | Right button | Purple button | B or Y | Circle or Triangle |
| Pause | Esc or P | Pause button | Pause button | Menu | Options |
| Full screen | F | Full screen button | | | |
| Menus: move, choose, back | Arrows or Tab, Enter, Esc | Click | Tap | D-pad or left stick, A, B | D-pad or left stick, Cross, Circle |

On a trackpad, a two-finger click is the right button. Prompts change to match whatever you used last. Rumble can be turned off in Options.

If you start with only a gamepad, click or press any key once: browsers do not let a gamepad button turn on sound or full screen.

## Big screens

Text and buttons grow with the window, up to 2.6 times at 4K. On ultrawide monitors they stay in the middle of the view. The picture is drawn at no more than about 5 million pixels and scaled to fit. If frames run slow, quality steps down, then climbs back once play has been smooth for a while.

## Run it

Needs Node 22 or newer. There is nothing to install.

```sh
npm start        # http://localhost:5178
npm run phone    # also prints an address for phones on the same Wi-Fi
npm run preview  # the production build, with offline support
```

## Test it

```sh
npm test
```

A bot plays every level from start to finish through the normal controls. A second suite checks touch, layout from phones to 32:9 monitors, saving and offline play in Chrome and Safari's engine. Both need Playwright; set `PLAYWRIGHT_CORE` to its folder if it is not found.

## Deploy it

`npm run deploy` builds `dist/` and publishes it with Wrangler as a static Cloudflare Worker. The address is set in `wrangler.jsonc`. Run `npx wrangler@4 login` once first. To undo a release, run `npx wrangler@4 rollback`.

## Where things are

| Path | What it does |
| --- | --- |
| `src/levels.js` | Level layouts and the goose's lines |
| `src/game.js` | Player, spells, camera, level flow |
| `src/input.js`, `src/menu.js` | Keyboard, mouse, touch and gamepad; menu movement and button prompts |
| `src/actors.js` | Enemies and the boss |
| `src/world.js` | Collision, scenery, breakables, buildable heaps |
| `src/blocks.js`, `src/post.js` | Block renderer, bloom and miniature lens |
| `src/audio.js` | Sound effects and music |

three.js 0.180 is included under its MIT licence in `vendor/`.
