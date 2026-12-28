// Vehículos de la vitrina. Cada uno: origen en el piso, centro del largo, frente hacia +x.
import { THREE, raiz, parts } from './base.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { giros } from './chasis.js';
import { realzar } from './efectos.js?v=5';
// el Hino usa sus propios archivos, con sus propias piezas y materiales
import * as HB from '../hino/base.js';
import { chasis as hChasis, giros as hGiros } from '../hino/chasis.js';
import { cabina as hCabina } from '../hino/cabina.js';
import { motor as hMotor, caja as hCaja } from '../hino/motor.js';
import { plancha as hPlancha, moverPlancha as hMover } from '../hino/plancha.js';

// copia liviana de un camión para la vitrina: lo que se ve por fuera, unido por material
function copia(raiz, parts, giros) {
  const G = new THREE.Group(), I = new THREE.Group(); I.position.x = 2.6; G.add(I); raiz.updateMatrixWorld(true); const inv = raiz.matrixWorld.clone().invert(), eje = [...giros.ruedasD, ...giros.ruedasT], sacos = new Map([[null, new Map()]]), fuera = new Set(['Motor', 'Caja de cambios']); for (const r of eje) sacos.set(r, new Map());
  for (const p of parts) if (!fuera.has(p.sis)) for (const me of p.meshes) if (!me.isInstancedMesh) { let o = me, r = null; while ((o = o.parent)) if (sacos.has(o)) { r = o; break; } const m = me.userData.m, b = sacos.get(r); if (!b.has(m)) b.set(m, []); b.get(m).push(me.geometry.clone().applyMatrix4(inv.clone().multiply(me.matrixWorld))); }
  const ruedas = [], pv = new THREE.Vector3(); for (const [r, b] of sacos) { if (!b.size) continue; const g = new THREE.Group(); if (r) { r.getWorldPosition(pv).applyMatrix4(inv); g.position.copy(pv); ruedas.push(g); } I.add(g); for (const [m, l] of b) { const q = mergeGeometries(l); if (r) q.translate(-pv.x, -pv.y, -pv.z); const me = new THREE.Mesh(q, m); me.castShadow = !m.transparent; me.receiveShadow = true; me.renderOrder = m.transparent ? 2 : 0; g.add(me); } }
  return { g: G, ruedas };
}
const delivery = () => ({ ...copia(raiz, parts, giros), ra: .383, xf: 2.6, xr: -2.0, frente: 3.9, L: 7.8, W: 1.1, H: 2.4, foco: [3.85, .9, .74] });
function hino() {
  const M = HB.M; for (const k in M) { if (!['vidrio', 'faro', 'cromo'].includes(k)) realzar(M[k], { pintura: ['pintura', 'lateral', 'rojo'].includes(k) }); if (!M[k].transparent) { M[k].side = THREE.DoubleSide; M[k].shadowSide = THREE.FrontSide; } }
  hChasis(); hMotor(); hCaja(); hCabina(); hPlancha(); for (const p of HB.parts) p.cerrar(); hMover(0, 0);
  const c = copia(HB.raiz, HB.parts, hGiros); for (const p of HB.parts) for (const m of p.meshes) m.geometry.dispose(); // las piezas sueltas solo hacen falta en su visor
  return { ...c, ra: .383, xf: 2.6, xr: -1.6, frente: 3.73, L: 7.45, W: 1.05, H: 2.3, foco: [3.72, .8, .80] };
}

const LIBRES = 4;
export function crearFlota() {
  const f = [
    { id: 'delivery', nombre: 'Volkswagen Delivery 9.180', sub: 'Con plancha hidráulica', R: 4.55, ...delivery() },
    { id: 'hino', nombre: 'Hino 300 816', sub: 'Con plancha hidráulica', R: 4.55, visor: '../hino/index.html?volver', ...hino() },
    // lugares libres: para sumar un móvil, reemplazar uno por su modelo
    ...Array.from({ length: LIBRES }, (_, i) => ({ id: `libre${i + 3}`, vacia: true, nombre: `Plataforma ${i + 3}`, sub: 'Vacía, lista para un móvil', R: 4, g: new THREE.Group(), ruedas: [], ra: 1, xf: 1, xr: -1, frente: 1, L: 4, W: 1, H: 1 })),
  ];
  for (const v of f) {
    if (v.vacia) { v.toca = new THREE.Mesh(new THREE.CylinderGeometry(v.R, v.R, .3, 32)); v.toca.visible = false; v.g.add(v.toca); continue; }
    // caja invisible para tocarlo y sombra de contacto
    const alt = v.H; v.toca = new THREE.Mesh(new THREE.BoxGeometry(v.L, alt, v.W * 2.1).translate(0, alt / 2, 0)); v.toca.visible = false; v.g.add(v.toca);
    const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d'), k = 512 / (v.L * 1.18), X = q => 256 + q * k; x.filter = 'blur(16px)'; x.fillStyle = '#000'; x.fillRect(46, 44, 420, 104); x.filter = 'blur(7px)'; for (const q of [v.xf, v.xr]) for (const Y of [40, 124]) x.fillRect(X(q) - .3 * k, Y, .6 * k, 28);
    v.apoyo = new THREE.Mesh(new THREE.PlaneGeometry(v.L * 1.18, v.W * 2.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .8, depthWrite: false })); v.apoyo.rotation.x = -Math.PI / 2; v.apoyo.position.y = .008; v.apoyo.renderOrder = 1; v.g.add(v.apoyo);
  }
  return f;
}
