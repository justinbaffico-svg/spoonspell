// Hidden test arena: Big Gravy. Opened with ?level=arena3.
import { gravyArena } from './kit/gravyarena.js';
export default {
  song: 'final', look: { sky: ['#1a0f2a', '#5a2a3a', '#e08a3a'], nebula: ['#c9742c', '#8a3a5a'] },
  build(L) { const A = gravyArena(L, [0, 0, 0]); L.start([0, 0, -11], [0, 0, 1]); const boss = L.boss('biggravy', [0, 1, 8], { arena: A, prize: 0 }); L.near([0, 0, -6], 4, () => boss.actor.wake()); },
};
