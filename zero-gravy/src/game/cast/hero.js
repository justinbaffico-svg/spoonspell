// Brings a hero to life. The pose is built in layers: standing still at the bottom, then running, jumping,
// hitting and so on, each fading in and out by its own weight, so any action can melt into any other.
// All of it is worked out from the Player's state; anything a Player does not have is simply skipped.
import * as THREE from '../../../vendor/three.module.min.js';
import { Kit, V, TAU, ball, clamp, lerp, ease, smooth, ramp, group } from './kit.js';
import { buildHero, HEROES, HEAD, onFace, WAIST } from './build.js';
import { makeHat, HATS } from './hats.js';
import { makeUtensil } from './utensils.js';

const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI;
// Every number the animation can set. Hands: L is the hero's left (+X). Positions are in body space, turns are pitch, yaw, roll.
const REST = {
  lift: 0, slide: 0, squash: 1, leanX: 0, leanZ: 0, twist: 0, yaw: 0, tumble: 0, roll: 0, headX: 0, headY: 0, headZ: 0,
  LX: .5, LY: .63, LZ: .07, Lp: 1.25, Ly: -.15, Lr: .1, RX: -.5, RY: .64, RZ: .12, Rp: .85, Ry: .1, Rr: .18, fist: 0,
  AX: .14, AY: 0, AZ: 0, Ap: 0, BX: -.14, BY: 0, BZ: 0, Bp: 0, toe: .16, flare: 0, hat: 0, hatY: 0, hatTip: 0, toss: 0, tossR: 0,
  open: 0, smile: .7, wide: 1, brow: 0, browT: 0, lid: 1, happy: 0, shut: 0, wince: 0, lookX: 0, lookY: 0,
};
const KEYS = Object.keys(REST), v1 = V(), v2 = V(), v3 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), M1 = new THREE.Matrix4(), UP = V(0, 1, 0), ZERO = V();
const hand = (P, side, x, y, z, p, yw = 0, r = 0) => { P[side + 'X'] = x; P[side + 'Y'] = y; P[side + 'Z'] = z; P[side + 'p'] = p; P[side + 'y'] = yw; P[side + 'r'] = r; };
const foot = (P, side, x, y, z, p = 0) => { P[side + 'X'] = x; P[side + 'Y'] = y; P[side + 'Z'] = z; P[side + 'p'] = p; };
const bump = (t, a, b) => (t <= a || t >= b ? 0 : sin((t - a) / (b - a) * PI)); // 0 to 1 and back between two moments
// Runs through key values at times: keys [[t, v], ...]
const keys = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return lerp(k[i - 1][1], k[i][1], smooth((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k[k.length - 1][1]; };

// ---- little habits while waiting. t runs 0..1 over `secs`. ------------------
const FIDGETS = {
  tap: { secs: 2.2, fn(P, t, T) { const b = abs(sin(t * PI * 5)); hand(P, 'L', .3, .7, .4, .25, -1.1, -1.5); hand(P, 'R', -.36, .72 + b * .05, .34, 1.3 - b * .4, 1.15, 0); P.headX = .12; P.headZ = .12; P.lookY = -.6; P.lookX = .2; P.Ap = -.32 * abs(sin(t * PI * 7)); P.brow = .1; P.smile = .4; } },
  look: { secs: 2.8, fn(P, t) { const s = keys(t, [[0, 0], [.2, 1], [.42, 1], [.62, -1], [.85, -1], [1, 0]]); P.headY = s * .85; P.lookX = s; P.twist = s * .22; hand(P, 'L', .3, 1.5, .4, -.2, -1.2, -1.45); P.leanX = .1; P.brow = .5; P.headX = -.06; P.smile = .3; P.lid = 1.08; } },
  hat: { secs: 1.9, fn(P, t) { const w = sin(t * PI * 6) * bump(t, .15, .85); hand(P, 'L', .47, 1.6, .1, -1.0, -.5, .5); hand(P, 'R', -.47, 1.6, .1, -.9, .5, -.7); P.hatTip = w * .16; P.hatY = .05 * bump(t, .1, .9); P.headZ = w * .07; P.lookY = 1; P.brow = .6; P.smile = 1; } },
  toss: { secs: 1.5, fn(P, t) { const a = clamp((t - .25) / .5); hand(P, 'R', -.46, .74 - .1 * bump(t, .05, .3) + .12 * bump(t, .2, .4), .34, .35, 0, 0); P.toss = 4 * a * (1 - a) * .75; P.tossR = -TAU * smooth(a) * 2; P.headX = -.34 * bump(t, .15, .85); P.lookY = bump(t, .15, .85); P.headY = -.25; P.brow = .5 * bump(t, .1, .9); P.open = .3 * bump(t, .25, .75); P.happy = t > .8 ? 1 : 0; } },
  sway: { secs: 2.4, fn(P, t) { const s = sin(t * TAU * 2) * bump(t, 0, 1); P.leanZ = s * .09; P.slide = s * .04; P.Ap = -.4 * Math.max(0, s); P.Bp = -.4 * Math.max(0, -s); P.headZ = -s * .14; P.LX += .05 * s; P.shut = 0; P.happy = 1; P.smile = 1; P.LZ += .1 * sin(t * TAU * 2 + 1); P.RZ += .1 * sin(t * TAU * 2 + 1); } },
  yawn: { secs: 2.6, fn(P, t) { const y = smooth(bump(t, .05, .9) * 1.4); P.headX = -.3 * y; P.open = y * 1.1; P.wide = lerp(1, .8, y); P.shut = y > .3 ? 1 : 0; P.brow = y; P.smile = 0; hand(P, 'L', .19, 1.28 - .12 * (1 - y), .5, -.25, -1.35, -.6); hand(P, 'R', lerp(-.5, -.52, y), lerp(.64, 1.5, y), .02, lerp(.85, -.35, y), .2, .3); P.squash = 1 + .06 * y; P.leanX = -.08 * y; } },
};

export class Hero {
  constructor(id = 'wren', hatId = 'nightcap') {
    if (!HEROES[id]) id = 'wren'; if (!HATS[hatId]) hatId = 'nightcap';
    const h = this.h = buildHero(id); this.id = id; this.root = new THREE.Group(); this.root.name = id;
    // root > squash (feet) > tumble (middle) > core: legs, boots, body (hips) > trunk: chest, skirt, arms, head > hat
    this.sq = new THREE.Group(); this.spin = new THREE.Group(); this.core = new THREE.Group(); this.body = new THREE.Group(); this.trunk = new THREE.Group();
    this.root.add(this.sq); this.sq.add(this.spin); this.spin.add(this.core); this.core.add(this.body); this.body.add(this.trunk); this.spin.position.y = .85; this.core.position.y = -.85; this.spin.rotation.order = 'YXZ'; this.body.position.y = .5; this.body.rotation.order = 'YXZ'; this.trunk.position.y = -.5;
    this.neck = new THREE.Group(); this.neck.position.set(0, 1.07, 0); this.neck.rotation.order = 'YXZ'; h.head.position.y = id === 'clank' ? .4 : .345; this.neck.add(h.head);
    this.trunk.add(h.top, h.skirt, h.knot, h.bag, this.neck, ...h.arms.map(a => a.m), ...h.hands.map(a => a.g)); this.core.add(...h.legs.map(l => l.m), ...h.boots); if (h.pads) this.trunk.add(...h.pads);
    for (const x of h.hands) x.g.rotation.order = 'YXZ'; for (const s of h.soft) this.root.add(...s.meshes);
    this.hatSeat = new THREE.Group(); this.hatSeat.position.y = .225; this.hatSeat.scale.setScalar(id === 'moss' ? 1.08 : 1.04); h.head.traverse(o => { if (o.isMesh) o.receiveShadow = false; }); h.face.traverse(o => { o.castShadow = false; }); h.head.add(this.hatSeat); this.wear(hatId); // big hats would otherwise keep every face in the dark
    this.grip = new THREE.Group(); h.hands[1].g.add(this.grip); this.hold('spoon');
    this.P = { ...REST }; this.S = { ...REST }; this.w = {}; this.time = Math.random() * 9; this.still = 0; this.fid = null; this.nextFid = 2.5; this.blink = 2; this.yawAt = 0; this.pitch = 0; this.act = null; this.lookAt = V(); this.gaze = V();
    this.wind = V(); this.vel = V(); this.was = V(); this.acc = V(); this.lastQ = new THREE.Quaternion(); this.env = { wind: V(), turn: new THREE.Quaternion(), balls: [[0, .9, .3], [0, .74, .345], [0, .56, .39], [0, .4, .44], [0, .26, .48]].map(([x, y, r]) => ({ at: V(x, y, 0), c: V(), r: r + (id === 'clank' ? .035 : .015) })), flutter: 0, time: 0 }; this.env.balls.push({ head: true, at: V(0, 0, 0), c: V(), r: .4 });
    this.tiltX = this.tiltZ = this.tiltVX = this.tiltVZ = this.bob = this.bobV = this.flare = this.flareV = this.bagA = this.bagV = 0; this.lagX = 0; this.lagZ = 0; this.skid = 0; this.crouch = 0; this.slammed = 0; this.landed = 0; this.party = 0; this.turnRate = 0; this.tum = 0; this.hatState = { tilt: { x: 0, z: 0 }, bounce: 0, wind: V(), speed: 0, time: 0, glide: 0 }; this.fresh = true;
    this.shoulder = [V(.225, .945, .01), V(-.225, .945, .01)]; this.armPts = [0, 1].map(() => [V(), V(), V(), V()]); this.legPts = [0, 1].map(() => [V(), V(), V()]); this.across = V(0, 0, 1); this.legAcross = V(1, 0, 0);
    this.pose({ vel: ZERO, grounded: true }, 1 / 60);
  }
  // Changes hat or utensil on the spot.
  wear(id) { if (this.hat) { this.hat.root.traverse(o => o.geometry?.dispose()); this.hat.root.removeFromParent(); for (const l of this.hat.loose) for (const m of l.meshes) { m.geometry.dispose(); m.removeFromParent(); } } this.hat = makeHat(id); this.hatId = id; this.hatSeat.add(this.hat.root); for (const l of this.hat.loose) this.root.add(...l.meshes); }
  hold(name) { if (this.held === name) return; this.held = name; this.tool?.removeFromParent(); this.tool = (this.rack ||= {})[name] ||= makeUtensil(name); /* each is made once: swaps happen on every blow */ this.grip.add(this.tool); this.tip = this.tool.tip; this.pop = 1; }
  // Dance for a while (a ladle was won).
  cheer(secs = 2.4) { this.party = secs; this.partyT = 0; }

  // ---- reading the player -----------------------------------------------------
  // Fades a layer toward on or off. up and down are rates per second.
  fade(name, on, up, down, dt) { const w = this.w[name] || 0, t = on ? 1 : 0; let n = w + (t - w) * ease(t > w ? up : down, dt); if (abs(n - t) < .004) n = t; return this.w[name] = n; }
  // Mixes one layer's pose over what is there already.
  layer(w, fn, ...args) { if (!(w > 0)) return; const { P, S } = this; for (const k of KEYS) S[k] = P[k]; fn.call(this, S, ...args); for (const k of KEYS) P[k] += (S[k] - P[k]) * w; }
  sense(p, dt) {
    q1.copy(this.root.quaternion).invert(); this.vel.copy(p.vel || ZERO).applyQuaternion(q1); if (this.fresh) { this.was.copy(this.vel); this.lastQ.copy(this.root.quaternion); this.fresh = false; }
    v1.copy(this.vel).sub(this.was); this.was.copy(this.vel); if (v1.length() > 25) v1.setLength(25); this.acc.lerp(v1.divideScalar(Math.max(dt, .004)).clampLength(0, 160), ease(18, dt));
    this.env.turn.copy(q1).multiply(this.lastQ); this.lastQ.copy(this.root.quaternion); const t = this.env.turn; if (t.w < 0) t.set(-t.x, -t.y, -t.z, -t.w); const rate = clamp(-2 * t.y / Math.max(dt, .004), -9, 9); this.turnRate += (rate - this.turnRate) * ease(10, dt); q2.identity(); t.slerp(q2, .25);
  }

  pose(p, dt) {
    dt = Math.min(dt, .05); this.time += dt; this.sense(p, dt); const { P, h, vel } = this, T = this.time, tools = p.tools || {}, G = p.G, ground = p.grounded !== false, mode = p.mode || 'walk';
    const flat = Math.hypot(vel.x, vel.z), climb = vel.y, dir = v1.copy(vel).setY(0), k = clamp(flat / 8.4, 0, 1.25); this.flat = flat; this.climb = climb; this.k = k; this.p = p;
    for (const key of KEYS) P[key] = REST[key];
    this.events(p, tools, ground, mode, dt);
    const coiled = p.windup || 0, flying = mode === 'fly' && !(p.preT >= 0), hooked = mode === 'zip', riding = !!p.rolling, party = this.party > 0 || (mode === 'hold' && !!G?.over), floating = !!p.floating || mode === 'ride' || (p.lifted || 0) > .3, air = !ground && !flying && !hooked && !riding && mode !== 'ride', slam = (p.slam || 0) > 0 && !ground, busy = tools.charge > .15 || p.aiming || p.tidying || party || riding || this.titled;
    P.face = undefined; this.idle(P, T);
    this.habits(P, dt, ground && flat < .5 && !busy && !this.act && mode === 'walk' && !(p.squint > 0));
    const run = this.fade('run', ground && flat > .35, 16, 11, dt); this.layer(run, this.running, p.run || 0);
    this.layer(this.fade('skid', ground && Math.max(this.skid, p.skid || 0) > .4, 26, 9, dt), this.skidding, T);
    this.layer(this.fade('air', air || floating, 24, 16, dt), floating ? this.drift : this.jumping, T, p.air || 0);
    this.layer(this.fade('glide', p.gliding, 12, 12, dt), this.gliding, T);
    this.layer(this.fade('slam', slam, 30, 26, dt), this.slamming, p.slam || 0, T);
    this.layer(clamp(this.crouch) * (1 - .6 * run * (this.slammed > 0 ? 0 : 1)), this.landing, this.slammed > 0);
    this.layer(this.fade('dash', (p.dashT || 0) > 0, 45, 12, dt), this.dashing);
    this.layer(clamp((p.mantle || 0) * 2.5), this.scrambling, 1 - (p.mantle || 0)); this.layer(clamp(coiled * 1.5), this.coiling, T, coiled);
    this.layer(this.fade('ride', riding, 14, 10, dt), this.rolling, T, p.run || 0);
    this.layer(this.fade('tidy', p.tidying, 9, 8, dt), this.conducting, T);
    this.layer(this.fade('charge', tools.charge > .15 && !this.act, 14, 18, dt), this.charging, T, tools.charge || 0, !!tools.ready);
    this.layer(this.fade('aim', p.aiming && !this.act, 16, 12, dt), this.aiming, T);
    if (this.act) { const a = this.act, u = a.t / a.secs; this.layer(clamp((1 - u) * 5), ACTS[a.name], u, this); }
    this.layer(this.fade('hurt', p.squint > 0, 40, 9, dt), this.hurting, T);
    this.layer(this.fade('hook', hooked, 18, 12, dt), this.swinging, T);
    this.layer(this.fade('fly', flying, 14, 9, dt), this.flying, T, clamp(p.pathT ?? .5)); this.layer(p.tumble > 0 ? bump(1 - p.tumble, -.05, 1) : 0, this.tucked);
    this.layer(this.fade('up', (p.holdUp || 0) > 0, 12, 7, dt), this.presenting, T);
    this.layer(this.fade('party', party, 9, 7, dt), this.dancing, this.partyT, p); this.party -= dt; if (party) this.partyT += dt; else this.partyT = 0;
    if (this.titled) this.layer(1, this.titled, this.titleT || 0, T);
    this.whole(p, dt, { flying, slam, ground, party, floating }); this.settle(dt); this.apply(p, dt, tools);
  }
  // A last touch of softness on every channel, so that even a cut from one blow to the next has no jump in it.
  settle(dt) { const { P } = this, O = this.O ||= { ...P }, k = ease(42, dt); for (const n of KEYS) { if (!RAW.has(n)) P[n] = O[n] += (P[n] - O[n]) * k; } }
  // Spots moments: landing, a new swing, a sudden turn, being tipped upside down.
  events(p, tools, ground, mode, dt) {
    if (ground && this.airborne) { const hard = clamp(-this.lastClimb / 16, 0, 1); if (hard > .2) this.crouch = Math.max(this.crouch, hard); if (this.wasSlam) { this.crouch = 1.35; this.slammed = .5; } } if (!ground) this.lastClimb = this.climb; this.airborne = !ground; this.wasSlam = (p.slam || 0) > .3;
    this.slammed -= dt; this.crouch = Math.max(0, this.crouch - dt * (this.slammed > 0 ? 2.4 : 5.5));
    const swing = p.swing || 0; if (swing > (this.swingWas || 0) + .3) this.start((p.flipSwing || 0) > .8 ? 'spatula' : tools.fork ? 'fork' : tools.current === 'whisk' && tools.toolCd > .8 ? 'whisk' : (tools.chainT || 0) > (this.chainWas || 0) + .02 ? 'swing' + ((p.combo ?? tools.chain ?? 0) % 3) : this.wasReady ? 'mega' : 'zap'); this.swingWas = swing; this.chainWas = tools.chainT || 0; this.wasReady = !!tools.ready;
    if ((p.spin || 0) > (this.spinWas || 0) + .2 && !(p.slam > 0) && !(p.lifted > .3) && mode === 'walk') { this.twirl = 0; this.twirlSecs = Math.max(.3, p.spin / 2.6); } this.spinWas = p.spin || 0;
    if (this.act && (this.act.t += dt) > this.act.secs) this.act = null;
    const f = this.flat, ahead = this.vel.z / (f || 1); if (p.skid === undefined && ground && mode === 'walk' && f > 3 && ahead < .45 && !p.aiming && !(p.dashT > 0)) this.skid = 1; else this.skid = Math.max(0, this.skid - dt * 5);
    // the spoon is always at hand; other utensils come out while they are being used
    const show = this.act?.tool || (p.holdUp > 0 && tools.current) || 'spoon'; this.linger = show !== 'spoon' ? .35 : (this.linger || 0) - dt; if (show !== this.held && (show !== 'spoon' || this.linger <= 0)) this.hold(show); this.grip.visible = !tools.fork;
  }
  // Plays a one-off action by name: zap mega swing0 swing1 swing2 spatula fork pin whisk wave.
  start(name, tool) { if (!ACTS[name]) return; this.act = { name, t: 0, secs: ACT_SECS[name] || .4, tool: tool || (name === 'spatula' || name === 'fork' || name === 'whisk' || name === 'pin' ? name : null) }; }

  // ---- the layers ---------------------------------------------------------------
  idle(P, T) {
    const b = sin(T * 2.1), s = sin(T * .8); P.squash = 1 + b * .011; P.LY += b * .012; P.RY += b * .012; P.leanZ = s * .018; P.headZ = -s * .035; P.headX = sin(T * 2.1 - .6) * .016; P.headY = sin(T * .37) * .13; P.lookX = clamp(sin(T * .37) * 1.6, -1, 1) * .4; P.Rp += sin(T * 2.1 - .8) * .04; P.Rr += s * .03;
  }
  habits(P, dt, calm) {
    if (!calm) { this.still = 0; if (this.fid) this.fid.end = true; this.nextFid = 2.2 + Math.random() * 1.5; } else this.still += dt;
    if (calm && !this.fid && this.still > this.nextFid && !this.titled) { const names = ['tap', 'look', 'hat', 'toss', 'sway'], n = this.still > 8 && !this.yawned ? 'yawn' : names[(this.fidN = ((this.fidN || 0) + 1 + (Math.random() * 3 | 0)) % names.length)]; if (n === 'yawn') this.yawned = true; this.fid = { n, t: 0, w: 0 }; } if (!calm) this.yawned = false;
    const f = this.fid; if (!f) return; const F = FIDGETS[f.n]; f.t += dt / F.secs; f.w += ((f.end || f.t > .92 ? 0 : 1) - f.w) * ease(f.end ? 18 : 11, dt); this.layer(f.w, F.fn, clamp(f.t), this.time); if (f.t > 1.15 || (f.end && f.w < .02)) { this.fid = null; this.nextFid = this.still + 1.6 + Math.random() * 2.4; }
  }
  running(P, dist) {
    const k = this.k, ph = dist * 2.1, turn = this.p.lean !== undefined && this.p.lean !== 0 ? -this.p.lean : clamp(this.turnRate / 6, -1, 1), stride = .2 + .24 * k, s = sin(ph), c = cos(ph);
    const step = (side, x, a) => foot(P, side, x * (1 - .25 * k), Math.max(0, -sin(a)) * (.12 + .2 * k), cos(a) * stride - .03, -cos(a) * .55 * k + Math.max(0, -sin(a)) * .75 * k); step('A', .14, ph); step('B', -.14, ph + PI); P.toe = .05;
    P.lift = abs(sin(ph + .5)) * (.05 + .075 * k); P.leanX = .05 + .2 * k; P.leanZ = -turn * .3 * k; P.twist = c * .24 * k; P.slide = -s * .02 * k; P.squash = 1 + (abs(sin(ph + .5)) - .5) * .07 * k;
    hand(P, 'L', .43, .72 + .1 * k - c * .1 * k, .1 - c * .34 * k, .95 - c * .55 * k, -.25, .15); hand(P, 'R', -.45, .74 + .1 * k + c * .1 * k, .12 + c * .3 * k, .45 + c * .35 * k, .2, .1); P.fist = 1;
    P.headX = -.13 * k - sin(ph * 2) * .03; P.headY = turn * .3; P.headZ = turn * .13 * k - s * .03; P.lookX = turn; P.smile = 1; P.open = .22 * k * (.6 + .4 * sin(ph)); P.brow = .15; P.hatY = Math.max(0, sin(ph * 2)) * .012;
  }
  skidding(P, T) { const w = sin(T * 30) * .04; P.leanX = -.42; P.leanZ = clamp(-this.vel.x * .05, -.3, .3); P.squash = .92; P.lift = -.02; foot(P, 'A', .19, .02, .32, -.45); foot(P, 'B', -.2, .0, .1, -.3); hand(P, 'L', .64, 1.08 + w, .12, .1, .6, -.6); hand(P, 'R', -.64, 1.12 - w, .1, -.2, -.6, .6); P.headX = .22; P.open = .55; P.wide = 1.2; P.brow = 1; P.lid = 1.14; P.smile = 0; P.lookY = -.3; P.twist = 0; }
  jumping(P, T, air) {
    const up = ramp(this.climb, -3, 6), big = ramp(this.climb, 8, 14) * ramp(air, .02, .2) + ramp(-this.climb, 9, 16), fl = sin(T * 17), f2 = cos(T * 17), side = sin((this.p.run || 0) * 2.1) > 0 ? 1 : -1, a = side > 0 ? 'A' : 'B', b = side > 0 ? 'B' : 'A', sx = side > 0 ? 1 : -1;
    P.lift = 0; P.leanX = lerp(-.1, .13, up); P.twist = side * .12 * up; P.leanZ = clamp(-this.turnRate * .04, -.2, .2);
    foot(P, a, sx * .16, lerp(.1 + f2 * .05, .3, up), lerp(.17 + fl * .07, .23, up), lerp(-.25, .25, up)); foot(P, b, -sx * .15, lerp(.02 - f2 * .05, .02, up), lerp(-.06 - fl * .07, -.25, up), lerp(.35, 1.05, up)); P.toe = .1;
    hand(P, 'L', lerp(.68, .56, up), lerp(1.24 + fl * .07, .86, up), lerp(.02, -.2, up), lerp(-.3, 1.2, up), lerp(.8, .2, up), lerp(-.5, .2, up)); hand(P, 'R', lerp(-.66, -.42, up), lerp(1.26 - fl * .07, 1.42, up), lerp(.04, .22, up), lerp(-.25, -.05, up), lerp(-.7, 0, up), lerp(.5, .15, up)); P.fist = up;
    P.headX = lerp(.2, -.24, up); P.headY = 0; P.lookY = lerp(-1, .8, up); P.lookX = 0; P.brow = .55; P.lid = 1.08; P.smile = lerp(.3, 1, up); P.open = .28 + .62 * clamp(big); P.wide = 1 + .1 * clamp(big); P.hatY = lerp(.1, -.01, up) * ramp(air, .1, .4); P.flare = lerp(.3, -.1, up); P.squash = 1;
  }
  drift(P, T) { const s = sin(T * 1.7), c = cos(T * 1.3); P.leanX = .3 + s * .08; P.leanZ = c * .12; P.lift = s * .04; foot(P, 'A', .19, .14 + s * .08, -.05 + c * .12, .5); foot(P, 'B', -.19, .08 - s * .08, -.12 - c * .12, .6); hand(P, 'L', .66, 1.02 + s * .13, .12 + c * .12, 0, .5, -.5); hand(P, 'R', -.66, 1.04 - s * .13, .14 - c * .12, .1, -.4, .4); P.headX = -.24; P.open = .35; P.brow = .7; P.smile = 1; P.hatY = .1 + s * .03; }
  gliding(P, T) {
    const s = sin(T * 3.4), k = this.k; P.leanX = lerp(.0, .34, k) + sin(T * 3.4 + .5) * .05; P.leanZ = clamp(-this.turnRate * .09, -.4, .4) + sin(T * 2.3) * .05; P.lift = -.04; P.twist = 0; P.squash = 1.03;
    foot(P, 'A', .14, .06 + s * .05, -.1 - k * .16 + s * .09, .55 + k * .3); foot(P, 'B', -.14, .02 - s * .05, -.14 - k * .16 - s * .09, .65 + k * .3); P.toe = .06; hand(P, 'L', .53, 1.76, .05, -1.1, -.35, .35); hand(P, 'R', -.53, 1.76, .05, -.95, .35, -.75); P.fist = 1; P.hat = 1; P.hatY = 0;
    P.headX = -.08; P.headY = 0; P.lookY = -.5; P.smile = 1; P.open = .3; P.brow = .7; P.flare = .35; P.happy = 0;
  }
  slamming(P, s, T) {
    const drop = ramp(s, .28, .36); P.leanX = lerp(.35, -.05, drop); P.squash = lerp(.86, 1.12, drop); P.lift = 0; P.twist = 0; P.leanZ = 0; foot(P, 'A', .15, lerp(.42, .2, drop), lerp(.24, .3, drop), lerp(.2, -.7, drop)); foot(P, 'B', -.15, lerp(.42, .2, drop), lerp(.24, .3, drop), lerp(.2, -.7, drop));
    hand(P, 'L', lerp(.3, .3, drop), lerp(.62, 1.62, drop), lerp(.38, .02, drop), lerp(.4, -.9, drop), -.3, 0); hand(P, 'R', lerp(-.3, -.26, drop), lerp(.66, 1.66, drop), lerp(.36, -.02, drop), lerp(.6, -.8, drop), .3, 0); P.fist = 1; P.headX = lerp(.4, .15, drop); P.headY = 0; P.lookY = -.8; P.open = .5 * drop; P.wide = 1.15; P.browT = 1; P.brow = -.4; P.smile = .2; P.hatY = .14 * drop; P.flare = .9 * drop;
  }
  landing(P, big) { P.squash = big ? .66 : .78; P.lift = 0; P.leanX = big ? .3 : .18; foot(P, 'A', big ? .27 : .2, 0, .08, 0); foot(P, 'B', big ? -.27 : -.2, 0, big ? -.08 : 0, 0); P.toe = .4; hand(P, 'L', .62, big ? .85 : .6, big ? -.12 : .06, .9, .3, -.4); hand(P, 'R', big ? -.3 : -.62, big ? .42 : .6, big ? .5 : .1, big ? 1.9 : .9, -.1, .3); P.fist = big ? 1 : 0; P.headX = big ? -.12 : .1; P.shut = big ? 0 : 1; P.browT = big ? 1 : 0; P.open = 0; P.flare = .8; P.smile = .4; }
  scrambling(P, t) { const up = smooth(t); P.leanX = lerp(.1, .7, up); hand(P, 'L', .3, lerp(1.5, .62, up), .42, lerp(-.2, 1.2, up), -.2, 0); hand(P, 'R', -.3, lerp(1.45, .6, up), .42, lerp(-.2, 1.4, up), .2, 0); P.fist = 0; foot(P, 'A', .17, lerp(.1, .42, bump(t, 0, 1)), .2, -.3); foot(P, 'B', -.17, lerp(0, .15, up), -.2, .9); P.headX = -.3; P.browT = .6; P.shut = 0; P.open = .3; P.wide = .8; }
  coiling(P, T, c) { const w = sin(T * 50) * .012 * c; P.squash = lerp(1, .66, c); P.leanX = .3 * c; P.leanZ = w * 2; foot(P, 'A', .19, 0, .06); foot(P, 'B', -.19, 0, -.04); hand(P, 'L', .4, .5, -.3 * c + w, 1.8, .2, 0); hand(P, 'R', -.4, .5, -.3 * c - w, 1.8, -.2, 0); P.fist = 1; P.headX = -.35 * c; P.lookY = 1; P.brow = .4; P.browT = .5; P.open = .1; P.smile = 1; P.lid = 1.1; }
  tucked(P) { P.leanX = .55; foot(P, 'A', .15, .4, .24, .2); foot(P, 'B', -.15, .4, .24, .2); hand(P, 'L', .33, .62, .4, .4); hand(P, 'R', -.33, .64, .4, .5); P.fist = 1; P.open = .6; P.headX = .35; P.lift = 0; P.hatY = 0; }
  presenting(P, T) { const s = sin(T * 5) * .02; P.squash = 1.02 + s * .5; P.leanX = -.06; P.leanZ = .1; hand(P, 'R', -.5, 1.62 + s, .16, .05, 0, .2); hand(P, 'L', .46, .74, .04, 1.5, -1.2, .2); foot(P, 'A', .22, 0, .05); foot(P, 'B', -.17, 0, 0); P.headX = -.3; P.lookY = 1; P.open = .7; P.smile = 1; P.brow = 1; P.wide = 1.1; this.P.face = true; }
  dashing(P) { P.leanX = .78; P.leanZ = 0; P.lift = .03; P.squash = .95; P.twist = -.15; foot(P, 'A', .12, .16, .34, .1); foot(P, 'B', -.12, .16, -.46, 1.2); hand(P, 'L', .42, .7, -.42, 1.9, .2, 0); hand(P, 'R', -.42, .74, -.44, 2.1, -.2, 0); P.fist = 1; P.headX = -.6; P.headY = 0; P.browT = .8; P.brow = -.2; P.lid = .75; P.smile = 1; P.open = 0; P.flare = -.2; P.lookY = 0; }
  rolling(P, T, dist) { const ph = dist * 5 + T * 5, turn = -(this.p.lean ?? clamp(-this.turnRate / 5, -1, 1)), w = sin(T * 6.3); P.squash = .9; P.leanX = .16; P.leanZ = -turn * .34 + w * .05; P.lift = 0; foot(P, 'A', .15, Math.max(0, sin(ph)) * .12, cos(ph) * .11, -cos(ph) * .2); foot(P, 'B', -.15, Math.max(0, -sin(ph)) * .12, -cos(ph) * .11, cos(ph) * .2); hand(P, 'L', .7, 1.02 + turn * .22 + w * .08, .08, .2, .6, -.6); hand(P, 'R', -.7, 1.02 - turn * .22 - w * .08, .08, .1, -.5, .5); P.twist = -.35; P.headY = .33; P.headX = -.06; P.brow = .5; P.lid = 1.1; P.open = .45; P.smile = 1; P.flare = .2; }
  conducting(P, T) {
    const t = T * 5.2, a = sin(t), b = sin(t * 2), c = cos(t); P.leanX = .05 + c * .03; P.leanZ = a * .08; P.slide = a * .03; P.lift = abs(sin(t)) * .02; P.twist = a * .14; hand(P, 'R', -.4 + a * .2, 1.12 + b * .15, .36, .35 - b * .35, .1 + a * .3, .1 - a * .5); hand(P, 'L', .4 + a * .2, 1.06 - b * .13, .36, .2 + b * .3, -.1 + a * .3, .2 - a * .4); P.headX = -.1 + b * .06; P.headZ = -a * .14; P.happy = sin(t * .25) > -.2 ? 1 : 0; P.brow = .5 + b * .3; P.smile = 1; P.open = .12; P.Ap = -.35 * Math.max(0, a); P.Bp = -.35 * Math.max(0, -a);
  }
  charging(P, T, c, ready) {
    const k = clamp((c - .15) / .6), w = sin(T * 62) * .012 * k * (ready ? 1.6 : 1); P.squash *= lerp(1, .91, k); P.leanX += .1 * k; P.twist = -.45 * k; P.headY += .4 * k; hand(P, 'R', -.5 + w, .76 + .06 * k, -.2 * k, lerp(.85, .1, k), -.5 * k, .5 * k); hand(P, 'L', .06, .92, .37 + w, .3, -.8, -.4); P.fist = 0; P.lift += w; P.browT = .8 * k; P.brow = -.25; P.lid = .86; P.smile = ready ? 1 : .3; P.open = ready ? .16 : 0;
    if (this.flat < .5) { foot(P, 'A', .19, 0, .13); foot(P, 'B', -.2, 0, -.16); }
  }
  aiming(P, T) { const s = sin(T * 2.4) * .01; P.twist = -.42; P.headY = .42; P.headX = clamp(this.pitch, -.5, .5) * -.6; hand(P, 'R', -.34, 1.06 + s, .5, 1.12, .4, 0); hand(P, 'L', .37, .72, .28, .8, -.6, 0); P.fist = 0; P.browT = .5; P.lid = .9; P.smile = .4; P.lookX = 0; if (this.flat < .5) { foot(P, 'A', .17, 0, .15); foot(P, 'B', -.17, 0, -.13); P.leanX = .04; } }
  hurting(P, T) { const s = sin(T * 24); P.leanX = -.45; P.leanZ = s * .05; P.twist = 0; P.squash = .96; foot(P, 'A', .2, .22 + s * .05, .3, -.6); foot(P, 'B', -.2, .18 - s * .05, .2, -.5); hand(P, 'L', .66, 1.2 + s * .06, .22, -.3, .5, -.5); hand(P, 'R', -.66, 1.22 - s * .06, .24, -.4, -.5, .6); P.headX = .22; P.wince = 1; P.open = .75; P.wide = 1.15; P.smile = -1; P.brow = .4; P.browT = -.9; P.hatY = .12; P.happy = 0; P.shut = 0; }
  swinging(P, T) { const s = sin(T * 5); P.lift = 0; P.twist = .18; P.leanX = clamp(-this.vel.z * .012, -.24, .2); P.leanZ = .06; hand(P, 'R', -.14, 1.72, .14, .05, 0, 0); hand(P, 'L', .6, .86 + s * .05, -.14, 1, .3, -.3); foot(P, 'A', .15, .1 + s * .03, -.12 + s * .06, .7); foot(P, 'B', -.15, .02, -.28 - s * .06, 1); P.fist = 0; P.headX = -.24; P.lookY = 1; P.open = .65; P.smile = 1; P.brow = .7; P.squash = 1.05; P.flare = .1; }
  // Whisked away: tucked somersaults first, then a superhero swoop holding on to the hat, then feet first to land.
  flying(P, T, t) {
    const tuck = Math.max(1 - ramp(t, .16, .26), bump(t, .74, .92)), end = ramp(t, .84, .96), s = sin(T * 14); P.lift = 0; P.twist = 0; P.leanZ = 0; P.squash = 1.02; P.leanX = lerp(0, .5, tuck) - .2 * end;
    foot(P, 'A', .12, lerp(-.04 + s * .03, .4, tuck), lerp(-.1 + s * .05, .22, tuck), lerp(1.15, .2, tuck) - end); foot(P, 'B', -.12, lerp(.02 - s * .03, .4, tuck), lerp(-.13 - s * .05, .22, tuck), lerp(1.15, .2, tuck) - end); P.toe = .05;
    hand(P, 'R', lerp(-.18, -.34, tuck), lerp(1.86, .62, tuck), lerp(.12, .4, tuck), lerp(-.05, .5, tuck), 0, 0); hand(P, 'L', lerp(.42, .34, tuck), lerp(1.66, .6, tuck), lerp(.14, .4, tuck), lerp(-1, .5, tuck), -.4, .3); P.fist = 1; if (end > 0) { P.LX = lerp(P.LX, .68, end); P.LY = lerp(P.LY, 1.15, end); P.RX = lerp(P.RX, -.68, end); P.RY = lerp(P.RY, 1.18, end); P.LZ = P.RZ = lerp(P.RZ, .05, end); }
    P.headX = lerp(-.95, .35, tuck); P.headY = 0; P.brow = .5; P.browT = .3 * (1 - tuck); P.open = .7; P.wide = 1.2; P.smile = 1; P.shut = tuck > .6 && t < .5 ? 1 : 0; P.happy = 0; P.lookY = .4; P.flare = -.25; P.hatY = 0;
  }
  // Ladle dance: hop side to side, twirl, then a pose held with the spoon aloft.
  dancing(P, t, p) {
    const beat = t * 2.3, b = beat % 1, hop = abs(sin(beat * PI)), side = Math.floor(beat) % 2 ? 1 : -1, loop = beat % 10, twirl = clamp((loop - 4) / 1.4), pose = ramp(loop, 5.4, 5.9) * (1 - ramp(loop, 9.3, 9.9)), hold = p.mode === 'hold';
    P.lift = hop * .2; P.squash = 1 + (hop - .4) * .16; P.slide = side * .06 * hop; P.leanZ = -side * .16 * hop; P.twist = side * .22; P.yaw = twirl > 0 && twirl < 1 ? smooth(twirl) * TAU * 2 : 0; P.headZ = side * .2; P.headX = -.1; foot(P, 'A', .17, side > 0 ? hop * .24 : 0, side > 0 ? .16 * hop : 0, side > 0 ? -.3 * hop : 0); foot(P, 'B', -.17, side < 0 ? hop * .24 : 0, side < 0 ? .16 * hop : 0, side < 0 ? -.3 * hop : 0);
    hand(P, 'L', .56, side > 0 ? 1.5 : .85, .16, side > 0 ? -.5 : .8, 0, -.3 * side); hand(P, 'R', -.56, side < 0 ? 1.52 : .9, .16, side < 0 ? -.3 : .5, 0, -.3 * side); P.happy = 1; P.smile = 1; P.open = .55 + .2 * hop; P.brow = .8; P.flare = .4 * hop; P.hatY = .07 * hop; P.shut = 0;
    if (pose > 0) { const w = sin(t * 7) * .03, put = (k, v) => { P[k] = lerp(P[k], v, pose); }; put('lift', 0); put('leanZ', .14); put('twist', -.2); put('RX', -.52); put('RY', 1.62 + w); put('RZ', .16); put('Rp', .05); put('Rr', .24); put('LX', .47); put('LY', .74); put('LZ', .04); put('Lp', 1.5); put('Ly', -1.2); put('AX', .22); put('AY', 0); put('AZ', .05); put('BX', -.16); put('BY', 0); put('BZ', 0); put('headZ', -.14); put('headX', -.12); put('headY', 0); put('squash', 1.03 + w * .3); }
    this.P.face = hold || this.party > 0;
  }

  // ---- whole-body turns: somersaults, swoops and spins --------------------------
  whole(p, dt, { flying, slam, ground, party, floating }) {
    const P = this.P, t = clamp(p.pathT ?? .5), secs = p.path?.time || 1.6; let tumble = 0, yaw = P.yaw;
    if (flying) { // point along the path, with somersaults at both ends (as many as there is time for)
      const lean = Math.atan2(Math.hypot(this.vel.x, this.vel.z), this.vel.y), n = p.path?.quiet ? 0 : Math.max(1, Math.round(secs * .75)), a1 = clamp(n * .3 / secs, .16, .34), a2 = clamp(.42 / secs, .16, .4), swoop = ramp(t, a1 * .7, a1 * 1.2) * (1 - ramp(t, .97 - a2, .97 - a2 * .4));
      this.swoop = (this.swoop || 0) + (clamp(lean, 0, 2.6) * swoop - (this.swoop || 0)) * ease(9, dt); tumble = this.swoop + TAU * n * smooth(t / a1) + TAU * smooth((t - .97 + a2) / a2); P.roll = sin(this.time * 2.2) * .22 * swoop;
    } else tumble = this.swoop = (this.swoop || 0) * Math.exp(-12 * dt);
    if (slam) tumble += TAU * smooth((p.slam - .16) / .17);
    if (this.twirl < 1) { // one whole turn: the whisk-hop, or the last blow of a combo
      this.twirl += dt / this.twirlSecs; const u = clamp(this.twirl); yaw += TAU * smooth(u); if (!ground && this.act?.name !== 'swing2') this.layer(bump(u, -.12, 1.05), S => { hand(S, 'L', .74, 1.0, 0, .2, 1.2, -.4); hand(S, 'R', -.74, 1.02, 0, 1.5, -1.4, 0); S.fist = 0; foot(S, 'A', .1, .18, .05, .4); foot(S, 'B', -.08, .04, 0, .7); S.flare = 1; S.open = .4; S.hatY = .05; S.headX = -.1; S.smile = 1; });
    }
    if (floating) { this.drifting = (this.drifting || 0) + dt * 1.1; yaw += sin(this.drifting) * .5 * (this.w.air || 0); }
    let face = 0; if ((party || p.holdUp > 0) && P.face !== undefined && p.G?.cam && p.up) { v1.copy(p.G.cam.f).negate().applyQuaternion(q1.copy(this.root.quaternion).invert()); face = Math.atan2(v1.x, v1.z); } this.yawAt += Math.atan2(sin(face - this.yawAt), cos(face - this.yawAt)) * ease(7, dt); if (abs(this.yawAt) < .002) this.yawAt = 0;
    P.tumble = tumble; P.yaw = yaw + this.yawAt;
  }

  // ---- putting it on the puppet ---------------------------------------------------
  apply(p, dt, tools) {
    const { P, h, env } = this, T = this.time, st = (p.stretch || 0) * .2, sy = P.squash * (1 + st), sx = 1 / Math.sqrt(Math.max(.4, sy));
    // springs: hat, hem, satchel and a general bounce all lag behind the body
    const ax = clamp(this.acc.x, -60, 60), ay = clamp(this.acc.y, -90, 90), az = clamp(this.acc.z, -60, 60), n = dt > .012 ? 2 : 1, d = dt / n;
    for (let i = 0; i < n; i++) {
      this.tiltVX += (-170 * this.tiltX - 9 * this.tiltVX - az * .55) * d; this.tiltX += this.tiltVX * d; this.tiltVZ += (-170 * this.tiltZ - 9 * this.tiltVZ + ax * .55) * d; this.tiltZ += this.tiltVZ * d;
      this.bobV += (-260 * this.bob - 10 * this.bobV - ay * .22 + (sy - (this.syWas ?? sy)) / dt * 6) * d; this.bob = clamp(this.bob + this.bobV * d, -.22, .22); this.bagV += (-70 * (this.bagA - clamp(Math.hypot(this.vel.x, this.vel.z) * .05 + -this.vel.y * .04, -.3, .9)) - 7 * this.bagV) * d; this.bagA += this.bagV * d;
      const fl = P.flare + clamp(-this.vel.y * .03, -.12, .4) + abs(this.turnRate) * .02; this.flareV += (-150 * (this.flare - fl) - 13 * this.flareV) * d; this.flare += this.flareV * d;
    }
    this.syWas = sy; this.tiltX = clamp(this.tiltX, -.32, .32); this.tiltZ = clamp(this.tiltZ, -.32, .32);
    this.sq.scale.set(sx, sy, sx); this.spin.rotation.set(P.tumble, P.yaw, P.roll); this.spin.position.set(P.slide, .85 + P.lift, 0); this.body.rotation.set(P.leanX, 0, P.leanZ); this.trunk.rotation.y = 0;
    h.top.rotation.y = h.knot.rotation.y = P.twist * .6; h.bag.rotation.set(this.bagA * .35, P.twist * .4, this.bagA * .75);
    const lag = ease(9, dt); this.lagX += (clamp(-this.vel.z * .035, -.34, .34) - this.lagX) * lag; this.lagZ += (clamp(this.vel.x * .035, -.3, .3) - this.lagZ) * lag; h.skirt.rotation.set(-this.lagX * .55 - P.leanX * .28, P.twist * .25 + sin((p.run || 0) * 2.1) * .1 * (this.w.run || 0), this.lagZ - P.leanZ * .4); const fl = 1 + this.flare * .13; h.skirt.scale.set(fl, 1 - this.flare * .12, fl);
    this.neck.rotation.set(P.headX, P.headY, P.headZ);
    this.limbs(P, sy); this.expression(P, p, dt, tools); this.wardrobe(P, p, dt, tools);
    // swing the loose things, in root space
    for (const o of [this.sq, this.spin, this.core, this.body, this.trunk, this.neck, h.head, this.hatSeat, this.hatTilt || this.hatSeat]) o.updateMatrix(); const B = this.bodyM ||= new THREE.Matrix4(), H = this.headM ||= new THREE.Matrix4(), HM = this.hatM ||= new THREE.Matrix4();
    B.multiplyMatrices(this.sq.matrix, this.spin.matrix).multiply(this.core.matrix).multiply(this.body.matrix).multiply(this.trunk.matrix); H.copy(B).multiply(this.neck.matrix).multiply(h.head.matrix); HM.copy(H).multiply(this.hatSeat.matrix); this.hat.root.updateMatrix(); HM.multiply(this.hat.root.matrix);
    env.wind.copy(this.vel).negate().clampLength(0, 15).multiplyScalar(.8); env.flutter = clamp(this.vel.length() / 9, .04, 1.3) * 2.4; env.time = T; for (const b of env.balls) b.c.copy(b.at).applyMatrix4(b.head ? H : B);
    for (const s of h.soft) { const M = s.bone === 'head' ? H : B; s.soft.step(dt, M, env); s.draw(M); }
    const hb = env.balls; env.balls = null; this.hat.step(dt, HM, env, this.hatSeat.scale.x * this.hat.root.scale.x); env.balls = hb;
  }
  limbs(P, sy) {
    const h = this.h, tw = P.twist * .6;
    for (let i = 0; i < 2; i++) {
      const L = i ? 'R' : 'L', s = i ? -1 : 1, g = h.hands[i], fist = i ? true : P.fist > .5; g.g.position.set(P[L + 'X'], P[L + 'Y'], P[L + 'Z']); g.g.rotation.set(P[L + 'p'], P[L + 'y'], P[L + 'r']); g.fist.visible = fist; g.open.visible = !fist;
      const pts = this.armPts[i], sh = pts[0].copy(this.shoulder[i]).applyAxisAngle(UP, tw), wr = pts[3].set(0, 0, -.1).applyQuaternion(g.g.quaternion).add(g.g.position), back = v2.set(0, 0, -1).applyQuaternion(g.g.quaternion), len = sh.distanceTo(wr), slack = clamp(.62 - len, 0, .3);
      pts[1].copy(sh).lerp(wr, .36); pts[1].x += s * (.03 + slack * .34); pts[1].y -= slack * .16; pts[1].z -= slack * .2; pts[2].copy(wr).addScaledVector(back, .08).lerp(v3.copy(sh).lerp(wr, .72), .45); pts[2].x += s * slack * .22; sh.lerp(pts[1], -.12); h.arms[i].n.bend(pts, this.across, 1);
      if (h.pads) { const pad = h.pads[i]; pad.position.copy(this.shoulder[i]).applyAxisAngle(UP, tw); pad.position.x += s * .035; pad.quaternion.setFromUnitVectors(UP, v1.copy(pts[1]).sub(pts[0]).negate().normalize().lerp(v3.set(s * .5, .85, 0), .55).normalize()); }
      const F = i ? 'B' : 'A', b = h.boots[i]; b.position.set(P[F + 'X'], P[F + 'Y'], P[F + 'Z']); b.rotation.set(P[F + 'p'], s * P.toe, 0); const lp = this.legPts[i]; lp[2].set(0, .2, -.03).applyEuler(b.rotation).add(b.position); lp[0].set(s * .13, .5, 0).applyEuler(this.body.rotation).add(v1.set(0, 0, 0)); lp[0].y = .5 + (lp[0].y - .5) * .5; lp[1].copy(lp[0]).lerp(lp[2], .5); lp[1].z += clamp(.34 - lp[0].distanceTo(lp[2]), 0, .3) * .7 + .02; h.legs[i].n.bend(lp, this.legAcross, 1);
    }
  }
  expression(P, p, dt, tools) {
    const h = this.h, T = this.time; this.blink -= dt; if (this.blink < -.13) this.blink = 1.6 + Math.random() * 3.4; const bl = this.blink < 0 ? 1 - bump(-this.blink, 0, .13) : 1;
    // look at whatever the spoon has its eye on
    const m = tools.mark; let gx = P.lookX, gy = P.lookY, hy = 0, hx = 0; if (m && !m.dead && m.heart && !this.act && (this.w.air || 0) < .5) { m.heart(v1).sub(this.root.position).applyQuaternion(q1.copy(this.root.quaternion).invert()); v1.y -= 1.4; const a = Math.atan2(v1.x, v1.z), l = v1.length(); if (abs(a) < 1.5 && l < 12) { hy = clamp(a, -.7, .7) * .7; hx = clamp(-v1.y / l, -.5, .5); gx = clamp(a * 1.4, -1, 1); gy = clamp(v1.y / l * 2, -1, 1); } } else if (this.focus) { v1.copy(this.focus).sub(this.root.position).applyQuaternion(q1.copy(this.root.quaternion).invert()); v1.y -= 1.4; const a = Math.atan2(v1.x, v1.z); hy = clamp(a, -.8, .8) * .8; hx = clamp(-v1.y / (v1.length() || 1), -.4, .4); gx = clamp(a * 1.3, -1, 1); gy = clamp(v1.y / (v1.length() || 1) * 2, -1, 1); }
    this.gaze.lerp(v1.set(gx, gy, 0), ease(16, dt)); this.lagHY = (this.lagHY || 0) + (hy - (this.lagHY || 0)) * ease(8, dt); this.lagHX = (this.lagHX || 0) + (hx - (this.lagHX || 0)) * ease(8, dt); this.neck.rotation.y += this.lagHY; this.neck.rotation.x += this.lagHX;
    const wince = P.wince > .5, shut = !wince && P.shut > .5, happy = !wince && !shut && P.happy > .5, metal = h.metal, R = metal ? HELM : HEAD, ex = metal ? .155 : .152, ey = metal ? .017 : .008;
    for (const e of h.eyes) { const f = metal ? { p: v2.set(sin(e.s * .37 + this.gaze.x * .12) * .424, ey + this.gaze.y * .025, cos(e.s * .37 + this.gaze.x * .12) * .424), a: e.s * .37 + this.gaze.x * .12 } : null; if (metal) { e.g.position.copy(f.p); e.g.rotation.set(0, f.a, 0); } else { if (!e.set) { const o = onFace(e.s * ex, ey, .004); e.g.position.copy(o.p); e.g.quaternion.copy(o.q); e.set = true; } e.pupil.position.set(this.gaze.x * .019, this.gaze.y * .02, 0); }
      const on = !wince && !shut && !happy; e.open.visible = on; e.happy.visible = happy; e.x.visible = wince; if (on && bl < .3) { e.open.visible = false; e.shut.visible = true; } else e.shut.visible = shut; e.open.scale.set(1 + (1 - bl) * .08, Math.max(.2, bl * P.lid), 1); }
    for (const b of h.brows) { const s = b.userData.s, y = metal ? .2 + P.brow * .02 : .153 + P.brow * .034 + (1 - bl) * -.01; if (metal) { const a = s * .37; b.position.set(sin(a) * .43, y, cos(a) * .425); b.rotation.set(-.25, a, P.browT * s * .3 + s * -.04, 'YXZ'); } else { const f = onFace(s * .158, y, .016); b.position.copy(f.p); b.quaternion.copy(f.q).multiply(q2.setFromAxisAngle(v1.set(0, 0, 1), (P.browT * .42 - .1 - P.brow * .06) * s)); } }
    const mo = h.mouth, open = clamp(P.open, 0, 1.2); if (metal) { if (!mo.set) { mo.g.position.set(0, -.215, .411); mo.set = true; } mo.open.children.forEach((c, i) => { const w = open > .08 ? open * (.7 + .3 * abs(sin(T * 13 + i * 1.7))) : .0; c.scale.set(1, .16 + .84 * clamp(w), 1); c.position.y = (abs(i - 3) - 1.3) * .009 * P.smile * (1 - open * .5); }); }
    else { if (!mo.set) { const f = onFace(0, -.165, .006); mo.g.position.copy(f.p); mo.g.quaternion.copy(f.q); mo.set = true; } const o = open > .1; mo.line.visible = !o; mo.open.visible = o; mo.line.scale.set(.85 + .3 * P.smile, abs(P.smile) < .15 ? .15 : P.smile, 1); mo.open.scale.set((.62 + .5 * open) * P.wide * (.85 + .2 * P.smile), .25 + .85 * open, 1); mo.open.position.y = .014 + .012 * open; }
  }
  wardrobe(P, p, dt, tools) {
    const s = this.hatState, r = this.hat.root, g = this.hatK = (this.hatK || 0) + (P.hat - (this.hatK || 0)) * ease(13, dt); this.hatG = (this.hatG || 0); this.hatGV = (this.hatGV || 0) + (-240 * (this.hatG - P.hat) - 15 * (this.hatGV || 0)) * Math.min(dt, .033); this.hatG += this.hatGV * Math.min(dt, .033); const sw = clamp(this.hatG, -.1, 1.3);
    r.scale.setScalar(1 + sw * .5); r.position.set(0, this.hat.up + P.hatY + Math.max(0, this.bob) * .5 + sw * .2, 0); r.rotation.set(this.tiltX * .55 + g * sin(this.time * 3.4) * .05, 0, this.tiltZ * .55 + P.hatTip + g * sin(this.time * 2.3) * .06);
    s.tilt.x = this.tiltX; s.tilt.z = this.tiltZ; s.bounce = this.bob; s.time = this.time; s.wind.copy(this.vel).negate(); s.speed = this.vel.length(); s.glide = g; this.hat.update(dt, s);
    this.pop = Math.max(0, (this.pop || 0) - dt * 4); this.grip.position.y = P.toss; this.grip.rotation.x = P.tossR; this.grip.scale.setScalar(1 + sin(this.pop * PI) * .35);
    const c = tools.charge > .15 ? clamp(tools.charge / .75) : 0, sp = this.tool.spark; if (sp.rest || c) { sp.visible = true; sp.scale.setScalar(Math.max(.001, sp.rest * (1 + sin(this.time * 3) * .12) + c * 1.7 + (tools.ready ? .35 + sin(this.time * 34) * .25 : 0) + (this.act ? .8 * (1 - this.act.t / this.act.secs) : 0))); } else sp.visible = false;
  }
  dispose() { for (const part of [this.root, ...Object.values(this.rack || {})]) part.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
}
const RAW = new Set(['tumble', 'yaw', 'roll', 'toss', 'tossR', 'happy', 'shut', 'wince', 'fist']), HELM = { x: .42, y: .4, z: .42 };

// ---- one-off actions. t runs 0..1 ------------------------------------------
const ACT_SECS = { zap: .32, mega: .55, swing0: .34, swing1: .34, swing2: .5, spatula: .45, fork: .45, pin: .45, whisk: .7, wave: 1.6 };
const plant = (P, k) => { if (k > .5) return; foot(P, 'A', .17, 0, .2); foot(P, 'B', -.18, 0, -.16); };
const ACTS = {
  zap(P, t, H) { const go = keys(t, [[0, .55], [.18, 1.12], [.45, 1], [1, .5]]); P.twist = lerp(-.3, .5, go); hand(P, 'R', -.24, lerp(1.0, 1.05, go), lerp(.1, .6, go), lerp(-.2, 1.45, go), .1, 0); hand(P, 'L', .5, .78, -.14, 1.2, 0, 0); P.leanX += .1 * go; P.headY = -.12; P.browT = .5; P.open = .3; P.smile = .8; P.lid = .95; plant(P, H.k); },
  mega(P, t, H) { const go = keys(t, [[0, 0], [.12, 1.15], [.4, 1], [1, .8]]), kick = bump(t, .1, .7); P.twist = lerp(-.6, .6, go); hand(P, 'R', -.2, lerp(.9, 1.1, go), lerp(-.2, .64, go) - kick * .12, lerp(-.6, 1.5, go), .1, 0); hand(P, 'L', .62, 1.15, -.1, -.3, .5, -.6); P.leanX = .24 * go - .42 * kick; P.squash = 1 - .05 * kick; P.headY = 0; P.browT = .9; P.open = .95; P.wide = 1.2; P.smile = 1; foot(P, 'A', .2, 0, .26 - kick * .08); foot(P, 'B', -.22, 0, -.24 - kick * .08); },
  // a flat slash, its backhand, and a big round one with a full spin
  swing0(P, t, H) { const g = keys(t, [[0, 0], [.14, 0], [.42, 1], [1, 1.12]]), a = lerp(-1.5, 1.25, g); P.twist = lerp(-.6, .65, g); hand(P, 'R', sin(a) * .6 - .06, lerp(1.12, .84, g), cos(a) * .56 + .04, 1.35, a, -.4); hand(P, 'L', .5, .82, -.18 * g, 1, .2, -.2); P.leanX = .16; P.leanZ = lerp(.1, -.12, g); P.headY = -P.twist * .5; P.browT = .8; P.open = .35; P.smile = .7; P.flare = .5; plant(P, H.k); },
  swing1(P, t, H) { const g = keys(t, [[0, 0], [.12, 0], [.42, 1], [1, 1.1]]), a = lerp(1.2, -1.45, g); P.twist = lerp(.6, -.65, g); hand(P, 'R', sin(a) * .6 - .06, lerp(.66, 1.3, g), cos(a) * .56 + .04, lerp(1.6, 1.0, g), a, .5); hand(P, 'L', lerp(.34, .62, g), lerp(.8, 1.05, g), lerp(.25, -.05, g), .6, .4, -.4); P.leanX = lerp(.24, .02, g); P.leanZ = lerp(-.1, .14, g); P.headY = -P.twist * .5; P.browT = .8; P.open = .5; P.smile = .9; P.flare = .5; P.lift = .05 * bump(t, .1, .7); if (H.k < .5) { foot(P, 'A', .18, 0, -.14); foot(P, 'B', -.18, 0, .2); } },
  swing2(P, t) { const g = keys(t, [[0, 0], [.12, 0], [.75, 1], [1, 1]]); P.twist = .2; hand(P, 'R', -.76, lerp(.92, 1.08, g), .12, 1.5, -1.3, 0); hand(P, 'L', .74, 1.0, -.06, .2, 1.2, -.5); P.lift = .16 * bump(t, .05, .8); P.leanX = .06; P.squash = 1 + .06 * bump(t, 0, .8); foot(P, 'A', .1, .14 * bump(t, 0, .9), .05, .3); foot(P, 'B', -.1, .02, 0, .5 * bump(t, 0, .8)); P.flare = 1.5 * bump(t, 0, 1); P.open = .85; P.smile = 1; P.wide = 1.15; P.happy = t > .5 ? 1 : 0; P.brow = .5; P.hatY = .05 * bump(t, 0, 1); },
  // an underarm flip, a throw, a thump and a stir
  spatula(P, t, H) { const g = keys(t, [[0, 0], [.2, 0], [.5, 1], [1, .95]]); P.twist = lerp(-.4, .35, g); hand(P, 'R', lerp(-.44, -.3, g), lerp(.42, 1.5, g), lerp(.05, .4, g), lerp(2.3, -.5, g), .1, 0); hand(P, 'L', .58, lerp(.7, 1.05, g), .05, .5, .3, -.3); P.leanX = lerp(.35, -.16, g); P.squash = lerp(.88, 1.06, g); P.headX = lerp(.1, -.25, g); P.open = .6 * g; P.browT = .4; P.smile = 1; plant(P, H.k); },
  fork(P, t, H) { const g = keys(t, [[0, 0], [.22, 0], [.45, 1], [1, .9]]); P.twist = lerp(-.55, .55, g); hand(P, 'R', lerp(-.4, -.18, g), lerp(1.45, 1.2, g), lerp(-.25, .62, g), lerp(-.6, 1.3, g), 0, 0); hand(P, 'L', lerp(.3, .56, g), lerp(1.15, .7, g), lerp(.5, -.15, g), .5, 0, 0); P.leanX = lerp(-.14, .26, g); P.headX = -.1; P.open = .4; P.browT = .7; P.lid = .9; plant(P, H.k); },
  pin(P, t, H) { const g = keys(t, [[0, 0], [.3, 0], [.55, 1], [1, 1]]); hand(P, 'R', -.16, lerp(1.7, .5, g), lerp(-.1, .55, g), lerp(-.9, 1.7, g), .1, 0); hand(P, 'L', .12, lerp(1.62, .56, g), lerp(-.06, .5, g), lerp(-.9, 1.7, g), -.1, 0); P.fist = 1; P.leanX = lerp(-.25, .45, g); P.squash = lerp(1.08, .84, g); P.open = .7; P.browT = 1; P.headX = lerp(-.1, -.2, g); plant(P, H.k); },
  whisk(P, t, H) { const a = t * TAU * 2.5; hand(P, 'R', -.2 + sin(a) * .16, 1.42, .36 + cos(a) * .16, .4 + cos(a) * .4, 0, -sin(a) * .45); hand(P, 'L', .46, .74, .1, 1.4, -1, 0); P.leanZ = sin(a) * .07; P.leanX = -.05 + cos(a) * .05; P.headX = -.18; P.headZ = sin(a) * .1; P.lookY = .8; P.open = .4; P.smile = 1; P.brow = .6; P.flare = .3; },
  wave(P, t) { const s = sin(t * TAU * 3); hand(P, 'L', .56 + s * .07, 1.5, .16, -1.25, .15, -s * .4 - .1); P.fist = 0; P.headZ = -.12; P.leanZ = -.05; P.happy = 1; P.open = .5; P.smile = 1; P.brow = .7; },
};

export function makeHero(id, hatId) { const m = new Hero(id, hatId); m.hatMesh = m.hat.root; return m; }

// ---- fainting: the hero comes apart, politely ----------------------------------
// Adds a handful of tumbling parts to the world. Returns an actor-like object for G.add().
export class Bits {
  constructor(G, p) {
    this.G = G; this.dead = false; this.r = 0; this.t = 0; this.up = p.up.clone(); this.pos = p.pos.clone(); this.root = new THREE.Group(); G.scene.add(this.root); this.list = []; const m = p.model, h = m.h; if (!h) { this.t = 9; return; }
    for (const e of h.eyes) { e.open.visible = e.happy.visible = e.shut.visible = false; e.x.visible = true; } m.root.updateWorldMatrix(true, true);
    // o: a part of the model; mid: its centre, in its own space; extra: loose meshes that go with it, which live in root space
    const right = V().crossVectors(p.up, p.fwd), throwPart = (o, mid, r, out, high, extra = []) => {
      const w = new THREE.Group(), c = o.clone(true), inv = new THREE.Matrix4().copy(o.matrixWorld).invert(); o.matrixWorld.decompose(w.position, w.quaternion, w.scale); w.position.copy(mid).applyMatrix4(o.matrixWorld); c.position.copy(mid).negate(); c.quaternion.identity(); c.scale.setScalar(1); w.add(c);
      for (const m of extra) { const e = m.clone(); e.matrixAutoUpdate = false; m.updateMatrix(); e.matrix.multiplyMatrices(inv, m.matrixWorld.multiplyMatrices(m.parent.matrixWorld, m.matrix)); c.add(e); }
      const v = V().copy(w.position).sub(p.pos).addScaledVector(p.up, -.8).multiplyScalar(1.4).addScaledVector(right, out).addScaledVector(p.up, high).addScaledVector(p.fwd, (Math.random() - .5) * 2.5); this.root.add(w); this.list.push({ o: w, v, r, w: V(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(9), s: w.scale.x });
    }, loose = bone => h.soft.filter(x => x.bone === bone).flatMap(x => x.meshes), hat = m.hat.root, seat = m.hatSeat;
    seat.visible = false; seat.remove(hat); throwPart(h.head, V(), .38, .4, 6, loose('head')); seat.add(hat); seat.visible = true; hat.updateWorldMatrix(true, true); throwPart(hat, V(0, .2, 0), .2, -.6, 8.5, m.hat.loose.flatMap(l => l.meshes));
    throwPart(h.top, V(0, .86, 0), .26, 0, 3.5, loose('body')); throwPart(h.skirt, V(0, -.2, 0), .24, .2, 2); h.boots.forEach((x, i) => throwPart(x, V(0, .1, 0), .1, i ? -2.4 : 2.4, 4)); h.hands.forEach((x, i) => throwPart(x.g, V(), .1, i ? -3 : 3, 5.5)); throwPart(h.bag, V(.05, -.1, 0), .14, 1.4, 4);
  }
  heart(out = V()) { return out.copy(this.pos); } hit() { return false; } touch() {}
  update(dt) {
    this.t += dt; if (this.t > 1.75) return this.remove(); const end = 1 - ramp(this.t, 1.45, 1.75);
    for (const b of this.list) { b.v.addScaledVector(this.up, -24 * dt); b.o.position.addScaledVector(b.v, dt); const l = b.w.length(); if (l > .01) b.o.quaternion.premultiply(q1.setFromAxisAngle(v1.copy(b.w).divideScalar(l), l * dt)); const y = v2.copy(b.o.position).sub(this.pos).dot(this.up) - b.r; if (y < 0 && b.v.dot(this.up) < 0) { b.o.position.addScaledVector(this.up, -y); const c = b.v.dot(this.up); b.v.addScaledVector(this.up, -c * 1.45).multiplyScalar(.72); b.w.multiplyScalar(.6); } b.o.scale.setScalar(b.s * end); }
  }
  remove() { this.dead = true; this.root.removeFromParent(); } // shapes belong to the model, so nothing is disposed here
}

// ---- menu poses ----------------------------------------------------------------
const still = { vel: ZERO, grounded: true, run: 0, spin: 0, swing: 0, stretch: 0 };
// A hero on show: greets you, then shows off in a loop. t is seconds since it appeared. Place hero.root yourself; it faces +Z.
export function poseTitle(hero, t) {
  const dt = clamp(t - (hero.titleT ?? t - 1 / 60), 0, .05); hero.titled = titleLayer; hero.titleT = t; hero.pose(still, dt || 1e-4); return hero;
}
function titleLayer(P, t) {
  const u = t % 14, wave = bump(u, .3, 2.3) ** .4, proud = ramp(u, 3, 3.5) * (1 - ramp(u, 6.4, 7)), toss = u > 7.4 && u < 9.1, hatty = u > 10.4 && u < 12.4;
  P.leanZ = .035 + sin(t * 1.1) * .02; P.twist = -.12; P.headZ = -.08 + sin(t * 1.1 + 1) * .035; P.headY = .08 + sin(t * .5) * .1; P.smile = 1; P.brow = .25; P.lookX = 0; P.lookY = 0; foot(P, 'A', .18, 0, .1); foot(P, 'B', -.15, 0, -.03); hand(P, 'L', .45, .73, .03, 1.5, -1.1, .2); hand(P, 'R', -.53, .9 + sin(t * 2.1) * .012, .26, .18, .1, .14);
  const mixIn = (w, fn, a) => { if (w <= .001) return; const S = { ...P }; fn(S, a); for (const k of KEYS) P[k] = lerp(P[k], S[k], w); };
  mixIn(clamp(wave), ACTS.wave, (u - .3) / 2); mixIn(proud, S => { hand(S, 'R', -.54, 1.5 + sin(t * 6) * .02, .2, .05, 0, .2); hand(S, 'L', .46, .74, .03, 1.5, -1.2, .2); S.leanX = -.06; S.headX = -.1; S.browT = .35; S.open = .35; S.leanZ = .1; }); if (toss) mixIn(clamp((u - 7.4) * 8) * clamp((9.1 - u) * 8), S => FIDGETS.toss.fn(S, (u - 7.4) / 1.7)); if (hatty) mixIn(clamp((u - 10.4) * 6) * clamp((12.4 - u) * 6), S => FIDGETS.hat.fn(S, (u - 10.4) / 2));
}
