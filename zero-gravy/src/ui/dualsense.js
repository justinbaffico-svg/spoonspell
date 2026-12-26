// Optional and experimental: the DualSense light bar and a little weight on R2, through WebHID (Chrome, Edge, desktop app).
// Sends only small output reports over USB and never reads from the pad, so ordinary input cannot be disturbed. Over
// Bluetooth such a report would switch the pad to another input format, so there it does nothing. All failures are silent.
const SONY = 0x054c, MODELS = [0x0ce6, 0x0df2]; let pad = null, color = [120, 70, 200], wanted = false;
export const supported = () => !!navigator.hid;
const byUsb = d => MODELS.includes(d.productId) && d.collections.some(c => c.outputReports?.some(r => r.reportId === 0x02)) && !d.collections.some(c => c.outputReports?.some(r => r.reportId === 0x31));

// Must be called from a click or key press the first time. Returns 'on', 'usb' (found, but on Bluetooth), or 'none'.
export async function connect(ask) {
  try { let list = await navigator.hid.getDevices(); list = list.filter(d => d.vendorId === SONY); if (!list.length && ask) list = await navigator.hid.requestDevice({ filters: MODELS.map(productId => ({ vendorId: SONY, productId })) }); const d = list.find(byUsb); if (!d) return list.length ? 'usb' : 'none'; if (!d.opened) await d.open(); pad = d; wanted = true; await send(true); return 'on'; } catch { return 'none'; }
}
export async function disconnect() { wanted = false; try { if (pad?.opened) { await send(false); await pad.close(); } } catch {} pad = null; }
export function levelColour(hex) { const n = parseInt(String(hex).replace('#', ''), 16); if (!Number.isFinite(n)) return; const c = [n >> 16 & 255, n >> 8 & 255, n & 255], top = Math.max(...c, 1); color = c.map(v => Math.round((v / top) ** 1.6 * 200)); send(true); }
// Report 2: byte 0 says "only the right trigger", byte 1 says "only the light bar". Rumble is left to the browser.
async function send(on) {
  if (!pad?.opened || (on && !wanted)) return; const r = new Uint8Array(47); r[0] = 0x04; r[1] = 0x04; if (on) { r[10] = 0x01; r[11] = 0x38; r[12] = 0x2c; } else r[10] = 0x05; // 1: steady resistance from a start point; 5: let go
  [r[44], r[45], r[46]] = on ? color : [0, 0, 64]; try { await pad.sendReport(0x02, r); } catch { pad = null; }
}
if (supported()) { navigator.hid.addEventListener('disconnect', e => { if (e.device === pad) pad = null; }); navigator.hid.addEventListener('connect', () => { if (wanted) setTimeout(() => connect(false), 600); }); addEventListener('pagehide', () => { if (pad) send(false); }); }
