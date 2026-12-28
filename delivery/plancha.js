// Plancha hidráulica: falso chasis, bastidor que inclina, plataforma que desliza y malacate.
import { THREE, M, Pieza, conjunto, grupo, V, poli, circulo } from './base.js';

const S = 'Plancha', MA = 'Malacate', H = 'Hidráulica', EL = 'Eléctrico';
const PV = [-5.80, .90, 0], LADOS = [-1, 1], ld = s => s < 0 ? 'izquierdo' : 'derecho', zz = s => s < 0 ? '-z' : 'z';
let inc, desl, cils = [], tambor; export const RECORRIDO = 2.7, palancas = []; export let tramoCable;

export function plancha() {
  const fc = new Pieza('Falso chasis', S, 'Marco apoyado sobre los largueros. Reparte el peso de la plancha.', { ex: [0, .18, 0] });
  for (const s of LADOS) { fc.box(5.4, .04, .07, M.negro, -3.6, .867, s * .39, .004); for (let i = 0; i < 6; i++) { const x = -1.2 - i * .9; fc.box(.10, .16, .008, M.negro, x, .80, s * .436); fc.torn(x - .03, .76, s * .44, zz(s), 14).torn(x + .03, .76, s * .44, zz(s), 14).torn(x, .85, s * .44, zz(s), 12); } }
  for (const x of [-1.0, -2.4, -3.7, -4.75, -5.5]) fc.box(.07, .035, .78, M.negro, x, .866, 0, .004);
  for (const s of LADOS) { fc.box(.18, .11, .03, M.negro, PV[0], .89, s * .44, .01); fc.torn(PV[0] - .06, .87, s * .457, zz(s), 14).torn(PV[0] + .06, .87, s * .457, zz(s), 14); }
  const pe = new Pieza('Perno de giro de la plancha', S, 'Eje de acero sobre el que se inclina todo el conjunto.', { ex: [0, .1, 1.0] }); pe.cil(.026, 1.02, 'z', M.maquinado, ...PV); for (const s of LADOS) pe.cil(.04, .012, 'z', M.acero, PV[0], PV[1], s * .505).torn(PV[0], PV[1] + .03, s * .505, 'y', 8, 'allen');
  // protector de cabina
  const pr = new Pieza('Protector de cabina', S, 'Reja que frena la carga si se corre hacia adelante.', { ex: [.05, .75, 0] });
  for (const s of LADOS) pr.box(.07, 1.12, .07, M.negro, -.745, 1.44, s * .86, .006).barra([-.75, 1.05, s * .86], [-.75, .87, s * .42], .03, M.negro).box(.16, .012, .16, M.negro, -.76, .89, s * .40);
  pr.box(.07, .07, 1.79, M.negro, -.745, 1.985, 0, .006).box(.06, .06, 1.79, M.negro, -.745, 1.18, 0, .006); for (let i = 0; i < 15; i++) pr.box(.012, .76, .012, M.negro, -.745, 1.58, -.78 + i * .1114); for (let i = 0; i < 6; i++) pr.box(.010, .010, 1.7, M.negro, -.745, 1.28 + i * .125, 0); for (const s of LADOS) for (const x of [-.80, -.72]) pr.torn(x, .896, s * .44, 'y', 14).torn(x, .896, s * .36, 'y', 14);
  const ba = new Pieza('Baliza', EL, 'Luces ámbar que avisan que el camión está trabajando.', { ex: [.05, 1.05, 0] }); ba.box(.16, .03, 1.1, M.negro, -.745, 2.04, 0, .008); for (const z of [-.42, -.2, .2, .42]) ba.box(.15, .075, .19, M.luzA, -.745, 2.09, z, .022); ba.box(.14, .065, .16, M.plastico, -.745, 2.085, 0, .01); ba.torn(-.70, 2.057, .54, 'y', 8).torn(-.70, 2.057, -.54, 'y', 8);

  // ---- bastidor basculante ----
  const t = conjunto(null, PV, [0, .45, 0]); inc = t.giro; const T = t.en;
  const bs = new Pieza('Bastidor de inclinación', S, 'Marco que levantan los cilindros. Guía la plataforma mientras desliza.', { en: T });
  for (const s of LADOS) { bs.box(4.95, .075, .055, M.negro, -3.475, .925, s * .36, .004).box(.16, .10, .02, M.negro, PV[0], .91, s * .40, .008); for (let i = 0; i < 8; i++) { bs.box(.12, .012, .06, M.papel, -1.3 - i * .6, .967, s * .36); bs.torn(-1.34 - i * .6, .973, s * .36, 'y', 6, 'allen').torn(-1.26 - i * .6, .973, s * .36, 'y', 6, 'allen'); } }
  for (const x of [-1.05, -2.1, -3.1, -4.1, -5.0, -5.8]) bs.box(.06, .06, .70, M.negro, x, .925, 0, .004);
  const cd = new Pieza('Cilindro de deslizamiento: camisa', H, 'Tubo fijo al bastidor. El aceite empuja el vástago y la plataforma se corre hacia atrás.', { en: T, ex: [0, .16, 0] }); cd.cil(.048, 3.3, 'x', M.negro, -2.66, .935, .13).cil(.055, .06, 'x', M.acero, -4.29, .935, .13).cil(.055, .05, 'x', M.acero, -1.02, .935, .13).cil(.012, .04, 'y', M.laton, -1.2, .99, .13).cil(.012, .04, 'y', M.laton, -4.15, .99, .13); cd.corona(-.995, .935, .13, 'x', .038, 4, 10, 'allen');

  // ---- plataforma ----
  const pl = conjunto(T, [0, 0, 0], [0, .35, 0]); desl = pl.giro; const D = pl.en;
  const X1 = -.85, X2 = -6.35, Lp = X1 - X2, xc = (X1 + X2) / 2;
  const ch = new Pieza('Piso de la plataforma', S, 'Chapa de acero donde se apoya el vehículo cargado.', { en: D, ex: [0, .42, 0], dato: `Largo ${Lp.toFixed(2).replace('.', ',')} m y ancho 2,30 m (estimados por foto)` });
  { const s = new THREE.Shape(); s.moveTo(X1, -1.12); s.lineTo(X1, 1.12); s.lineTo(X2, 1.12); s.lineTo(X2, -1.12); s.closePath(); for (const x of [-1.6, -2.75, -3.9, -5.05]) for (const q of LADOS) for (const k of [.45, .85]) { const h = poli([[x - .05, q * k - .012], [x + .05, q * k - .012], [x + .05, q * k + .012], [x - .05, q * k + .012]], .01); s.holes.push(new THREE.Path(h.getPoints(4))); } ch.ext(s, .006, M.diamante, 0, 1.127, 0, { rx: Math.PI / 2 }); }
  const vg = new Pieza('Vigas de la plataforma', S, 'Dos vigas largas y travesaños que dan rigidez al piso.', { en: D }); for (const s of LADOS) vg.box(Lp, .012, .08, M.negro, xc, .98, s * .36).box(Lp, .10, .010, M.negro, xc, 1.03, s * .36).box(Lp, .012, .08, M.negro, xc, 1.076, s * .36); for (let i = 0; i < 14; i++) { const x = X1 - .06 - i * .41; vg.box(.006, .042, 2.22, M.negro, x, 1.103, 0).box(.05, .006, 2.22, M.negro, x - .022, 1.085, 0); }
  for (const s of LADOS) { const la = new Pieza(`Lateral de plancha ${ld(s)}`, S, 'Borde reforzado que evita que las ruedas se salgan.', { en: D, ex: [0, .1, s * .45] }); la.box(Lp, .15, .05, M.azul, xc, 1.10, s * 1.145, .008).box(Lp, .02, .07, M.azul, xc, 1.18, s * 1.138, .008); la.ext([[X2, 1.03], [X2 - .20, 1.06], [X2 - .20, 1.09], [X2, 1.185]], .05, M.azul, 0, 0, s * 1.145); for (let i = 0; i < 9; i++) { la.torn(X1 - .2 - i * .64, 1.06, s * 1.17, zz(s), 10); } const lz = new Pieza(`Luces laterales ${s < 0 ? 'izquierdas' : 'derechas'}`, EL, 'Marcan el largo del camión de noche.', { en: D, ex: [0, .1, s * .65] }); for (let i = 0; i < 4; i++) { lz.box(.07, .03, .014, M.luzA, X1 - .5 - i * 1.4, 1.11, s * 1.176, .006).torn(X1 - .55 - i * 1.4, 1.11, s * 1.172, zz(s), 5, 'phil').torn(X1 - .45 - i * 1.4, 1.11, s * 1.172, zz(s), 5, 'phil'); } }
  const co = new Pieza('Cola de la plataforma', S, 'Punta en rampa que apoya en el piso para que el vehículo suba.', { en: D, ex: [-.35, .05, 0] }); co.ext([[X2, 1.03], [X2, 1.13], [X2 - .20, 1.085], [X2 - .20, 1.065]], 2.24, M.chapa).cil(.024, 2.2, 'z', M.acero, X2 - .185, 1.07, 0); for (let i = 0; i < 8; i++) co.torn(X2 - .05, 1.122, -1.0 + i * .285, 'y', 12, 'allen');
  const cv = new Pieza('Cilindro de deslizamiento: vástago', H, 'Barra cromada unida a la plataforma.', { en: D, ex: [0, .16, .2] }); cv.cil(.026, 3.4, 'x', M.cromo, -2.75, .935, .13).box(.07, .11, .07, M.fundicion, -4.44, .965, .13, .008).cil(.016, .1, 'z', M.maquinado, -4.44, .935, .13); cv.torn(-4.44, 1.02, .155, 'y', 12);
  const tr = new Pieza('Cadenas y ganchos de amarre', S, 'Sujetan el vehículo por las ruedas.', { en: D, ex: [0, .6, 0] }); for (const s of LADOS) for (const x0 of [-2.6, -5.5]) { for (let i = 0; i < 12; i++) tr.toro(.014, .004, i % 2 ? 'y' : 'z', M.zinc, x0 + .03 + i * .021, 1.142, s * .85, { s: 14, r: 6 }); tr.toro(.022, .006, 'y', M.amarillo, x0 + .31, 1.142, s * .85, { arco: 4.6, s: 18, r: 7 }); }
  // malacate
  const mg = grupo(D, [-1.02, 1.13, 0], [.05, .55, 0]), W = (n, info, ex, o = {}) => new Pieza(n, o.sis || MA, info, { en: mg, ex, ...o });
  const bm = W('Base del malacate', 'Soporte atornillado al frente de la plataforma.', [0, -.08, 0]); bm.box(.26, .012, .62, M.negro, 0, .008, 0); for (const s of LADOS) { bm.box(.22, .19, .014, M.negro, 0, .10, s * .2, .004); for (const x of [-.1, .1]) bm.torn(x, .014, s * .27, 'y', 14); } bm.cil(.012, .42, 'z', M.acero, .09, .17, 0).cil(.012, .42, 'z', M.acero, -.09, .17, 0); for (const s of LADOS) for (const x of [-.09, .09]) bm.torn(x, .17, s * .208, zz(s), 12, 'tuerca');
  tambor = W('Tambor', 'Enrolla el cable de acero.', [0, .25, 0], { pos: [0, .10, 0] }); tambor.cil(.038, .37, 'z', M.aceroOsc, 0, 0, 0); for (const s of LADOS) tambor.cil(.085, .008, 'z', M.aceroOsc, 0, 0, s * .182);
  const ca = W('Cable de acero', 'Tira del vehículo para subirlo.', [0, .4, 0], { pos: [0, .10, 0] }); for (let k = 0; k < 2; k++) for (let i = 0; i < 30; i++) ca.toro(.044 + k * .009, .0052, 'z', M.cable, 0, 0, -.165 + i * .0114, { s: 24, r: 6 });
  const cl = tramoCable = W('Tramo de cable y gancho', 'Gancho con traba de seguridad.', [-.2, .35, 0]); cl.tubo([[-.02, .045, 0], [-.3, .03, 0], [-1.2, .018, 0]], .0052, M.cable).box(.05, .02, .03, M.acero, -1.22, .018, 0, .006).toro(.032, .009, 'y', M.amarillo, -1.29, .018, 0, { arco: 4.7, s: 24, giro: 1 }).barra([-1.265, .018, .02], [-1.30, .018, .036], .004, M.acero); cl.torn(-1.22, .03, 0, 'y', 8, 'tuerca');
  const rm = W('Reductor del malacate', 'Multiplica la fuerza del motor hidráulico.', [0, .1, .4], { shell: true }); rm.cil(.082, .10, 'z', M.fundicion, 0, .10, .262).cil(.05, .03, 'z', M.fundicion, 0, .10, .325); rm.corona(0, .10, .312, 'z', .068, 8, 8, 'allen');
  const pn = W('Engranajes planetarios del malacate', 'Van dentro del reductor.', [0, .1, .62]); { const g = new THREE.TorusGeometry(.07, .006, 8, 40); pn.add(g, M.acero, 0, .10, .262); for (let i = 0; i < 3; i++) pn.cil(.022, .02, 'z', M.maquinado, Math.cos(i * 2.094) * .043, .10 + Math.sin(i * 2.094) * .043, .262, { s: 14 }); pn.cil(.02, .024, 'z', M.laton, 0, .10, .262, { s: 12 }); }
  const mh = W('Motor hidráulico del malacate', 'Gira con aceite a presión.', [0, .1, -.4], { sis: H }); mh.cil(.045, .12, 'z', M.negro, 0, .10, -.272).box(.07, .07, .04, M.aluminio, 0, .10, -.225, .006).cil(.011, .03, 'y', M.laton, .02, .15, -.28).cil(.011, .03, 'y', M.laton, -.02, .15, -.28); mh.torn(.026, .126, -.246, '-z', 10, 'allen').torn(-.026, .126, -.246, '-z', 10, 'allen').torn(.026, .074, -.246, '-z', 10, 'allen').torn(-.026, .074, -.246, '-z', 10, 'allen');

  // cilindros de inclinación (se orientan solos)
  for (const s of LADOS) { const g0 = new THREE.Group(), g1 = new THREE.Group(); (g0.name = 'cil'); fc.g.parent.add(g0, g1);
    const c = new Pieza(`Cilindro de inclinación ${ld(s)}: camisa`, H, 'Los dos cilindros levantan el frente de la plancha.', { en: g0, ex: [0, 0, s * .5] }); c.cil(.045, .92, 'y', M.negro, 0, .5, 0).cil(.052, .05, 'y', M.acero, 0, .96, 0).cil(.03, .07, 'z', M.fundicion, 0, 0, 0).cil(.012, .04, 'x', M.laton, .05, .14, 0).cil(.012, .04, 'x', M.laton, .05, .86, 0); c.torn(0, 0, .036, 'z', 16, 'tuerca');
    const v = new Pieza(`Cilindro de inclinación ${ld(s)}: vástago`, H, 'Barra cromada que sale con la presión del aceite.', { en: g1, ex: [0, 0, s * .5] }); v.cil(.024, .92, 'y', M.cromo, 0, .46, 0).cil(.03, .07, 'z', M.fundicion, 0, 0, 0); v.torn(0, 0, .036, 'z', 16, 'tuerca'); cils.push({ g0, g1, a: V(-4.55, .70, s * .27), b: V(-3.05, .905, s * .27) }); }
  const sc = new Pieza('Soportes de cilindros de inclinación', S, 'Anclan los cilindros al chasis y al bastidor.', { ex: [0, -.2, 0] }); sc.box(.08, .08, .84, M.negro, -4.55, .67, 0, .006); for (const s of LADOS) for (const k of [-.05, .05]) sc.box(.09, .1, .012, M.negro, -4.55, .71, s * .27 + k, .004); for (const s of LADOS) sc.torn(-4.55, .715, s * .38, 'y', 14).torn(-4.55, .63, s * .38, '-y', 14);

  // ---- hidráulica ----
  const th = new Pieza('Tanque de aceite hidráulico', H, 'Guarda y enfría el aceite de la plancha.', { ex: [0, 0, .85] }); th.box(.46, .32, .28, M.negro, -2.28, .62, .84, .02).cil(.03, .04, 'y', M.plastGris, -2.40, .80, .84).box(.02, .13, .008, M.vidrio, -2.10, .62, .984).cil(.04, .1, 'y', M.filtro, -2.18, .83, .84); th.fila([-2.46, .75, .982], [-2.10, .75, .982], 3, 'z', 8).torn(-2.28, .455, .84, '-y', 18);
  const co2 = new Pieza('Comando de válvulas', H, 'Reparte el aceite: una válvula inclina, otra desliza y otra mueve el malacate.', { ex: [0, 0, 1.1] }); co2.box(.30, .09, .11, M.aluminio, -2.85, .69, 1.0, .008);
  ['inclinar', 'deslizar', 'malacate'].forEach((n, i) => { const x = -2.94 + i * .09; co2.box(.065, .11, .09, M.fundicion, x, .69, 1.0, .006).cil(.011, .03, 'y', M.laton, x - .014, .63, .985).cil(.011, .03, 'y', M.laton, x + .014, .63, 1.015).torn(x, .67, 1.046, 'z', 6, 'allen');
    const l = new Pieza(`Palanca: ${n}`, H, n === 'inclinar' ? 'Sube y baja el frente de la plancha.' : n === 'deslizar' ? 'Corre la plancha hacia atrás y hacia adelante.' : 'Enrolla o suelta el cable.', { pos: [x, .74, 1.03], ex: [0, .1, 1.1] }); l.barra([0, 0, 0], [0, .17, .045], .007, M.acero).cil(.012, .02, 'y', M.negro, 0, .01, 0).add(new THREE.SphereGeometry(.021, 18, 14), i < 2 ? M.rojo : M.negro, 0, .18, .048); palancas.push(l.i); });
  co2.torn(-2.985, .72, 1.056, 'z', 8, 'allen').torn(-2.715, .72, 1.056, 'z', 8, 'allen');
  const so = new Pieza('Soporte del comando', H, 'Chapa que sostiene las válvulas.', { ex: [0, -.15, .8] }); so.box(.42, .012, .5, M.negro, -2.85, .61, .80, .003).box(.42, .14, .012, M.negro, -2.85, .69, .45); so.torn(-3.0, .72, .456, 'z', 12).torn(-2.7, .72, .456, 'z', 12);
  const mg2 = new Pieza('Mangueras hidráulicas', H, 'Llevan el aceite a presión desde la bomba a cada cilindro.', { ex: [0, -.12, .25] });
  mg2.tubo([[-.53, .66, .39], [-.9, .60, .50], [-1.9, .56, .52], [-2.7, .58, .72], [-2.99, .62, .98]], .011, M.manguera).tubo([[-.60, .60, .34], [-1.2, .54, .48], [-2.1, .52, .66]], .015, M.manguera);
  for (let i = 0; i < 3; i++) { const x = -2.94 + i * .09; mg2.tubo([[x, .61, .99], [x - .02, .55, .85], [x - .3, .57, .47 + i * .006], [-4.0, .60, .47 + i * .008], [-4.5, .62 + i * .015, .36 + i * .01]], .0085, M.manguera, { n: 40 }); }
  for (const s of LADOS) { const cj = new Pieza(`Caja de herramientas ${s < 0 ? 'izquierda' : 'derecha'}`, S, 'Guarda eslingas, cadenas y el gato.', { ex: [0, 0, s * .85], shell: true }); const x = s < 0 ? -3.05 : -3.55, a = s < 0 ? .9 : .56; cj.box(a, .38, .36, M.negro, x, .60, s * .86, .012).box(a - .06, .32, .012, M.negro, x, .60, s * 1.044, .006).box(.08, .05, .018, M.acero, x, .70, s * 1.052, .006); for (const k of [-.38, .38]) cj.torn(x + k * a, .47, s * 1.05, zz(s), 6).torn(x + k * a, .74, s * 1.05, zz(s), 6); }

  // paragolpes y luces traseras
  const pt = new Pieza('Paragolpes trasero', S, 'Barra que evita que un auto se meta debajo.', { ex: [-.5, -.2, 0] }); for (const s of LADOS) { pt.box(.08, .1, .80, M.negro, -6.36, .50, s * .70, .008).box(.05, .32, .06, M.negro, -6.30, .66, s * .39, .004).box(.004, .06, .74, M.rojo, -6.402, .50, s * .70); for (let i = 0; i < 4; i++) pt.box(.005, .06, .08, M.filtro, -6.403, .50, s * (.40 + i * .19)); pt.torn(-6.30, .76, s * .425, zz(s), 14).torn(-6.30, .68, s * .425, zz(s), 14); }
  for (const s of LADOS) { const lu = new Pieza(`Luces traseras ${s < 0 ? 'izquierdas' : 'derechas'}`, EL, 'Posición, freno, giro y marcha atrás.', { ex: [-.65, .05, s * .15] }); lu.box(.05, .13, .52, M.negro, -6.38, .69, s * .78, .012); [[.60, M.luzR], [.72, M.luzR], [.84, M.luzA], [.96, M.luzB]].forEach(([z, m]) => lu.cil(.05, .018, 'x', m, -6.412, .69, s * z, { s: 26 }).toro(.052, .005, 'x', M.cromo, -6.412, .69, s * z, { s: 30 })); for (const z of [.54, 1.02]) for (const y of [.645, .735]) lu.torn(-6.406, y, s * z, '-x', 5, 'phil'); }
}

const Y = V(0, 1, 0), tmp = V(0, 0, 0);
// k: 0 a 1. Devuelve la inclinación real, limitada para que la cola no atraviese el piso
export function moverPlancha(dz, inclina) {
  const s = dz * RECORRIDO, max = Math.min(.31, Math.asin(Math.min(1, 1.04 / (.76 + s)))); const a = Math.min(inclina * .31, max);
  inc.rotation.z = a; desl.position.x = -s;
  for (const c of cils) { const b = tmp.copy(c.b).sub(V(...PV)).applyAxisAngle(V(0, 0, 1), a).add(V(...PV)).clone(), d = b.clone().sub(c.a).normalize(); c.g0.position.copy(c.a); c.g0.quaternion.setFromUnitVectors(Y, d); c.g1.position.copy(b); c.g1.quaternion.setFromUnitVectors(Y, d.negate()); }
  return a;
}
// punto de la plataforma (en reposo) llevado a su lugar actual
export const enPlancha = (x, y) => V(x - PV[0] + desl.position.x, y - PV[1], 0).applyAxisAngle(V(0, 0, 1), inc.rotation.z).add(V(...PV));
export const girarTambor = a => { tambor.i.rotation.z += a; };
