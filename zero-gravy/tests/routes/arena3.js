import fight from '/tests/boss/biggravy.js';
export default async B => { B.G.save.tools.push('fork', 'pin', 'whisk'); B.go([0, 0, -5], { near: 2, until: () => B.G.p.mode === 'hold' }); B.step(620); fight(B); B.step(30); B.ladle(0); };
