// Registry of creatures. Each entry is a class (G, o) extending Walker or Actor.
// Options shared by all of them are described at the top of base.js.
import { DustBunny, BigBunny } from './bunny.js';
import { Kettle } from './kettle.js';
import { Forkupine } from './forkupine.js';
import { Egghead } from './egghead.js';
import { ToastGhost } from './toastghost.js';
import { Grinder } from './grinder.js';
import { Whiskspider } from './whiskspider.js';
import { Mitt } from './mitt.js';
import { Brolly } from './brolly.js';
import { Pea } from './pea.js';
import { Gumshoe } from './gumshoe.js';
import { Satellite } from './satellite.js';
import { UpsideDownCake } from './cake.js';

export const ENEMIES = {
  bunny: DustBunny, bigbunny: BigBunny, kettle: Kettle, forkupine: Forkupine, egghead: Egghead, toastghost: ToastGhost, grinder: Grinder, whiskspider: Whiskspider, mitt: Mitt, brolly: Brolly, pea: Pea,
  gumshoe: Gumshoe, satellite: Satellite, cake: UpsideDownCake,
};
