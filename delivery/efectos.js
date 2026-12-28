// Efectos de imagen: ruido procedural, relieve, rugosidad, luz de borde, translucidez,
// reflejo plano, cáusticas, niebla volumétrica, brillo de luces y oclusión.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const NP = 4; // plataformas
export const U = {
  uT: { value: 0 }, uRim: { value: .07 }, uRimC: { value: new THREE.Color('#9cc8ff') }, uVit: { value: 0 }, uRefK: { value: 0 }, tRef: { value: null }, uRefM: { value: new THREE.Matrix4() },
  uPl: { value: Array.from({ length: NP }, () => new THREE.Vector4(0, 0, 1, 0)) },
};
const RUIDO = `
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.55+vn(p*2.03+7.1)*.3+vn(p*4.1+3.7)*.15;}
`;
const antes = (s, a, b) => { if (!s.includes(a)) console.warn('Falta en el material:', a); return s.replace(a, b + '\n' + a); }, despues = (s, a, b) => s.replace(a, a + '\n' + b);

// materiales del vehículo: ruido, relieve fino, rugosidad variable, luz de borde y translucidez
export function realzar(m, o = {}) {
  if (m.userData.fx) return m; const { pintura = false, sss = 0, var: va = .22 } = o; m.userData.fx = o;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uRim: U.uRim, uRimC: U.uRimC });
    s.vertexShader = despues(despues(s.vertexShader, '#include <common>', 'varying vec3 vOP;'), '#include <begin_vertex>', 'vOP=position;');
    let f = despues(s.fragmentShader, '#include <common>', 'varying vec3 vOP;uniform float uRim;uniform vec3 uRimC;' + RUIDO);
    f = despues(f, '#include <roughnessmap_fragment>', `roughnessFactor=clamp(roughnessFactor*(1.+${va.toFixed(2)}*(fbm(vOP*${pintura ? '2.6' : '17.'})-.5)*2.),.03,1.);`);
    f = despues(f, '#include <normal_fragment_maps>', pintura
      ? `{vec3 q=vOP*1400.;float fd=length(fwidth(q));float k=1.-smoothstep(.6,2.4,fd);float osc=smoothstep(.012,.05,dot(diffuseColor.rgb,vec3(.34)));roughnessFactor*=mix(.2,1.,osc);k*=osc;if(k>.01)normal=normalize(normal+(h33(floor(q))-.5)*.06*k);}`
      : `{vec3 q=vOP*420.;float k=1.-smoothstep(.5,2.,length(fwidth(q)));if(k>.01)normal=normalize(normal+(vec3(vn(q),vn(q+9.2),vn(q+4.7))-.5)*.1*k);}`);
    if (m.clearcoat > 0) f = despues(f, '#include <clearcoat_normal_fragment_maps>', `{vec3 q=vOP*95.;float k=1.-smoothstep(.5,2.,length(fwidth(q)));clearcoatNormal=normalize(clearcoatNormal+(vec3(vn(q),vn(q+5.3),vn(q+8.1))-.5)*.014*k);}`);
    f = antes(f, '#include <opaque_fragment>', `{vec3 vv=normalize(vViewPosition),wn=inverseTransformDirection(normal,viewMatrix);float fr=pow(1.-saturate(dot(normal,vv)),3.6);outgoingLight+=uRimC*uRim*fr*(.22+.78*smoothstep(-.25,.75,wn.y))*(1.-.6*roughnessFactor);
${sss ? `#if NUM_DIR_LIGHTS > 0
vec3 L=directionalLights[0].direction;float tr=pow(saturate(dot(vv,-normalize(L+normal*.35))),2.)+.35*pow(saturate(dot(normal,L)*.5+.5),2.);outgoingLight+=diffuseColor.rgb*directionalLights[0].color*tr*${sss.toFixed(2)};
#endif\n` : ''}}`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `fx${pintura}${sss}${va}${m.clearcoat > 0}`; m.needsUpdate = true; return m;
}
export const copiarFx = (de, a) => { a.onBeforeCompile = de.onBeforeCompile; a.customProgramCacheKey = de.customProgramCacheKey; return a; };

// piso y tapas de plataforma: reflejo plano según rugosidad, cáusticas y luz de los aros
export function pisoFx(m, disco = false) {
  m.onBeforeCompile = s => {
    for (const k of ['uT', 'uVit', 'uRefK', 'tRef', 'uRefM', 'uPl']) s.uniforms[k] = U[k];
    s.vertexShader = despues(despues(s.vertexShader, '#include <common>', 'varying vec3 vPW;varying vec4 vRef;uniform mat4 uRefM;'), '#include <project_vertex>', 'vPW=(modelMatrix*vec4(transformed,1.)).xyz;vRef=uRefM*vec4(vPW,1.);');
    let f = despues(s.fragmentShader, '#include <common>', `varying vec3 vPW;varying vec4 vRef;uniform float uT,uVit,uRefK;uniform sampler2D tRef;uniform vec4 uPl[${NP}];${RUIDO}
float celda(vec2 p,float t){vec2 i=floor(p),f=fract(p);float d=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec3 h=h33(vec3(i+g,1.7));vec2 r=g+.5+.42*sin(t+6.283*h.xy)-f;d=min(d,dot(r,r));}return sqrt(d);}
float caustica(vec2 p,float t){p+=.22*vec2(vn(vec3(p*1.4,t*.3)),vn(vec3(p*1.4+7.,t*.3)));float a=celda(p*1.15,t*.75),b=celda(p*1.5+3.7,-t*.6);return pow(min(a,b)*1.18,5.5)*3.2;}`);
    f = despues(f, '#include <map_fragment>', disco ? '' : 'diffuseColor.rgb*=mix(.7,.13,uVit);');
    f = despues(f, '#include <roughnessmap_fragment>', `roughnessFactor=clamp(roughnessFactor*(.86+.28*fbm(vPW*${disco ? '3.1' : '.9'})),.04,1.);`);
    f = antes(f, '#include <opaque_fragment>', `{vec3 vv=normalize(vViewPosition),up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float nv=saturate(dot(up,vv)),fr=pow(1.-nv,4.);
if(uRefK>.001&&vRef.w>0.){vec2 uv=vRef.xy/vRef.w+(normal-up).xy*.03;float l=roughnessFactor*5.2,e=(.0015+roughnessFactor*.008);vec3 r=textureLod(tRef,uv,l).rgb*.36+(textureLod(tRef,uv+vec2(e,0.),l).rgb+textureLod(tRef,uv-vec2(e,0.),l).rgb+textureLod(tRef,uv+vec2(0.,e),l).rgb+textureLod(tRef,uv-vec2(0.,e),l).rgb)*.16;outgoingLight+=min(r,vec3(6.))*uRefK*(1.-roughnessFactor*.75)*mix(${disco ? '.42' : '.22'},.95,fr);}
if(uVit>.001){float c=0.,g=0.;for(int i=0;i<${NP};i++){float d=length(vPW.xz-uPl[i].xy)-uPl[i].z;c=max(c,exp(-d*d*.16)*uPl[i].w);${disco ? 'g+=exp(d*3.4)*step(d,0.)*uPl[i].w;' : 'g+=exp(-max(d,0.)*1.55)*uPl[i].w;'}}
outgoingLight+=uVit*vec3(.10,.34,1.)*g*${disco ? '.10' : '.34'};if(c>.02)outgoingLight+=uVit*vec3(.42,.72,1.)*caustica(vPW.xz,uT)*c*${disco ? '.05' : '.10'};}}`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'piso' + disco; return m;
}

// relieve y rugosidad calculados con ruido que se repite sin costura
export function texturasPiso(n = 512) {
  const al = new Float32Array(4096); for (let i = 0; i < 4096; i++) al[i] = Math.random(); const h = new Float32Array(n * n), g = new Float32Array(n * n);
  const v = (x, y, k, d) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), q = (i, j) => al[(((i % k + k) % k) * 57 + ((j % k + k) % k) * 131 + d * 977) & 4095]; return (q(X, Y) * (1 - u) + q(X + 1, Y) * u) * (1 - w) + (q(X, Y + 1) * (1 - u) + q(X + 1, Y + 1) * u) * w; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0, r = 0; for (const [k, a] of [[6, .3], [14, .22], [48, .16], [128, .18], [256, .14]]) s += a * v(i / n * k, j / n * k, k, k % 13); for (const [k, a] of [[4, .55], [9, .3], [40, .15]]) r += a * v(i / n * k, j / n * k, k, k % 7 + 3); h[j * n + i] = s; g[j * n + i] = r; }
  const N = new Uint8Array(n * n * 4), R = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4, dx = (h[j * n + (i + 1) % n] - h[j * n + (i + n - 1) % n]) * 2.2, dy = (h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i]) * 2.2, l = Math.hypot(dx, dy, 1); N[k] = (-dx / l * .5 + .5) * 255; N[k + 1] = (-dy / l * .5 + .5) * 255; N[k + 2] = (1 / l * .5 + .5) * 255; N[k + 3] = 255;
    const c = Math.max(0, Math.min(1, (g[j * n + i] - .3) * 1.7)); R[k] = R[k + 2] = 0; R[k + 1] = (.26 + .34 * c + .1 * (h[j * n + i] - .5)) * 255; R[k + 3] = 255; }
  return [N, R].map(d => { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; });
}

// reflejo plano real: la escena vista desde abajo del piso
const vir = new THREE.PerspectiveCamera(), nr = new THREE.Vector3(0, 1, 0), rp = new THREE.Vector3(), cp = new THREE.Vector3(), rm = new THREE.Matrix4(), vw = new THREE.Vector3(), ta = new THREE.Vector3(), pl = new THREE.Plane(), cl = new THREE.Vector4(), qq = new THREE.Vector4(); let rt = null;
export function reflejar(rend, esc, cam, y, alto = 512) {
  cam.updateMatrixWorld(); cp.setFromMatrixPosition(cam.matrixWorld); if (cp.y <= y + .02) { U.tRef.value = U.tRef.value || rt?.texture; return false; }
  const w = Math.round(alto * cam.aspect); if (!rt || rt.width !== w || rt.height !== alto) { rt?.dispose(); rt = new THREE.WebGLRenderTarget(w, alto, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); U.tRef.value = rt.texture; }
  rp.set(0, y, 0); rm.extractRotation(cam.matrixWorld); vw.subVectors(rp, cp).reflect(nr).negate().add(rp); ta.set(0, 0, -1).applyMatrix4(rm).add(cp); ta.subVectors(rp, ta).reflect(nr).negate().add(rp);
  vir.position.copy(vw); vir.up.set(0, 1, 0).applyMatrix4(rm).reflect(nr); vir.lookAt(ta); vir.near = cam.near; vir.far = cam.far; vir.updateMatrixWorld(); vir.projectionMatrix.copy(cam.projectionMatrix);
  U.uRefM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vir.projectionMatrix).multiply(vir.matrixWorldInverse);
  pl.setFromNormalAndCoplanarPoint(nr, rp).applyMatrix4(vir.matrixWorldInverse); cl.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = vir.projectionMatrix.elements; qq.set((Math.sign(cl.x) + e[8]) / e[0], (Math.sign(cl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cl.multiplyScalar(2 / cl.dot(qq)); e[2] = cl.x; e[6] = cl.y; e[10] = cl.z + 1 - .003; e[14] = cl.w; vir.projectionMatrixInverse.copy(vir.projectionMatrix).invert();
  const k = U.uRefK.value, a = rend.getRenderTarget(); U.uRefK.value = 0; const tr = U.tRef.value; U.tRef.value = null; rend.setRenderTarget(rt); rend.clear(); rend.render(esc, vir); rend.setRenderTarget(a); U.uRefK.value = k; U.tRef.value = tr; return true;
}

// niebla con volumen: se recorre el rayo de cada punto y se suma la luz de los haces
const Niebla = { name: 'Niebla', uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uIPV: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uT: U.uT, uPl: U.uPl, uD: { value: .02 }, uHaz: { value: 0 }, uCol: { value: new THREE.Color('#8fb0d6') } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vUv;uniform sampler2D tDiffuse;uniform highp sampler2D tDepth;uniform mat4 uIPV;uniform vec3 uCam,uCol;uniform float uT,uD,uHaz;uniform vec4 uPl[${NP}];${RUIDO}
void main(){vec4 c=texture2D(tDiffuse,vUv);float z=texture2D(tDepth,vUv).r;vec4 q=uIPV*vec4(vUv*2.-1.,z*2.-1.,1.);vec3 p=q.xyz/q.w,d=p-uCam;float L=min(length(d),34.);d=normalize(d);const int N=18;float s=L/float(N),t=s*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),T=1.;vec3 S=vec3(0.);
for(int i=0;i<N;i++){vec3 x=uCam+d*t;float y=max(x.y,0.),n=.45+1.1*vn(x*.55+vec3(uT*.09,-uT*.03,uT*.05)),k=uD*exp(-y*.62)*n,hz=0.;
if(uHaz>0.)for(int j=0;j<${NP};j++){float R=mix(uPl[j].z*.98,.55,clamp(y/8.,0.,1.)),r=length(x.xz-uPl[j].xy);hz+=smoothstep(R,R*.25,r)*uPl[j].w*smoothstep(8.6,6.,y);}
float dn=k+hz*uHaz*.004*(.6+.8*n);S+=T*s*uCol*(k*.26+hz*uHaz*.0062*n);T*=exp(-dn*s);t+=s;}
gl_FragColor=vec4(c.rgb*T+S,c.a);}` };

export function crearFinal(rend, esc, cam) {
  const comp = new EffectComposer(rend, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(esc, cam));
  const ao = new GTAOPass(esc, cam, 1, 1); ao.blendIntensity = .95; ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1, rings: 2, samples: 16 }); comp.addPass(ao);
  // los vidrios y brillos no oscurecen lo que tienen detrás; el piso sí cuenta
  const vis = new Map(); ao.overrideVisibility = () => esc.traverse(o => { vis.set(o, o.visible); if (o.isSprite || (o.material?.transparent && !o.userData.piso)) o.visible = false; }); ao.restoreVisibility = () => { vis.forEach((v, o) => o.visible = v); vis.clear(); };
  const nie = new ShaderPass(Niebla); nie.uniforms.uT = U.uT; nie.uniforms.uPl = U.uPl; comp.addPass(nie); const bri = new UnrealBloomPass(new THREE.Vector2(1, 1), .32, .55, 1.15); comp.addPass(bri); comp.addPass(new OutputPass());
  return { comp, ao, nie, bri, preparar() { const u = nie.uniforms; u.tDepth.value = ao.normalRenderTarget.depthTexture; u.uCam.value.setFromMatrixPosition(cam.matrixWorld); u.uIPV.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse); } };
}
