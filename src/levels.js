// Level layouts. Units are blocks; +x is forward, -z is away from the camera.
export const LEVELS = [
  { id: 'yard', name: 'Moonlit Courtyard', sub: 'Everything was fine until midnight.', theme: 'yard', target: 260, par: 'The Junk Drawer is open. The front half of the school is mostly gravel.' },
  { id: 'green', name: 'Greenhouse of Rude Plants', sub: 'They bite. They also heckle.', theme: 'green', target: 300, par: 'Mind the plants. They have opinions about ankles.' },
  { id: 'attic', name: 'The Clockwork Attic', sub: 'Something large is wearing all the laundry.', theme: 'attic', target: 320, par: 'The Big Untidy lives up here. Bring a spoon.' },
  { id: 'rush', name: 'Dust Rush', sub: '90 seconds. Unlimited bunnies.', theme: 'yard', rush: true },
];
const many = (w, type, list) => list.forEach(([x, z]) => w.prop(type, x, z));

export function build(w, id) {
  const E = (type, x, z, o = {}) => w.spawns.push({ type, x, z, ...o }), say = (x, t) => w.says.push({ x, t }), spoon = (x, z, y) => w.spoons.push({ x, z, y: y ?? w.ground(x, z, 99) });
  if (id === 'yard') {
    w.start = [3, 0];
    w.floor(-4, -8, 22, 6, 0); w.back(-4, 22, -8, 0); w.fence(-4, 22, 6, 0); w.solid(-5, -2, -8, -4, 12, 6);
    w.tower(-1, -11, -1, 9, 4); w.tower(19, -11, 0, 11, 4.4); w.tree(8, 0, -6.6, 1); w.lamp(5, 0, -5); w.lamp(16, 0, -5.5);
    say(1, 'Ah. A student with a spoon. The wands are still on back-order. Smash that clutter with {CAST}!'); say(17, 'Up you go. {JUMP} to jump, and hold it to float on your hat.'); say(22.5, 'Enemies! Get close and tap {CAST} three times. The third one sends them flying.');
    many(w, 'crate', [[8, -2], [9.6, -2.6], [8.8, 1.5]]); many(w, 'pot', [[12, 3.6], [13.4, 3.9], [6.5, 4.2]]); many(w, 'bench', [[13, -4]]); many(w, 'books', [[11.5, -4.6]]); many(w, 'barrel', [[18, -4], [19.2, -3], [18.5, 3.5]]);
    w.floor(22, -8, 32, 6, 1.5); w.back(22, 32, -8, 1.5); w.fence(22, 32, 6, 1.5); w.lamp(23.5, 1.5, -6.5); E('bunny', 27, -1); E('bunny', 28, 3); many(w, 'pillow', [[30.6, -5], [29.3, -5.2], [30.6, -3.8], [25, 4]]); many(w, 'crate', [[25.5, -5]]); spoon(30.8, -6.8);
    w.pile('bridge', 29.6, 0, { len: 12, bx: 32 }); say(27.5, 'That heap wants to be a bridge. Stand close and hold {ACT}. Magic is mostly tidying up.');
    w.floor(44, -8, 64, 6, 1.5); w.back(44, 64, -8, 1.5); w.fence(44, 50, 6, 1.5); w.fence(55, 64, 6, 1.5); w.tower(48, -11.5, 1, 10, 4); w.checkpoint(46, 0);
    // fountain
    w.batch.add('cyl', '#a59cc9', 54, 1.8, -2, 5, .7, 5); w.batch.add('cyl', '#6fd6ff', 54, 2.12, -2, 4.4, .12, 4.4, 0, true); w.batch.add('cyl', '#b3a9d2', 54, 3, -2, .9, 2.4, .9); w.batch.add('cyl', '#a59cc9', 54, 4.1, -2, 2.4, .3, 2.4); w.batch.add('ball', '#8fe6ff', 54, 4.5, -2, .8, .7, .8, 0, true); w.solid(52, 0, -4, 56, 4.2, 0); w.lamps.push({ x: 54, y: 4, z: 0, color: '#6fd6ff' });
    E('bunny', 51, 2); E('bunny', 57, 3); E('bunny', 59, -3); E('bunny', 55, -5.6); many(w, 'pot', [[47, -6], [49, -6.2], [61, -6], [62, 4.6]]); many(w, 'bench', [[58, -5.6], [60, 4]]); many(w, 'books', [[50.5, -5.8]]);
    w.sideWall(64, -8, 6, 1.5, 0); w.gate(64, 0, 1.5, { clear: [44, 64] }); say(50, 'Dust bunnies! The gate stays shut until every one is popped. School policy.');
    w.floor(51, 9, 54, 12, 1.5); spoon(52.5, 10.5); w.lamp(51.6, 1.5, 11.4);
    w.floor(64, -8, 80, 6, 1.5); w.back(64, 80, -8, 1.5); w.fence(64, 80, 6, 1.5); w.lamp(66.5, 1.5, -6); w.block(76, 1.5, -6, 6, 4, 4, '#8f84ba'); w.solid(73, 5.5, -8, 79, 5.5, -4); spoon(76, -6, 5.5);
    w.pile('bouncer', 69.5, -2.6, { bx: 71, bz: -5.8 }); w.pile('stairs', 71.5, 2.2, { bx: 74.4, rise: 3.5, steps: 4, need: 1.8 }); many(w, 'crate', [[67, 4.4], [68.3, 4.6]]); many(w, 'trunk', [[78, 4.6]]); say(68.5, 'In the air, press {ACT} to slam. On the ground it is a dash.'); E('bunny', 70, 1); say(66, 'Two heaps. One is stairs. The other is a mushroom with ambitions.');
    w.floor(80, -8, 100, 6, 5); w.back(80, 100, -8, 5); w.fence(80, 100, 6, 5); w.checkpoint(82.5, 0); w.lamp(84, 5, -6.5); w.lamp(97, 5, -6.5); w.tree(90, 5, -6.8, 1.1); w.tower(94, -11.5, 4, 9, 4.2);
    E('kettle', 92, -3); E('kettle', 95, 3); E('bunny', 89, 3); E('bunny', 90, -1); many(w, 'fizz', [[91, -4.6], [94, 1.6], [92.6, 3.4]]); many(w, 'barrel', [[87, -4.6], [88.2, -5], [86, 4.4]]); say(83, 'Red barrels go bang. Hold {CAST} for a big zap and stand well back.'); many(w, 'books', [[97.6, -3.6], [98, 4.4]]); say(85, 'Angry kettles. They lob steam. Keep moving, or bat it back with a spell.');
    w.floor(102, -1.6, 105, 1.4, 5); w.floor(107.5, -4, 110.5, -1, 5); w.floor(112.6, -1.6, 115, 1.4, 5); for (const [x, z] of [[103.5, 0], [109, -2.5], [113.8, 0]]) for (let i = 0; i < 1; i++) w.batch.add('ball', '#ffd77a', x, 4.1, z + 1.7, .3, .3, .3, 0, true);
    w.floor(116, -8, 138, 6, 5); w.back(116, 138, -8, 5); w.fence(116, 138, 6, 5); w.solid(138, 0, -8, 139, 25, 6); w.checkpoint(118.5, 0); w.tower(121, -11.5, 4, 8, 4); w.tower(136, -11.5, 4, 11, 4.6); w.lamp(120, 5, -6.5); w.lamp(128, 5, -6.5);
    E('bunny', 124, 2); E('bunny', 125, -3); E('bigbunny', 128, 0); E('kettle', 131, 3.6); many(w, 'trunk', [[123, -6.4]]); many(w, 'crate', [[121, 4.6], [122.4, 4.4]]); many(w, 'pot', [[134, -6], [135.4, -5.6]]);
    w.pile('door', 131.5, -2.5, { bx: 134.5, bz: -2 }); say(119, 'The front door is that heap. Do put it back. We can hear the draught.');
  } else if (id === 'green') {
    w.start = [2, 0];
    w.floor(-4, -8, 16, 6, 0); w.back(-4, 16, -8, 0, 'glass'); w.fence(-4, 16, 6, 0); w.solid(-5, -2, -8, -4, 12, 6); w.lamp(4, 0, -5, '#c8ff8a');
    w.box(7, -2); w.plate(12, 2.4, 1); w.sideWall(16, -8, 6, 0, 0); w.gate(16, 0, 0, { plates: [1] }); many(w, 'pot', [[3, 4], [4.4, 4.4], [9.6, -5], [11, -5.4], [14, -5]]); say(0, 'Tap {ACT} beside the teal box to float it. Tap again to put it on the gold plate.');
    w.floor(16, -8, 34, 6, 0); w.back(16, 34, -8, 0, 'glass'); w.fence(16, 34, 6, 0); E('snapper', 22, 0); E('snapper', 27, -4); E('snapper', 28, 3); E('bunny', 31, 0); many(w, 'fizz', [[25.6, -5], [29.6, 1.6]]); many(w, 'pot', [[20, -5], [24, 4.4], [25, -1], [32, 4.4]]); many(w, 'barrel', [[31, -5], [32.4, -5]]); w.lamp(25, 0, -6, '#ff9ae0'); say(18, 'Snapdragons. They rear back before they bite. Zap them then, or simply be elsewhere.');
    w.mover(36, 0, 0, 3.4, 3.4, 'x', 10, 6.5); w.floor(39, -10, 43, -7, 0); spoon(41, -8.6); say(32, 'A floating tray. Wait for it, hop on, look dignified.');
    w.floor(48, -8, 70, 6, 0); w.back(48, 70, -8, 0, 'glass'); w.fence(48, 70, 6, 0); w.checkpoint(50, 0); w.block(53, 0, -6, 4, 1.8, 4, '#c98a63'); w.box(53, -5.4, 1.8);
    w.plate(65, -3.8, 2); w.plate(65, 3.4, 3); w.pile('box', 58, 3.8); w.sideWall(70, -8, 6, 0, 0); w.gate(70, 0, 0, { plates: [2, 3] }); E('bunny', 57, 0); E('bunny', 60, -3); E('kettle', 67.5, 0); E('snapper', 61, 3); many(w, 'pot', [[56.5, -6], [63, -6.4], [68, 4.6]]); many(w, 'crate', [[49.5, 4.6], [51, 4.4]]); say(52, 'Two plates, one box. The other box is around here in kit form.');
    // smashable alcove
    for (const z of [-6.8, -5.2]) w.prop('wall', 65.2, z); w.solid(64.4, 0, -4.45, 70, 2.4, -4.4, { ghost: true }); spoon(67.6, -6.3); w.lamp(68.8, 0, -7, '#ffcf5a');
    w.floor(70, -8, 88, 6, 0); w.back(70, 88, -8, 0, 'glass'); w.fence(70, 88, 6, 0); w.pile('bouncer', 80, 0, { bx: 84, bz: 0, power: 22.5 }); E('bigbunny', 77, -2); E('snapper', 80, 4); E('snapper', 80, -5); many(w, 'trunk', [[86, 4.4]]); many(w, 'barrel', [[73, 4.4], [74.4, 4.6]]); w.tree(75, 0, -6.4, 1); say(76, 'Up is that way. Rebuild the mushroom and jump on it. Yes, really.');
    w.floor(88, -8, 108, 6, 6); w.back(88, 108, -8, 6, 'glass'); w.fence(88, 96, 6, 6); w.fence(101, 108, 6, 6); w.checkpoint(90.5, 0); E('snapper', 96, -2); E('kettle', 103, -5); E('kettle', 104, 4); E('bigbunny', 99, 2); E('brolly', 101, -1); many(w, 'fizz', [[102, -3.4], [105.4, 2.6]]); many(w, 'pot', [[93, -6], [94.4, -6], [106, -3]]); many(w, 'books', [[92, 4.6]]); w.lamp(98, 6, -6.5, '#c8ff8a');
    w.floor(97, 9.5, 101, 12.5, 4.5); spoon(99, 11, 4.5); w.floor(102.5, 7.5, 104.5, 9.5, 5); w.sideWall(108, -8, 6, 6, 0); w.gate(108, 0, 6, { clear: [88, 108] });
    w.floor(108, -4, 112, 4, 6); w.pile('bridge', 110, 0, { len: 14, bx: 112, need: 2 }); w.floor(116, -8.5, 119, -5.5, 7); E('kettle', 117.5, -7);
    w.floor(126, -8, 146, 6, 6); w.back(126, 146, -8, 6, 'glass'); w.fence(126, 146, 6, 6); w.solid(146, 0, -8, 147, 25, 6); w.checkpoint(128, 0); E('snapper', 133, -3); E('snapper', 133, 3); E('snapper', 136, 0); E('kettle', 141, 3.6); E('bigbunny', 138, -4); many(w, 'trunk', [[130, -6.2]]); many(w, 'pot', [[131, 4.6], [135, 4.8], [144, -6]]); w.lamp(132, 6, -6.5, '#ff9ae0'); w.pile('door', 139.5, -1.5, { bx: 142.5, bz: -2 }); say(129, 'Nearly out. Do not make eye contact with the big pink ones.');
  } else if (id === 'attic') {
    w.start = [2, 0];
    w.floor(-4, -8, 14, 6, 0); w.back(-4, 14, -8, 0, 'attic'); w.fence(-4, 14, 6, 0); w.solid(-5, -2, -8, -4, 12, 6); w.lamp(4, 0, -5.4); many(w, 'clock', [[7, -5]]); many(w, 'books', [[9, 3.6], [10.4, 4]]); many(w, 'trunk', [[11, -5.4]]); many(w, 'crate', [[3, 4.2]]); say(0, 'The attic. Do not touch anything. Actually, touch everything, with force.');
    w.mover(17, 0, 0, 4, 4, 'y', 5, 6); w.floor(20, -8, 40, 6, 5); w.back(20, 40, -8, 5, 'attic'); w.fence(20, 40, 6, 5); w.checkpoint(22, 0); w.lamp(24, 5, -6); E('winder', 29, -3); E('winder', 33, 3); E('brolly', 31, 0); E('bunny', 35, -4); many(w, 'fizz', [[30, -5.4], [34.6, .4]]); many(w, 'books', [[26, -5.6], [27.3, -5.4], [37, 4.4]]); many(w, 'clock', [[38, -5.6]]); many(w, 'bench', [[25, 4.4]]); say(23, 'Wind-up mice charge in straight lines. Step aside and let the furniture win.');
    w.floor(40, -2, 56, 2, 5); w.pendulum(44, 5, 0, 0); w.pendulum(48, 5, 0, .33); w.pendulum(52, 5, 0, .66); w.floor(46.5, 5, 49.5, 8, 5); spoon(48, 6.6, 5); say(38, 'Pendulums. Watch the swing, then go. Ankles in.');
    w.floor(56, -8, 76, 6, 5); w.back(56, 76, -8, 5, 'attic'); w.fence(56, 76, 6, 5); w.checkpoint(58, 0); w.lamp(60, 5, -6); w.box(61, 3.6); w.plate(72, -3.4, 1); w.sideWall(76, -8, 6, 5, 0); w.gate(76, 0, 5, { plates: [1], clear: [56, 76] }); E('kettle', 70, 3.6); E('kettle', 69, -5); E('winder', 66, 0); E('brolly', 67, 2.4); many(w, 'fizz', [[68.2, 4.4], [66.4, -5.2]]); E('bigbunny', 64, -3); many(w, 'trunk', [[62, -6.4]]); many(w, 'crate', [[59, 4.6], [73.8, 4.4]]);
    for (const x of [72.8, 74.6]) w.prop('wall', x, -5.2); spoon(73.7, -6.8); say(59, 'One plate, one box, and a room full of witnesses. Clear the lot.');
    w.floor(76, -4, 80, 4, 5); w.mover(82, 5, -1.5, 3.4, 3.4, 'x', 5, 5); w.mover(93, 5, 1.5, 3.4, 3.4, 'x', 5, 5, .5); w.floor(87, 6, 90, 9, 5); spoon(88.5, 7.5, 5);
    w.floor(100, -10, 130, 8, 5); w.back(100, 130, -10, 5, 'attic'); w.fence(100, 130, 8, 5); w.solid(130, 0, -10, 131, 25, 8); w.solid(99.5, 3, -10, 100, 25, -3.5); w.solid(99.5, 3, 3.5, 100, 25, 8); w.checkpoint(102, 0); w.lamp(104, 5, -8.6); w.lamp(127, 5, -8.6); w.lamp(127, 5, 7); w.gear(115, 11, -10, 3.4, .25, '#e0a53c');
    many(w, 'pillow', [[108, -8], [121, -8.2], [125, 6.4]]); many(w, 'barrel', [[106, 6.6], [118, 6.8]]); w.boss = { x: 116, z: -1, trigger: 105 }; for (const [x, z] of [[107, -5.5], [123, 4], [108, 4.5]]) w.pile('cannon', x, z, { on: false }); w.pile('door', 121, -4, { bx: 126, bz: -2, on: false });
  } else {
    w.start = [14, 0]; w.floor(0, -9, 28, 7, 0); w.back(0, 28, -9, 0); w.fence(0, 28, 7, 0); w.solid(-1, -2, -9, 0, 14, 7); w.solid(28, -2, -9, 29, 14, 7); w.tower(3, -12.5, 0, 10, 4); w.tower(25, -12.5, 0, 12, 4.4); w.lamp(3, 0, -7); w.lamp(25, 0, -7); w.lamp(3, 0, 5.6); w.lamp(25, 0, 5.6);
    many(w, 'fizz', [[8, -5.4], [20, 5], [23, -1.6]]); many(w, 'crate', [[6, -4], [22, -4], [7, 4]]); many(w, 'pot', [[21, 4], [10, -6.4], [18, -6.4]]); many(w, 'pillow', [[14, -6.6], [4, 0], [24, 0]]); w.rush = true;
  }
  // light dressing along the back wall
  for (const s of [...w.solids]) if (s.y1 - s.y0 === 2.5 && s.x1 - s.x0 > 8) for (let x = s.x0 + 1; x < s.x1; x += 1.6) if (w.r() < .5) w.tuft(x, s.y1, s.z0 + .5 + w.r() * .5);
}
