// A line-up of everyone and every hat. Opened with ?level=cast, not listed in the game.
// In the console (or tests/shot.mjs --run) G.cast holds { heroes, hats, tools, goose, act(name, state) }.
import { makeHero, makeUtensil, makeGoose, HEROES, HATS, UTENSILS } from '../game/models.js';

const still = (THREE, extra = {}) => ({ mode: 'walk', vel: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), fwd: new THREE.Vector3(0, 0, 1), grounded: true, run: 0, spin: 0, swing: 0, stretch: 0, squint: 0, slam: 0, dashT: 0, tools: { charge: 0, chain: 0, chainT: 0 }, ...extra });

export default {
  song: 'space', look: { sky: ['#1b1440', '#3a2a6d', '#c86a8a'], stars: .6 },
  build(L) {
    const { THREE, S } = L, G = L.G, floor = L.floor([0, 0, 0], [60, 1, 40], { color: '#7a70b8', round: .3 }); L.start([0, .1, 12], [0, 0, 1]);
    const heroes = [], ids = Object.keys(HEROES), hats = Object.keys(HATS), show = (id, hat, x, z) => { const m = makeHero(id, hat); m.root.position.set(x, 0, z); G.scene.add(m.root); const o = { m, p: still(THREE), x, z }; heroes.push(o); floor.deco(S.cyl(.7, .06), { pos: [x, .03, z], color: '#ffd77a', mat: 'glaze' }); return o; };
    ids.forEach((id, i) => show(id, 'nightcap', (i - 1) * 2, 3)); hats.forEach((h, i) => show(ids[i % 3], h, (i % 8 - 3.5) * 2, i < 8 ? -1 : -5));
    UTENSILS.forEach((u, i) => { const m = makeUtensil(u); m.position.set(6 + i * .7, .6, 3); G.scene.add(m); });
    const goose = makeGoose(); goose.root.position.set(-5, 0, 3); G.scene.add(goose.root); const gs = { grounded: true };
    // Everyone stands in the hidden level's scene rather than its space, so they are tidied away by hand.
    const here = G.space; G.cast = { heroes, hats, front: heroes.slice(0, 3), each: null, goose, gs }; L.every(dt => { if (G.space !== here) return; for (const o of heroes) { G.cast.each?.(o, dt); o.m.pose(o.p, dt); } goose.pose(gs, dt); });
    G.listeners.leave = [() => { heroes.forEach(o => o.m.root.removeFromParent()); goose.root.removeFromParent(); }];
    L.ladle(0, [22, 1, 14]);
  },
};
