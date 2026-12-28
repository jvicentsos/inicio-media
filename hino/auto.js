// Auto genérico para la maniobra de carga. Origen: piso, centro entre ejes. Frente hacia +x.
import { THREE, M, V } from './base.js';

export const EJE = 1.25, RA = .305; const L = 2.0;
const tab = [[-2, .62], [-1.93, .95], [-1.72, 1.12], [-1.2, 1.41], [-.45, 1.47], [.12, 1.42], [.86, 1.0], [1.3, .92], [1.8, .78], [1.95, .66], [2, .55]];
const lin = x => { x = Math.max(-2, Math.min(2, x)); for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const a = tab[i - 1], b = tab[i], t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return .55; };
const alto = x => { let s = 0; for (let i = -4; i <= 4; i++) s += lin(x + i * .03); return s / 9; };
const plan = x => .85 * Math.pow(Math.max(0, 1 - Math.abs(x / L) ** 7), .34);
const CINT = .93, ancho = (x, y) => { const w = plan(x); return w * (y < .45 ? .93 + .07 * Math.sin((y - .2) / .25 * Math.PI / 2) : y < CINT ? 1 - .02 * (y - .45) / .48 : .98) - Math.max(0, y - CINT) * .44 * Math.min(1, w / .6); };
export const auto = new THREE.Group(); export const ruedasA = [];

export function crearAuto() {
  const N = 150, xs = [], arc = [0]; for (let i = 0; i <= N; i++) xs.push(L * Math.cos(i / N * Math.PI)); for (let i = 1; i <= N; i++) arc.push(arc[i - 1] + Math.hypot(xs[i] - xs[i - 1], plan(xs[i]) - plan(xs[i - 1]))); const TT = arc[N];
  const uDe = x => { let i = 1; while (i < N && xs[i] > x) i++; const t = (xs[i - 1] - x) / (xs[i - 1] - xs[i]); return (arc[i - 1] + (arc[i] - arc[i - 1]) * t) / TT; };
  const malla = (nu, nv, f, uv, inv) => { const p = [], q = [], id = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i, j / nv)); q.push(...uv(i, j / nv)); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; inv ? id.push(a, a + 1, b, b, a + 1, b + 1) : id.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q, 2)); g.setIndex(id); g.computeVertexNormals(); return g; };
  const Y0 = .2, YM = 1.5, W = 2048, H = 560, py = y => (1 - (y - Y0) / (YM - Y0)) * H, px = x => uDe(x) * W;
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const color = '#d9dcdd', vid = '#10171b';
  const traza = (c, pts, r = 10) => { c.beginPath(); pts.forEach((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], X = q => [px(q[0]), py(q[1])]; const P = X(p), A = X(a), B = X(b); const k = (Q, d) => { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]); return [P[0] + (Q[0] - P[0]) / l * d, P[1] + (Q[1] - P[1]) / l * d]; }; const s = k(A, r), e = k(B, r); i ? c.lineTo(...s) : c.moveTo(...s); c.quadraticCurveTo(...P, ...e); }); c.closePath(); };
  const lado = lienzo(W, H, c => {
    c.fillStyle = color; c.fillRect(0, 0, W, H); c.fillStyle = '#1b1e20'; c.fillRect(0, py(.27), W, H);
    c.fillStyle = vid; traza(c, [[.74, .97], [.13, 1.34], [-.32, 1.385], [-.32, .97]]); c.fill(); traza(c, [[-.40, .97], [-.40, 1.385], [-1.02, 1.345], [-1.36, 1.13], [-1.30, 1.0]]); c.fill();
    c.strokeStyle = '#16191b'; c.lineWidth = 3; traza(c, [[.80, .93], [.78, .40], [.66, .32], [-.36, .32], [-.36, .95]], 14); c.stroke(); traza(c, [[-.36, .95], [-.36, .32], [-.82, .32], [-.98, .62], [-1.34, .95]], 14); c.stroke();
    c.strokeStyle = 'rgba(20,25,28,.28)'; c.lineWidth = 5; c.beginPath(); c.moveTo(px(1.55), py(.74)); c.lineTo(px(-1.75), py(.82)); c.stroke();
    for (const x of [-.18, -.95]) { c.fillStyle = '#8f9597'; c.fillRect(px(x) - 34, py(.85), 68, 13); }
    for (const x of [EJE, -EJE]) { c.fillStyle = '#0b0c0d'; c.beginPath(); c.ellipse(px(x), py(RA + .01), (px(x - .36) - px(x + .36)) / 2, (py(0) - py(.72)) / 2, 0, 0, 7); c.fill(); }
    // frente y cola: u cerca de 0 y de 1
    c.fillStyle = '#14171a'; c.fillRect(0, py(.60), px(1.985), py(.50) - py(.60)); c.fillRect(0, py(.44), px(1.96), py(.30) - py(.44)); c.fillStyle = '#c9ced0'; c.fillRect(0, py(.565), px(1.985), 5);
    traza(c, [[1.97, .56], [1.975, .67], [1.62, .76], [1.70, .60]], 8); c.fillStyle = '#eef4f6'; c.fill(); c.strokeStyle = '#30383b'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#58656b'; c.beginPath(); c.arc(px(1.86), py(.64), 13, 0, 7); c.fill();
    traza(c, [[-1.62, .92], [-1.965, .90], [-1.965, .72], [-1.70, .76]], 8); c.fillStyle = '#a80f14'; c.fill(); c.fillStyle = '#16191b'; c.fillRect(px(-1.9), py(.42), W, H);
  });
  const TW = 1024, TH = 512, tx = x => (1 - (x + L) / (2 * L)) * TW, tz = z => (z / 1.7 + .5) * TH;
  const techo = lienzo(TW, TH, c => { c.fillStyle = color; c.fillRect(0, 0, TW, TH); const q = (a, m = vid) => { c.fillStyle = m; c.beginPath(); a.forEach((p, i) => i ? c.lineTo(tx(p[0]), tz(p[1])) : c.moveTo(tx(p[0]), tz(p[1]))); c.fill(); }; q([[.90, -.70], [.14, -.55], [.14, .55], [.90, .70]]); q([[-1.24, -.54], [-1.70, -.62], [-1.70, .62], [-1.24, .54]]); q([[.95, -.72], [.90, -.72], [.90, .72], [.95, .72]], '#1b1e20'); c.strokeStyle = '#1b2023'; c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(tx(.95), tz(s * .72)); c.lineTo(tx(1.72), tz(s * .62)); c.stroke(); } c.strokeRect(tx(-1.74), tz(-.6), 3, tz(.6) - tz(-.6)); });
  const mt = t => new THREE.MeshPhysicalMaterial({ map: t, roughness: .32, metalness: .1, clearcoat: 1, clearcoatRoughness: .04, side: THREE.DoubleSide, shadowSide: THREE.FrontSide });
  const ml = mt(lado), mp = mt(techo), pon = (g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; auto.add(q); return q; };
  for (const s of [1, -1]) pon(malla(N, 26, (i, t) => { const x = xs[i], y = Y0 + (alto(x) - Y0) * t; return [x, y, s * Math.max(0, ancho(x, y))]; }, (i, t) => [arc[i] / TT, (alto(xs[i]) - Y0) * t / (YM - Y0)], s < 0), ml);
  pon(malla(N, 20, (i, t) => { const x = xs[i], h = alto(x), w = Math.max(0, ancho(x, h)), k = t * 2 - 1; return [x, h + (1 - k * k) * .045 * Math.min(1, w / .5), k * w]; }, (i, t) => { const x = xs[i], z = (t * 2 - 1) * ancho(x, alto(x)); return [1 - (x + L) / (2 * L), 1 - (z / 1.7 + .5)]; }, true), mp);
  pon(new THREE.BoxGeometry(3.5, .02, 1.45).translate(0, .21, 0), M.negro);
  for (const s of [1, -1]) { const e = pon(new THREE.SphereGeometry(.1, 20, 14).scale(.75, .75, 1.05), mp.clone()); e.material.map = null; e.material.color.set(color); e.position.set(.62, 1.02, s * .93); }
  for (const x of [EJE, -EJE]) for (const s of [1, -1]) {
    const g = new THREE.Group(), a = (q, m) => { const k = new THREE.Mesh(q, m); k.castShadow = k.receiveShadow = true; g.add(k); }; g.position.set(x, RA, s * .765);
    a(new THREE.LatheGeometry([[.2, -.095], [.27, -.1], [.298, -.08], [.305, -.05], [.305, .05], [.298, .08], [.27, .1], [.2, .095]].map(p => new THREE.Vector2(...p)), 48).rotateX(Math.PI / 2), M.caucho);
    a(new THREE.LatheGeometry([[.205, -.09], [.19, -.07], [.185, .06], [.205, .09], [.212, .09]].map(p => new THREE.Vector2(...p)), 48).rotateX(Math.PI / 2), M.aluminio);
    for (let i = 0; i < 5; i++) for (const d of [-.13, .13]) a(new THREE.BoxGeometry(.165, .026, .022).translate(.115, 0, s * .062).rotateZ(i * 1.2566 + d), M.aluminio); a(new THREE.CylinderGeometry(.045, .045, .03, 20).rotateX(Math.PI / 2).translate(0, 0, s * .066), M.aluminio); a(new THREE.CylinderGeometry(.13, .13, .02, 28).rotateX(Math.PI / 2), M.aceroOsc);
    auto.add(g); ruedasA.push(g);
  }
  auto.visible = false; return auto;
}
// ubica el auto con las dos ruedas apoyadas sobre un recorrido de puntos
export function ubicarAuto(pts, a, ant) {
  const en = d => { for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); if (d <= l || i === pts.length - 1) return pts[i - 1].clone().lerp(pts[i], d / l); d -= l; } };
  const f = en(a), r = en(a + EJE * 2), m = f.clone().add(r).multiplyScalar(.5); auto.position.copy(m); auto.rotation.z = Math.atan2(f.y - r.y, f.x - r.x); for (const g of ruedasA) g.rotation.z += (a - ant) / RA;
  return V(1.93, .34, 0).applyAxisAngle(V(0, 0, 1), auto.rotation.z).add(m); // punto de enganche
}
