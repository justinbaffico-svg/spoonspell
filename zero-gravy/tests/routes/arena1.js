import fight from '/tests/boss/toasterrible.js';
export default async B => { B.go(B.G.space.bodies[0].toWorld([0, 7.5, 12]), { near: 2, until: () => B.G.p.mode === 'hold' }); B.step(400); fight(B); B.step(30); B.ladle(0); };
