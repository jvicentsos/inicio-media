// Chasis, ejes, suspensión, frenos, ruedas, tanques y batería.
import { THREE, M, Pieza, conjunto, grupo, disco, engranaje, poli, EJEX } from './base.js';

const S = 'Chasis', SU = 'Suspensión y ejes', FR = 'Frenos', RU = 'Ruedas', CO = 'Combustible', EL = 'Eléctrico', TR = 'Transmisión';
export const giros = { ruedasD: [], ruedasT: [], cardan: [], corona: [], direccion: [], barra: null };
export const TRAS = -4.2; const R = .383, LADOS = [-1, 1], lado = s => s < 0 ? 'izquierdo' : 'derecho', ladoF = s => s < 0 ? 'izquierda' : 'derecha';

export function chasis() {
  // largueros: perfil C de 192,8 x 65 x 5,9 mm, 750 mm entre caras externas
  for (const s of LADOS) {
    const p = new Pieza(`Larguero ${lado(s)}`, S, 'Viga en C que recorre todo el camión. Sostiene cabina, motor, ejes y plancha.', { ex: [0, 0, s * .55], dato: 'Bastidor de 750 mm. Sección máxima 192,8 × 65 × 5,9 mm (ficha oficial)' });
    const xs = .95, xe = -6.135, L = xs - xe, c = (xs + xe) / 2, z = s * .375;
    p.box(L, .1928, .0059, M.chasis, c, .745, z - s * .003).box(L, .0059, .065, M.chasis, c, .8385, z - s * .0325).box(L, .0059, .065, M.chasis, c, .6515, z - s * .0325);
    for (let x = .6; x > -5.95; x -= .3) p.torn(x, .81, z, s < 0 ? '-z' : 'z', 12, 'remache').torn(x - .15, .68, z, s < 0 ? '-z' : 'z', 12, 'remache');
  }
  [.86, -.95, -2.04, -2.9, -3.62, -4.85, -6.06].forEach((x, i) => {
    const p = new Pieza(`Travesaño ${i + 1}`, S, 'Une los dos largueros y evita que el chasis se tuerza.', { ex: [0, -.35, 0] });
    const b = i ? 0 : -.24; p.box(.09, .006, .73, M.chasis, x, .82 + b, 0).box(.006, .06, .73, M.chasis, x + .042, .79 + b, 0).box(.006, .06, .73, M.chasis, x - .042, .79 + b, 0); if (!i) for (const s of LADOS) p.box(.09, .16, .008, M.chasis, x, .62, s * .362);
    for (const s of LADOS) { p.box(.16, .15, .006, M.chasis, x, .74, s * .363); for (const dx of [-.06, .06]) for (const y of [.70, .78]) p.torn(x + dx, y, s * .359, s < 0 ? 'z' : '-z', 12, 'tuerca'); }
  });

  // ---- eje delantero ----
  const d = grupo(null, [0, 0, 0], [0, -.45, 0]);
  const viga = new Pieza('Viga del eje delantero', SU, 'Viga forjada en I, con caída al centro para dejar lugar al cárter del motor.', { en: d, dato: 'Peso bruto del camión: 7.500 kg (ficha oficial)' });
  const perfil = z => Math.abs(z) < .38 ? .335 : .335 + Math.min(1, (Math.abs(z) - .38) / .28) * .05;
  for (let i = 0; i < 24; i++) { const z = -.7 + i * .0583 + .029, y = (perfil(z - .031) + perfil(z + .031)) / 2, rx = -Math.atan2(perfil(z + .031) - perfil(z - .031), .0625); viga.box(.09, .016, .066, M.fundicion, 0, y + .035, z, 0, rx).box(.09, .016, .066, M.fundicion, 0, y - .035, z, 0, rx).box(.02, .06, .066, M.fundicion, 0, y, z, 0, rx); }
  for (const s of LADOS) {
    viga.box(.12, .02, .1, M.fundicion, 0, .385, s * .345); const kp = conjunto(d, [0, 0, s * .705]), dd = kp.en; giros.direccion.push(kp.giro); kingpin[s] = dd;
    const m = new Pieza(`Muñón y maza ${ladoF(s)}`, SU, 'Permite girar la rueda y lleva los rodamientos.', { en: dd, ex: [0, 0, s * .25] });
    m.cil(.024, .2, 'y', M.maquinado, 0, .385, s * .705).box(.09, .18, .05, M.fundicion, 0, .385, s * .715, .01).cil(.032, .16, 'z', M.maquinado, 0, R, s * .805);
    m.torn(0, .49, s * .705, 'y', 16, 'tuerca').torn(.035, .42, s * .745, s < 0 ? '-z' : 'z', 12).torn(-.035, .42, s * .745, s < 0 ? '-z' : 'z', 12).torn(.035, .34, s * .745, s < 0 ? '-z' : 'z', 12).torn(-.035, .34, s * .745, s < 0 ? '-z' : 'z', 12);
    rodamiento(dd, `Rodamiento cónico ${ladoF(s)} interno`, .034, .062, .022, 0, R, s * .795, s, .32);
    rodamiento(dd, `Rodamiento cónico ${ladoF(s)} externo`, .026, .05, .02, 0, R, s * .875, s, .42);
    freno(dd, 0, s, s * .765, 'delantero');
    // ballesta
    const b = new Pieza(`Ballesta delantera ${ladoF(s)}`, SU, 'Hojas semielípticas de acero que absorben los baches.', { ex: [0, -.35, s * .35] });
    const arco = (x, k) => .455 + k * (x * x) * .28;
    for (let h = 0; h < 3; h++) hoja(b, .68 - h * .16, .065, .013, x => arco(x, 1) - h * .015, s * .345);
    b.cil(.028, .07, 'z', M.acero, .68, .60, s * .345).cil(.028, .07, 'z', M.acero, -.68, .60, s * .345);
    abraz(b, 0, .455, s * .345, .075, .4);
    const sop = new Pieza(`Soportes de ballesta delantera ${ladoF(s)}`, S, 'Unen los extremos de la ballesta con el larguero. El trasero es basculante.', { ex: [0, 0, s * .4] });
    for (const x of [.68, -.68]) { sop.box(.11, .14, .09, M.fundicion, x, .665, s * .38, .012); for (const dx of [-.035, .035]) for (const y of [.69, .73]) sop.torn(x + dx, y, s * .425, s < 0 ? '-z' : 'z', 14); sop.torn(x, .60, s * .425, s < 0 ? '-z' : 'z', 16, 'tuerca'); }
    amortiguador(`Amortiguador delantero ${lado(s)}`, [.19, .35, s * .475], [.27, .78, s * .415], s);
  }
  const est = new Pieza('Barra estabilizadora delantera', SU, 'Reduce la inclinación del camión en las curvas.', { ex: [.2, -.4, 0] });
  est.tubo([[-.12, .35, -.55], [.28, .42, -.53], [.3, .42, -.40], [.3, .42, .40], [.28, .42, .53], [-.12, .35, .55]], .016, M.negro, { t: .15 });
  for (const s of LADOS) est.box(.07, .06, .05, M.caucho, .3, .42, s * .29, .01).torn(.27, .455, s * .29, 'y', 10).torn(.33, .455, s * .29, 'y', 10);
  const bd = new Pieza('Barra de dirección', SU, 'Une las dos ruedas delanteras para que giren juntas.', { en: d, ex: [-.3, -.1, 0] });
  bd.cil(.017, 1.25, 'z', M.negro, -.17, .33, 0); for (const s of LADOS) bd.box(.17, .025, .04, M.fundicion, -.09, .34, s * .665, .01).cil(.026, .05, 'y', M.acero, -.17, .34, s * .635).torn(-.17, .365, s * .635, 'y', 12, 'tuerca');
  giros.barra = bd.i;
  const cd = new Pieza('Caja de dirección hidráulica', SU, 'Multiplica la fuerza del volante con aceite a presión.', { pos: [-.02, 0, .055], ex: [.35, 0, -.45] });
  cd.cil(.055, .2, 'x', M.fundicion, .62, .74, -.50).box(.12, .15, .1, M.fundicion, .62, .72, -.5, .02).cil(.024, .14, 'y', M.acero, .62, .60, -.52).box(.03, .2, .04, M.fundicion, .62, .47, -.54, .01).barra([.62, .39, -.55], [.05, .42, -.66], .014, M.negro).tubo([[.55, .80, -.5], [.45, .9, -.46], [.5, 1.0, -.3]], .009, M.manguera);
  cd.fila([.56, .78, -.555], [.68, .78, -.555], 2, '-z', 12).fila([.56, .66, -.555], [.68, .66, -.555], 2, '-z', 12).torn(.62, .37, -.55, '-y', 14, 'tuerca');

  // ---- eje trasero ----
  const t = grupo(null, [TRAS, 0, 0], [0, -.55, 0]);
  const car = new Pieza('Carcasa del eje trasero', SU, 'Protege el diferencial y los semiejes. Contiene el aceite del diferencial.', { en: t, shell: true, dato: 'Diferencial HINO 5500 (ficha oficial)' });
  for (const s of LADOS) car.cil(.062, .53, 'z', M.fundicion, 0, R, s * .40, { r2: s > 0 ? .055 : .085 });
  car.toro(.155, .035, 'x', M.fundicion, 0, R, 0, { s: 36 }).cil(.165, .05, 'x', M.fundicion, .03, R, 0, { abierto: true });
  car.corona(.062, R, 0, 'x', .165, 12, 10);
  const tapa = new Pieza('Tapa del diferencial', SU, 'Se saca para revisar la corona y cambiar el aceite.', { en: t, ex: [-.45, 0, 0], shell: true });
  tapa.torno([[.0, -.085], [.06, -.08], [.11, -.055], [.14, -.015], [.175, -.01], [.175, 0]], 'x', M.fundicion, -.05, R, 0); tapa.corona(-.062, R, 0, '-x', .165, 12, 10); tapa.torn(-.115, R - .06, 0, '-x', 18);
  const port = new Pieza('Porta piñón', SU, 'Sostiene el piñón de entrada con sus rodamientos.', { en: t, ex: [.35, 0, 0], shell: true });
  port.torno([[.17, .06], [.15, .075], [.09, .11], [.065, .2], [.06, .24]], 'x', M.fundicion, 0, R + .015, 0);
  const pin = new Pieza('Piñón de ataque', SU, 'Recibe el giro del cardán y mueve la corona.', { en: t, pos: [0, R + .015, .0], ex: [.62, 0, 0], dato: 'Reducción 4,875:1 (ficha oficial)' });
  pin.ext(engranaje(8, .032, .023, 0), .05, M.maquinado, .095, 0, 0, EJEX).cil(.02, .2, 'x', M.maquinado, .19, 0, 0).torno([[.02, .24], [.055, .245], [.055, .262], [.02, .27]], 'x', M.aceroOsc, 0, 0, 0); pin.corona(.262, 0, 0, 'x', .043, 4, 10, 'tuerca'); giros.cardan.push(pin.i);
  const corn = new Pieza('Corona', SU, 'Rueda dentada grande. Cambia el giro del cardán al sentido de las ruedas y baja la velocidad.', { en: t, pos: [0, R, 0], ex: [-.75, .05, 0], dato: '4,875 vueltas del cardán por cada vuelta de rueda' });
  corn.ext(engranaje(39, .14, .13, .08), .024, M.maquinado, 0, 0, -.045); corn.corona(0, 0, -.058, '-z', .095, 10, 10); giros.corona.push(corn.i);
  const caj = new Pieza('Caja de satélites', SU, 'Gira con la corona y lleva los satélites.', { en: t, pos: [0, R, 0], ex: [-1.0, 0, 0], shell: true });
  caj.torno([[.05, -.07], [.09, -.05], [.09, -.03], [.078, .0], [.07, .05], [.045, .075]], 'z', M.fundicion, 0, 0, 0); giros.corona.push(caj.i);
  const sat = new Pieza('Satélites y planetarios', SU, 'Dejan que una rueda gire más rápido que la otra en las curvas.', { en: t, pos: [0, R, 0], ex: [-1.3, 0, 0] });
  for (const s of LADOS) sat.ext(engranaje(16, .04, .032, .018), .022, M.maquinado, 0, 0, s * .036).ext(engranaje(10, .026, .019, .009), .02, M.acero, 0, s * .042, 0, { rx: Math.PI / 2 }); sat.cil(.009, .13, 'y', M.maquinado, 0, 0, 0); giros.corona.push(sat.i);
  for (const s of LADOS) {
    const se = new Pieza(`Semieje ${lado(s)}`, SU, 'Lleva el giro desde el diferencial hasta la rueda.', { en: t, pos: [0, R, 0], ex: [0, 0, s * 1.2] });
    se.cil(.019, .82, 'z', M.maquinado, 0, 0, s * .455).torno([[.02, 0], [.085, 0], [.085, .014], [.03, .03], [.0, .03]].map(p => [p[0], p[1] * s]), 'z', M.aceroOsc, 0, 0, s * .8625); se.corona(0, 0, s * .8775, s < 0 ? '-z' : 'z', .068, 8, 12); giros.ruedasT.push(se.i);
    rodamiento(t, `Rodamiento de maza trasera ${ladoF(s)}`, .06, .092, .028, 0, R, s * .7175, s, .5);
    freno(t, 0, s, s * .6575, 'trasero');
    const b = new Pieza(`Ballesta trasera ${ladoF(s)}`, SU, 'Doble etapa: las hojas de abajo trabajan solas cuando el camión va cargado.', { ex: [0, -.3, s * .35] });
    for (let h = 0; h < 3; h++) hoja(b, .72, .07, .018, x => .495 + x * x * .2 - h * .026, s * .375, TRAS);
    for (let h = 0; h < 2; h++) hoja(b, .5 - h * .12, .07, .016, x => .56 + x * x * .12 - h * -.02, s * .375, TRAS);
    b.cil(.028, .075, 'z', M.acero, TRAS + .72, .60, s * .375).cil(.028, .075, 'z', M.acero, TRAS - .72, .60, s * .375); abraz(b, TRAS, .5, s * .375, .085, .42);
    const sop = new Pieza(`Soportes de ballesta trasera ${ladoF(s)}`, S, 'Unen la ballesta trasera al larguero.', { ex: [0, 0, s * .45] });
    for (const x of [.72, -.72, .53, -.53]) { const g = Math.abs(x) > .6; sop.box(g ? .12 : .08, g ? .15 : .08, .09, M.fundicion, TRAS + x, g ? .67 : .70, s * .405, .012); for (const dx of g ? [-.038, .038] : [0]) for (const y of g ? [.69, .74] : [.71]) sop.torn(TRAS + x + dx, y, s * .45, s < 0 ? '-z' : 'z', 14); }
    amortiguador(`Amortiguador trasero ${lado(s)}`, [TRAS - .16, .33, s * .25], [TRAS - .42, .78, s * .30], s);
  }
  const et = new Pieza('Barra estabilizadora trasera', SU, 'Reduce la inclinación con carga alta sobre la plancha.', { ex: [-.3, -.35, 0] });
  et.tubo([[TRAS - .55, .62, -.32], [TRAS - .2, .30, -.33], [TRAS - .18, .28, -.25], [TRAS - .18, .28, .25], [TRAS - .2, .30, .33], [TRAS - .55, .62, .32]], .019, M.negro, { t: .15 }); for (const s of LADOS) et.torn(TRAS - .18, .305, s * .22, 'y', 10).torn(TRAS - .55, .645, s * .32, 'y', 12, 'tuerca');

  // ---- ruedas ----
  for (const s of LADOS) { kingpin[s].add(rueda(null, 0, s * .8275, s, false, `Rueda delantera ${ladoF(s)}`, giros.ruedasD, .55)); rueda(null, TRAS, s * .9125, s, false, `Rueda trasera ${ladoF(s)} externa`, giros.ruedasT, .95, true); rueda(null, TRAS, s * .6775, s, true, `Rueda trasera ${ladoF(s)} interna`, giros.ruedasT, .6, true); }
  const aux = conjunto(null, [-5.46, .5, 0], [0, -.55, 0]); aux.giro.rotation.x = -Math.PI / 2; aux.giro.position.set(0, .02, 0);
  { const g = new THREE.Group(); g.position.set(-5.46, .5, 0); aux.en.add(g); rueda(g, 0, 0, 1, false, 'Rueda de auxilio', null, 0, false, 0); }
  const pa = new Pieza('Porta rueda de auxilio', RU, 'Baja la rueda de auxilio con una cadena.', { ex: [0, -.2, 0] }); pa.box(.08, .04, .73, M.negro, -5.46, .69, 0).cil(.012, .12, 'y', M.acero, -5.46, .63, 0); pa.torn(-5.46, .71, .1, 'y', 12).torn(-5.46, .71, -.1, 'y', 12);
  for (const s of LADOS) {
    const g = new Pieza(`Guardabarros trasero ${lado(s)}`, S, 'Evita que las ruedas tiren piedras y agua.', { ex: [0, .1, s * .7] });
    const pts = []; for (let a = -.12; a <= 1.12; a += .08) pts.push([Math.cos(a * Math.PI) * .47, Math.sin(a * Math.PI) * .43]); for (let a = 1.12; a >= -.12; a -= .08) pts.push([Math.cos(a * Math.PI) * .465, Math.sin(a * Math.PI) * .425]);
    g.ext(pts, .48, M.plastico, TRAS, .40, s * .80).box(.006, .3, .46, M.caucho, TRAS - .47, .33, s * .80).cil(.014, .5, 'z', M.negro, TRAS + .40, .66, s * .61).cil(.014, .5, 'z', M.negro, TRAS - .40, .66, s * .61); g.fila([TRAS - .474, .46, s * .62], [TRAS - .474, .46, s * .98], 4, '-x', 8);
  }

  // ---- cardán ----
  const ca = grupo(null, [0, 0, 0], [0, -.35, 0]);
  const c1 = new Pieza('Cardán, primer tramo', TR, 'Lleva el giro desde la caja hasta el soporte central.', { en: ca, pos: [-.88, .70, 0], ex: [.1, -.15, 0] });
  c1.cil(.038, 1.02, 'x', M.negro, -.60, 0, 0); cruceta(c1, -.05); c1.cil(.02, .12, 'x', M.maquinado, -1.16, 0, 0); giros.cardan.push(c1.i);
  const sc = new Pieza('Soporte central del cardán', TR, 'Rodamiento con goma que sostiene el cardán a mitad de camino y absorbe vibración.', { en: ca, ex: [0, .12, 0] });
  sc.toro(.05, .02, 'x', M.caucho, -2.04, .70, 0).toro(.075, .012, 'x', M.chasis, -2.04, .70, 0).box(.05, .03, .3, M.chasis, -2.04, .785, 0).torn(-2.04, .80, .12, 'y', 12).torn(-2.04, .80, -.12, 'y', 12);
  const L2 = Math.hypot(1.77, .29), a2 = Math.atan2(-.29, -1.77) + Math.PI, g2 = grupo(ca, [-2.13, .70, 0], [-.1, -.15, 0]); g2.rotation.z = a2;
  const c2 = new Pieza('Cardán, segundo tramo', TR, 'Llega al diferencial. Tiene una unión que se desliza para acompañar el movimiento del eje.', { en: g2 });
  c2.cil(.038, L2 - .28, 'x', M.negro, -L2 / 2 - .04, 0, 0).cil(.03, .16, 'x', M.maquinado, -.14, 0, 0); cruceta(c2, -.04); cruceta(c2, -L2 + .03); giros.cardan.push(c2.i);

  // ---- tanques ----
  const td = new Pieza('Tanque de gasoil principal', CO, 'Uno de los dos tanques. Tiene marcador de nivel.', { pos: [-.08, .02, .06], ex: [0, -.05, -.75], dato: '100 litros (ficha oficial)' });
  td.box(.74, .40, .44, M.aluminio, -1.42, .62, -.72, .06); for (const x of [-1.62, -1.22]) td.box(.05, .42, .46, M.negro, x, .62, -.72, .06); td.cil(.05, .05, 'y', M.negro, -1.14, .835, -.8).cil(.04, .02, 'y', M.negro, -1.45, .83, -.72); for (const x of [-1.62, -1.22]) td.torn(x, .78, -.952, '-z', 10, 'tuerca').torn(x, .46, -.952, '-z', 10, 'tuerca'); td.corona(-1.45, .84, -.72, 'y', .031, 5, 5, 'phil');
  const tu = new Pieza('Tanque de gasoil auxiliar', CO, 'Segundo tanque, para hacer más kilómetros sin parar.', { ex: [0, -.05, -.7], dato: '70 litros (ficha oficial)' });
  tu.box(.50, .36, .42, M.aluminio, -2.22, .64, -.67, .05).cil(.045, .05, 'y', M.negro, -2.06, .84, -.75); for (const x of [-2.36, -2.08]) tu.box(.045, .38, .44, M.negro, x, .64, -.67, .05).torn(x, .78, -.892, '-z', 10, 'tuerca').torn(x, .50, -.892, '-z', 10, 'tuerca'); tu.tubo([[-1.97, .52, -.6], [-1.90, .50, -.6], [-1.86, .52, -.6]], .009, M.manguera);
  const lin = new Pieza('Cañerías de combustible', CO, 'Llevan el gasoil al motor y devuelven el sobrante.', { ex: [0, .1, -.25] });
  lin.tubo([[-1.53, .87, -.66], [-1.2, .82, -.42], [-.6, .82, -.41], [-.25, .84, -.41], [-.2, .92, -.27]], .006, M.manguera).tubo([[-1.53, .87, -.64], [-1.2, .80, -.40], [-.6, .80, -.40], [-.23, .82, -.40], [-.18, .90, -.26]], .005, M.manguera);

  // ---- baterías y aire ----
  const bt = new Pieza('Baterías', EL, 'Dos baterías conectadas en serie.', { pos: [-.14, 0, -.06], ex: [0, .1, .85], dato: 'Sistema de 24 V' });
  for (const x of [-1.72, -1.42]) { bt.box(.26, .2, .19, M.negro, x, .66, .70, .008).box(.262, .012, .192, M.plastGris, x, .752, .70); for (const k of [-.09, .09]) bt.cil(.011, .02, 'y', M.acero, x + k, .768, .64).torn(x + k, .775, .64, 'y', 8, 'tuerca'); for (let i = 0; i < 6; i++) bt.cil(.01, .008, 'y', M.plastico, x - .1 + i * .04, .762, .74); }
  bt.tubo([[-1.63, .785, .64], [-1.57, .82, .64], [-1.51, .785, .64]], .008, M.rojo);
  const cb = new Pieza('Caja de baterías', EL, 'Bandeja y tapa que protegen las baterías.', { pos: [-.14, 0, -.06], ex: [0, -.15, .6], shell: true });
  cb.box(.66, .01, .26, M.negro, -1.57, .55, .70).box(.66, .27, .008, M.negro, -1.57, .68, .83, 0).box(.008, .27, .26, M.negro, -1.90, .68, .70).box(.008, .27, .26, M.negro, -1.24, .68, .70).box(.67, .01, .27, M.plastico, -1.57, .82, .70); cb.fila([-1.86, .62, .835], [-1.28, .62, .835], 4, 'z', 8); frenoHidraulico();
  const mz = new Pieza('Mazo de cables del chasis', EL, 'Lleva la electricidad y las señales a luces y sensores.', { ex: [0, .15, -.1] });
  mz.tubo([[.3, .9, -.31], [-.3, .80, -.33], [-2.5, .80, -.33], [-5, .80, -.33], [-6.03, .78, -.32]], .013, M.plastico, { n: 60 }).tubo([[-5.95, .78, -.32], [-6.03, .7, -.1], [-6.03, .7, .5]], .008, M.plastico); for (let x = -.4; x > -5.9; x -= .42) mz.box(.012, .035, .035, M.negro, x, .80, -.33).torn(x, .80, -.31, 'z', 6);
}

function hoja(p, L, an, es, f, z, x0 = 0) { const n = 14; for (let i = 0; i < n; i++) { const a = -L + 2 * L * i / n, b = a + 2 * L / n, ya = f(a), yb = f(b); p.box(Math.hypot(b - a, yb - ya) + .004, es, an, M.negro, x0 + (a + b) / 2, (ya + yb) / 2, z, 0, 0, 0, Math.atan2(yb - ya, b - a)); } }
function abraz(p, x, y, z, an, yb) { for (const dx of [-.055, .055]) { p.tubo([[x + dx, yb - .06, z - an / 2 - .012], [x + dx, y + .05, z - an / 2 - .012], [x + dx, y + .075, z], [x + dx, y + .05, z + an / 2 + .012], [x + dx, yb - .06, z + an / 2 + .012]], .008, M.zinc, { t: .2 }); for (const k of [-1, 1]) p.torn(x + dx, yb - .035, z + k * (an / 2 + .012), '-y', 16, 'tuerca'); } p.box(.16, .016, an + .05, M.fundicion, x, yb - .03, z); }
function amortiguador(n, a, b, s) {
  const p = new Pieza(n, SU, 'Frena el rebote de la ballesta con aceite.', { ex: [0, -.1, s * .4] }), k = .52, m = a.map((v, i) => v + (b[i] - v) * k);
  p.barra(a, m, .032, M.negro).barra(a.map((v, i) => v + (b[i] - v) * .42), b.map((v, i) => a[i] + (v - a[i]) * .86), .038, M.plastico).barra(m, b, .01, M.cromo); for (const q of [a, b]) p.cil(.022, .05, 'z', M.caucho, ...q).torn(q[0], q[1], q[2] + s * .028, s < 0 ? '-z' : 'z', 14, 'tuerca');
}
function rodamiento(en, n, ri, re, an, x, y, z, s, e) {
  const p = new Pieza(n, SU, 'Rodillos cónicos entre dos pistas de acero. Dejan girar la rueda casi sin roce.', { en, pos: [x, y, z], ex: [0, 0, s * e] });
  p.torno([[ri, -an / 2], [ri * 1.12, -an / 2], [ri * 1.2, an / 2], [ri, an / 2], [ri, -an / 2]], 'z', M.maquinado, 0, 0, 0).torno([[re, -an / 2], [re * .9, -an / 2], [re * .94, an / 2], [re, an / 2], [re, -an / 2]], 'z', M.maquinado, 0, 0, 0);
  const r = (ri * 1.16 + re * .92) / 2, d = (re * .92 - ri * 1.16) / 2, k = 16; for (let i = 0; i < k; i++) p.cil(d * .92, an * .85, 'z', M.acero, Math.cos(i / k * 6.2832) * r, Math.sin(i / k * 6.2832) * r, 0, { s: 8 });
}
function freno(en, x, s, z, cual) {
  const L = ladoF(s), an = cual === 'trasero' ? .12 : .1;
  const t = new Pieza(`Campana de freno ${cual === 'trasero' ? 'trasera' : 'delantera'} ${L}`, FR, 'Gira con la rueda. Las zapatas la aprietan por dentro para frenar.', { en, pos: [x, R, z], ex: [0, 0, s * .5], shell: true });
  const ro = .172; t.torno([[ro - .014, 0], [ro, 0], [ro, an], [ro - .02, an + .012], [.06, an + .012], [.06, an], [ro - .016, an - .008], [ro - .014, 0]].map(p => [p[0], (p[1] - an / 2) * s]), 'z', M.fundicion, 0, 0, 0, 48); (cual === 'trasero' ? giros.ruedasT : giros.ruedasD).push(t.i);
  const za = new Pieza(`Zapatas ${cual === 'trasero' ? 'traseras' : 'delanteras'} ${L}`, FR, 'Dos medialunas con forro que rozan contra la campana.', { en, pos: [x, R, z], ex: [0, 0, s * .28] });
  for (const q of [0, Math.PI]) { const a = [], b = []; for (let i = 0; i <= 14; i++) { const u = q + .3 + i / 14 * (Math.PI - .6) - Math.PI / 2; a.push([Math.cos(u) * .152, Math.sin(u) * .152]); b.unshift([Math.cos(u) * .138, Math.sin(u) * .138]); } za.ext([...a, ...b], an * .8, M.papel, 0, 0, 0); const c = a.map(p => [p[0] * .908, p[1] * .908]), e = c.map(p => [p[0] * .88, p[1] * .88]).reverse(); za.ext([...c, ...e], .012, M.aceroOsc, 0, 0, -.02).ext([...c, ...e], .012, M.aceroOsc, 0, 0, .02).ext([...c, ...c.map(p => [p[0] * .96, p[1] * .96]).reverse()], an * .8, M.aceroOsc); for (let i = 2; i < 13; i += 2) for (const k of [-.025, .025]) za.torn(a[i][0], a[i][1], k, [a[i][0], a[i][1], 0], 5, 'remache'); }
  za.tubo([[-.09, .03, 0], [-.03, .04, 0], [.03, .04, 0], [.09, .03, 0]], .005, M.acero).cil(.012, .1, 'z', M.acero, 0, -.115, 0);
  const pl = new Pieza(`Plato de freno ${cual} ${lado(s)}`, FR, 'Base fija que sostiene las zapatas.', { en, pos: [x, R, z - s * an * .6], ex: [0, 0, s * .1] });
  pl.ext(disco(.165, [[0, 0, .06]]), .006, M.chasis); pl.corona(0, 0, -s * .004, s < 0 ? 'z' : '-z', .08, 8, 10);
  const cr = new Pieza(`Cilindro de rueda ${cual} ${lado(s)}`, FR, 'El líquido de freno empuja dos pistoncitos que abren las zapatas contra la campana.', { en, pos: [x, R, z], ex: [0, .02, s * .2] });
  cr.cil(.017, .085, 'x', M.fundicion, 0, .115, 0).cil(.012, .115, 'x', M.maquinado, 0, .115, 0).box(.05, .03, an * .4, M.fundicion, 0, .115, -s * an * .3, .004).cil(.004, .025, 'y', M.laton, .02, .14, -s * .012); cr.torn(-.018, .115, -s * an * .56, s < 0 ? 'z' : '-z', 8).torn(.018, .115, -s * an * .56, s < 0 ? 'z' : '-z', 8);
}
function cruceta(p, x) {
  for (const r of [0, Math.PI / 2]) p.cil(.011, .092, r ? 'z' : 'y', M.maquinado, x, 0, 0, { s: 12 });
  for (const s of LADOS) { p.box(.05, .012, .036, M.fundicion, x - .02, s * .046, 0, .003).box(.05, .036, .012, M.fundicion, x + .02, 0, s * .046, .003); }
  p.cil(.045, .014, 'x', M.fundicion, x - .045, 0, 0).cil(.045, .014, 'x', M.fundicion, x + .045, 0, 0); p.corona(x + .052, 0, 0, 'x', .036, 4, 8);
}
const kingpin = {};
function rueda(en, x, z, s, interna, n, lista, e, dual) {
  const y = en ? 0 : R, L = grupo(en, [x, y, z], [0, 0, s * e]), h = .1075, sgn = interna ? -s : s;
  const c = new Pieza(`Neumático, ${n.toLowerCase()}`, RU, 'Radial de acero, para carga.', { en: L, ex: en ? [0, 0, .35] : [0, 0, s * .22], dato: '215/75 R17.5' });
  c.torno([[.226, -h * .72], [.232, -h * .86], [.27, -h], [.325, -h * 1.0], [.36, -h * .93], [.372, -h * .82], [.374, 0], [.372, h * .82], [.36, h * .93], [.325, h], [.27, h], [.232, h * .86], [.226, h * .72], [.24, h * .7], [.3, h * .86], [.352, h * .78], [.358, 0], [.352, -h * .78], [.3, -h * .86], [.24, -h * .7], [.226, -h * .72]], 'z', M.caucho, 0, 0, 0, 72);
  const N = 54; for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = (i + (k % 2) * .5) / N * Math.PI * 2, g = new THREE.BoxGeometry(.013, .033, .036); g.applyMatrix4(new THREE.Matrix4().makeRotationZ(a)); c.add(g, M.caucho, Math.cos(a) * .3765, Math.sin(a) * .3765, (k - 1.5) * .045); }
  for (const r of [.29, .34]) c.toro(r, .0015, 'z', M.caucho, 0, 0, h * .99, { r: 5, s: 60 }).toro(r, .0015, 'z', M.caucho, 0, 0, -h * .99, { r: 5, s: 60 });
  const ll = new Pieza(`Llanta, ${n.toLowerCase()}`, RU, 'Llanta de acero con ventanas para enfriar los frenos.', { en: L, dato: 'Acero, para cubierta 215/75 R17.5' });
  const f = .076; ll.torno([[.236, -f], [.222, -f], [.216, -f * .8], [.2, -f * .5], [.2, f * .45], [.216, f * .75], [.222, f], [.236, f], [.236, f + .004], [.219, f + .004], [.212, f * .75], [.196, f * .45], [.196, -f * .5], [.212, -f * .8], [.219, -f - .004], [.236, -f - .004], [.236, -f]], 'z', M.acero, 0, 0, 0, 56);
  const ag = [[0, 0, .082]]; for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.2832; ag.push([Math.cos(a) * .158, Math.sin(a) * .158, .021]); } const zc = sgn * (dual ? .066 : .03); ll.ext(disco(.198, ag), .011, M.acero, 0, 0, zc, { c: 24 }); ll.torno([[.082, 0], [.09, .012], [.125, .012], [.135, 0]].map(p => [p[0], p[1] * sgn]), 'z', M.acero, 0, 0, zc + sgn * .004).barra([.17, .1, sgn * .06], [.165, .12, sgn * .1], .004, M.laton);
  if (!interna) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; ll.torn(Math.cos(a) * .111, Math.sin(a) * .111, zc + s * .02, s < 0 ? '-z' : 'z', 18, 'tuerca'); } if (!dual) { const t = new Pieza(`Tapa de maza, ${n.toLowerCase()}`, RU, 'Protege el rodamiento y guarda la grasa.', { en: L, ex: [0, 0, s * .3] }); t.torno([[.078, 0], [.078, .012], [.06, .03], [.05, .06], [.0, .066]].map(p => [p[0], p[1] * s]), 'z', M.negro, 0, 0, zc + s * .006); t.corona(0, 0, zc + s * .02, s < 0 ? '-z' : 'z', .068, 6, 6); lista && lista.push(t.i); } }
  if (lista) lista.push(c.i, ll.i);
  return L;
}

// circuito de freno hidráulico servoasistido
function frenoHidraulico() {
  const dv = new Pieza('Depósito de vacío', FR, 'Guarda vacío para que el servofreno ayude aunque se apague el motor.', { ex: [0, -.4, .2] });
  dv.torno([[0, -.2], [.06, -.19], [.09, -.16], [.095, -.13], [.095, .13], [.09, .16], [.06, .19], [0, .2]], 'x', M.negro, -2.55, .60, .20); for (const k of [-.1, .1]) dv.toro(.097, .006, 'x', M.acero, -2.55 + k, .60, .20).torn(-2.55 + k, .70, .20, 'y', 8, 'tuerca'); dv.cil(.01, .04, 'y', M.laton, -2.42, .705, .20);
  const ab = new Pieza('Módulo ABS + EBD', FR, 'Evita que las ruedas se traben y reparte la frenada entre los ejes.', { ex: [0, .1, -.45], dato: 'De serie (ficha oficial)' });
  ab.box(.13, .10, .10, M.aluminio, -.78, .75, -.44, .008).box(.10, .09, .05, M.plastico, -.78, .75, -.51, .008).cil(.03, .06, 'x', M.negro, -.685, .75, -.44); for (let i = 0; i < 5; i++) ab.cil(.007, .025, 'y', M.laton, -.83 + i * .025, .81, -.44); ab.torn(-.83, .70, -.492, '-z', 8).torn(-.73, .70, -.492, '-z', 8);
  const lp = new Pieza('Cañerías de freno', FR, 'Tubos de acero que llevan el líquido de freno a cada rueda.', { ex: [0, .12, -.1] });
  for (const s of LADOS) { lp.tubo([[-.83 + (s > 0 ? .025 : 0), .82, -.44], [-.5, .855, -.40],  [-.10, .80, s * .40], [-.06, .55, s * .50], [-.04, .43, s * .62], [-.02, R + .115, s * .73]], .004, s < 0 ? M.zinc : M.cobre, { n: 60 }); }
  lp.tubo([[-.755, .82, -.44], [-.9, .855, -.40], [-1.6, .80, -.30], [-3.0, .80, -.30], [-3.9, .78, -.28], [-4.12, .60, -.12], [-4.12, .50, 0]], .004, M.zinc, { n: 80 }).box(.03, .025, .05, M.laton, -4.12, .50, 0, .004);
  for (const s of LADOS) lp.tubo([[TRAS + .08, .50, 0], [TRAS + .07, .47, s * .25], [TRAS + .06, .46, s * .5], [TRAS + .02, R + .115, s * .61]], .004, M.zinc, { n: 40 }); lp.torn(-4.12, .515, .015, 'y', 6);
  const te = new Pieza('Tambor del freno de mano', FR, 'Freno de estacionamiento montado a la salida de la caja: traba el cardán.', { pos: [-.845, .70, 0], ex: [-.05, -.45, 0], dato: 'Ubicación representativa, la ficha solo indica "freno de mano"' });
  te.torno([[.03, -.028], [.085, -.028], [.092, -.02], [.092, .024], [.084, .024], [.084, -.018], [.03, -.018]], 'x', M.fundicion, 0, 0, 0); te.corona(-.028, 0, 0, '-x', .06, 4, 10, 'tuerca'); giros.cardan.push(te.i);
}
