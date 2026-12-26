// The menagerie: one of every creature, on every kind of ground. Opened with ?level=zoo, not listed in the game.
// Level authors: copy the L.enemy lines from here. The options are explained at the top of game/enemies/base.js.
export default {
  song: 'space', look: { sky: ['#141a3e', '#2b3f78', '#e59a6c'], nebula: ['#4a7ab8', '#c8536b'], stars: .6, hemi: ['#b9c4ff', '#5a3f55', 1.3], sun: ['#fff1d8', 2.6], rim: '#ffb98a' },
  build(L) {
    const { S } = L;
    // A flat yard with a pen for each of the walkers. `guard` keeps every one of them in its own pen.
    const yard = L.floor([0, 0, 40], [34, 1, 104], { color: '#7fae7a', tall: 14 }); L.start([0, .2, -8]);
    const pen = (x, z, type, o) => { for (const s of [-1, 1]) yard.add(S.box(9, .7, .5, .2), { pos: [x, .35, z + s * 5 - 40], color: '#c8536b' }); yard.add(S.box(.5, .7, 9, .2), { pos: [x + Math.sign(x) * 5, .35, z - 40], color: '#c8536b' }); L.enemy(type, [x, .2, z], { guard: 5.5, ...o }); };
    pen(-9, 4, 'bunny'); pen(9, 10, 'kettle'); pen(-9, 18, 'egghead', { patrol: [[-11, 0, 16], [-7, 0, 16], [-7, 0, 20], [-11, 0, 20]] }); pen(9, 24, 'forkupine'); pen(-9, 32, 'toastghost'); pen(9, 38, 'grinder'); pen(-9, 46, 'mitt'); pen(9, 52, 'brolly'); pen(-9, 60, 'bigbunny'); pen(9, 66, 'pea', { n: 5 }); pen(-9, 74, 'bunny', { sleepy: true }); pen(9, 80, 'cake'); L.check([0, .2, 40]); L.whisk([0, .2, 86], [0, 12, 116]);
    // A ball of a planet: the pull curves, so everything walks right round.
    const ball = L.planet([0, 0, 120], 9, { color: '#e8c48a' }); L.check(L.on(ball, 70, 180)); L.enemy('satellite', L.on(ball, 10, 40)); L.enemy('kettle', L.on(ball, -10, 180), { small: true }); L.enemy('pea', L.on(ball, -50, 60), { n: 3 }); L.whisk(L.on(ball, -20, 90), [30, 9, 120]);
    // A cube you can walk all over.
    const cube = L.land([36, 0, 120], S.box(13, 13, 13, 2.4), { color: '#d79a4e' }); L.check([32, 9, 120]); L.enemy('bigbunny', [38, 9, 122]); L.enemy('forkupine', [46, 0, 120]); L.enemy('brolly', [36, -9, 120]); L.whisk([36, 0, 129], [84, -6, 112]);
    // The inside of a slowly turning drum.
    const drum = L.body({ pos: [84, 0, 120], update: (b, t) => { b.group.rotation.z = t * .12; } }), tube = S.pipe(9, 44, 1); drum.add(tube, { rot: [Math.PI / 2, 0, 0], color: '#5f8fae' }); drum.gravity({ kind: 'axis', shape: S.cyl(9, 44), rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4; drum.add(S.box(1.2, .5, 40, .2), { pos: [Math.cos(w) * 8.8, Math.sin(w) * 8.8, 0], rot: [0, 0, w + Math.PI / 2], color: i % 2 ? '#c8536b' : '#ffd77a' }); }
    L.enemy('grinder', [84, -8, 122]); L.enemy('bunny', [92, 0, 128], { n: 3 }); L.enemy('egghead', [84, 8, 134]); L.whisk([84, -8.5, 139], [84, 2, 160]);
    // A hall with a ceiling, for those who live on it. The Spatula works in here.
    const hall = L.floor([84, 0, 182], [24, 1, 50], { color: '#8c86b8', tall: 9, flip: true }); hall.add(S.box(24, 1, 50, .15), { pos: [0, 8.5, 0], color: '#a59cc9', cam: false }); for (const x of [-11, 11]) for (let z = -20; z <= 20; z += 10) hall.add(S.cyl(.6, 8), { pos: [x, 4, z], color: '#fff0cf', mat: 'glaze' });
    L.check([84, .5, 162]); L.enemy('whiskspider', [84, 1, 172]); L.enemy('gumshoe', [80, 1, 184]); L.enemy('cake', [88, 1, 192]); L.ladle(0, [84, 1, 203]);
  },
};
