// What creatures sound like. Creature files ask for noises by what is happening; this table picks the nearest
// effect in engine/audio. Going straight to sfx() for these also keeps a creature's thump from being mistaken
// for the hero's own "whack" or "flip" event. Names not listed are sent as ordinary G.emit events.
import { sfx } from '../../engine/audio.js';
const SAME = ['whack', 'flip', 'dash', 'swish', 'throw', 'grab', 'spin', 'splash', 'pop', 'smash', 'crack', 'clang', 'ding', 'beep', 'twinkle', 'sneeze', 'spit', 'splat', 'squelch', 'whistle', 'launch'];
const AS = { ahh: 'grow', boing: 'jelly', bonk: 'whack', boo: 'growl', charge: 'whoosh', charge_up: 'grow', creak: 'door', crunch: 'toast', fold: 'fold', furl: 'page', giggle: 'squeak', hiccup: 'gulp', hop_small: 'step', notice: 'warn', peas: 'tick', peel: 'jelly', ping: 'bell', plop: 'drip', pounce: 'whoosh', puff: 'steam', ratchet: 'tick', rattle: 'crockery', roll_small: 'roll', scream: 'squeak', snap: 'pop', sneeze_small: 'sneeze', squash: 'splat', stretch: 'squeak', sulk: 'nope', thud: 'stomp', whee: 'whoosh', whizz: 'launch', windup: 'growl' };
for (const n of SAME) AS[n] = n;
export function noise(G, name, pos) { if (AS[name]) sfx(AS[name], pos); else G.emit(name, pos); }
