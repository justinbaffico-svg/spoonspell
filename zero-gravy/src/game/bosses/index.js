// Registry of bosses. Each is a class (G, o) extending Actor with wake(), and calls o.onDead() when beaten.
//
// How a level uses one:
//   const boss = L.boss('toasterrible', L.on(planet, 0, 0), { body: planet, prize: 0, onDead() {} });
//   L.near(somewhere, 7, () => boss.actor.wake());
// prize: number of the ladle it leaves behind (optional). name: overrides the name on the health bar.
// Put a checkpoint just before the arena. The boss frames the camera and holds the hero during its own scenes.
//   toasterrible  body: a ball planet (L.planet), radius about 14, clear of tall solids. It sleeps until woken.
//   kraken        body: the drum, made with an update() so that it can move. radius (16), length (26), axis: 'y' or 'z'.
//                 It takes over turning the drum when woken (drives: false to stop that; then read boss.actor.rate).
//   biggravy      made for the last level only. arena: from gravyArena() in levels/kit/gravyarena.js.
// Test fights: ?level=arena1, arena2, arena3. Bots that win them: tests/boss/<name>.js, for use inside routes.
import { Toasterrible } from './toasterrible.js';
import { Kraken } from './kraken.js';
import { BigGravy } from './biggravy.js';
export const BOSSES = { toasterrible: Toasterrible, kraken: Kraken, biggravy: BigGravy };
