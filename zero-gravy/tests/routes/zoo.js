// Meets every creature in the menagerie and beats each one with ordinary inputs.
export default async B => {
  const G = B.G, left = () => G.actors.filter(o => o.foe && !o.dead).map(o => o.constructor.kind + ' ' + o.st + ' ' + o.pos.toArray().map(x => x.toFixed(0))), pens = [[-9, 4], [9, 10], [-9, 18], [9, 24], [-9, 32], [9, 38], [-9, 46], [9, 52], [-9, 60], [9, 66], [-9, 74], [9, 80]];
  for (const [x, z] of pens) { B.go([Math.sign(x) * 3, 0, z], { near: 1.5, max: 3000 }); B.fight(7.5, [x, 0, z], 9000); }
  B.fight(60, [0, 0, 40], 9000); // anyone who was knocked out of a pen
  B.whisk([0, 0, 86]); B.fight(16, [0, 0, 120], 20000);
  B.whisk([10, -3, 120]); B.fight(20, [36, 0, 120], 20000);
  B.whisk([36, 0, 128]); B.fight(26, [84, 0, 120], 20000);
  B.whisk([84, -9, 139]); B.fight(28, [84, 0, 182], 20000);
  if (left().length) B.fail('still here: ' + left()); B.ladle(0);
};
