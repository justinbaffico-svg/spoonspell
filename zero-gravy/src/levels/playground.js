// A test yard with one of everything. Opened with ?level=playground, not listed in the game.
// Planets first (running, whisks), then a long workshop floor with a bay for each utensil and machine.
export default {
  song: 'space', look: { sky: ['#1b1440', '#2a1d5a', '#c86a8a'] },
  build(L) {
    const { S } = L, home = L.planet([0, 0, 0], 9, { color: '#e8c48a' }); for (let i = 0; i < 14; i++) { const p = L.on(home, L.rnd() * 160 - 80, L.rnd() * 360, .2), n = p.clone().normalize(), q = new L.THREE.Quaternion().setFromUnitVectors(new L.THREE.Vector3(0, 1, 0), n); home.add(S.cyl(.5, 1.4), { pos: p, rot: q, color: L.pick(['#c8536b', '#2fb3a4', '#8f7bff']), mat: 'glaze' }); }
    L.start([0, 9.5, 0]); L.buttons(L.circle(home, 0, 24)); L.enemy('bunny', L.on(home, 40, 90)); L.enemy('bunny', L.on(home, -30, 200)); L.whisk(L.on(home, 60, 30), [26, 9, 0]);
    const toast = L.land([26, 0, 0], S.box(12, 12, 12, 2.2), { color: '#d79a4e' }); L.check([26, 9, 3]); L.whisk([26, 0, 9], [60, 2, 8]); L.enemy('bunny', [33, 0, 0]);
    const f = L.floor([60, 0, 0], [16, 1, 30], { color: '#8c86b8' }); f.add(S.box(1, 6, 10), { pos: [-6, 3, 0], color: '#a59cc9' }); f.add(S.ramp(6, 2.4, 4), { pos: [3, 1.2, -4], color: '#c98a4e' });
    const fold = L.body({ pos: [60, 0, -15], update: (b, t) => { b.group.rotation.x = (1 - Math.cos(Math.max(0, t - 2) * .5)) * .5 * Math.PI * .5; } }); fold.add(S.box(16, 1, 30, .15), { pos: [0, -.5, -15], color: '#7d77ac' }); for (let i = 0; i < 6; i++) fold.add(S.box(3, 3 + i % 3 * 2, 3, .2), { pos: [i % 2 ? 6 : -6, 1.5 + i % 3, -4 - i * 4], color: '#a59cc9' }); fold.gravity({ kind: 'dir', shape: S.box(18, 12, 30), pos: [0, 5.5, -15], priority: 1 });
    L.ladle(0, [60, 2, -40]); L.say([0, 9, 0], 4, 'Welcome to the test yard. {move} to run, {jump} to jump, {zap} to zap.');
    small(L); workshop(L); flipRoom(L); track(L); drum(L);
  },
};
// The tiniest planets anyone should ever build.
function small(L) { const a = L.planet([0, 30, 0], 2.6, { color: '#7cc56a' }), b = L.planet([10, 30, 0], 4, { color: '#f2b7c6' }); L.buttons(L.circle(a, 0, 10)); L.buttons(L.circle(b, 0, 12)); L.whisk([0, 34, 0], [10, 35, 0]); }

// x 100..: clutter, plates, switches, heaps, steam, bubbles, rides, the four gifts.
function workshop(L) {
  const { S } = L, X = 120, f = L.floor([X, 0, 0], [60, 1, 60], { color: '#a99fd0', tall: 26 }); f.unsafe = false; const at = (x, z, y = 1) => [X + x, y, z];
  ['crate', 'barrel', 'pot', 'books', 'crockery', 'fizz', 'trunk'].forEach((k, i) => L.prop(k, at(-24 + i * 3, 20), { fwd: [0, 0, -1] })); for (let i = 0; i < 5; i++) L.prop('fizz', at(-24 + i * 2.6, 26)); L.prop('crate', at(0, 20)); L.prop('crate', at(0, 20)); L.prop('crate', at(0, 20));
  L.wall(at(8, 22), [5, 3, .8], { fwd: [0, 0, -1] }); const log = L.G.testLog = {}; L.plate(at(-24, 12), d => { log.plate = d; }); L.plate(at(-20, 12), d => { log.stay = d; }, { stay: 1 }); ['', 'flip', 'fork', 'roll'].forEach((n, i) => L.switch(at(-14 + i * 3, 12), c => { log['switch' + n] = c; }, { needs: n || null, fwd: [0, 0, -1] }));
  const bench = L.body({ pos: at(4, 10, 0) }); bench.add(S.box(4, .3, 1.4), { pos: [0, 1.2, 0], color: '#c98a4e', mat: 'wood' }); for (const s of [-1, 1]) for (const z of [-1, 1]) bench.add(S.box(.25, 1.1, .25), { pos: [s * 1.7, .55, z * .5], color: '#8f5a32', mat: 'wood' }); L.heap(at(4, 10), () => { log.heap = 1; }, { into: bench, label: 'Tidy into a bench' });
  L.heap(at(12, 10), made => { log.heap2 = made; }, { label: 'Tidy into steps', build: [0, 1, 2, 3].map(i => ({ shape: S.box(3, .5, 1.2), pos: [0, .25 + i * .5, i * 1.1], color: L.pick(['#c8536b', '#2fb3a4', '#ffcf5a']) })) });
  L.vent(at(-24, 2), { height: 9 }); L.vent(at(-18, 2), { height: 6, pulse: [2, 2] }); f.add(S.box(5, .5, 5), { pos: [-24, 8, -3.5], color: '#c8536b' }); L.bubble(at(-10, 2, 1.6), [at(-6, 2, 6), at(4, -4, 9), at(10, 0, 6)], { speed: 7 });
  L.spinner(at(18, 0, .6), { r: 5, speed: .8 }); L.tray(at(-10, -8, 2), at(10, -8, 2)); L.mover([at(-10, -14, 1), at(-10, -20, 4), at(0, -20, 4), at(0, -14, 1)], { size: [3.4, .4, 3.4], loop: true, color: '#7fe3d4' });
  L.hook(at(16, -14, 7)); L.hook(at(24, -20, 10), { land: at(27, -26, 1) }); L.hook(at(4, -26, 8)); ['spatula', 'fork', 'pin', 'whisk'].forEach((t, i) => L.grant(t, at(-26 + i * 4, -24), { fwd: [0, 0, 1] })); L.door(at(26, 24), 'hub', { fwd: [0, 0, -1] }); L.door(at(20, 24), 'gravy', { fwd: [0, 0, -1], color: '#2f8f88', locked: () => 'Thirteen ladles first, please' });
  f.add(S.box(6, 1.4, 6), { pos: [-2, .7, -2], color: '#8f7bff' }); f.add(S.box(4, 3.6, 4), { pos: [-2, 1.8, -2], color: '#6a5bb5' }); L.jelly(f, [24, 0, 10]); L.enemy('bunny', at(24, -4)); L.enemy('bunny', at(26, -6)); L.check(at(-28, -4)); L.buttons(L.line(at(-28, 6), at(28, 6), 30)); L.whisk(at(28, 28), [180, 2, 0]);
}
// A corridor whose ceiling can be stood on.
function flipRoom(L) { const { S } = L, b = L.body({ pos: [180, 5, 0] }), r = S.room(12, 10, 40, 1, .6); b.add(r, { color: '#7d9fc4' }); b.gravity({ kind: 'dir', shape: S.box(12, 10, 40), flip: true, priority: 2 }); for (let i = 0; i < 6; i++) b.add(S.box(3, 1, 3), { pos: [i % 2 ? 3 : -3, i % 3 ? 4.6 : -4.6, -15 + i * 5], color: i % 2 ? '#c8536b' : '#ffcf5a' }); for (let i = 0; i < 6; i++) L.prop('crate', [177 + i, 1, 12]); L.whisk([184, 1, 15], [240, 3, -34], { arc: .3 }); }
// A course for the rolling pin: a dip, a bump, a banked end and walls to go through.
function track(L) {
  const { S } = L, f = L.floor([240, 0, 0], [16, 1, 80], { color: '#c98f52', tall: 20 }); f.add(S.prism([[-14, 0], [14, 0], [6, 3], [-6, 3]], 16), { pos: [0, 0, 4], rot: [0, Math.PI / 2, 0], color: '#d9a05f' }); for (const s of [-1, 1]) f.add(S.box(1, 2, 80), { pos: [s * 8.5, 1, 0], color: '#8f5a32' });
  L.wall([240, 1, 24], [8, 3, .8], { fwd: [0, 0, 1] }); L.wall([240, 1, 30], [8, 3, .8], { fwd: [0, 0, 1], color: '#7fb0a8' }); for (let i = 0; i < 8; i++) L.prop(i % 2 ? 'barrel' : 'crate', [237 + (i % 4) * 2, 1, -20 + (i >> 2) * 3]); f.add(S.box(16, 5, 1), { pos: [0, 2.5, 39.5], color: '#6a5bb5' }); L.buttons(L.line([240, 1, -30], [240, 1, 36], 30)); L.enemy('bunny', [238, 1, -10]);
}
// Inside of a turning drum.
function drum(L) { const { S } = L, d = L.body({ pos: [300, 0, 0], update: (b, t, dt) => b.group.rotateZ(dt * .35) }); d.add(S.pipe(9, 40, 1), { rot: [Math.PI / 2, 0, 0], color: '#8fb8cc' }); d.gravity({ kind: 'axis', shape: S.cyl(9, 40), rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 10; i++) { const a = i * 1.9; d.add(S.box(2, 1.4, 2), { pos: [Math.cos(a) * 8.6, Math.sin(a) * 8.6, -16 + i * 3.4], rot: [0, 0, a + Math.PI / 2], color: i % 2 ? '#c8536b' : '#ffcf5a' }); } }
