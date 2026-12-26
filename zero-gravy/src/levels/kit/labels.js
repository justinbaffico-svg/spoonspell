// Enamel signs and jar labels with real words on them. All the words of a level share one picture.
//   const words = labels(L); words.add(body, { text: 'BEANS', small: 'probably', pos, rot, w: 4, h: 2, bg, ink })
// A label faces +Z before rot. `curve: r` wraps it round a jar of radius r whose axis is the label's own Y, centred at pos.
import * as THREE from '../../../vendor/three.module.min.js';
import { quat } from '../../engine/space.js';
const CELL_W = 512, CELL_H = 256, COLS = 4, ROWS = 16, FONT = '"Cooper Black", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';

export function labels(L) {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), known = new Map(), jobs = new Map(); canvas.width = CELL_W * COLS; canvas.height = CELL_H * ROWS;
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: .35, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .16, polygonOffset: true, polygonOffsetFactor: -2 });
  // Draws each different label once and remembers which cell of the picture it lives in.
  function cell(o) {
    const key = [o.text, o.small, o.bg, o.ink].join('|'); if (known.has(key)) return known.get(key); const n = known.size % (COLS * ROWS), x = n % COLS * CELL_W, y = (n / COLS | 0) * CELL_H; known.set(key, n);
    if (known.size > COLS * ROWS) console.info('more labels than the picture holds'); ctx.save(); ctx.translate(x, y); ctx.fillStyle = o.bg; ctx.fillRect(0, 0, CELL_W, CELL_H); ctx.strokeStyle = o.ink; ctx.lineWidth = 9; ctx.strokeRect(16, 16, CELL_W - 32, CELL_H - 32); ctx.lineWidth = 3; ctx.strokeRect(28, 28, CELL_W - 56, CELL_H - 56);
    ctx.fillStyle = o.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const lines = o.text.split('\n'), room = o.small ? 120 : 170, size = fit(lines, Math.min(104, room / lines.length)); lines.forEach((t, i) => { ctx.font = `900 ${size}px ${FONT}`; ctx.fillText(t, CELL_W / 2, (o.small ? 104 : 130) + (i - (lines.length - 1) / 2) * size * 1.05); });
    if (o.small) { ctx.font = `700 ${fit([o.small], 34)}px ${FONT}`; ctx.fillText(o.small, CELL_W / 2, 204); } ctx.restore(); map.needsUpdate = true; return n;
  }
  const fit = (lines, size) => { for (; size > 14; size -= 2) { ctx.font = `900 ${size}px ${FONT}`; if (Math.max(...lines.map(t => ctx.measureText(t).width)) < CELL_W - 84) break; } return size; };
  function add(body, o) {
    o = { bg: '#fff3d6', ink: '#7a2436', w: 4, h: 2, ...o }; const n = cell(o), g = o.curve ? new THREE.CylinderGeometry(o.curve, o.curve, o.h, 18, 1, true, -o.w / o.curve / 2, o.w / o.curve) : new THREE.PlaneGeometry(o.w, o.h), uv = g.attributes.uv, u0 = n % COLS, v0 = ROWS - 1 - (n / COLS | 0);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (u0 + .01 + uv.getX(i) * .98) / COLS, (v0 + .01 + uv.getY(i) * .98) / ROWS);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...o.pos), quat(o.rot), new THREE.Vector3(1, 1, 1))); if (!jobs.has(body)) jobs.set(body, []); jobs.get(body).push(g.toNonIndexed());
  }
  // One mesh per body, made once every label is known.
  L.actor(() => { for (const [body, list] of jobs) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, new THREE.Float32BufferAttribute(list.flatMap(x => [...x.attributes[k].array]), k === 'uv' ? 2 : 3)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; body.group.add(m); } });
  return { add };
}
