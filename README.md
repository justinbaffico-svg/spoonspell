# Spoonspell

A 3D smash, battle and build adventure for phones and desktop browsers. Clatterby Academy's wand order never arrived, so its students cast with wooden spoons. At midnight the Junk Drawer burst open and the school fell to bits. Tidy it up, with force.

**Play:** https://spoonspell.baffico.me

![Spoonspell title screen](docs/title.jpg)

Original characters, world, art and music. Everything is drawn in code with three.js and every sound is synthesised in the browser. No accounts, no tracking, no server.

## Controls

| Move | Keyboard and mouse | Touch | Gamepad |
| --- | --- | --- | --- |
| Run | WASD or arrows | Drag on the left side | Left stick |
| Jump, hold to glide | Space | Jump | A |
| Zap, or spoon combo up close | J or click | Zap | X |
| Charged zap | Hold and release | Hold and release | Hold and release |
| Tidy a heap (hold), lift or place a box | E | Gold button | B |
| Throw a lifted box | J or click | Zap | X |
| Dash, or slam in the air | E | Purple button | B |
| Pause | Esc | Pause button | Start |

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

A bot plays every level from start to finish through the normal controls. A second suite checks touch, layout, saving and offline play in Chrome and Safari's engine. Both need Playwright; set `PLAYWRIGHT_CORE` to its folder if it is not found.

## Deploy it

`npm run deploy` builds `dist/` and publishes it with Wrangler as a static Cloudflare Worker. The address is set in `wrangler.jsonc`. Run `npx wrangler@4 login` once first. To undo a release, run `npx wrangler@4 rollback`.

## Where things are

| Path | What it does |
| --- | --- |
| `src/levels.js` | Level layouts and the goose's lines |
| `src/game.js` | Player, spells, camera, level flow |
| `src/actors.js` | Enemies and the boss |
| `src/world.js` | Collision, scenery, breakables, buildable heaps |
| `src/blocks.js`, `src/post.js` | Block renderer, bloom and miniature lens |
| `src/audio.js` | Sound effects and music |

three.js 0.180 is included under its MIT licence in `vendor/`.
