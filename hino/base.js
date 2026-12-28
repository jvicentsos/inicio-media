// Base del modelo: materiales, piezas, tornillería y formas.
// Unidades: metros. x = largo (frente +), y = alto, z = ancho (derecha +). Eje delantero en x = 0, piso en y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const mat = (color, metalness, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
export const M = {
  pintura: new THREE.MeshPhysicalMaterial({ color: '#0d479f', metalness: .3, roughness: .42, clearcoat: 1, clearcoatRoughness: .04 }),
  rojo: new THREE.MeshPhysicalMaterial({ color: '#c3161c', metalness: 0, roughness: .4, clearcoat: .8, clearcoatRoughness: .15 }),
  lateral: new THREE.MeshPhysicalMaterial({ color: '#0d479f', metalness: .2, roughness: .45, clearcoat: .9, clearcoatRoughness: .12 }),
  diamante: mat('#868d91', .9, .46),
  negro: mat('#17191a', .3, .55),
  chasis: mat('#1e2122', .45, .5),
  plastico: mat('#202324', 0, .72),
  plastGris: mat('#5c6265', 0, .75),
  acero: mat('#b4babd', 1, .34),
  aceroOsc: mat('#6d7376', 1, .45),
  maquinado: mat('#d6dadb', 1, .2),
  fundicion: mat('#4a5052', .7, .62),
  aluminio: mat('#a9afb1', .9, .48),
  cromo: mat('#f2f4f5', 1, .07),
  laton: mat('#b88f3e', 1, .32),
  cobre: mat('#b36a43', 1, .35),
  caucho: mat('#1a1b1b', 0, .9),
  manguera: mat('#131415', 0, .6),
  chapa: mat('#9da4a6', .85, .42),
  tela: mat('#33383b', 0, .95),
  telaClara: mat('#5e666a', 0, .95),
  vidrio: new THREE.MeshPhysicalMaterial({ color: '#8fa6a6', metalness: 0, roughness: .04, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }),
  faro: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, transparent: true, opacity: .32, depthWrite: false }),
  luzB: mat('#fdfdf6', 0, .3, { emissive: '#fffbe8', emissiveIntensity: .6 }),
  luzR: mat('#d01616', 0, .25, { emissive: '#7c0000', emissiveIntensity: .5 }),
  luzA: mat('#f08a12', 0, .25, { emissive: '#8a4300', emissiveIntensity: .5 }),
  amarillo: mat('#d9b417', 0, .5),
  azulU: mat('#2262b0', 0, .5),
  filtro: mat('#e9e6da', 0, .7),
  papel: mat('#d8c38c', 0, .95),
  cable: mat('#8d9395', .9, .5),
  zinc: mat('#c4c6bd', 1, .36),
  perno: mat('#3b3f41', .85, .42),
};
for (const k in M) M[k].name = k;
// chapa semilla de melón: relieve dibujado, en metros
{ const c = document.createElement('canvas'), n = 128; c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#404040'; x.fillRect(0, 0, n, n); x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round'; const l = (a, b, d) => { for (const i of [-n, 0, n]) for (const j of [-n, 0, n]) { x.beginPath(); x.moveTo(a - 17 + i, b - 17 * d + j); x.lineTo(a + 17 + i, b + 17 * d + j); x.stroke(); } }; l(32, 32, 1); l(96, 96, 1); l(96, 32, -1); l(32, 96, -1);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.anisotropy = 16; M.diamante.bumpMap = t; M.diamante.bumpScale = .9; M.diamante.userData.uv = true; }

export const parts = [];       // todas las piezas
export const explotables = []; // grupos que se separan en el despiece
export const FAM = { hex: 'Tornillo hexagonal', allen: 'Tornillo Allen', tuerca: 'Tuerca', remache: 'Remache', phil: 'Tornillo Phillips' };
const LLAVE = { 5: 8, 6: 10, 8: 13, 10: 16, 12: 18, 14: 21, 16: 24, 18: 27, 20: 30, 22: 34 };
const ALLEN = { 5: 4, 6: 5, 8: 6, 10: 8, 12: 10, 14: 12, 16: 14 };
export const herramienta = (k, d) => k === 'remache' ? 'No se afloja: se perfora' : k === 'phil' ? 'Destornillador Phillips PH2' : k === 'allen' ? `Llave Allen de ${ALLEN[d] || d} mm` : `Llave de ${LLAVE[d] || Math.round(d * 1.5)} mm`;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DIR = { x: [1, 0, 0], '-x': [-1, 0, 0], y: [0, 1, 0], '-y': [0, -1, 0], z: [0, 0, 1], '-z': [0, 0, -1] };
const dirV = d => Array.isArray(d) ? V(...d).normalize() : V(...DIR[d]);
const YA = V(0, 1, 0);

// ---- geometría de tornillos (diámetro 1, eje +y hacia afuera, asiento en y = 0) ----
const rosca = (largo) => {
  const p = [new THREE.Vector2(.0001, -largo), new THREE.Vector2(.36, -largo)];
  const n = 9;
  for (let i = 0; i <= n; i++) { const y = -largo + .08 + (largo - .5) * i / n; p.push(new THREE.Vector2(.5, y), new THREE.Vector2(.41, y + (largo - .5) / n / 2)); }
  p.push(new THREE.Vector2(.5, -.3), new THREE.Vector2(.5, 0));
  return new THREE.LatheGeometry(p, 9);
};
const quitar = (g, uv) => { const h = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(h.attributes)) if (a !== 'position' && a !== 'normal' && !(uv === true && a === 'uv')) h.deleteAttribute(a); return h; };
const cilG = (r1, r2, h, y, s = 12) => new THREE.CylinderGeometry(r1, r2, h, s).translate(0, y, 0);
const unir = a => mergeGeometries(a.map(g => quitar(g)));
const GEO = {
  hex: unir([cilG(1.05, 1.05, .16, .08, 16), cilG(.86, .86, .6, .46, 6), cilG(.6, .8, .06, .79, 6), rosca(2.6)]),
  allen: unir([cilG(.8, .8, .9, .45, 14), new THREE.TorusGeometry(.56, .16, 5, 14).rotateX(Math.PI / 2).translate(0, .92, 0), rosca(2.6)]),
  tuerca: unir([cilG(1.1, 1.1, .16, .08, 16), cilG(.88, .88, .85, .58, 6), cilG(.5, .5, 1.5, .75, 10)]),
  remache: unir([new THREE.SphereGeometry(.95, 10, 5, 0, 6.2832, 0, 1.5708).scale(1, .62, 1), cilG(.5, .5, 1.4, -.7, 8)]),
  phil: unir([new THREE.SphereGeometry(.95, 10, 5, 0, 6.2832, 0, 1.5708).scale(1, .55, 1), rosca(2.2)]),
};

export class Pieza {
  constructor(nombre, sis, info, o = {}) {
    Object.assign(this, { nombre, sis, info, dato: o.dato || '', shell: !!o.shell, tornillos: [], id: parts.length });
    this.g = new THREE.Group(); this.i = new THREE.Group(); this.g.add(this.i);
    this.base = V(...(o.pos || [0, 0, 0])); this.g.position.copy(this.base);
    this.ex = V(...(o.ex || [0, 0, 0]));
    this.escala = o.escala; this.geos = new Map(); this.meshes = []; this.oculta = false; this.off = V(0, 0, 0);
    (o.en || raiz).add(this.g); parts.push(this); explotables.push(this);
  }
  add(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    g = quitar(g, !!m.userData.uv);
    if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    g.translate(x, y, z);
    if (!this.geos.has(m)) this.geos.set(m, []);
    this.geos.get(m).push(g); return this;
  }
  box(w, h, d, m, x, y, z, r = 0, rx = 0, ry = 0, rz = 0) {
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    return this.add(r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
  }
  cil(r, l, eje, m, x, y, z, o = {}) {
    const g = new THREE.CylinderGeometry(o.r2 ?? r, r, l, o.s || 28, 1, !!o.abierto);
    if (eje === 'x') g.rotateZ(-Math.PI / 2); else if (eje === 'z') g.rotateX(Math.PI / 2);
    return this.add(g, m, x, y, z, o.rx || 0, o.ry || 0, o.rz || 0);
  }
  // perfil [radio, avance] girado alrededor del eje
  torno(pts, eje, m, x, y, z, s = 40) {
    const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], .00001), p[1])), s);
    if (eje === 'x') g.rotateZ(-Math.PI / 2); else if (eje === 'z') g.rotateX(Math.PI / 2);
    return this.add(g, m, x, y, z);
  }
  toro(R, r, eje, m, x, y, z, o = {}) {
    const g = new THREE.TorusGeometry(R, r, o.r || 10, o.s || 40, o.arco || Math.PI * 2);
    if (o.giro) g.rotateZ(o.giro);
    if (eje === 'x') g.rotateY(Math.PI / 2); else if (eje === 'y') g.rotateX(Math.PI / 2);
    return this.add(g, m, x, y, z);
  }
  tubo(pts, r, m, o = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), !!o.cerrado, 'catmullrom', o.t ?? .35);
    return this.add(new THREE.TubeGeometry(c, o.n || Math.max(8, pts.length * 9), r, o.s || 10, !!o.cerrado), m);
  }
  // tramo recto entre dos puntos
  barra(a, b, r, m, o = {}) {
    const p = V(...a), q = V(...b), d = q.clone().sub(p), g = new THREE.CylinderGeometry(o.r2 ?? r, r, d.length(), o.s || 14);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(YA, d.normalize()));
    const c = p.add(q).multiplyScalar(.5); return this.add(g, m, c.x, c.y, c.z);
  }
  // figura plana en x-y con espesor en z
  ext(shape, e, m, x = 0, y = 0, z = 0, o = {}) {
    if (Array.isArray(shape)) shape = poli(shape, o.r || 0);
    const b = o.bisel || 0;
    const g = new THREE.ExtrudeGeometry(shape, { depth: e - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: o.c || 14 });
    g.translate(0, 0, -(e - 2 * b) / 2);
    return this.add(g, m, x, y, z, o.rx || 0, o.ry || 0, o.rz || 0);
  }
  torn(x, y, z, dir, d = 10, k = 'hex', m) { this.tornillos.push({ p: V(x, y, z), d: d / 1000, D: d, v: dirV(dir), k, m }); return this; }
  fila(a, b, n, dir, d = 10, k = 'hex') { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : .5; this.torn(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, dir, d, k); } return this; }
  corona(x, y, z, dir, R, n, d = 10, k = 'hex', g0 = 0) {
    const v = dirV(dir), a = Math.abs(v.y) > .9 ? V(1, 0, 0) : YA.clone(), u = a.clone().cross(v).normalize(), w = v.clone().cross(u);
    for (let i = 0; i < n; i++) { const t = g0 + i / n * Math.PI * 2; this.torn(x + (u.x * Math.cos(t) + w.x * Math.sin(t)) * R, y + (u.y * Math.cos(t) + w.y * Math.sin(t)) * R, z + (u.z * Math.cos(t) + w.z * Math.sin(t)) * R, dir, d, k); } return this;
  }
  cerrar() {
    if (this.escala) { for (const gs of this.geos.values()) for (const g of gs) g.scale(...this.escala); for (const t of this.tornillos) t.p.multiply(V(...this.escala)); }
    for (const [m, gs] of this.geos) {
      const me = new THREE.Mesh(mergeGeometries(gs), m); me.userData = { pieza: this, m };
      me.castShadow = !m.transparent; me.receiveShadow = true; this.i.add(me); this.meshes.push(me);
    }
    this.geos = null;
    const porK = {};
    this.tornillos.forEach((t, n) => { t.n = n; (porK[t.k] ||= []).push(t); });
    for (const k in porK) {
      const l = porK[k], m = k === 'remache' || k === 'allen' ? M.perno : M.zinc;
      const im = new THREE.InstancedMesh(GEO[k], m, l.length); im.userData = { pieza: this, m, lista: l, k };
      im.castShadow = false; im.receiveShadow = true; this.i.add(im); this.meshes.push(im);
    }
    this.sacar(0);
  }
  // los tornillos salen de su agujero al desarmar
  sacar(e) {
    const q = new THREE.Quaternion(), s = V(1, 1, 1), p = V(0, 0, 0), mx = new THREE.Matrix4();
    for (const me of this.meshes) if (me.isInstancedMesh) {
      me.userData.lista.forEach((t, n) => { q.setFromUnitVectors(YA, t.v); s.setScalar(t.d); p.copy(t.p).addScaledVector(t.v, e * (.03 + t.d * 4)); me.setMatrixAt(n, mx.compose(p, q, s)); });
      me.instanceMatrix.needsUpdate = true; me.computeBoundingSphere(); me.computeBoundingBox();
    }
  }
}

export const raiz = new THREE.Group();
// conjunto con punto de giro: los hijos se escriben en coordenadas del camión
export function conjunto(en, pivote = [0, 0, 0], ex = [0, 0, 0]) {
  const o = new THREE.Group(), i = new THREE.Group(); o.add(i); i.position.set(-pivote[0], -pivote[1], -pivote[2]);
  const s = new THREE.Group(); s.position.set(...pivote); s.add(o); (en || raiz).add(s);
  explotables.push({ g: s, base: V(...pivote), ex: V(...ex) });
  return { giro: o, en: i };
}
// conjunto con origen propio
export function grupo(en, pos, ex = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...pos); (en || raiz).add(g); explotables.push({ g, base: V(...pos), ex: V(...ex) }); return g; }

export function poli(pts, r = 0) {
  const s = new THREE.Shape(), n = pts.length;
  if (!r) { s.setFromPoints(pts.map(p => new THREE.Vector2(p[0], p[1]))); return s; }
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], rr = b[2] ?? r;
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(rr, la * .48, lc * .48);
    const p = [b[0] + (a[0] - b[0]) / la * k, b[1] + (a[1] - b[1]) / la * k], q = [b[0] + (c[0] - b[0]) / lc * k, b[1] + (c[1] - b[1]) / lc * k];
    i ? s.lineTo(...p) : s.moveTo(...p); s.quadraticCurveTo(b[0], b[1], ...q);
  }
  s.closePath(); return s;
}
export function circulo(x, y, r) { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p; }
export function disco(r, agujeros = []) { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2); for (const [x, y, q] of agujeros) s.holes.push(circulo(x, y, q)); return s; }
export function engranaje(z, re, rp, ri) {
  const s = new THREE.Shape(), a = Math.PI * 2 / z;
  for (let i = 0; i < z; i++) for (const [f, r] of [[-.27, rp], [-.13, re], [.13, re], [.27, rp]]) { const t = (i + f) * a, x = Math.cos(t) * r, y = Math.sin(t) * r; i || f > -.27 ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath(); if (ri) s.holes.push(circulo(0, 0, ri)); return s;
}
// polea o rueda dentada con eje en x
export const EJEX = { ry: Math.PI / 2 };
export { THREE, V };
