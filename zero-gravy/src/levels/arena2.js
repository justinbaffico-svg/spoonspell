// Hidden test arena: the Rinse Kraken in its drum. Opened with ?level=arena2 (add nothing: axis along Z).
export default {
  song: 'boss', look: { sky: ['#0e4a63', '#2f93ab', '#c9f5ea'], hemi: ['#c8f4ff', '#3a6f86', 1.5] },
  build(L) {
    const { S } = L, drum = L.body({ update() {} }), H = Math.PI / 2; drum.add(S.pipe(16, 30, 1), { rot: [H, 0, 0], color: '#7fb9c9', mat: 'metal' }); drum.gravity({ kind: 'axis', shape: S.cyl(16, 30), rot: [H, 0, 0] });
    for (const s of [-1, 1]) drum.add(S.cyl(16.8, 1), { pos: [0, 0, s * 15.4], rot: [H, 0, 0], color: '#4d8ea3', mat: 'glaze' }); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; drum.add(S.box(.5, .24, 26, .1), { pos: [Math.cos(a) * 15.95, Math.sin(a) * 15.95, 0], rot: [0, 0, a + H], color: i % 6 ? '#a9d8e0' : '#ffc53d', mat: 'metal' }); }
    L.start([0, -15, -10], [0, 0, 1]); const boss = L.boss('kraken', [0, -15, 6], { body: drum, radius: 16, length: 28, prize: 0 }); L.near([0, -15, -4], 5, () => boss.actor.wake());
  },
};
