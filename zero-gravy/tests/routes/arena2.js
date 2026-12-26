import fight from '/tests/boss/kraken.js';
export default async B => { B.go([0, -15.8, -4], { near: 2, until: () => B.G.p.mode === 'hold' }); B.step(500); fight(B); B.step(30); B.ladle(0); };
