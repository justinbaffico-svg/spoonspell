// The live 3D behind the title and the wardrobe: a scene of its own, so opening it in the middle of a level loses nothing.
import * as THREE from '../../vendor/three.module.min.js';
import * as S from '../engine/sdf.js';
import { Space } from '../engine/space.js';
import { Sky } from '../engine/sky.js';
import { rim, clock, lit, tinted } from '../engine/materials.js';
import * as cast from '../game/models.js';
import * as flock from '../game/goose.js';
import { lay, outline } from './letters.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), ease = (rate, dt) => 1 - Math.exp(-rate * dt), R = 5, a = V(), b = V(), q = new THREE.Quaternion();
const LOOK = { sky: ['#150d38', '#3c2470', '#a8486f'], nebula: ['#e0708a', '#3f7fae', .9], stars: .95, axis: [-.35, .9, .2], moon: [{ dir: [.86, .34, -.62], size: 9, kind: 'egg' }, { dir: [-.2, -.3, -.9], size: 6, kind: 'moon', color: '#d9c7ee' }] };
const LIGHT = { rim: '#c9a0ff', fill: '#6a5a96', sun: '#ffe9cc', above: '#c4bcff', below: '#8a4f6d' };

const drip = v => ((Math.sin(v) + 1) / 2) ** 2.4; // round-ended runs of icing with wide gaps
// Everything makeHero's pose() may look at, with the hero standing still.
const actor = () => ({ mode: 'walk', pos: V(), vel: V(), up: V(0, 1, 0), fwd: V(0, 0, 1), run: 0, stretch: 0, spin: 0, swing: 0, lean: 0, squint: 0, slam: 0, charge: 0, busy: 0, air: 0, dead: 0, inv: 0, hops: 0, hp: 4, maxHp: 4, grounded: true, gliding: false, aiming: false, tidying: false, flipped: false, touches: [], tools: { charge: 0, bolts: [] }, climb: () => 0, heart: (o = V()) => o.set(0, .85, 0) });

export class Stage {
  constructor(view) {
    this.view = view; this.on = false; this.time = 0; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(32, 1, .1, 900); this.scene.add(this.cam); this.shot = 'title'; this.k = 0; this.spin = 0; this.turnBy = 0; this.leap = -1; this.wish = 0; this.shift = 0;
    this.sky = new Sky(this.scene, view.r); this.sky.set(LOOK, 640); this.lights(); this.space = new Space(this.scene); this.planet(); this.pedestal(); this.space.finish(); this.satellites(); this.logo(); this.goose = this.makeGoose(); this.p = actor(); this.view_ = { pos: V(), look: V() };
  }
  // ---- light ----
  lights() {
    this.sun = new THREE.DirectionalLight(LIGHT.sun, 3); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(2048, 2048); s.bias = -.0004; s.normalBias = .04; Object.assign(s.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 });
    this.hemi = new THREE.HemisphereLight(LIGHT.above, LIGHT.below, 1.05); this.lamp = new THREE.PointLight('#ffb45e', 5, 7, 1.6); this.scene.add(this.sun, this.sun.target, this.hemi, this.lamp);
    // a few soft boxes for the glaze and brass to mirror
    const st = new THREE.Scene(), panel = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
    st.background = new THREE.Color('#4a3a78'); panel(9, 7, -7, 11, 7, '#fff0d8', 9); panel(3, 13, 13, 3, 5, '#ff9ac0', 5); panel(4, 12, 4, 6, -13, '#9ec8ff', 5); panel(30, 30, 0, -12, 0, '#5a2f55', 1); const gen = new THREE.PMREMGenerator(this.view.r); this.scene.environment = gen.fromScene(st, .03, .1, 60).texture; this.scene.environmentIntensity = .55; gen.dispose(); st.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  }
  // ---- the little world ----
  planet() {
    const w = this.world = this.space.body({ name: 'title', dynamic: true }), put = (shape, color, pos, o = {}) => w.deco(shape, { pos, color, ...o });
    // A bun with a lawn iced on top; the icing runs down in drips.
    put(S.sphere(R), '#c88a4a', [0, 0, 0], { mat: 'crumb' }); const g = new THREE.SphereGeometry(R + .1, 120, 56, 0, Math.PI * 2, 0, 1.9), P = g.attributes.position; for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i); const t = a.angleTo(Y), lon = Math.atan2(a.z, a.x), edge = 1.3 + drip(lon * 4 + .6) * .34 + drip(lon * 7 + 2) * .2 + Math.sin(lon * 3) * .05, k = Math.max(0, Math.min(1, (edge - t) / .14)); a.setLength(R - .25 + .37 * Math.sqrt(k)); P.setXYZ(i, a.x, a.y, a.z); } g.computeVertexNormals(); put(g, '#79b356', [0, 0, 0]);
    this.school(put); const at = (lat, lon, h = 0) => { const p = this.globe(lat, lon, h); return { pos: p.toArray(), rot: q.setFromUnitVectors(Y, a.copy(p).normalize()).clone() }; };
    for (const [lat, lon, s, c] of [[50, 95, 1, '#3f8f62'], [38, 112, .75, '#57a067'], [44, -78, .9, '#3f8f62'], [30, -92, .7, '#e08a4a'], [24, 74, .8, '#e08a4a'], [12, 100, .65, '#57a067'], [60, 180, 1.1, '#3f8f62'], [8, -70, .6, '#3f8f62']]) { const t = at(lat, lon), up = a.fromArray(t.pos).normalize().clone(), lift = h => up.clone().multiplyScalar(R + .1 + h).toArray(); put(S.cyl(.1 * s, .7 * s), '#7c4a3a', lift(.3 * s), { rot: t.rot, mat: 'wood' }); put(S.egg(.5 * s, .62 * s), c, lift(1.05 * s), { rot: t.rot }); put(S.egg(.36 * s, .42 * s), c, lift(1.55 * s), { rot: t.rot }); }
    for (let i = 0; i < 26; i++) { const t = at(14 + (i * 37 % 40), i * 47 % 360, .13); put(S.sphere(.07), ['#fff3dc', '#ffcf5a', '#f7a8c0'][i % 3], t.pos, { shadow: false }); }
    for (let i = 0; i < 7; i++) { const t = at(66 - i * 6.4, 3 + Math.sin(i * .9) * 7, .11); put(S.cyl(.3 - i * .008, .09, .04), i % 2 ? '#f0d6ac' : '#e6c08a', t.pos, { rot: t.rot, mat: 'crumb' }); } // biscuit stepping stones to the door
  }
  globe(lat, lon, h = 0) { const t = lat * Math.PI / 180, o = lon * Math.PI / 180; return V(Math.cos(t) * Math.sin(o), Math.sin(t), Math.cos(t) * Math.cos(o)).multiplyScalar(R + h); }
  // Clatterby Academy, a little crumpled from being folded.
  school(put) {
    const y = 4.95, stone = '#f3dcc0', roof = '#c8486a', plum = '#5b3a8c', lit_ = (x, h, z, w = .2, t = .34) => put(S.box(w, t, .08, .08), '#ffd37a', [x, y + h, z], { mat: 'glow' });
    put(S.box(4.4, .5, 3, .2), '#a58a94', [0, y - .1, -.3], { mat: 'stone' }); put(S.box(3, 1.5, 1.7, .1), stone, [0, y + .8, -.3]); put(S.prism([[-1.05, 0], [1.05, 0], [0, 1.05]], 3.3, .06), roof, [0, y + 1.55, -.3], { rot: [0, Math.PI / 2, 0] });
    for (const x of [-1.1, -.62, .62, 1.1]) lit_(x, .95, .56); put(S.cyl(.34, .2, .04), '#7c4a3a', [0, y + .72, .55], { rot: [Math.PI / 2, 0, 0], mat: 'wood' }); put(S.box(.68, .62, .2, .04), '#7c4a3a', [0, y + .42, .55], { mat: 'wood' }); put(S.sphere(.045), '#ffcf5a', [.2, y + .42, .68], { mat: 'brass' }); put(S.box(1, .12, .5, .05), '#d8b99c', [0, y + .16, .8]);
    const tower = (x, z, r, h, lean, c, top) => { const rot = [0, 0, lean], up = V(0, 1, 0).applyAxisAngle(V(0, 0, 1), lean), p = k => V(x, y, z).addScaledVector(up, k).toArray(); put(S.cyl(r, h, .08), stone, p(h / 2), { rot }); put(S.cyl(r * 1.16, .2, .08), '#e0b98e', p(h), { rot }); put(S.cone(r * 1.36, .03, top, .05), c, p(h + top / 2 + .06), { rot }); put(S.sphere(.09), '#ffcf5a', p(h + top + .12), { mat: 'brass' }); return p; };
    tower(-1.75, .05, .52, 2.3, .09, plum, 1.25); tower(1.8, -.1, .46, 1.75, -.12, '#1f8f88', 1.05); const p = tower(.35, -.75, .62, 3.7, -.05, plum, 1.7);
    lit_(-1.7, 1.5, .55, .2, .38); lit_(-1.66, .8, .56, .2, .3); lit_(1.86, 1.1, .36, .18, .32); const c = p(3.05); put(S.cyl(.36, .1, .04), '#fff3dc', [c[0], c[1], c[2] + .6], { rot: [Math.PI / 2, 0, 0], mat: 'glaze' }); put(S.box(.05, .24, .03, .01), '#3a2a5c', [c[0], c[1] + .09, c[2] + .67]); put(S.box(.17, .05, .03, .01), '#3a2a5c', [c[0] + .06, c[1], c[2] + .67]); lit_(c[0], -2.1 + 4.35, -.12, .2, .34);
    this.pot = V(-.95, y + 2.75, -.55); put(S.cyl(.17, .9, .04), '#a8543f', [-.95, y + 2.3, -.55]); put(S.cyl(.22, .14, .04), '#7f3b30', [-.95, y + 2.72, -.55]);
  }
  // Things in orbit: a ring of gravy, peas, toast and cutlery that nobody has put away.
  satellites() {
    this.ring = new THREE.Group(); this.ring.rotation.set(.3, 0, -.2); this.scene.add(this.ring); const g = new THREE.TorusGeometry(7.6, .3, 16, 160); g.scale(1, 1, .45); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i); const t = Math.atan2(a.y, a.x), k = 1 + Math.sin(t * 7) * .012 + Math.sin(t * 13 + 1) * .01; P.setXYZ(i, a.x * k, a.y * k, a.z * (1 + Math.sin(t * 5) * .4) + Math.sin(t * 3) * .12); } g.rotateX(Math.PI / 2); g.computeVertexNormals();
    const gravy = new THREE.Mesh(g, tinted('glaze', '#8a4318')); gravy.receiveShadow = true; this.ring.add(gravy); this.bits = []; const make = (geo, mat, color) => { const m = new THREE.Mesh(geo, tinted(mat, color)); m.castShadow = true; return m; };
    const add = (m, r, at, h, sp) => { this.ring.add(m); this.bits.push({ m, r, at, h, sp, ax: V(Math.sin(at * 9), 1, Math.cos(at * 5)).normalize() }); };
    for (let i = 0; i < 9; i++) add(make(new THREE.SphereGeometry(.17 + i % 3 * .05, 20, 14), 'glaze', '#86c24a'), 7.3 + i % 4 * .3, i * .71, .35 + i % 3 * .12, .06); add(make(S.box(.95, 1, .24, .1).geo(), 'crumb', '#e0a052'), 8.2, 2.35, .9, .05); add(make(S.box(.85, .9, .22, .1).geo(), 'crumb', '#cf8a3e'), 8, 5.5, .7, .05);
    const spoon = new THREE.Group(); spoon.add(make(S.egg(.32, .44, .12).geo().translate(0, .8, 0), 'metal', '#dfe5ee'), make(S.capsule(.07, 1.2).geo(), 'metal', '#dfe5ee')); add(spoon, 8.4, .95, .8, .05); const cup = new THREE.Group(); cup.add(make(S.bowl(.45, .08, .1).geo(), 'glaze', '#fff6e6'), make(new THREE.TorusGeometry(.2, .05, 10, 24).translate(.52, -.05, 0), 'glaze', '#fff6e6'), make(new THREE.CylinderGeometry(.4, .4, .02, 28).translate(0, .06, 0), 'glaze', '#a3541f')); add(cup, 8, 4.1, .9, .055);
    this.puffs = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), tinted('toy', '#f4ecff')); this.world.group.add(m); return { m, t: i / 7 }; });
  }
  // ---- the logo: icing tubes with a dark edge, floating just in front of the camera ----
  logo() {
    this.sign = new THREE.Group(); this.cam.add(this.sign); this.letters = []; const icing = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .32, clearcoat: 1, clearcoatRoughness: .12, emissive: c, emissiveIntensity: .1 }), ink = new THREE.MeshBasicMaterial({ color: '#1d1038', side: THREE.BackSide }), row = (text, size, y, color, float) => {
      const r = lay(text, { big: 1.18, bounce: float ? 0 : 1 }); for (const g of r.list) {
        const G = new THREE.Group(), tube = (rad, m) => { const parts = []; for (const pts of outline(g.ch)) { const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0] - g.w / g.k / 2, p[1] - 5, 0)), false, 'centripetal'); parts.push(new THREE.TubeGeometry(c, Math.min(120, pts.length * 4), rad, 16)); for (const e of [pts[0], pts.at(-1)]) parts.push(new THREE.SphereGeometry(rad, 18, 12).translate(e[0] - g.w / g.k / 2, e[1] - 5, 0)); } return new THREE.Mesh(S.merge(parts), m); };
        const edge = tube(1.95, ink); edge.position.z = -.4; G.add(edge, tube(1.24, icing(color))); if (g.ch === 'O' && !float) { const y_ = new THREE.Mesh(new THREE.SphereGeometry(1.75, 28, 18), icing('#ffa61e')); y_.scale.z = .7; y_.position.z = .3; G.add(y_); this.yolks = [...(this.yolks || []), y_]; }
        const home = V((g.x + g.w / 2) * size, y + (10 - g.y - 5 * g.k) * size, 0); G.scale.setScalar(size * g.k); G.position.copy(home); G.traverse(o => { o.frustumCulled = false; o.renderOrder = 10; }); this.sign.add(G); this.letters.push({ G, home, turn: -g.turn * Math.PI / 180, float, i: this.letters.length, size: size * g.k });
      } return r.width * size;
    };
    this.signW = row('Spoonspell', .1, 0, '#fff0d2'); const z = row('Zero Gravy', .07, -1.2, '#c8691f', true); for (const l of this.letters) if (l.float) l.home.x += (this.signW - z) * .5; this.glow = new THREE.PointLight('#fff0dc', 6, 12, 1.4); this.glow.position.set(-1, 2.5, -2); this.cam.add(this.glow);
  }
  // ---- wardrobe: a dinner plate under a theatre curtain ----
  pedestal() {
    const at = this.at = V(0, 80, 0), w = this.space.body({ pos: at, name: 'wardrobe' }); w.deco(S.lathe([[0, 0], [1.5, 0], [1.62, .1], [2.35, .3], [2.42, .24], [2.4, .16], [1.7, -.06], [1.2, -.16], [0, -.16]], 96), { color: '#fbf3e4', mat: 'glaze' }); w.deco(S.torus(1.98, .035), { pos: [0, .22, 0], color: '#2fb3a4', mat: 'glaze' }); w.deco(S.torus(2.36, .05), { pos: [0, .28, 0], color: '#ffcf5a', mat: 'brass' });
    w.deco(S.cyl(3.6, .4, .1), { pos: [0, -.42, 0], color: '#6b3f2c', mat: 'wood' }); const g = new THREE.CylinderGeometry(6.4, 6.9, 11, 260, 24, true, Math.PI * .5, Math.PI), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), y = P.getY(i), t = Math.atan2(x, z), k = 1 + Math.sin(t * 44) * .035 + Math.sin(t * 17 + 1) * .03, open = 1; P.setXYZ(i, x * k * open, y, z * k); } g.scale(1, 1, 1); for (let i = 0, I = g.index.array; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.computeVertexNormals(); w.deco(g, { pos: [0, 4.6, 0], color: '#7c2f58', mat: 'cloth' });
    this.pad = new THREE.Group(); this.pad.position.copy(at); this.scene.add(this.pad); this.spot = new THREE.PointLight('#ffe2b8', 0, 14, 1.3); this.spot.position.copy(at).add(V(-2.6, 4.6, 3.6)); this.scene.add(this.spot);
  }
  makeGoose() { try { const g = flock.makeGoose?.(); if (g?.root) { this.scene.add(g.root); this.gooseT = 0; return g; } } catch (e) { console.warn('goose', e); } return null; }
  // Puts the hero on stage in these clothes (also used to try things on before buying).
  dress(hero, hat) { const id = hero + '/' + hat; if (this.wears === id) return; this.wears = id; const was = this.hero; was?.root.removeFromParent(); was?.dispose?.(); this.hero = cast.makeHero(hero, hat); this.heroT = this.wavedAt === undefined || was?.id !== hero ? 0 : this.heroT; this.wavedAt = 1; this.p.maxHp = this.p.hp = hero === 'clank' ? 5 : 4; this.poseOk = true; this.scene.add(this.hero.root); }
  show(shot) { const first = !this.on; if (first) { this.kept = { rim: rim.value.clone(), k: lit.rimK.value, fill: lit.fill.value.clone() }; rim.value.set(LIGHT.rim); lit.rimK.value = 1; lit.fill.value.set(LIGHT.fill).multiplyScalar(.45); this.view.post.grade({ vignette: .3, bloom: 1.1, saturation: 1.14 }); } this.on = true; if (this.shot !== shot || first) { this.shot = shot; this.spin = 0; this.idle = 0; this.wasPos = first ? null : this.cam.position.clone(); this.wasQ = this.cam.quaternion.clone(); this.k = first ? 1 : 0; if (shot === 'title' && first) this.born = this.time; } this.size(); }
  hide(look) { if (!this.on) return; this.on = false; rim.value.copy(this.kept.rim); lit.rimK.value = this.kept.k; lit.fill.value.copy(this.kept.fill); this.view.post.grade(look?.grade); }
  size() { const c = this.cam; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); this.sky.update(this.view.pxH || innerHeight); }
  hop() { if (this.leap < 0) this.leap = 0; }
  turn(d) { this.turnBy += d; this.idle = 0; }
  // ---- each frame ----
  frame(dt) {
    this.time += dt; clock.value += dt; const t = this.time, title = this.shot === 'title', W = this.world.group; W.rotation.y = Math.sin(t * .11) * .16 - .1; W.updateMatrixWorld(true);
    for (const o of this.bits) { const g = o.at + t * o.sp; o.m.position.set(Math.cos(g) * o.r, o.h + Math.sin(t * .7 + o.at * 3) * .12, Math.sin(g) * o.r); o.m.quaternion.setFromAxisAngle(o.ax, t * .35 + o.at); }
    for (const p of this.puffs) { p.t = (p.t + dt * .11) % 1; p.m.position.copy(this.pot).add(a.set(Math.sin(p.t * 5 + t * .2) * .16 + p.t * .5, p.t * 1.9, 0)); p.m.scale.setScalar(.09 + Math.sin(p.t * Math.PI) * .2 + 1e-4); }
    this.lamp.position.copy(W.localToWorld(a.set(0, 6.1, 2.6))); this.stand(dt, title); this.shoot(dt, title); this.float(t, title); this.sky.update(this.view.pxH || innerHeight);
    lit.upView.value.copy(Y).transformDirection(this.cam.matrixWorldInverse); this.view.keepPace?.(); this.view.post.render(this.scene, this.cam);
  }
  // Hero and goose on the lawn, or the hero alone on the plate.
  stand(dt, title) {
    const p = this.p, t = this.time; let up = 0; if (this.leap >= 0) { this.leap += dt * 1.7; const k = this.leap; if (k >= 1) { this.leap = -1; p.stretch = -.7; p.grounded = true; } else { up = Math.sin(k * Math.PI) * 1; p.grounded = false; p.spin = Math.max(0, 1 - k); p.stretch = .6 * (1 - k); p.vel.y = Math.cos(k * Math.PI) * 5; } } else { p.vel.set(0, 0, 0); p.stretch *= Math.exp(-9 * dt); p.spin = 0; if (title && Math.random() < dt * .09) this.hop(); }
    if (this.hero) { const r = this.hero.root, k = title ? 1.08 : 1.25; if (title) { this.place(r, 56, -40, .1 + up, .42 + Math.sin(t * .3) * .12); } else { this.idle = (this.idle || 0) + dt; this.spin += this.turnBy; this.turnBy = 0; if (this.idle > 2.5) this.spin += dt * (.6 - .48 * Math.cos(this.spin)); /* lingers on the face, hurries past the back */ r.position.copy(this.at).add(a.set(0, .02 + up * .8, 0)); r.quaternion.setFromAxisAngle(Y, this.spin); } r.scale.setScalar(k); if (this.poseOk) try { this.heroT += dt; if (cast.poseTitle && this.leap < 0) cast.poseTitle(this.hero, this.heroT); else this.hero.pose(p, dt); } catch (e) { this.poseOk = false; console.warn('pose', e); } }
    if (this.goose) { this.place(this.goose.root, 47, -11, .1, -.45 + Math.sin(t * .4 + 1) * .2); this.goose.root.scale.setScalar(1.15); try { this.gooseT += dt; flock.poseGooseTitle?.(this.goose, this.gooseT); } catch (e) { if (!this.gooseSulks) console.warn('goose', e); this.gooseSulks = true; } }
  }
  place(root, lat, lon, h, turn) { const p = this.globe(lat, lon, h), up = a.copy(p).normalize(); this.world.group.localToWorld(root.position.copy(p)); up.transformDirection(this.world.group.matrixWorld); q.setFromUnitVectors(Y, up); root.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(Y, turn)); }
  shoot(dt, title) {
    const c = this.cam, t = this.time, A = c.aspect, v = this.view_, narrow = Math.max(1, 1.6 / A);
    if (title) { v.pos.set(Math.sin(t * .13) * 1.2, 6.4 + Math.sin(t * .17) * .4, 25 * narrow); v.look.set(0, 3.7, 0); } else { v.pos.copy(this.at).add(a.set(0, 2.3, A < 1 ? 17 : 7.9)); v.look.copy(this.at).add(a.set(0, 1.45, 0)); }
    const side = title ? .235 : .2, w = innerWidth, h = innerHeight, k = Math.min(1, 2 / A); this.shift += ((A < 1.2 ? 0 : side * k) - this.shift) * ease(this.k >= 1 ? 40 : 6, dt); c.setViewOffset(w, h, -w * this.shift, title ? h * .02 : A < 1 ? h * .25 : 0, w, h);
    c.position.copy(v.pos); c.lookAt(v.look); if (this.k < 1 && this.wasPos) { this.k = Math.min(1, this.k + dt / .9); const e = this.k * this.k * (3 - 2 * this.k); a.copy(c.position); q.copy(c.quaternion); c.position.lerpVectors(this.wasPos, a, e); c.quaternion.copy(this.wasQ).slerp(q, e); } c.updateMatrixWorld();
    const f = title ? b.set(0, 3, 0) : b.copy(this.at); this.sun.target.position.copy(f); this.sun.position.copy(f).add(a.set(-13, 20, 15)); this.sun.intensity = title ? 3 : 1.35; this.spot.intensity = title ? 0 : 20;
  }
  // The sign keeps its place on the screen whatever the shape of the window.
  float(t, title) {
    const c = this.cam, s = this.sign; s.visible = title && this.signOn !== false && this.k > .5; if (!s.visible) return; const D = 6, H = 2 * D * Math.tan(c.fov * Math.PI / 360), W = H * c.aspect, safe = Math.min(W, H * 2), w = Math.min(safe * .47, H * .95), k = w / this.signW;
    s.scale.setScalar(k); s.position.set(-safe / 2 + safe * .055 - W * this.shift, H * (innerHeight < 520 && c.aspect > 1.5 ? .225 : .17), -D);
    for (const l of this.letters) { const age = (t - (this.born || 0)) * 1.6 - l.i * .07, e = age <= 0 ? .001 : 1 - Math.exp(-5 * age) * Math.cos(age * 9), f = l.float ? 1 : .22; l.G.position.copy(l.home).add(a.set(Math.sin(t * .5 + l.i * 2.1) * .02 * f, Math.sin(t * .8 + l.i * 1.7) * .09 * f, 0)); l.G.rotation.set(Math.sin(t * .6 + l.i) * .22 * f, Math.sin(t * .45 + l.i * .8) * .3 * f, l.turn + (l.float ? Math.sin(t * .4 + l.i * 2.6) * .2 : 0)); l.G.scale.setScalar(l.size * Math.max(.001, e)); }
    this.yolks?.forEach((y, i) => y.position.set(Math.sin(t * .9 + i) * .35, Math.cos(t * .7 + i * 2) * .35, .3));
  }
}
