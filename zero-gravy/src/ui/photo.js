// Photo mode: the world stands still, the camera comes loose, and the school photographer (you) picks a filter.
import * as THREE from '../../vendor/three.module.min.js';
import { input, poll, release, lock, unlock, HAND } from '../engine/input.js';
import { sfx } from '../engine/audio.js';
import { fill } from './glyphs.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), q = new THREE.Quaternion(), REACH = 32;

// Each filter is a colour matrix: three rows of red, green, blue, and a constant. The same numbers drive the live view and the saved file.
const lum = [.3, .59, .11], sat = k => [0, 1, 2].map(r => [0, 1, 2].map(i => lum[i] * (1 - k) + (r === i ? k : 0)).concat(0));
const tone = (m, [r, g, b_], add = [0, 0, 0]) => m.map((row, i) => row.slice(0, 3).map(v => v * [r, g, b_][i]).concat(row[3] + add[i]));
export const FILTERS = [
  { name: 'As served', m: null }, { name: 'Marmalade', m: tone(sat(1.15), [1.12, 1, .78], [.03, .01, 0]) }, { name: 'Toast', m: tone(sat(.15), [1.12, .94, .7], [.05, .03, .01]) }, { name: 'Midnight snack', m: tone(sat(.7), [.72, .86, 1.2], [0, .01, .07]) },
  { name: 'Gravy', m: tone(sat(.35), [1.05, .78, .55], [.02, 0, 0]) }, { name: 'Jelly', m: tone(sat(1.75), [1.02, 1, 1.04]) }, { name: 'School newspaper', m: tone(sat(0), [1.12, 1.1, 1.04], [-.03, -.03, -.03]) },
];
const values = m => m.map(r => `${r[0].toFixed(3)} ${r[1].toFixed(3)} ${r[2].toFixed(3)} 0 ${r[3].toFixed(3)}`).join(' ') + ' 0 0 0 1 0';

export class Photo {
  constructor(app) { this.app = app; this.on = false; this.el = document.getElementById('photo'); this.i = 0; this.frame_ = false; this.busy = false; }
  open() {
    const G = this.app.G; if (this.on || !G.space || !G.p) return; this.on = true; this.was = G.mode; G.mode = 'photo'; release(); const cam = G.view.cam; this.kept = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov }; this.pos = cam.position.clone(); this.up = G.cam.up.clone(); cam.getWorldDirection(a); this.pitch = Math.asin(THREE.MathUtils.clamp(-a.dot(this.up), -1, 1)); this.f = a.addScaledVector(this.up, -a.dot(this.up)).normalize().clone(); this.fov = cam.fov; this.vel = V(); this.i = 0; this.frame_ = false; this.bare = false; this.render(); this.el.classList.add('on'); document.body.classList.add('photo'); lock(); sfx('open');
  }
  close() { if (!this.on) return; this.on = false; const c = this.app.G.view.cam; c.position.copy(this.kept.p); c.quaternion.copy(this.kept.q); c.fov = this.kept.fov; c.updateProjectionMatrix(); this.app.canvas.style.filter = ''; this.el.classList.remove('on', 'bare'); document.body.classList.remove('photo'); release(); sfx('uiBack'); this.app.G.mode = this.was; this.app.afterPhoto(this.was); }
  render() {
    const F = FILTERS[this.i], opt = (a_, t) => `<span data-act="${a_}">${fill('{' + a_ + '}')} ${t}</span>`; this.el.innerHTML = `<svg width="0" height="0"><filter id="tint" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${F.m ? values(F.m) : '1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0'}"/></filter></svg><div class="card-frame${this.frame_ ? ' on' : ''}"><b>${this.app.G.level.name}</b></div>
      <div class="film"><div class="names">${FILTERS.map((f, i) => `<i class="${i === this.i ? 'now' : ''}">${f.name}</i>`).join('')}</div><div class="keys">${opt('zap', 'Take photo')}${opt('prev', '')}${opt('next', 'Filter')}${opt('dash', 'Down')}${opt('jump', 'Up')}${opt('aim', input.device === 'touch' ? 'Nearer' : 'Zoom')}${input.device === 'touch' ? opt('tool', 'Further') : ''}${opt('recenter', 'Frame')}${opt('use', 'Hide this')}${opt('pause', 'Done')}</div></div><div class="flash"></div>`; this.app.canvas.style.filter = F.m ? 'url(#tint)' : ''; this.el.classList.toggle('bare', !!this.bare);
  }
  frame(dt) {
    poll(dt); const I = input, G = this.app.G, cam = G.view.cam, back = I.hit.photo; if (back) { this.close(); return; } if (I.hit.next || I.hit.prev) { this.i = (this.i + (I.hit.next ? 1 : -1) + FILTERS.length) % FILTERS.length; sfx('ui'); this.render(); } if (I.hit.recenter) { this.frame_ = !this.frame_; sfx('ui'); this.render(); } if (I.hit.use || (this.bare && input.device === 'touch' && I.hit.recenter)) { this.bare = !this.bare; this.el.classList.toggle('bare', this.bare); }
    q.setFromAxisAngle(this.up, -I.lx); this.f.applyQuaternion(q).normalize(); this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + I.ly)); const look = a.copy(this.f).multiplyScalar(Math.cos(this.pitch)).addScaledVector(this.up, -Math.sin(this.pitch)), side = b.crossVectors(look, this.up).normalize();
    c.copy(look).multiplyScalar(I.my).addScaledVector(side, I.mx).addScaledVector(this.up, (I.on.jump ? 1 : 0) - (I.on.dash ? 1 : 0)).multiplyScalar(9); this.vel.lerp(c, 1 - Math.exp(-8 * dt)); this.pos.addScaledVector(this.vel, dt); c.copy(this.pos).sub(G.p.pos); if (c.length() > REACH) this.pos.copy(G.p.pos).add(c.setLength(REACH)); // on a leash, or people get lost in space
    this.fov = Math.max(14, Math.min(95, this.fov + ((I.on.tool ? 1 : 0) - (I.on.aim ? 1 : 0)) * 32 * dt + (this.zoomBy || 0))); this.zoomBy = 0; cam.position.copy(this.pos); cam.up.copy(this.up); cam.lookAt(c.copy(this.pos).add(look)); cam.fov = this.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (I.hit.zap) this.snap();
  }
  // Phones save pictures through their share sheet, which only opens from a tap.
  offer(blob, name) { this.el.querySelector('.keep')?.remove(); const b = document.createElement('button'), url = URL.createObjectURL(blob); b.className = 'keep'; b.innerHTML = `<img alt="" src="${url}"><span>Tap to save or send</span>`; b.onclick = () => { b.remove(); URL.revokeObjectURL(url); navigator.share({ files: [new File([blob], name, { type: 'image/png' })] }).catch(() => {}); }; this.el.append(b); setTimeout(() => { if (b.isConnected) { b.remove(); URL.revokeObjectURL(url); } }, 9000); }
  zoom(d) { this.zoomBy = (this.zoomBy || 0) + d; }
  // Draws one clean frame, colours it, adds the border if wanted, and hands over a PNG.
  snap() {
    if (this.busy) return; this.busy = true; const G = this.app.G, src = this.app.canvas; G.view.render(); const W = src.width, H = src.height, out = document.createElement('canvas'), m = this.frame_ ? Math.round(H * .045) : 0, foot = this.frame_ ? Math.round(H * .1) : 0; out.width = W + m * 2; out.height = H + m + foot + (this.frame_ ? 0 : 0); const x = out.getContext('2d', { willReadFrequently: true });
    if (m) { x.fillStyle = '#fff3dc'; x.fillRect(0, 0, out.width, out.height); } x.drawImage(src, m, m); const F = FILTERS[this.i].m; if (F) { const img = x.getImageData(m, m, W, H), d = img.data; for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], bl = d[i + 2]; for (let k = 0; k < 3; k++) d[i + k] = F[k][0] * r + F[k][1] * g + F[k][2] * bl + F[k][3] * 255; } x.putImageData(img, m, m); }
    if (m) { x.strokeStyle = '#2fb3a4'; x.lineWidth = Math.max(2, H / 300); x.strokeRect(m * .55, m * .55, out.width - m * 1.1, out.height - m * 1.1); x.fillStyle = '#3a2a5c'; x.font = `800 ${Math.round(foot * .36)}px ui-rounded, "Hiragino Maru Gothic ProN", "Trebuchet MS", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${G.level.name}  ·  Clatterby Academy`, out.width / 2, H + m + foot * .42); }
    const flash = this.el.querySelector('.flash'); if (flash && !this.app.save.opts.calm) { flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); } sfx('plate');
    out.toBlob(blob => { this.busy = false; if (!blob) { this.app.ui.toast('The photo did not come out. Try again.'); return; } this.lastSize = [out.width, out.height, blob.size]; const name = `spoonspell-${G.level.id}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`; if (HAND && navigator.canShare?.({ files: [new File([blob], name, { type: 'image/png' })] })) return this.offer(blob, name); download(blob, name); this.app.ui.toast('Photo saved to your downloads.'); }, 'image/png');
  }
}
export function download(blob, name) { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); }
