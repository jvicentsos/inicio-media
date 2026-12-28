import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { raiz, parts, explotables, M, FAM, herramienta } from './base.js';
import { chasis, giros } from './chasis.js';
import { motor, caja, mover, MARCHAS, cardan, motorG, cajaG } from './motor.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { U, realzar, copiarFx, pisoFx, texturasPiso, reflejar, crearFinal } from './efectos.js?v=5';
import { crearFlota } from './flota.js?v=6';
import { auto, crearAuto, ubicarAuto } from './auto.js';
import { cabina, volcar, puertas, volante } from './cabina.js';
import { plancha, moverPlancha, girarTambor, enPlancha, palancas, tramoCable } from './plancha.js';

const $ = id => document.getElementById(id), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const paso = t => new Promise(r => { $('cargaTxt').textContent = t; setTimeout(r, 30); });
const E = { desp: 0, trans: 0, corte: 0, cab: 0, pue: 0, dz: 0, inc: 0, dir: 0, rpm: 0, marcha: 'N' }, V = { ...E }; // pedido y valor actual
let rend, esc, cam, orb, sol, sel = null, aislado = null, sucio = true, andar = false, vuelo = null, materialesSucios = true, manejar = false, mano = false, luces = false, noche = false, fx = null, nivel = 2, ritmo = 16, muestras = 0, resto = 0, quieta = 0, fina = false, fondo = null, pisoM = null, texPiso = null;
let vit = null; // vitrina: camión sobre la plataforma giratoria (index.html?vitrina)
const conVitrina = new URLSearchParams(location.search).has('vitrina'), rayas = [];
const plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1.6), ocultos = new Set();

iniciar().catch(e => { console.error(e); $('cargaTxt').textContent = 'No se pudo abrir el modelo 3D en este navegador. Probá con Chrome o Edge actualizado.'; });

async function iniciar() {
  const cv = $('lienzo'); rend = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  const chico = matchMedia('(max-width:820px)').matches; rend.setPixelRatio(Math.min(devicePixelRatio, chico ? 1.6 : 2));
  rend.shadowMap.enabled = true; rend.shadowMap.autoUpdate = false; rend.shadowMap.type = THREE.PCFShadowMap; rend.toneMapping = THREE.ACESFilmicToneMapping; rend.toneMappingExposure = 1;
  esc = new THREE.Scene(); esc.background = fondo = new THREE.Color('#1c2733'); esc.fog = new THREE.FogExp2('#6d6f6c', 0);
  await paso('Trayendo la luz del galpón'); await ambiente();
  cam = new THREE.PerspectiveCamera(42, 1, .02, 90); orb = new OrbitControls(cam, cv); orb.enableDamping = true; orb.dampingFactor = .08; orb.minDistance = .06; orb.maxDistance = 24; orb.zoomToCursor = true; orb.addEventListener('change', () => sucio = true); orb.addEventListener('start', () => vuelo = null);
  sol = new THREE.DirectionalLight('#fff1dd', 2.0); sol.position.set(3, 11, -6); sol.target.position.set(-3, 0, 0); sol.castShadow = true; sol.shadow.mapSize.set(chico ? 1024 : 2048, chico ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 26 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .02; sol.shadow.radius = 3.5; esc.add(sol, sol.target);
  const l2 = new THREE.DirectionalLight('#dce8f2', .35); l2.position.set(4, 5, 9); esc.add(l2); const bajo = new THREE.DirectionalLight('#e4ebf2', 1.0); bajo.position.set(-1, -8, 2); esc.add(bajo);
  taller();
  for (const k in M) if (!['vidrio', 'faro', 'cromo'].includes(k)) realzar(M[k], { pintura: ['pintura', 'azul', 'rojo'].includes(k), sss: { luzR: .45, luzA: .45, luzB: .2, filtro: .16, papel: .16, tela: .05, telaClara: .06 }[k] || 0 });
  for (const k in M) if (!M[k].transparent) { M[k].side = THREE.DoubleSide; M[k].shadowSide = THREE.FrontSide; }
  await document.fonts.load('italic 700 40px Barlow').catch(() => {});
  await paso('Armando chasis, ejes y ruedas'); chasis();
  await paso('Armando motor y caja'); motor(); caja();
  await paso('Armando cabina'); cabina();
  await paso('Armando plancha hidráulica'); plancha(); crearAuto(); raiz.add(auto);
  await paso('Colocando tornillos'); parts.forEach((p, i) => { p.id = i; }); for (const p of parts) p.cerrar(); esc.add(raiz);
  mover(0, 0, 'N'); moverPlancha(0, 0); armarLuces(); calidad(chico);
  const nt = parts.reduce((a, p) => a + p.tornillos.length, 0); $('nPiezas').textContent = parts.length.toLocaleString('es-AR'); $('nTorn').textContent = nt.toLocaleString('es-AR');
  lista(); controles(); toque(cv); arrastreVitrina(cv); caminar(cv); medir(); addEventListener('resize', medir); ir('ext', true); if (conVitrina) { panel(false); $('bVitrina').hidden = false; document.body.classList.add('conVolver'); $('bVitrina').onclick = volver; $('bElegir').onclick = elegirCamion; $('cargaTxt').textContent = 'Acomodando los vehículos en las plataformas'; await new Promise(r => setTimeout(r, 30)); entrarVitrina(); }
  await paso('Listo'); $('carga').classList.add('fuera'); setTimeout(() => $('carga').remove(), 500);
  window.__camion = { cam, orb, E, V, parts, rend, ir, elegir, esc, raiz, auto, get vit() { return vit; }, get fx() { return fx; }, get nivel() { return nivel; }, get ritmo() { return ritmo; }, get flota() { return flota; }, U, irA, cuadro, encuadrarV: ubicarVitrina }; let t0 = performance.now(); rend.setAnimationLoop(t => { const dt = Math.min(.05, (t - t0) / 1000); t0 = t; if (vit?.f === 'fuera') return; if (vit) { resto += dt; if (resto < 1 / 64) return; cuadro(resto); resto = 0; } else cuadro(dt); });
}
// fotografía real de un galpón (Poly Haven, dominio público) como luz, reflejos y fondo
async function ambiente() {
  const pm = new THREE.PMREMGenerator(rend);
  try {
    const uri = (await import('https://cdn.jsdelivr.net/npm/@pmndrs/assets@1.7.0/hdri/warehouse.exr.js')).default, bin = atob(uri.slice(uri.indexOf(',') + 1)), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    const d = new EXRLoader().parse(b.buffer), t = new THREE.DataTexture(d.data, d.width, d.height, d.format, d.type); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    esc.environment = pm.fromEquirectangular(t).texture; fondo = esc.background = esc.environment; esc.backgroundBlurriness = .28;
  } catch (e) { console.warn('Ambiente simple', e); esc.environment = pm.fromScene(new RoomEnvironment(), .03).texture; }
  luzAmbiente();
}
function luzAmbiente() { esc.environmentIntensity = noche ? .2 : .95; esc.backgroundIntensity = vit ? 1 : noche ? .05 : .62; if (vit) esc.environmentIntensity = .5; if (sol) sol.intensity = vit ? 2.3 : noche ? .3 : 2.0; esc.traverse(o => { if (o.isDirectionalLight && o !== sol) o.intensity = (o.userData.i ??= o.intensity) * (vit ? .3 : noche ? .08 : 1); }); sucio = true; }
function calidad(chico) { if (chico) return; try { fx = crearFinal(rend, esc, cam); fx.nie.uniforms.uD.value = .004; fx.nie.uniforms.uCol.value.set('#c9cdd0'); fx.bri.strength = .16; } catch (e) { console.warn(e); fx = null; } }
let pisoG = null;
function taller() {
  // piso de hormigón: se ve solo desde arriba, así se puede mirar el camión desde abajo
  const n = 1024, lz = f => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d')); return new THREE.CanvasTexture(c); }, az = (a, b) => a + Math.random() * (b - a);
  const nube = (x, k, r0, r1, al) => { for (let i = 0; i < k; i++) { const r = az(r0, r1), X = az(0, n), Y = az(0, n), v = Math.random() > .5 ? 255 : 0; for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { if (X + dx + r < 0 || X + dx - r > n || Y + dy + r < 0 || Y + dy - r > n) continue; const g = x.createRadialGradient(X + dx, Y + dy, 0, X + dx, Y + dy, r); g.addColorStop(0, `rgba(${v},${v},${v},${al})`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(X + dx - r, Y + dy - r, r * 2, r * 2); } } };
  const t = lz(x => { x.fillStyle = '#63676a'; x.fillRect(0, 0, n, n); nube(x, 50, 90, 300, .035); nube(x, 900, 2, 14, .06); x.strokeStyle = 'rgba(20,22,24,.55)'; x.lineWidth = 3; x.strokeRect(0, 0, n, n); }), [nm, ru] = texPiso = texturasPiso();
  t.colorSpace = THREE.SRGBColorSpace; for (const q of [t, ru]) { q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(20, 20); q.anisotropy = 16; }
  const al = lz(x => { const g = x.createRadialGradient(n / 2, n / 2, n * .2, n / 2, n / 2, n * .5); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, n, n); });
  const p = pisoG = new THREE.Mesh(new THREE.CircleGeometry(48, 80), pisoM = pisoFx(new THREE.MeshStandardMaterial({ map: t, roughnessMap: ru, roughness: 1, normalMap: nm, normalScale: new THREE.Vector2(.35, .35), metalness: 0, envMapIntensity: .6, alphaMap: al, transparent: true }))); p.userData.piso = true; p.rotation.x = -Math.PI / 2; p.position.x = -3; p.receiveShadow = true; p.renderOrder = -5; esc.add(p);
  const ln = new THREE.MeshStandardMaterial({ color: '#d9c04a', roughness: .8 }); for (const z of [-2.1, 2.1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(12.5, .09), ln); m.rotation.x = -Math.PI / 2; m.position.set(-3.6, .004, z); m.receiveShadow = true; esc.add(m); rayas.push(m); }
}

// ---------- vitrina: varias plataformas que se mueven arrastrando ----------
const CX = -2.6, HP = .2, RAMPA = 1.7, RONDA = 10.6; // RONDA: radio del círculo de plataformas
let salon = null, flota = null, simple = null, arr = null;
function crearSalon() {
  salon = new THREE.Group(); esc.add(salon); flota = crearFlota(); const [nm, ru] = texPiso;
  const borde = realzar(new THREE.MeshStandardMaterial({ color: '#11161b', roughness: .4, metalness: .7, side: THREE.DoubleSide })), chapa = realzar(new THREE.MeshStandardMaterial({ color: '#4a535b', roughness: .5, metalness: .7 }));
  flota.forEach((v, i) => {
    const R = v.R, g = v.p = new THREE.Group(), gira = v.gira = new THREE.Group(); salon.add(g); g.add(gira); const led = v.led = new THREE.MeshStandardMaterial({ color: '#0d3f8a', emissive: '#2f86ff', emissiveIntensity: 3 });
    const m = (geo, mat, y, pa = gira) => { const o = new THREE.Mesh(geo, mat); o.position.y = y; o.receiveShadow = true; pa.add(o); return o; };
    const tapa = v.tapa ??= pisoFx(new THREE.MeshStandardMaterial({ color: '#12161b', roughness: .24, metalness: .4, normalMap: nm, normalScale: new THREE.Vector2(.025, .025) }), true); m(new THREE.CircleGeometry(R, 128).rotateX(-Math.PI / 2), tapa, HP); m(new THREE.CylinderGeometry(R, R, HP, 128, 1, true), borde, HP / 2, g);
    // marcas radiales: dejan ver que la plataforma gira
    for (let j = 0; j < 36; j++) { const l = j % 3 ? .16 : .42, o = m(new THREE.BoxGeometry(l, .004, .025), chapa, HP), a = j * Math.PI / 18; o.position.x = Math.cos(a) * (R - .16 - l / 2); o.position.z = -Math.sin(a) * (R - .16 - l / 2); o.rotation.y = a; }
    m(new THREE.TorusGeometry(R, .02, 8, 160).rotateX(Math.PI / 2), led, HP - .03, g); m(new THREE.TorusGeometry(R + .05, .013, 6, 160).rotateX(Math.PI / 2), led, .012, g);
    const an = v.L > 5 ? 2.9 : 2.5, s = new THREE.Shape(); s.moveTo(R - .35, 0); s.lineTo(R - .35, HP - .003); s.lineTo(R, HP - .003); s.lineTo(R + RAMPA, .004); s.lineTo(R + RAMPA, 0); s.closePath(); m(new THREE.ExtrudeGeometry(s, { depth: an, bevelEnabled: false }), borde, 0, g).position.z = -an / 2;
    for (const z of [-1, 1]) { const o = m(new THREE.BoxGeometry(Math.hypot(RAMPA, HP), .01, .028), led, HP / 2 + .004, g); o.position.x = R + RAMPA / 2; o.position.z = z * (an / 2 - .05); o.rotation.z = -Math.atan2(HP, RAMPA); } for (let j = 1; j < 8; j++) m(new THREE.BoxGeometry(.03, .008, an - .3), chapa, HP * (1 - j / 8) + .003, g).position.x = R + RAMPA * j / 8;
    v.g.position.y = HP; v.g.rotation.y = -.68; g.add(v.g);
  });
  $('vitPuntos').replaceChildren(...flota.map((v, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', v.nombre); b.onclick = () => irA(i); return b; })); document.querySelector('.vm').hidden = flota.length < 2; // con un solo vehículo, arrastrar gira la plataforma
}
const vuelta = i => { const n = flota.length, d = i - vit.pos; return ((d + n / 2) % n + n) % n - n / 2; }, activo = () => flota[vit.i];
function irA(i) { if (vit?.f !== 'quieta') return; const d = vuelta(i); vit.meta = Math.round(vit.pos + d); nombrar(((i % flota.length) + flota.length) % flota.length); }
const mover1 = s => { if (vit?.f === 'quieta') { vit.meta = Math.round(vit.meta) + s; nombrar(((vit.meta % flota.length) + flota.length) % flota.length); } };
function nombrar(i) { vit.i = i; const v = flota[i]; $('vitNom').textContent = v.nombre; $('vitSub').textContent = v.sub; $('bElegir').style.visibility = v.vacia ? 'hidden' : ''; [...$('vitPuntos').children].forEach((b, j) => b.setAttribute('aria-current', j === i)); }
const altura = (x, R) => x < R ? HP : x > R + RAMPA ? 0 : HP * (1 - (x - R) / RAMPA);
function ubicarVitrina(cab = 0) {
  flota.forEach((v, i) => {
    const o = vuelta(i), c = Math.max(0, 1 - Math.abs(o)), an = o * Math.PI * 2 / flota.length; v.p.position.set(CX - RONDA * (1 - Math.cos(an)), 0, -RONDA * Math.sin(an)); v.led.emissiveIntensity = .7 + 2.6 * c;
    const a = v === activo() && vit.f !== 'quieta' ? vit.a : -.68 + (v === activo() ? vit.mano : 0) + (quieto ? 0 : Math.sin(vit.reloj * .45 + i * 1.7) * .09), d = v === activo() ? vit.d : 0, f = altura(d + v.xf, v.R), t = altura(d + v.xr, v.R); v.g.position.set(d, t + (f - t) * -v.xr / (v.xf - v.xr), 0); v.g.rotation.set(0, a, Math.asin((f - t) / (v.xf - v.xr)) + (v === activo() ? cab : 0)); v.gira.rotation.y = a;
    U.uPl.value[i].set(v.p.position.x, v.p.position.z, v.R, .35 + .65 * c);
  });
  sol.position.set(CX + 5.5 + vit.d, 11, -5); sol.target.position.set(CX + vit.d, 0, 0); rend.shadowMap.needsUpdate = true; sucio = true; camaraVitrina();
}
function camaraVitrina() {
  let R = 0, s = 0; flota.forEach((v, i) => { const c = Math.max(0, 1 - Math.abs(vuelta(i))); R += v.R * c; s += c; }); R /= s || 1; const t = Math.tan(cam.fov / 2 * Math.PI / 180), D = Math.max(R * 1.62 + 3.6, R * .82 / (t * cam.aspect) + 2); vit.D = D; const G = Math.min(25, Math.max(D * 1.15, (RONDA * .87 + 1.6) / (t * cam.aspect) - RONDA / 2)), k = vit.k, mz = (a, b) => a + (b - a) * k, X = mz(G, D); esc.fog.density = (fx && nivel ? .03 : .034) * Math.min(1, 10.9 / X); const alto = cam.aspect < .8 ? .25 : .72;
  cam.position.set(CX + X, mz(1.2 + G * .34, 1.35 + D * .075), 0); orb.target.set(CX - 2.5 * (1 - k), mz(-.3, alto), 0); // k: 0 se ve toda la ronda, 1 el móvil elegido
  cam.lookAt(orb.target); cam.updateMatrixWorld(); sucio = true;
}
function ambienteSalon(si) {
  U.uVit.value = +si; U.uRim.value = si ? .55 : .07; rend.toneMappingExposure = si ? 1.22 : 1; if (noche && si) $('bNoche').click(); { const c = fx && nivel ? '#060c16' : '#0b1a30'; esc.background = si ? new THREE.Color(c) : fondo; esc.fog.color.set(si ? c : '#6d6f6c'); } esc.fog.density = si ? (fx && nivel ? .03 : .034) : 0; for (const r of rayas) r.visible = !si; pisoM.transparent = !si; pisoM.needsUpdate = true; if (fx) { fx.nie.uniforms.uD.value = si ? .022 : .004; fx.nie.uniforms.uHaz.value = si ? 1 : 0; fx.nie.uniforms.uCol.value.set(si ? '#7fb0ea' : '#c9cdd0'); fx.bri.strength = si ? .4 : .16; } luzAmbiente();
}
function entrarVitrina() {
  if (!vit) $('bReset').click(); if (andar) salirAndar(); if (!salon) crearSalon(); if (simple) { simple.p.add(simple.g); simple.apoyo.visible = true; } const i = simple ? flota.indexOf(simple) : vit?.i ?? ult; simple = null; panel(false); vuelo = null; orb.enabled = false; vit = { f: 'quieta', k: 0, mano: 0, t: 0, reloj: 0, a: -.68, d: 0, pos: i, meta: i, i }; salon.visible = true; raiz.visible = false;
  document.body.classList.remove('simple', 'saliendo'); document.body.classList.add('vitrina'); $('bElegir').disabled = false; $('pista').hidden = true; elegir(null); nombrar(i); medir(); ubicarVitrina(); ambienteSalon(true);
}
let ult = 0;
function elegirCamion() { if (vit?.f !== 'quieta' || Math.abs(vit.pos - vit.meta) > .3 || activo().vacia) return; ult = vit.i; const v = activo(); vit.pos = vit.meta; $('bElegir').disabled = true; document.body.classList.add('saliendo'); decirV(`${v.nombre}: gira y sale de la plataforma`); if (quieto) return cortina(abrirVisor); for (const [k, f] of focos.entries()) { v.g.add(f, f.target); const s = k ? 1 : -1; f.position.set(v.foco[0], v.foco[1], s * v.foco[2]); f.target.position.set(v.foco[0] + 8, .1, s * v.foco[2] * 1.4); } vit.f = 'giro'; vit.t = 0; vit.a0 = v.g.rotation.y % (Math.PI * 2); if (vit.a0 > 0) vit.a0 -= Math.PI * 2; vit.a = vit.a0; }
const decirV = t => $('vitDice').textContent = t, faros = si => { if (luces !== si) $('bLuces').click(); for (const v of flota) if (v.luz) v.luz.emissiveIntensity = si && v === flota[ult] ? 3.2 : 0; };
function vitrinaPaso(dt) {
  vit.t += dt; vit.reloj += dt; const t = vit.t, v = activo();
  if (vit.f === 'quieta') { if (!arr) { const d = vit.meta - vit.pos; vit.pos += quieto || Math.abs(d) < .0005 ? d : d * (1 - Math.exp(-dt * 6.5)); } ubicarVitrina(); }
  else if (vit.f === 'giro') { const k = Math.min(1, t / 3.6), s = k ** 3 * (k * (6 * k - 15) + 10); vit.a = vit.a0 + (Math.PI * 2 - vit.a0) * s; { const c = Math.min(1, t / 2.8); vit.k = c * c * (3 - 2 * c); } ubicarVitrina(); if (k === 1) { vit.a = 0; vit.f = 'motor'; vit.t = 0; faros(true); } }
  else if (vit.f === 'motor') { const k = Math.min(1, t / 1.1), g = Math.sin(k * Math.PI) ** 2; ubicarVitrina(g * .012 + Math.sin(t * 70) * .0009 * (1 - k * .5)); if (k === 1) { vit.f = 'sale'; vit.t = 0; } }
  else if (vit.f === 'sale' || vit.f === 'cierra') {
    const q = Math.min(9, t * 3.4), ds = q * dt, fin = vit.D - v.frente - .9; vit.d = Math.min(fin, vit.d + ds); for (const r of v.ruedas) r.rotation.z -= ds / v.ra;
    ubicarVitrina(.014 * Math.min(1, t * 3)); if (vit.f === 'sale' && vit.d > fin - q * .34) { vit.f = 'cierra'; cortina(abrirVisor); }
  }
}
// móviles con visor propio (v.visor): se abre encima y las plataformas quedan en pausa
let marco = null;
function abrirMarco(v) {
  faros(false); vit.f = 'fuera';
  if (marco?.dataset.id !== v.id) { marco?.remove(); marco = document.createElement('iframe'); marco.dataset.id = v.id; marco.title = v.nombre + ' en 3D'; marco.className = 'marco'; marco.src = v.visor; const m = marco; m.onload = () => m.contentWindow.focus(); document.body.append(m); }
  marco.hidden = false; marco.contentWindow.focus(); decirV('');
}
addEventListener('message', e => { if (e.origin === location.origin && marco && e.source === marco.contentWindow && e.data === 'volver-vitrina' && vit?.f === 'fuera') cortina(() => { marco.hidden = true; focus(); entrarVitrina(); }); });
function abrirVisor() {
  if (activo().visor) return abrirMarco(activo());
  const v = activo(); faros(false); vit = null; salon.visible = false; for (const f of focos) raiz.add(f, f.target); focos.forEach((f, k) => { const s = k ? 1 : -1; f.position.set(1.25, .9, s * .74); f.target.position.set(9, .1, s * 1.1); }); sol.position.set(3, 11, -6); sol.target.position.set(-3, 0, 0); orb.enabled = true; document.body.classList.remove('vitrina', 'saliendo'); decirV(''); ambienteSalon(false);
  const f = innerWidth < 820 ? 2.15 : 1;
  if (v.id === 'delivery') { raiz.visible = true; raiz.position.set(0, 0, 0); raiz.rotation.set(0, 0, 0); medir(); cam.position.set(4.6 * f + 1, 1.5, -.6); orb.target.set(-.5, 1.1, 0); ir('ext'); }
  else { simple = v; esc.add(v.g); v.g.position.set(CX, 0, 0); v.g.rotation.set(0, 0, 0); document.body.classList.add('simple'); $('simNom').textContent = v.nombre; medir(); cam.position.set(CX + 5 * f, 1.4, -.5); orb.target.set(CX, .8, 0); volarA(new THREE.Vector3(CX + 4.1 * f, 1.9 * f ** .5, -4.6 * f), new THREE.Vector3(CX, .8, 0)); }
  rend.shadowMap.needsUpdate = true;
}
function volver() { if (conVitrina && !vit && !$('cortina').classList.contains('si')) cortina(entrarVitrina); }
function cortina(fn) { const c = $('cortina'); c.classList.add('si'); setTimeout(() => { fn(); setTimeout(() => c.classList.remove('si'), 120); }, quieto ? 0 : 340); }
// tocar: el del medio sale, los de al lado vienen al frente
function vehiculoEn(x, y) { const r = rend.domElement.getBoundingClientRect(); pt.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); rayo.setFromCamera(pt, cam); let m = null; flota.forEach((v, i) => { if (!v.p.visible) return; const h = rayo.intersectObject(v.toca, false)[0]; if (h && (!m || h.distance < m.d)) m = { i, d: h.distance }; }); return m; }
function arrastreVitrina(cv) {
  const paso = () => Math.max(230, innerWidth * .46);
  cv.addEventListener('pointerdown', e => { if (vit?.f !== 'quieta' || arr) return; cv.setPointerCapture(e.pointerId); arr = { id: e.pointerId, x: e.clientX, p: vit.pos, g: vit.mano, v: 0, u: e.clientX, t: performance.now(), m: false }; });
  cv.addEventListener('pointermove', e => { if (!vit) return; if (!arr) { if (e.pointerType === 'mouse') { const h = vehiculoEn(e.clientX, e.clientY); cv.style.cursor = h && !(h.i === vit.i && activo().vacia) ? 'pointer' : 'grab'; } return; } if (e.pointerId !== arr.id) return; const dx = e.clientX - arr.x; if (Math.abs(dx) > 7) arr.m = true; if (!arr.m) return; cv.style.cursor = 'grabbing'; if (flota.length < 2) { vit.mano = arr.g + dx * .007; return; } const n = performance.now(), w = (e.clientX - arr.u) / Math.max(1, n - arr.t); arr.v += (w - arr.v) * .4; arr.u = e.clientX; arr.t = n; vit.pos = arr.p - dx / paso(); vit.meta = Math.round(vit.pos); const i = ((vit.meta % flota.length) + flota.length) % flota.length; if (i !== vit.i) nombrar(i); });
  const fin = e => { if (!arr || e.pointerId !== arr.id) return; const a = arr; arr = null; cv.style.cursor = 'grab'; if (!vit) return; if (a.m && flota.length < 2) return; if (a.m) { const imp = performance.now() - a.t < 80 ? -a.v * 260 / paso() : 0; vit.meta = Math.round(vit.pos + Math.max(-1, Math.min(1, imp))); nombrar(((vit.meta % flota.length) + flota.length) % flota.length); return; } if (e.type !== 'pointerup') return; const h = vehiculoEn(e.clientX, e.clientY); if (h) h.i === vit.i ? elegirCamion() : irA(h.i); };
  for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, fin);
  // Ctrl + scroll pasa de a un móvil y evita que el navegador agrande la página
  let suma = 0, ultima = 0, freno = 0; addEventListener('wheel', e => { if (!vit || !e.ctrlKey) return; e.preventDefault(); const n = performance.now(); if (n - ultima > 220) suma = 0; ultima = n; if (n < freno || arr) return; suma += e.deltaY * (e.deltaMode ? 33 : 1); if (Math.abs(suma) >= 50) { mover1(Math.sign(suma)); suma = 0; freno = n + 200; } }, { passive: false });
  addEventListener('keydown', e => { if (vit && !e.repeat) { if (e.key === 'ArrowRight') mover1(1); if (e.key === 'ArrowLeft') mover1(-1); } }); $('vitAnt').onclick = () => mover1(-1); $('vitSig').onclick = () => mover1(1);
}

// ---------- luces del camión ----------
const halos = [], focos = []; let guino = 0;
function armarLuces() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c);
  const h = (x, y, z, col, s, tipo) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); o.position.set(x, y, z); o.scale.setScalar(s); o.userData.tipo = tipo; o.visible = false; o.raycast = () => {}; raiz.add(o); halos.push(o); };
  for (const s of [-1, 1]) { h(1.27, .905, s * .74, '#fff4d8', .75, 'f'); h(-6.45, .69, s * .66, '#ff2018', .5, 'f'); h(-.745, 2.12, s * .32, '#ff9a1c', 1.2, s < 0 ? 'a' : 'b'); const f = new THREE.SpotLight('#fff1d6', 0, 26, .42, .6, 1.4); f.position.set(1.25, .9, s * .74); f.target.position.set(9, .1, s * 1.1); raiz.add(f, f.target); focos.push(f); }
}
function brillo() { const on = luces; M.luzB.emissiveIntensity = on ? 5 : .6; M.luzR.emissive.set(on ? '#ff1a10' : '#7c0000'); M.luzR.emissiveIntensity = on ? 2.2 : .5; M.luzA.emissive.set(on && guino ? '#ff8a10' : '#8a4300'); M.luzA.emissiveIntensity = on && guino ? 3 : .5; for (const f of focos) f.intensity = on ? (noche ? 90 : 40) : 0; for (const h of halos) h.visible = on && (h.userData.tipo === 'f' || (h.userData.tipo === 'a') === !!guino) && V.desp < .02; sucio = true; }

// ---------- carga de un auto ----------
let paso3 = null, cargado = false, avance = 0; const LLEGA = 1.32; let cable = null;
const ruta = () => { const a = enPlancha(-.85, 1.131), b = enPlancha(-6.35, 1.131), c = enPlancha(-6.55, 1.087), d = new THREE.Vector3(c.x - Math.max(.05, c.y * 2), 0, 0); return [a, b, c, d, new THREE.Vector3(d.x - 14, 0, 0)]; };
const lejos = () => 5.5 + .45 + 1.5;
function decir(t) { const e = $('estado'); e.textContent = t; e.hidden = !t; }
function cargar() {
  if (paso3) return; if (manejar) salirManejar(true); if (andar) salirAndar(); armarTodo(); aislado = null; pon('cab', 0); pon('desp', 0); pon('trans', 0); pon('corte', 0); $('bCarga').disabled = true;
  if (!cable) { cable = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0065, 1, 8), M.cable); cable.castShadow = true; raiz.add(cable); }
  paso3 = { f: 0, ida: !cargado }; if (!cargado) { avance = lejos(); auto.visible = true; } tramoCable.oculta = true; materialesSucios = true; pon('dz', 1); pon('inc', 1); decir('1 de 3: la plancha se corre y baja hasta el piso');
  document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', false)); const f = innerWidth < 820 ? 2 : 1; volarA(new THREE.Vector3(-6.2 - 6.5 * f, 3.0 * f, -6.6 * f), new THREE.Vector3(-6.0, .7, 0)); if (innerWidth < 820) document.querySelector('[data-t=mov][aria-expanded=true]')?.click();
}
function cargaPaso(dt) {
  if (!auto.visible) return; const ant = avance, P = paso3;
  if (P) {
    const abajo = Math.abs(V.dz - 1) < .001 && Math.abs(V.inc - 1) < .001;
    if (P.f === 0 && abajo) { P.f = 1; decir(P.ida ? '2 de 3: el malacate tira del auto' : '2 de 3: el malacate suelta el cable y el auto baja'); }
    if (P.f === 1) { const m = P.ida ? LLEGA : lejos(), d = m - avance, s = Math.sign(d) * Math.min(Math.abs(d), (quieto ? 99 : .95) * dt); avance += s; girarTambor(-s * 9); palancas[2].rotation.x = P.ida ? .25 : -.25; if (Math.abs(m - avance) < .001) { P.f = 2; palancas[2].rotation.x = 0; pon('dz', 0); pon('inc', 0); decir('3 de 3: la plancha vuelve a su lugar'); } }
    if (P.f === 2 && V.dz === 0 && V.inc === 0) { cargado = P.ida; paso3 = null; $('bCarga').disabled = false; $('bCarga').textContent = cargado ? 'Descargar el auto' : 'Cargar un auto'; decir(cargado ? 'Auto cargado. Ya podés manejar el camión con el auto arriba.' : ''); if (!cargado) { quitarAuto(); return; } setTimeout(() => { if (!paso3) decir(''); }, 5000); }
    rend.shadowMap.needsUpdate = true; sucio = true;
  }
  const g = ubicarAuto(ruta(), avance, ant), a = enPlancha(-1.06, 1.185), d = g.clone().sub(a); cable.visible = !aislado; cable.position.copy(a).add(g).multiplyScalar(.5); cable.scale.set(1, d.length(), 1); cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}
function quitarAuto() { paso3 = null; cargado = false; auto.visible = false; if (cable) cable.visible = false; tramoCable.oculta = false; $('bCarga').disabled = false; $('bCarga').textContent = 'Cargar un auto'; decir(''); materialesSucios = true; }

// ---------- manejar ----------
let vel = 0;
function girarRuedas() { const a = V.dir * .55; giros.direccion.forEach(g => g.rotation.y = a); giros.barra.position.z = .17 * Math.sin(a); volante.i.rotation.y = a * 9; }
function entrarManejar() { if (paso3) return; if (andar) salirAndar(); manejar = true; vel = 0; armarTodo(); aislado = null; elegir(null); for (const k of ['cab', 'desp', 'trans', 'corte', 'dz', 'inc', 'pue']) pon(k, 0); vuelo = null; document.body.classList.add('manejando'); $('bManejar').setAttribute('aria-pressed', true); $('bManejar').textContent = 'Dejar de manejar'; $('bManejar').blur(); document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', false)); panel(false); medir(); }
function salirManejar(sin) { manejar = false; vel = 0; pon('dir', 0); raiz.position.set(0, 0, 0); raiz.rotation.y = 0; sol.position.set(3, 11, -6); sol.target.position.set(-3, 0, 0); document.body.classList.remove('manejando'); $('bManejar').setAttribute('aria-pressed', false); $('bManejar').textContent = 'Manejar'; medir(); rend.shadowMap.needsUpdate = true; if (!sin) ir('ext'); }
function manejarPaso(dt) {
  const f = (tec.KeyW || tec.ArrowUp || 0) - (tec.KeyS || tec.ArrowDown || 0), l = (tec.KeyA || tec.ArrowLeft || 0) - (tec.KeyD || tec.ArrowRight || 0);
  vel += (f ? f * (f * vel < 0 ? 6 : 2.2) : -Math.sign(vel) * Math.min(Math.abs(vel) / dt, 1.6)) * dt; vel = Math.max(-2.5, Math.min(7, vel)); pon('dir', l);
  const th = raiz.rotation.y, D = 4.6, u = new THREE.Vector3(Math.cos(th), 0, -Math.sin(th)), at = raiz.position.clone().addScaledVector(u, -D).addScaledVector(u, vel * dt), t2 = th + vel * Math.tan(V.dir * .55) / D * dt, w = new THREE.Vector3(Math.cos(t2), 0, -Math.sin(t2)), n = at.addScaledVector(w, D);
  if (Math.hypot(n.x + 3, n.z) < 27 || Math.hypot(n.x + 3, n.z) < Math.hypot(raiz.position.x + 3, raiz.position.z)) { raiz.position.copy(n); raiz.rotation.y = t2; } else vel = 0;
  const g = vel * dt / .383; for (const r of giros.ruedasD) r.rotation.z -= g; for (const r of giros.ruedasT) r.rotation.z -= g; for (const r of giros.corona) r.rotation.z -= g; for (const r of giros.cardan) r.rotation.x += g * 4.3;
  const c = raiz.position.clone().addScaledVector(w, -2.6), k = 1 - Math.exp(-dt * 2.6), at2 = innerWidth < 820 ? 1.5 : 1, q = c.clone().addScaledVector(w, -10 * at2).add(new THREE.Vector3(w.z * 3.5, 4.2 * at2, -w.x * 3.5)); cam.position.lerp(q, k); orb.target.lerp(c.setY(1), 1 - Math.exp(-dt * 7));
  sol.position.set(raiz.position.x + 3, 11, raiz.position.z - 6); sol.target.position.set(raiz.position.x - 3 * w.x, 0, raiz.position.z - 3 * w.z); rend.shadowMap.needsUpdate = true; sucio = true;
}

// ---------- componentes: desarmar uno solo o mirarlo aparte ----------
const comps = new Map(), claves = new Map(), suave = e => e * e * (3 - 2 * e), dentro = (p, g) => { let o = p.g; while ((o = o.parent)) if (o === g) return true; return false; };
function clave(p) {
  const n = p.nombre; let m;
  if (p.sis === 'Ruedas') { m = n.match(/rueda (de auxilio|(delantera|trasera) (izquierda|derecha)( externa| interna)?)/i); if (m) return 'R' + m[0].slice(1); }
  if (p.sis === 'Frenos' && (m = n.match(/(delanter|traser)[oa]s? (izquierd|derech)/))) return `Freno ${m[1]}o ${m[2]}o`;
  if (dentro(p, motorG)) return 'Motor'; if (dentro(p, cajaG)) return 'Caja de cambios';
  for (const [g, s] of puertas) if (dentro(p, g)) return s < 0 ? 'Puerta izquierda' : 'Puerta derecha';
  if (p.sis === 'Interior de cabina') return p.sis; if (dentro(p, volcar)) return 'Cabina';
  if (p.sis === 'Malacate' || /malacate$/.test(n) && !/Palanca/.test(n)) return 'Malacate';
  if (['Plancha', 'Hidráulica'].includes(p.sis)) return 'Plancha hidráulica';
  if (p.sis === 'Suspensión y ejes') return /traser|diferencial|iñón|Corona|satélites|Satélites|Semieje/.test(n) ? 'Eje trasero' : 'Eje delantero';
  return p.sis === 'Cabina' ? 'Frente y paragolpes' : p.sis === 'Eléctrico' ? 'Sistema eléctrico' : p.sis === 'Transmisión' ? 'Cardán' : p.sis;
}
function compDe(p) {
  if (!claves.size) for (const q of parts) claves.set(q, clave(q)); const k = claves.get(p); let c = comps.get(k);
  if (!c) { const l = parts.filter(q => claves.get(q) === k || (k === 'Cabina' && /^(Interior|Puerta)/.test(claves.get(q)))), set = new Set(l); c = { nombre: k, lista: l, set, e: 0, v: 0, items: new Set(l) };
    // subconjuntos que se separan enteros, como cada puerta dentro de la cabina
    for (const q of explotables) if (!q.nombre) { const h = parts.filter(x => dentro(x, q.g)); if (h.length && h.length < l.length && h.every(x => set.has(x))) c.items.add(q); } comps.set(k, c); }
  return c;
}
function despiece() { const g = suave(V.desp), act = [...comps.values()].filter(c => c.v > 0); for (const p of explotables) { let s = g; for (const c of act) if (c.items.has(p)) s = Math.max(s, suave(c.v)); if (s !== (p.s || 0)) { p.s = s; colocar(p); p.sacar?.(s); } } }
function desarmePaso(dt) { let m = false; for (const c of comps.values()) { const d = c.e - c.v; if (d) { c.v += quieto || Math.abs(d) < .001 ? d : Math.sign(d) * Math.min(Math.abs(d), dt * 1.3); m = true; } } if (m) despiece(); return m; }
function armarTodo() { for (const c of comps.values()) c.e = 0; }
// encuadra las piezas como van a quedar al terminar de moverse
function encuadrar(l, c) {
  const v = c?.v; if (c) { c.v = c.e; despiece(); } raiz.updateMatrixWorld(true); const b = new THREE.Box3(); for (const p of l) if (!p.oculta) for (const m of p.meshes) b.expandByObject(m); if (c) { c.v = v; despiece(); raiz.updateMatrixWorld(true); }
  const q = b.getCenter(new THREE.Vector3()), r = Math.max(.02, b.getSize(new THREE.Vector3()).length() / 2), d = cam.position.clone().sub(orb.target).normalize(); if (d.y < .2) { d.y = .35; d.normalize(); }
  const t = Math.tan(cam.fov / 2 * Math.PI / 180), f = Math.min(1, cam.aspect) * (l.length > 1 ? .9 : .72); volarA(q.clone().addScaledVector(d, r / t / f), q);
}

// ---------- tocar para accionar, agarrar con la mano ----------
const inter = (k, si, no) => E[k] > .5 ? [no, () => pon(k, 0)] : [si, () => pon(k, 1)];
function accionDe(p) {
  const n = p.nombre;
  if (/[Pp]uerta|Manija|ventanilla|Espejo/.test(n)) return inter('pue', 'Abrir puertas', 'Cerrar puertas');
  if (/[Ll]uces|[Ff]aro|Luz de giro|Baliza/.test(n)) return [luces ? 'Apagar luces' : 'Encender luces', () => $('bLuces').click()];
  if (/Volante|[Cc]olumna de dirección|dirección|delantera (izq|der)|Muñón/.test(n)) return ['Girar dirección', () => pon('dir', E.dir > .5 ? -1 : E.dir < -.5 ? 0 : 1)];
  if (paso3) return null;
  if (/Palanca: inclinar|inclinación|Bastidor|Perno de giro/.test(n)) return inter('inc', 'Inclinar plancha', 'Bajar plancha');
  if (/Palanca: deslizar|deslizamiento/.test(n)) return inter('dz', 'Deslizar plancha', 'Volver plancha');
  if (['Plancha', 'Hidráulica', 'Malacate'].includes(p.sis)) return [cargado ? 'Descargar el auto' : 'Cargar un auto', cargar];
  if (['Motor', 'Caja de cambios', 'Transmisión'].includes(p.sis) || /Corona|Piñón|Semieje|satélites/.test(n)) return E.rpm > .05 ? ['Apagar motor', () => pon('rpm', 0)] : ['Encender motor', () => { if (E.marcha === 'N' && p.sis !== 'Motor') document.querySelector('[data-m="1"]').click(); pon('rpm', .35); }];
  if (p.sis === 'Cabina') return inter('cab', 'Volcar cabina', 'Bajar cabina');
  return null;
}
function colocar(p) { p.g.position.copy(p.base).addScaledVector(p.ex, p.s || 0); if (p.off) p.g.position.add(p.off); }
function agarrar(cv) {
  let a = null; const pl = new THREE.Plane(), h = new THREE.Vector3(), q = new THREE.Quaternion();
  const punto = e => { const r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); rayo.setFromCamera(pt, cam); return rayo.ray.intersectPlane(pl, h); };
  cv.addEventListener('pointerdown', e => { if (!mano || andar || manejar || a) return; const x = apuntar(e.clientX, e.clientY); if (!x) return; e.stopImmediatePropagation(); cv.setPointerCapture(e.pointerId); elegir(x.p); pl.setFromNormalAndCoplanarPoint(cam.getWorldDirection(new THREE.Vector3()), x.punto); if (!punto(e)) return; a = { p: x.p, ini: h.clone(), off: x.p.off.clone(), id: e.pointerId }; }, true);
  cv.addEventListener('pointermove', e => { if (!a || e.pointerId !== a.id) return; e.stopImmediatePropagation(); if (!punto(e)) return; a.p.g.parent.getWorldQuaternion(q).invert(); a.p.off.copy(h).sub(a.ini).applyQuaternion(q).add(a.off); colocar(a.p); $('bVolver').hidden = false; rend.shadowMap.needsUpdate = true; sucio = true; }, true);
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (a && e.pointerId === a.id) { e.stopImmediatePropagation(); a = null; } }, true);
}
function extras() {
  $('bCarga').onclick = cargar; $('bManejar').onclick = () => manejar ? salirManejar() : entrarManejar();
  $('bLuces').onclick = () => { luces = !luces; $('bLuces').setAttribute('aria-pressed', luces); brillo(); }; $('bNoche').onclick = () => { noche = !noche; $('bNoche').setAttribute('aria-pressed', noche); luzAmbiente(); brillo(); if (noche && !luces) $('bLuces').click(); };
  $('bMano').onclick = () => { mano = !mano; $('bMano').setAttribute('aria-pressed', mano); decir(mano ? 'Arrastrá una pieza para sacarla de su lugar. Desde el fondo seguís girando el camión.' : ''); };
}

// ---------- vistas ----------
const VISTAS = { ext: [[5.0, 2.1, -5.3], [-2.2, .95, 0]], cola: [[-11.0, 2.7, 4.9], [-3.6, .9, 0]], cab: [[-.27, 2.0, -.27], [.7, 1.58, -.20]], motor: [[-.62, 2.15, -1.45], [.34, .86, 0]], caja: [[-1.05, -.42, .85], [-.33, .62, 0]], abajo: [[1.6, -1.7, -2.4], [-2.4, .55, 0]], dif: [[-3.75, -.12, -.42], [-4.55, .40, .02]], planch: [[-7.6, 3.4, -7.4], [-4.4, .8, 0]], mala: [[-2.6, 2.0, -1.2], [-1.05, 1.2, 0]] };
function ir(k, ya) {
  const [p, t] = VISTAS[k]; if (andar) salirAndar(); if (manejar) salirManejar(true); if (aislado) { aislado = null; armarTodo(); elegir(null); }
  pon('cab', +(k === 'motor')); pon('trans', +['caja', 'dif'].includes(k)); if (!paso3) { pon('dz', +(k === 'planch')); pon('inc', +(k === 'planch')); } if (k === 'ext') pon('desp', 0);
  const f = innerWidth < 820 && k !== 'cab' ? (['ext', 'cola', 'planch', 'abajo'].includes(k) ? 2.15 : 1.5) : 1, P = new THREE.Vector3(...p), T = new THREE.Vector3(...t); P.sub(T).multiplyScalar(f).add(T);
  document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k)); volarA(P, T, ya);
}
function volarA(p, t, ya) { if (ya || quieto) { cam.position.copy(p); orb.target.copy(t); orb.update(); sucio = true; } else vuelo = { p0: cam.position.clone(), t0: orb.target.clone(), p, t, k: 0 }; }
function acercar(pz, n) {
  const b = new THREE.Box3(); if (n != null) { const c = puntoTornillo(pz, n), d = pz.tornillos[n].d; b.setFromCenterAndSize(c, new THREE.Vector3(d * 5, d * 5, d * 5)); } else for (const m of pz.meshes) b.expandByObject(m);
  const c = b.getCenter(new THREE.Vector3()), r = Math.max(.02, b.getSize(new THREE.Vector3()).length() / 2); let d = cam.position.clone().sub(orb.target).normalize(); if (n != null) { const w = pz.tornillos[n].v.clone().transformDirection(pz.i.matrixWorld); d.multiplyScalar(.5).add(w).normalize(); }
  volarA(c.clone().addScaledVector(d, r / Math.sin(cam.fov / 2 * Math.PI / 180) * 1.15), c);
}
const puntoTornillo = (p, n) => p.tornillos[n].p.clone().applyMatrix4(p.i.matrixWorld);

// ---------- cuadro ----------
let exAnt = -1, trAnt = -1;
function cuadro(dt) {
  let mov = desarmePaso(dt); for (const k of ['desp', 'trans', 'corte', 'cab', 'pue', 'dz', 'inc', 'dir', 'rpm']) { const d = E[k] - V[k]; if (Math.abs(d) > .0005) { const vel = { cab: .7, dz: .45, inc: .5, dir: 1.6, pue: 1.2, desp: 1.4, rpm: 1.6 }[k] || 3; const s = quieto ? d : Math.sign(d) * Math.min(Math.abs(d), vel * dt); if (k === 'dz') girarTambor(s * 6); V[k] += s; mov = true; } else if (V[k] !== E[k]) { V[k] = E[k]; mov = true; } }
  if (mov) {
    if (V.desp !== exAnt) { despiece(); exAnt = V.desp; }
    const sm = x => x * x * (3 - 2 * x); volcar.rotation.z = -sm(V.cab) * .92; for (const [g, s] of puertas) g.rotation.y = s * sm(V.pue) * -1.15 * -1 * (1);
    const a = moverPlancha(V.dz, V.inc); palancas[0].rotation.x = (E.inc - V.inc) * .5; palancas[1].rotation.x = (E.dz - V.dz) * .5; girarRuedas(); $('grados').textContent = (a * 57.3).toFixed(0) + '°'; if (V.trans !== trAnt) { materialesSucios = true; trAnt = V.trans; }
    plano.constant = 1.6 - V.corte * 3.0; rend.shadowMap.needsUpdate = true; rend.clippingPlanes = V.corte > .004 ? [plano] : []; sucio = true;
  }
  if (V.rpm > .001 || (mov && E.rpm !== V.rpm)) { const antes = cardan, w = V.rpm * (quieto ? 1.5 : 7); mover(dt, w, E.marcha); const d = cardan - antes; for (const g of giros.cardan) g.rotation.x += d; for (const g of giros.corona) g.rotation.z -= d / 4.3; for (const g of giros.ruedasT) g.rotation.z -= d / 4.3; sucio = true; }
  if (vuelo) { vuelo.k = Math.min(1, vuelo.k + dt / .95); const k = vuelo.k, s = k < .5 ? 4 * k ** 3 : 1 - ((-2 * k + 2) ** 3) / 2; cam.position.lerpVectors(vuelo.p0, vuelo.p, s); orb.target.lerpVectors(vuelo.t0, vuelo.t, s); if (k === 1) vuelo = null; sucio = true; }
  cargaPaso(dt); if (vit) vitrinaPaso(dt); if (manejar) manejarPaso(dt); if (andar) andarPaso(dt); else if (!vit) orb.update();
  if (luces) { const k = Math.floor(performance.now() / 380) % 2; if (k !== guino) { guino = k; brillo(); } }
  if (materialesSucios) pintar();
  if (sucio) { if (marca.visible) ubicarMarca(); const n = andar ? .03 : Math.max(.008, Math.min(.12, cam.position.distanceTo(orb.target) * .04)); if (Math.abs(n - cam.near) > .002) { cam.near = n; cam.updateProjectionMatrix(); } sol.castShadow = V.corte < .02; dibujar(dt); sucio = false; quieta = 0; fina = false; }
  else if (fx && nivel < 2 && !fina && !luces && (quieta += dt) > .18) { final(true, true); fina = true; }
}
// nivel 2: todo. 1: los mismos efectos con menos resolución. 0: directo. Baja solo si el equipo no llega.
function final(ao, re) {
  const y = vit ? HP : 0, k = V.corte > .004 || cam.position.y < .05 ? 0 : vit ? .95 : .24; U.uRefK.value = k; if (k && re) { const s = rend.shadowMap.needsUpdate; pisoG.visible = false; ver(false); reflejar(rend, esc, cam, y, vit ? 640 : 448); pisoG.visible = true; ver(true); }
  if (!fx) return rend.render(esc, cam); fx.ao.enabled = ao; if (ao) fx.ao.updateGtaoMaterial({ radius: Math.max(.015, Math.min(.4, cam.position.distanceTo(orb.target) * .055)), distanceExponent: 1.2, thickness: 1.5, scale: 1.25, samples: 16, screenSpaceRadius: false }); fx.nie.enabled = ao; if (ao) fx.preparar(); fx.comp.render();
}
const torn = []; function ver(si) { if (!torn.length) for (const p of parts) for (const m of p.meshes) if (m.isInstancedMesh) torn.push(m); if (raiz.visible) for (const m of torn) m.visible = si; for (const h of halos) if (!si) { h.userData.v = h.visible; h.visible = false; } else h.visible = h.userData.v; }
let par = 0, espera = performance.now() + 9000;
function dibujar(dt) {
  U.uT.value += dt; par++; medirRitmo();
  if (!fx) return final(false, vit && par % 2 === 0); if (nivel === 0) { U.uRefK.value = 0; return rend.render(esc, cam); } final(true, nivel === 2 || par % 2 === 0);
}
// promedia de a 60 cuadros seguidos y solo baja si dos tandas dan lento
let tAnt = 0, suma = 0, malas = 0; function medirRitmo() {
  const n = performance.now(), d = n - tAnt; tAnt = n; if (document.hidden || d > 220 || n < espera) { suma = muestras = 0; return; } suma += d; if (++muestras < 60) return; ritmo = suma / muestras; suma = muestras = 0; malas = ritmo > 34 ? malas + 1 : 0;
  if (malas > 1 && nivel > 0) { nivel--; malas = 0; espera = n + 2500; rend.setPixelRatio(nivel ? Math.min(devicePixelRatio, 1) * .85 : Math.min(devicePixelRatio, 1)); medir(); if (vit) ambienteSalon(true); }
}
// materiales según transparencia, selección y aislamiento
const fant = new Map(), luz = new Map();
function pintar() {
  materialesSucios = false; for (const c of auto.children) c.visible = !aislado; $('bTodo').hidden = !aislado; if (aislado) $('bTodo').textContent = 'Volver al camión completo'; rend.shadowMap.needsUpdate = true; const t = V.trans;
  for (const p of parts) {
    p.g.children[0].visible = !ocultos.has(p.sis) && !p.oculta && (!aislado || aislado.set.has(p));
    for (const me of p.meshes) { const m = me.userData.m; let r = m;
      if (sel?.p === p && sel.n == null && !(aislado && aislado.set.size === 1)) { if (!luz.has(m)) { const c = m.clone(); c.emissive = new THREE.Color('#ff7a12'); c.emissiveMap = null; c.emissiveIntensity = .38; luz.set(m, copiarFx(m, c)); } r = luz.get(m); }
      else if (t > .01 && !aislado && (p.shell || ['Cabina', 'Interior de cabina'].includes(p.sis))) { let c = fant.get(m); if (!c) { c = m.clone(); c.transparent = true; c.depthWrite = false; c.side = THREE.FrontSide; fant.set(m, copiarFx(m, c)); } c.opacity = Math.min(m.opacity, 1 - t * .9); r = c; }
      me.material = r; me.castShadow = !r.transparent && !me.isInstancedMesh; me.renderOrder = r.transparent ? 2 : 0; }
  } sucio = true;
}
// marca del tornillo elegido
const marca = new THREE.Mesh(new THREE.TorusGeometry(1, .07, 10, 48), new THREE.MeshBasicMaterial({ color: '#ff7a12', depthTest: false, transparent: true })); marca.visible = false; marca.renderOrder = 9;
function ubicarMarca() { const t = sel.p.tornillos[sel.n], c = puntoTornillo(sel.p, sel.n), v = t.v.clone().transformDirection(sel.p.i.matrixWorld), s = sel.p.s || 0; c.addScaledVector(v, s * (.03 + t.d * 4) + t.d * .4); marca.position.copy(c); marca.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v); marca.scale.setScalar(t.d * 1.55); }

// ---------- selección ----------
const rayo = new THREE.Raycaster(), pt = new THREE.Vector2();
function apuntar(x, y) {
  const r = rend.domElement.getBoundingClientRect(); pt.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); rayo.setFromCamera(pt, cam); rayo.near = cam.near;
  const ob = []; for (const p of parts) if (p.i.visible) for (const m of p.meshes) ob.push(m);
  const h = rayo.intersectObjects(ob, false).filter(h => V.corte < .004 || plano.distanceToPoint(h.point) >= 0); if (!h.length) return null;
  const solido = h.find(q => !(q.object.material.transparent)) , q = V.trans > .5 && solido ? solido : h.find(q => q.object.userData.m !== M.vidrio) && h[0].object.userData.m === M.vidrio && (E.trans > .3 || andar) ? h.find(q => q.object.userData.m !== M.vidrio) : h[0];
  const u = q.object.userData; return { p: u.pieza, punto: q.point.clone(), n: q.instanceId != null ? u.lista[q.instanceId].n : null };
}
function toque(cv) {
  let x0, y0, t0, ult = 0; esc.add(marca);
  cv.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); }); agarrar(cv);
  cv.addEventListener('pointerup', e => { if (vit || simple) return; if (Math.hypot(e.clientX - x0, e.clientY - y0) > 6 || performance.now() - t0 > 600) return; const h = apuntar(e.clientX, e.clientY), a = performance.now(); if (h) { elegir(h.p, h.n); if (a - ult < 350 && !andar) acercar(h.p, h.n); } else elegir(null); ult = a; });
  let pend = 0; cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || pend) { if (e.buttons) $('pista').hidden = true; return; } pend = setTimeout(() => { pend = 0; const b = $('pista'); if (vit || simple) { b.hidden = true; return; } const h = apuntar(e.clientX, e.clientY); b.hidden = !h; cv.style.cursor = h ? 'pointer' : 'grab'; if (h) { b.textContent = h.n != null ? nombreT(h.p.tornillos[h.n]) : h.p.nombre; b.style.transform = `translate(${Math.min(e.clientX + 14, innerWidth - 230)}px,${e.clientY + 16}px)`; } }, 70); });
  cv.addEventListener('pointerleave', () => $('pista').hidden = true);
}
const nombreT = t => t.k === 'remache' ? `Remache de ${t.D} mm` : `${FAM[t.k]} M${t.D}`;
function elegir(p, n = null) {
  sel = p ? { p, n } : null; materialesSucios = true; marca.visible = n != null && !!p; const f = $('ficha'); f.hidden = !p; document.body.classList.toggle('conFicha', !!p); medir(); if (!p) { sucio = true; return; }
  document.querySelectorAll('#arbol [aria-current]').forEach(b => b.removeAttribute('aria-current')); const b = document.querySelector(`#arbol [data-p="${p.id}"]`); if (b) { b.setAttribute('aria-current', 'true'); }
  const T = p.tornillos, dl = $('fDatos'); dl.replaceChildren(); const fila = (a, b) => { const d = document.createElement('div'), x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; d.append(x, y); dl.append(d); };
  $('fSis').textContent = p.sis;
  if (n != null) { const t = T[n]; $('fNom').textContent = nombreT(t); $('fInfo').textContent = t.k === 'remache' ? `Une chapas de forma permanente. Está en: ${p.nombre}.` : `Sujeta: ${p.nombre}.`; fila('Herramienta', herramienta(t.k, t.D)); fila('Diámetro', `${t.D} mm`); const ig = T.filter(q => q.k === t.k && q.D === t.D); fila('Posición', `${ig.indexOf(t) + 1} de ${ig.length} iguales en esta pieza`); $('fPieza').hidden = false; }
  else { $('fNom').textContent = p.nombre; $('fInfo').textContent = p.info; if (p.dato) fila('Dato', p.dato); const g = {}; T.forEach(t => { const k = nombreT(t); g[k] = (g[k] || 0) + 1; }); const l = Object.entries(g).map(([k, c]) => `${c} × ${k.toLowerCase().replace(/ m(\d)/, ' M$1')}`); fila('Fijaciones', l.length ? l.join(', ') : 'Va encastrada, soldada o sujeta por otra pieza'); $('fPieza').hidden = true; }
  const ac = accionDe(p); $('fAcc').hidden = !ac; if (ac) { $('fAcc').textContent = ac[0]; $('fAcc').onclick = () => { ac[1](); elegir(p, n); }; }
  const solo = aislado && aislado.set.size === 1 && aislado.set.has(p); $('bAislar').setAttribute('aria-pressed', !!solo); $('bAislar').textContent = solo ? 'Ver todo' : 'Ver aparte';
  const c = compDe(p), ap = aislado?.c === c; $('fConj').hidden = c.lista.length < 2; $('fConjNom').textContent = `${c.nombre}, ${c.lista.length} piezas`; $('bDesarmar').textContent = c.e > .5 ? 'Armar' : 'Desarmar'; $('bDesarmar').setAttribute('aria-pressed', c.e > .5); $('bConj').textContent = ap ? 'Ver todo' : 'Ver aparte'; $('bConj').setAttribute('aria-pressed', ap); $('r-conj').value = c.e; $('r-conj').style.setProperty('--p', c.e * 100 + '%');
  $('fTorn').hidden = !T.length; $('fTorn').textContent = n == null ? 'Ver tornillo por tornillo' : 'Siguiente tornillo';
}

// ---------- panel de piezas ----------
function lista() {
  const g = {}; for (const p of parts) (g[p.sis] ||= []).push(p); const A = $('arbol'); A.replaceChildren();
  for (const s in g) { const d = document.createElement('details'), h = document.createElement('summary'), n = document.createElement('span'), c = document.createElement('small'), o = document.createElement('button'), u = document.createElement('ul'); n.textContent = s; c.textContent = g[s].length; o.type = 'button'; o.className = 'ojo'; o.textContent = 'Ocultar'; o.setAttribute('aria-label', `Ocultar ${s}`); o.onclick = e => { e.preventDefault(); const h = !ocultos.has(s); h ? ocultos.add(s) : ocultos.delete(s); o.textContent = h ? 'Mostrar' : 'Ocultar'; o.setAttribute('aria-label', `${o.textContent} ${s}`); d.classList.toggle('apagado', h); materialesSucios = true; }; h.append(n, c, o);
    for (const p of g[s]) { const l = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = p.nombre; b.dataset.p = p.id; b.onclick = () => { if (aislado && !aislado.set.has(p)) aislado = null; ocultos.has(p.sis) && o.click(); p.oculta = false; elegir(p); acercar(p); if (innerWidth < 820) panel(false); }; l.append(b); u.append(l); } d.append(h, u); A.append(d); }
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); $('buscar').addEventListener('input', e => { const q = norm(e.target.value.trim()); let k = 0; for (const d of A.children) { let v = 0; const S = norm(d.querySelector('span').textContent).includes(q); for (const l of d.querySelectorAll('li')) { const ok = !q || S || norm(l.textContent).includes(q); l.hidden = !ok; v += ok; } d.hidden = !v; d.open = !!q && v > 0; k += v; } $('nada').hidden = k > 0; });
}
function panel(a) { document.body.classList.toggle('conPanel', a); $('bPiezas').setAttribute('aria-expanded', a); $('panel').inert = !a; if (cam) medir(); }

// ---------- controles ----------
function pon(k, v) { E[k] = v; const i = $('r-' + k); if (i) { i.value = v; i.style.setProperty('--p', (k === 'dir' ? (v + 1) / 2 : v) * 100 + '%'); } }
function controles() {
  for (const k of ['desp', 'trans', 'corte', 'cab', 'pue', 'dz', 'inc', 'dir', 'rpm']) { const i = $('r-' + k); i.addEventListener('input', () => { if (paso3 && (k === 'dz' || k === 'inc')) return pon(k, E[k]); pon(k, +i.value); }); pon(k, 0); }
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => ir(b.dataset.v)); document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { E.marcha = b.dataset.m; document.querySelectorAll('[data-m]').forEach(q => q.setAttribute('aria-pressed', q === b)); const r = MARCHAS[E.marcha]; $('rel').textContent = r ? `${Math.abs(r).toFixed(2).replace('.', ',')} vueltas de motor por cada vuelta del cardán${['1', '6', 'R'].includes(E.marcha) ? '' : ' (estimado)'}` : 'Punto muerto: las ruedas no reciben fuerza'; if (E.rpm < .05) pon('rpm', .25); });
  const tabs = [...document.querySelectorAll('[data-t]')]; tabs.forEach(b => b.onclick = () => { const ab = b.getAttribute('aria-expanded') === 'true'; tabs.forEach(q => { const o = q === b && !ab; q.setAttribute('aria-expanded', o); $('t-' + q.dataset.t).hidden = !o; }); });
  $('bPiezas').onclick = () => panel(!document.body.classList.contains('conPanel')); $('cerrarP').onclick = () => panel(false); panel(innerWidth > 1180);
  $('cerrarF').onclick = () => elegir(null); $('bAcercar').onclick = () => acercar(sel.p, sel.n); $('bAislar').onclick = () => { const p = sel.p, solo = aislado && aislado.set.size === 1; aislado = solo ? null : { set: new Set([p]) }; elegir(p); encuadrar([p]); };
  $('bConj').onclick = () => { const p = sel.p, c = compDe(p); aislado = aislado?.c === c ? null : { set: c.set, c }; elegir(p); encuadrar(c.lista); };
  $('bDesarmar').onclick = () => { const p = sel.p, c = compDe(p); c.e = c.e > .5 ? 0 : 1; if (c.e) aislado = { set: c.set, c }; elegir(p); encuadrar(c.lista, c); };
  $('r-conj').addEventListener('input', e => { const c = compDe(sel.p); c.e = +e.target.value; e.target.style.setProperty('--p', c.e * 100 + '%'); $('bDesarmar').textContent = c.e > .5 ? 'Armar' : 'Desarmar'; $('bDesarmar').setAttribute('aria-pressed', c.e > .5); });
  $('bTodo').onclick = () => { armarTodo(); aislado = null; elegir(null); ir('ext'); };
  $('bQuitar').onclick = () => { sel.p.oculta = true; if (aislado && aislado.set.size === 1) aislado = null; elegir(null); $('bVolver').hidden = false; }; $('bVolver').onclick = () => { parts.forEach(p => { p.oculta = false; p.off.set(0, 0, 0); colocar(p); }); if (cargado) { tramoCable.oculta = true; } $('bVolver').hidden = true; materialesSucios = true; };
  $('fTorn').onclick = () => { const n = sel.n == null ? 0 : (sel.n + 1) % sel.p.tornillos.length; elegir(sel.p, n); acercar(sel.p, n); }; $('fPieza').onclick = () => { elegir(sel.p); acercar(sel.p); };
  $('bPlegar').onclick = () => { const m = $('pie').classList.toggle('min'); $('bPlegar').textContent = m ? 'Mostrar controles' : 'Ocultar'; $('bPlegar').setAttribute('aria-expanded', !m); medir(); };
  $('bReset').onclick = () => { armarTodo(); quitarAuto(); if (luces) $('bLuces').click(); if (noche) $('bNoche').click(); if (mano) $('bMano').click(); if (manejar) salirManejar(true); ['desp', 'trans', 'corte', 'cab', 'pue', 'dz', 'inc', 'dir', 'rpm'].forEach(k => pon(k, 0)); E.marcha = 'N'; $('rel').textContent = 'Punto muerto: las ruedas no reciben fuerza'; document.querySelectorAll('[data-m]').forEach(q => q.setAttribute('aria-pressed', q.dataset.m === 'N')); $('bVolver').click(); aislado = null; elegir(null); document.querySelectorAll('.apagado .ojo').forEach(b => b.click()); ir('ext'); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !vit) { if (simple) volver(); else if (manejar) salirManejar(); else if (andar) salirAndar(); else if (sel) elegir(null); else if (aislado) $('bTodo').click(); else volver(); } });
}

// ---------- recorrido a pie ----------
const tec = {}; let giroY = 0, giroX = 0;
function caminar(cv) {
  extras(); $('bAndar').onclick = () => andar ? salirAndar() : entrarAndar(); addEventListener('keydown', e => { if (e.target.matches?.('input[type=search]')) return; tec[e.code] = 1; if ((andar || manejar) && /Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', e => tec[e.code] = 0); addEventListener('blur', () => { for (const k in tec) tec[k] = 0; });
  document.querySelectorAll('[data-k]').forEach(b => { const s = v => e => { e.preventDefault(); tec[b.dataset.k] = v; }; b.addEventListener('pointerdown', s(1)); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(t, s(0)); });
  cv.addEventListener('pointermove', e => { if (!andar || !e.buttons) return; giroY -= e.movementX * .0042; giroX = Math.max(-1.5, Math.min(1.5, giroX - e.movementY * .0042)); sucio = true; });
}
function entrarAndar() { armarTodo(); if (aislado) { aislado = null; elegir(null); } if (manejar) salirManejar(true); vuelo = null; andar = true; orb.enabled = false; cam.position.set(3.6, 1.66, -3.2); cam.fov = 62; cam.updateProjectionMatrix(); giroY = Math.atan2(cam.position.x + .6, cam.position.z - 0) ; giroX = -.1; document.body.classList.add('andando'); $('bAndar').setAttribute('aria-pressed', true); document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', false)); $('bAndar').blur(); medir(); }
function salirAndar() { andar = false; orb.enabled = true; cam.fov = 42; cam.updateProjectionMatrix(); const d = new THREE.Vector3(); cam.getWorldDirection(d); orb.target.copy(cam.position).addScaledVector(d, 3); document.body.classList.remove('andando'); $('bAndar').setAttribute('aria-pressed', false); medir(); }
function andarPaso(dt) {
  cam.rotation.set(giroX, giroY, 0, 'YXZ'); const f = (tec.KeyW || tec.ArrowUp || 0) - (tec.KeyS || tec.ArrowDown || 0), l = (tec.KeyD || tec.ArrowRight || 0) - (tec.KeyA || tec.ArrowLeft || 0), u = (tec.KeyE || 0) - (tec.KeyQ || 0); if (!f && !l && !u) return;
  const v = (tec.ShiftLeft ? 2.6 : 1.25) * dt, s = Math.sin(giroY), c = Math.cos(giroY); cam.position.x += (-s * f + c * l) * v; cam.position.z += (-c * f - s * l) * v; cam.position.y = Math.max(.12, Math.min(4, cam.position.y + u * v * .7)); cam.position.x = Math.max(-15, Math.min(9, cam.position.x)); cam.position.z = Math.max(-10, Math.min(10, cam.position.z)); sucio = true;
}
function medir() { const w = innerWidth, h = innerHeight; rend.setSize(w, h, false); if (fx) { fx.comp.setPixelRatio(rend.getPixelRatio()); fx.comp.setSize(w, h); } cam.aspect = w / h; if (vit || simple) { cam.clearViewOffset(); cam.updateProjectionMatrix(); if (vit) camaraVitrina(); sucio = true; return; } const ix = w > 820 && document.body.classList.contains('conPanel') ? 300 : 0, iy = andar || manejar ? 0 : w > 820 ? ($('pie').classList.contains('min') ? 40 : 105) : document.body.classList.contains('conFicha') ? h * .42 : $('pie').classList.contains('min') ? 60 : 150; cam.setViewOffset(w, h, -ix / 2, iy / 2, w, h); sucio = true; }
