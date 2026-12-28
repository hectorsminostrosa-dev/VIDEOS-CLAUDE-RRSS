import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { fabrica, haz, destello, uTime, NOISE } from './vehiculos.js';
import { logoSVG } from './logo.js';
const W = 1080, H = 1920, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const V = 0.35; // la voz entra a los 0,35 s
export const TOTAL = 25.6;
// Cortes: barra de luz que barre la pantalla (tiempo central, duración, barras)
export const CORTES = [[V + 4.36, .62, 1], [V + 6.55, .75, 1], [V + 8.62, .62, 1], [V + 11.22, .62, 1], [V + 14.2, .62, 1], [V + 16.2, .7, 1], [V + 17.15, .8, 3], [V + 18.5, .8, 5]];

const FOG = `float nf=1.-exp(-uF*uF*fd*fd);`;
export async function mundo(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  R.setPixelRatio(1); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.autoClear = true;
  const TL = new THREE.TextureLoader(), GL = new GLTFLoader();
  const img = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; });
  const tx = async (f, srgb, rep = 1) => { const t = await TL.loadAsync('assets/tex/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [gF, gP, gC, gB, hdr, ad, an, ar, ld, ln, lr, md, mn] = await Promise.all([GL.loadAsync('assets/models/furgon.glb'), GL.loadAsync('assets/models/pickup.glb'), GL.loadAsync('assets/models/cardboard_box_01/cardboard_box_01.gltf'), GL.loadAsync('assets/models/concrete_road_barrier/concrete_road_barrier.gltf'), new RGBELoader().loadAsync('assets/tex/noche.hdr'), tx('asfalto-d.jpg', 1), tx('asfalto-n.jpg'), tx('asfalto-r.jpg'), tx('lata-d.jpg', 1), tx('lata-n.jpg'), tx('lata-r.jpg'), tx('muro-d.jpg', 1), tx('muro-n.jpg')]);
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  await document.fonts.load('800 50px Montserrat'); await document.fonts.load('800 50px Poppins');
  const fuente = await (await fetch('assets/fonts/montserrat.ttf')).arrayBuffer(); let b64 = ''; const by = new Uint8Array(fuente); for (let i = 0; i < by.length; i += 8192) b64 += String.fromCharCode(...by.subarray(i, i + 8192)); b64 = btoa(b64);
  const svgImg = (c) => img('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logoSVG(c).replace(/(<svg[^>]*>)/, `$1<style>@font-face{font-family:Montserrat;font-weight:100 900;src:url(data:font/ttf;base64,${b64})}</style>`)));
  const logoG = await svgImg('#5F5B5C'), logoW = await svgImg('#FFFFFF'); await new Promise((r) => setTimeout(r, 300));
  const decal = lienzo(1024, 512, (x) => x.drawImage(logoG, 0, 0, 1024, 512));
  const patente = lienzo(512, 188, (x) => { x.fillStyle = '#121213'; x.fillRect(0, 0, 512, 188); x.strokeStyle = '#777'; x.lineWidth = 6; x.strokeRect(5, 5, 502, 178); x.drawImage(logoW, 88, 6, 336, 168); });
  hdr.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(R); const env = pm.fromEquirectangular(hdr).texture;
  const fab = fabrica(gF, gP, { decal, decalB: lienzo(1024, 512, (x) => x.drawImage(logoW, 0, 0, 1024, 512)), patente });

  // --- Suelo mojado: textura real + espejo plano con desenfoque según charcos ---
  const espejo = new THREE.WebGLRenderTarget(W / 2, H / 2, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const uE = { value: espejo.texture }, uAv = { value: 0 }, uCar = { value: 1 }, uMoj = { value: 1 };
  const suelo = new THREE.MeshStandardMaterial({ color: 0x8a8a8c, map: ad, normalMap: an, roughnessMap: ar, envMapIntensity: 0.35, normalScale: new THREE.Vector2(.8, .8) });
  suelo.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tE: uE, uAv, uCar, uMoj });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvec4 w0=modelMatrix*vec4(position,1.);wP=w0.xyz;vMapUv=vNormalMapUv=vRoughnessMapUv=vec2(w0.x,w0.z+uAv0)/3.6;'.replace('uAv0', 'uAv')).replace('void main() {', 'uniform float uAv;void main() {');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wP;uniform sampler2D tE;uniform float uAv,uCar,uMoj;${NOISE}float ch;vec2 wq;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        wq=vec2(wP.x,wP.z+uAv);ch=smoothstep(.40,.62,fbm(wq*vec2(.42,.2)+4.))*uMoj;
        float fin=clamp(1.-fwidth(wq.y)*4.,0.,1.);
        // demarcación vial gastada
        float g=.55+.45*vn(wq*9.);float ln=0.;
        ln+=smoothstep(.075,.06,abs(abs(wP.x)-5.3));ln+=smoothstep(.07,.055,abs(abs(wP.x)-1.85))*mix(.45,step(.5,fract(wq.y/8.)),clamp(1.-fwidth(wq.y)*.4,0.,1.));
        diffuseColor.rgb*=.42;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.53,.48),ln*g*uCar*.8);
        diffuseColor.rgb*=mix(1.,.45,ch);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor*.75,.3,1.),.12,ch);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vNormal),ch*.92));')
      .replace('#include <opaque_fragment>', `
        vec2 sc=gl_FragCoord.xy/vec2(${W}.,${H}.);sc.x=1.-sc.x;vec3 nv=normal-normalize(vNormal);float fr=pow(1.-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.),3.);
        float lod=mix(4.2,.6,ch);vec2 o=nv.xy*mix(.05,.02,ch)+(vec2(vn(wq*5.),vn(wq*5.+9.))-.5)*.006;vec3 e=vec3(0.);float ws=0.;
        for(int i=-2;i<=2;i++){float fi=float(i);float ww=exp(-fi*fi*.35);e+=ww*textureLod(tE,sc+o+vec2(0.,fi*mix(.022,.004,ch)),lod).rgb;ws+=ww;}
        e/=ws;outgoingLight+=min(e,vec3(6.))*mix(.10,.55,ch)*(.25+.75*fr)*uMoj;
        #include <opaque_fragment>`);
  };

  // --- Edificios con ventanas encendidas ---
  const uF = { value: 0.02 }, uFC = { value: new THREE.Color() };
  const matEd = new THREE.ShaderMaterial({ uniforms: { uF, uFC }, vertexShader: 'attribute float sem;varying vec3 w,n;varying float s,fd;void main(){vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);w=q.xyz;n=mat3(modelMatrix)*normal;s=sem;vec4 v=viewMatrix*q;fd=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: NOISE + `varying vec3 w,n;varying float s,fd;uniform float uF;uniform vec3 uFC;void main(){float sm_=floor(s*997.+.5)/997.;vec2 q=abs(n.x)>.5?w.zy:w.xy;vec3 c=vec3(.012,.013,.017)*(1.+fbm(q*.6));
      if(abs(n.y)<.5){vec2 g=q/vec2(1.7,3.1)+sm_*17.;vec2 i=floor(g),f=fract(g);float aa=fwidth(g.x)+fwidth(g.y);float v=smoothstep(.16,.2+aa,f.x)*smoothstep(.86,.82-aa,f.x)*smoothstep(.24,.28+aa,f.y)*smoothstep(.84,.8-aa,f.y);
      float r=h21(i+sm_*3.);float on=step(.70+.12*h21(vec2(i.y,sm_)),r);v*=smoothstep(1.1,.35,aa);float h=h21(i+7.);vec3 lc=mix(vec3(1.,.62,.26),vec3(.85,.88,1.),step(.86,h));c+=v*(on*lc*(.35+1.1*h)*(.6+.5*f.y)+vec3(.012,.016,.022));
      if(w.y<4.2){c+=vec3(1.,.55,.2)*.22*step(.45,h21(vec2(floor(q.x/5.),sm_)))*smoothstep(.4,.8,w.y)*smoothstep(4.,3.,w.y);}}
      float nf=1.-exp(-uF*uF*fd*fd);gl_FragColor=vec4(mix(c,uFC*(.55+.45*smoothstep(60.,0.,w.y)),nf*.93)+c*nf*.25,1.);}` });
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const dm = new THREE.Object3D();
  function ciudad(sc, { x0 = 15, z0 = 20, z1 = -190, fondo = 1 } = {}) {
    const L = []; for (const s of [-1, 1]) for (let z = z0; z > z1;) { const d = 11 + rnd() * 9, h = 10 + rnd() * rnd() * 34, w = 12 + rnd() * 6; L.push([s * (x0 + w / 2 + rnd() * 2), h / 2, z - d / 2, w, h, d]); z -= d + (rnd() < .25 ? 6 : .6); }
    if (fondo) for (let i = 0; i < 34; i++) { const h = 24 + rnd() * 62, w = 12 + rnd() * 10; L.push([(rnd() - .5) * 230, h / 2, z1 - 10 - rnd() * 70, w, h, w]); }
    const g = new THREE.BoxGeometry(1, 1, 1), sem = new Float32Array(L.length).map(() => rnd()); g.setAttribute('sem', new THREE.InstancedBufferAttribute(sem, 1)); const m = new THREE.InstancedMesh(g, matEd, L.length); m.frustumCulled = false;
    L.forEach((b, i) => { dm.position.set(b[0], b[1], b[2]); dm.scale.set(b[3], b[4], b[5]); dm.rotation.set(0, 0, 0); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix); }); sc.add(m);
  }
  const metal = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: .5, metalness: .6 });
  function farol(sc, x, z, lado) { // poste con luminaria, halo y cono de luz
    const g = new THREE.Group(); g.position.set(x, 0, z); const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .11, 7.6, 14), metal); p.position.y = 3.8; g.add(p);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, 1.9, 10), metal); b.rotation.z = Math.PI / 2 - .12 * lado; b.position.set(lado * .92, 7.62, 0); g.add(b);
    const c = new THREE.Mesh(new THREE.BoxGeometry(.75, .1, .3), metal); c.position.set(lado * 2.0, 7.72, 0); g.add(c);
    const l = new THREE.Mesh(new THREE.BoxGeometry(.6, .04, .22), new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 4.6, 1.7), fog: false })); l.position.set(lado * 2.0, 7.65, 0); g.add(l);
    const d = destello(0xffa64a, 5.5, .55); d.position.set(lado * 2, 7.55, 0); g.add(d);
    const h = haz(7.6, .25, 3.0, 0xff9a3c, .075); h.rotation.x = Math.PI / 2 * -1; h.position.set(lado * 2, 7.6, 0); g.add(h); sc.add(g); return g;
  }
  // llovizna
  function lluvia(sc, n = 700, a = 14) { const p = new Float32Array(n * 6), s = new Float32Array(n * 2), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = (rnd() - .5) * a, y = rnd() * 8, z = (rnd() - .5) * a * 1.6, r = rnd(); for (const k of [0, 1]) { p.set([x, y, z], (i * 2 + k) * 3); s[i * 2 + k] = r; e[i * 2 + k] = k; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: uTime }, vertexShader: 'attribute float s,e;uniform float t;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*(7.+s*3.),8.)+e*.2;p.x+=e*.012;a=(.3+.7*s)*(.4+.6*e);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(vec3(1.,.82,.6)*.13*a,1.);}' })); m.frustumCulled = false; m.userData.noEspejo = 1; sc.add(m); return m; }
  const cielo = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uFC, t: uTime }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: NOISE + 'varying vec3 d;uniform vec3 uFC;uniform float t;void main(){vec3 n=normalize(d);float h=clamp(n.y,0.,1.);float c=fbm(n.xz/(n.y+.25)*1.6+t*.01);vec3 k=mix(uFC,vec3(.006,.009,.02),smoothstep(0.,.42,h));k+=uFC*c*.5*smoothstep(.7,.05,h);gl_FragColor=vec4(k,1.);}' });

  function base({ niebla = 0.017, fc = [.040, .027, .019], cc = {}, amb = .5, faroles = 1, mojado = 1, carril = 1 } = {}) {
    const s = new THREE.Scene(); s.environment = env; s.fog = new THREE.FogExp2(0, niebla); s.fog.color.setRGB(...fc); s.userData = { niebla, fc, amb, mojado, carril };
    const sk = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), cielo); s.add(sk);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(420, 460), suelo); f.rotation.x = -Math.PI / 2; f.position.z = -120; f.receiveShadow = true; f.userData.noEspejo = 1; s.add(f);
    if (cc) ciudad(s, cc);
    const rim = new THREE.DirectionalLight(0xa9b8e8, .28); rim.position.set(-6, 9, -10); s.add(rim);
    const m = new THREE.Group(); s.add(m); s.userData.movil = m; if (faroles) for (let i = 0; i < 9; i++) { farol(m, -8.6, 12 - i * 18, 1); farol(m, 8.6, 3 - i * 18, -1); }
    return s;
  }
  const foco = (s, c, i, p, q, ang = .6, sombra = 0, pen = .7, dist = 0) => { const l = new THREE.SpotLight(c, i * .115, dist, ang, pen, 1.6); l.position.set(...p); l.target.position.set(...q); s.add(l, l.target); if (sombra) { l.castShadow = true; l.shadow.mapSize.set(1536, 1536); l.shadow.bias = -.0006; l.shadow.normalBias = .02; l.shadow.radius = 5; l.shadow.camera.near = 1; l.shadow.camera.far = 40; } return l; };
  const cam = new THREE.PerspectiveCamera(30, W / H, .05, 900);
  const mira = (p, q, fov = 30) => { cam.fov = fov; cam.position.set(...p); cam.up.set(0, 1, 0); cam.lookAt(...q); cam.updateProjectionMatrix(); };
  const rueda = (gs, m) => gs.forEach((g) => g.userData.avanzar(m));
  const bamb = (g, t, i, k = 1) => { g.position.y = 0; g.rotation.z = Math.sin(t * 5.1 + i * 2) * .0022 * k; g.rotation.x = Math.sin(t * 4.3 + i * 3) * .0016 * k; };

  // === ESCENA 1: la flota avanza hacia cámara ===
  const E1 = (() => {
    const s = base({ niebla: .016 }); const f = [['furgon', 0, 0, 1], ['camioneta', -2.95, -6.6, .7], ['camioneta', 2.95, -7.0, .7], ['furgon', -3.1, -14.2, .5], ['furgon', 3.1, -15, .5]].map(([k, x, z, h]) => { const g = fab.crear(k, { haz: h }); g.position.set(x, 0, z); s.add(g); return g; });
    foco(s, 0xffb060, 420, [-6, 7.6, 7], [0, .6, 0], .75, 1); foco(s, 0xffd9a8, 160, [5, 5.5, 8], [1, .8, -4], .7); foco(s, 0xffe0b0, 90, [0, 1.6, 3], [0, 0, 14], .8); lluvia(s);
    return { s, f(t) { const d = t * 8.5; s.userData.movil.position.z = d % 18; s.userData.av = -d; rueda(f, d); f.forEach((g, i) => { bamb(g, t, i); }); f[1].position.z = -6.6 + .12 * t; f[2].position.z = -7.0 - .1 * t; const k = sm(0, 5, t); mira([mix(2.9, 1.5, k), mix(.62, 1.0, k), mix(15.6, 13.2, k)], [mix(.15, 0, k), mix(2.3, 2.3, k), -2], 33); } };
  })();

  // === ESCENA 2: patio; el furgón gastado se renueva y luego es otra unidad ===
  const nave = (s, x, z, ry, w = 46, h = 9) => { const m = new THREE.MeshStandardMaterial({ map: ld.clone(), normalMap: ln.clone(), roughnessMap: lr.clone(), color: 0x6b6e73, metalness: .3 }); for (const t of [m.map, m.normalMap, m.roughnessMap]) { t.repeat.set(w / 3, h / 3); t.needsUpdate = true; } const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, h / 2, z); p.rotation.y = ry; p.receiveShadow = true; s.add(p); const zoc = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, .14), new THREE.MeshStandardMaterial({ map: md, normalMap: mn, color: 0x77736c })); zoc.position.set(0, -h / 2 + .55, .05); p.add(zoc); return p; };
  const aplique = (s, x, y, z, a = .8) => { const c = new THREE.Mesh(new THREE.BoxGeometry(.9, .16, .3), metal); c.position.set(x, y, z + .15); s.add(c); const l = new THREE.Mesh(new THREE.BoxGeometry(.78, .05, .2), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 6, 2.8), fog: false })); l.position.set(x, y - .1, z + .18); s.add(l); const d = destello(0xffb765, 3.4, .5); d.position.set(x, y - .1, z + .6); s.add(d); const h = haz(6, .3, 2.6, 0xffab52, .06 * a); h.rotation.x = -Math.PI / 2 + .12; h.position.set(x, y - .1, z + .35); s.add(h); };
  const E2 = (() => {
    const s = base({ niebla: .02, cc: { x0: 30, z0: -10, z1: -90 }, faroles: 0, carril: 0 }); nave(s, 0, -8, 0, 60, 8.4); for (const x of [-7.5, 0, 7.5]) aplique(s, x, 6.6, -8);
    gB.scene.traverse((o) => { if (o.isMesh) o.castShadow = true; }); for (let i = 0; i < 3; i++) { const b = gB.scene.clone(); b.position.set(-6.5 + i * .1, 0, -4.4 + i * 2.6); b.rotation.y = Math.PI / 2 + .06 * i; s.add(b); }
    const v = [fab.crear('furgon', { uso: 1, haz: 0 }), fab.crear('furgon', { haz: .55 }), fab.crear('camioneta', { haz: .55 })]; v.forEach((g) => { g.rotation.y = .62; s.add(g); });
    v[0].userData.encender(0);
    const key = foco(s, 0xffb566, 520, [4.5, 7.5, 7], [0, .6, 0], .62, 1), fr = foco(s, 0xbfd0ff, 120, [-7, 4.5, 6], [0, .9, 0], .6); foco(s, 0xffa850, 260, [0, 7, -7], [0, 0, -2], .9); lluvia(s, 500);
    return { s, f(t, q) { const k = sm(V + 4, V + 9, t); v.forEach((g, i) => (g.visible = i === q)); key.intensity = q ? 66 : 34; fr.intensity = q ? 17 : 10; if (q) v[q].userData.encender(1); const a = mix(-.16, .3, k), r = mix(14.4, 13.1, k); mira([Math.sin(a) * r, mix(1.3, 1.7, k), Math.cos(a) * r], [mix(.1, 0, k), 2.0, 0], 34); } };
  })();

  // === ESCENA 3: en la cabina, la tablet muestra la renta como gasto ===
  const tab = document.createElement('canvas'); tab.width = 1200; tab.height = 840; const tabT = new THREE.CanvasTexture(tab); tabT.colorSpace = THREE.SRGBColorSpace; tabT.anisotropy = 8;
  function tablet(p) {
    const x = tab.getContext('2d'), n = Math.round(p * 100); x.fillStyle = '#1d1d1e'; x.fillRect(0, 0, 1200, 840); x.fillStyle = '#262626'; x.fillRect(0, 0, 1200, 130); x.drawImage(logoW, 44, 12, 212, 106);
    x.font = '600 38px Poppins'; x.fillStyle = '#fff'; x.textAlign = 'right'; x.fillText('Leasing operativo', 1150, 80); x.textAlign = 'left';
    x.lineWidth = 58; x.lineCap = 'round'; x.strokeStyle = '#3a3839'; x.beginPath(); x.arc(330, 480, 205, 0, 7); x.stroke(); x.strokeStyle = '#DD471E'; if (p > .004) { x.beginPath(); x.arc(330, 480, 205, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(p, .9999)); x.stroke(); }
    x.fillStyle = '#FFD21B'; x.font = '800 118px Poppins'; x.textAlign = 'center'; x.fillText(n + '%', 330, 522); x.textAlign = 'left';
    x.fillStyle = '#bdbabb'; x.font = '600 44px Poppins'; x.fillText('Renta mensual', 640, 330); x.fillStyle = '#fff'; x.font = '800 74px Poppins'; x.fillText('Gasto', 640, 420);
    ['Furgón', 'Camioneta'].forEach((l, i) => { const y = 520 + i * 104; x.fillStyle = '#343233'; x.beginPath(); x.roundRect(640, y, 500, 82, 18); x.fill(); x.fillStyle = '#fff'; x.font = '600 38px Poppins'; x.fillText(l, 672, y + 55); const k = sm(.35 + i * .3, .55 + i * .3, p); x.globalAlpha = k; x.strokeStyle = '#FFD21B'; x.lineWidth = 9; x.lineJoin = 'round'; x.beginPath(); x.moveTo(1062, y + 42); x.lineTo(1080, y + 60); x.lineTo(1112, y + 24); x.stroke(); x.globalAlpha = 1; });
    tabT.needsUpdate = true;
  }
  const E3 = (() => {
    const s = base({ niebla: .014, cc: { x0: 13, z0: 10, z1: -200 } }); const c = new THREE.Group(); s.add(c); const mt = (c, r = .75, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    const rb = (w, h, d, r, m) => { const q = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; q.absarc(a, b, r, 0, Math.PI / 2); q.absarc(-a, b, r, Math.PI / 2, Math.PI); q.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); q.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI); const g = new THREE.ExtrudeGeometry(q, { depth: d - .02, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 5, curveSegments: 14 }); g.translate(0, 0, -d / 2); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
    // tablero de perfil curvo
    const pf = new THREE.Shape(); pf.moveTo(0, -.75); pf.lineTo(0, -.12); pf.bezierCurveTo(0, .03, .05, .07, .16, .075); pf.lineTo(.62, .02); pf.lineTo(.85, -.1); pf.lineTo(.85, -.75); const tb = new THREE.Mesh(new THREE.ExtrudeGeometry(pf, { depth: 2, bevelEnabled: false, curveSegments: 20 }), mt(0x141415, .72)); tb.rotation.y = Math.PI / 2; tb.position.set(-1, 1.12, -.55); tb.castShadow = tb.receiveShadow = true; c.add(tb);
    const cost = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, 2, 6), mt(0xdd471e, .6)); cost.rotation.z = Math.PI / 2; cost.position.set(0, 1.125, -.557); c.add(cost);
    // volante e instrumentos (a la izquierda)
    const vo = new THREE.Group(); vo.position.set(-.45, 1.10, -.26); vo.rotation.x = -.42; const ar = new THREE.Mesh(new THREE.TorusGeometry(.19, .018, 18, 70), mt(0x0e0e0f, .5)); vo.add(ar); const cu = rb(.15, .12, .05, .035, mt(0x151516, .55)); vo.add(cu); for (const a of [0, Math.PI, -Math.PI / 2]) { const r = rb(.15, .034, .022, .012, mt(0x1a1a1b, .5)); r.position.set(Math.cos(a) * .115, Math.sin(a) * .115, 0); r.rotation.z = a; vo.add(r); } c.add(vo);
    const ins = lienzo(700, 260, (x) => { x.fillStyle = '#060606'; x.fillRect(0, 0, 700, 260); for (const [X, v] of [[170, .62], [530, .4]]) { x.strokeStyle = '#444'; x.lineWidth = 6; x.beginPath(); x.arc(X, 150, 100, 2.5, 6.9); x.stroke(); for (let i = 0; i <= 10; i++) { const a = 2.5 + i * .44; x.strokeStyle = '#ddd'; x.lineWidth = 4; x.beginPath(); x.moveTo(X + Math.cos(a) * 82, 150 + Math.sin(a) * 82); x.lineTo(X + Math.cos(a) * 96, 150 + Math.sin(a) * 96); x.stroke(); } const a = 2.5 + v * 4.4; x.strokeStyle = '#ff5a25'; x.lineWidth = 7; x.beginPath(); x.moveTo(X, 150); x.lineTo(X + Math.cos(a) * 80, 150 + Math.sin(a) * 80); x.stroke(); } });
    const ip = new THREE.Mesh(new THREE.PlaneGeometry(.36, .134), new THREE.MeshBasicMaterial({ map: ins, color: 0xbbbbbb })); ip.position.set(-.43, 1.2, -.535); ip.rotation.x = -.3; c.add(ip); const vis = rb(.44, .2, .12, .06, mt(0x101011, .8)); vis.position.set(-.43, 1.205, -.61); vis.rotation.x = -.3; c.add(vis);
    for (const X of [.62, .82]) { const r = rb(.15, .09, .04, .02, mt(0x0a0a0a, .5)); r.position.set(X, 1.0, -.55); c.add(r); for (let i = 0; i < 4; i++) { const l = rb(.13, .007, .02, .003, mt(0x232324, .5)); l.position.set(X, .97 + i * .02, -.52); c.add(l); } }
    // pilares y techo
    for (const q of [-1, 1]) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(.055, 1.25, 8, 16), mt(0x0b0b0c, .8)); p.position.set(q * .93, 1.66, -.72); p.rotation.set(.62, 0, q * .1); c.add(p); } const te = rb(2.2, .22, .5, .08, mt(0x111112, .9)); te.position.set(0, 2.16, -.28); c.add(te);
    const re = rb(.27, .075, .03, .03, mt(0x080808, .4)); re.position.set(-.12, 2.06, -.42); c.add(re);
    // tablet en soporte
    const T = new THREE.Group(); T.position.set(.085, 1.235, -.26); T.rotation.set(-.2, -.06, 0); const cu2 = rb(.418, .298, .014, .02, mt(0x050505, .25, .4)); T.add(cu2); const pan = new THREE.Mesh(new THREE.PlaneGeometry(.386, .27), new THREE.MeshBasicMaterial({ map: tabT, color: new THREE.Color(1.15, 1.15, 1.15), fog: false })); pan.position.z = .0185; T.add(pan); c.add(T);
    const so = new THREE.Mesh(new THREE.CylinderGeometry(.018, .028, .22, 16), mt(0x0c0c0c, .5)); so.position.set(.085, 1.09, -.32); so.rotation.x = .5; c.add(so);
    const lt = new THREE.PointLight(0xffc890, .3, 2.2, 1.6); lt.position.set(.08, 1.3, -.1); c.add(lt); const dome = new THREE.PointLight(0xffb87a, 1.1, 3, 1.6); dome.position.set(.2, 1.9, .3); c.add(dome); const pas = new THREE.PointLight(0xffa04a, 0, 5, 1.4); c.add(pas);
    // gotas en el parabrisas
    const go = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: uTime }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: NOISE + 'varying vec2 u;uniform float t;void main(){float a=0.;for(int k=0;k<2;k++){float s=k==0?26.:44.;vec2 g=u*vec2(2.2,1.3)*s;vec2 i=floor(g),f=fract(g)-.5;float r=h21(i+float(k)*31.);vec2 o=(vec2(h21(i+3.),h21(i+5.))-.5)*.5;float R=.06+.16*h21(i+9.);float d=length((f-o)*vec2(1.,.85));if(r>.62){a+=smoothstep(R,R*.6,d)*(.25+1.6*smoothstep(R*.55,0.,length(f-o-vec2(-R*.3,R*.35))))*(.4+.6*h21(i+1.));}}gl_FragColor=vec4(vec3(1.,.72,.42)*a*.10,1.);}' })); go.position.set(0, 1.72, -.86); go.rotation.x = -.5; c.add(go);
    const lead = fab.crear('furgon', { haz: 0 }); lead.rotation.y = 0; lead.position.set(1.0, 0, -17); lead.rotation.y = Math.PI; lead.userData.encender(0); s.add(lead); foco(s, 0xffe6bd, 420, [0, .9, -1.4], [0, .2, -16], .55);
    return { s, tab: tablet, f(t) { const d = t * 11; s.userData.movil.position.z = d % 18; s.userData.av = -d; rueda([lead], d); const u = t - V; tablet(1 - Math.pow(1 - clamp((u - 9.0) / .95), 3)); const k = sm(8.3, 11.6, u); lead.position.z = -17 + Math.sin(t) * .4; const ph = ((d + 5) % 18) / 18; pas.position.set(ph < .5 ? .8 : -.8, 1.9, 1.2 - ph * 3); pas.intensity = 1.1 * Math.pow(Math.sin(ph * Math.PI * 2), 2); const y = Math.sin(t * 7) * .0016; mira([mix(-.13, .0, k), 1.5 + y, mix(1.2, .98, k)], [mix(-.08, .02, k), mix(1.44, 1.42, k), -.35], 45); } };
  })();

  // === ESCENA 4: carga ordenada del furgón ===
  const E4 = (() => {
    const s = base({ niebla: .02, cc: null, faroles: 0, carril: 0, fc: [.034, .024, .017] }); nave(s, 0, 7.5, Math.PI, 40, 9); for (const x of [-5, 5]) { aplique(s, x, 6.4, 7.1); }
    nave(s, -7.5, 0, Math.PI / 2, 40, 9); const v = fab.crear('furgon', { haz: 0 }); v.userData.encender(0); s.add(v); const L = fab.L; v.userData.porton.rotation.x = 1.62; // portón arriba
    const inm = new THREE.MeshStandardMaterial({ color: 0x5b5c5f, roughness: .7, side: THREE.DoubleSide }), z0 = -.445 * L, pr = 2.05; const I = new THREE.Group(); v.add(I); const pl = (w, h, x, y, z, rx, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), inm); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); p.receiveShadow = true; I.add(p); };
    pl(1.36, pr, 0, .60, z0 + pr / 2, -Math.PI / 2, 0); pl(1.36, pr, 0, 1.70, z0 + pr / 2, Math.PI / 2, 0); pl(pr, 1.1, -.66, 1.15, z0 + pr / 2, 0, Math.PI / 2); pl(pr, 1.1, .66, 1.15, z0 + pr / 2, 0, -Math.PI / 2); pl(1.36, 1.1, 0, 1.15, z0 + pr, 0, Math.PI);
    const led = new THREE.Mesh(new THREE.BoxGeometry(1, .02, .05), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 3.9) })); led.position.set(0, 1.68, z0 + .35); I.add(led); const li = new THREE.PointLight(0xffe2b8, 5, 5, 1.7); li.position.set(0, 1.55, z0 + .45); I.add(li);
    const bb = new THREE.Box3().setFromObject(gC.scene), sz = bb.getSize(new THREE.Vector3()), ce = bb.getCenter(new THREE.Vector3()); const cajas = [];
    const eti = new THREE.MeshStandardMaterial({ map: patente, roughness: .5 }), W0 = .4, H0 = .33, D0 = .42;
    const crear = () => { const g = new THREE.Group(), m = gC.scene.clone(); m.position.set(ce.x, -bb.min.y, ce.z); m.rotation.y = Math.PI; const e = new THREE.Group(); e.add(m); e.scale.set(W0 / sz.x, H0 / sz.y, D0 / sz.z); g.add(e); g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); const p = new THREE.Mesh(new THREE.PlaneGeometry(.17, .062), eti); p.position.set(0, .2, -D0 / 2 - .012); p.rotation.y = Math.PI; g.add(p); s.add(g); return g; };
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) cajas.push({ g: crear(), x: (i - 1) * .425, y: .61 + j * .34, z: z0 + .98 - k * .46, k, n: j * 3 + i });
    // carro de plataforma con las cajas en espera
    const car = new THREE.Group(); const pt = new THREE.Mesh(new THREE.BoxGeometry(1.35, .05, .62), new THREE.MeshStandardMaterial({ color: 0xc15521, roughness: .45, metalness: .3 })); pt.position.y = .2; pt.castShadow = true; car.add(pt); for (const x of [-.55, .55]) for (const z of [-.22, .22]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .04, 20), fab.M.goma); r.rotation.z = Math.PI / 2; r.position.set(x, .08, z); car.add(r); } for (const z of [-.24, .24]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .9, 10), fab.M.cromo); b.position.set(.66, .65, z); car.add(b); } const bh = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .48, 10), fab.M.cromo); bh.rotation.x = Math.PI / 2; bh.position.set(.66, 1.1, 0); car.add(bh); car.position.set(1.62, 0, -3.35); car.rotation.y = .32; s.add(car);
    foco(s, 0xffb566, 460, [3.4, 6.4, -7], [0, .7, -1.5], .6, 1); foco(s, 0xc6d4ff, 90, [-4.5, 4, -6], [0, 1, -1], .7); foco(s, 0xffb060, 200, [5, 6.2, 6.6], [2, 0, 3], .9);
    return { s, f(t) { const u = t - V; cajas.forEach((c) => { const g = c.g; if (c.k === 0) { g.position.set(c.x, c.y, c.z); return; } const t0 = 10.85 + c.n * .29, k = clamp((u - t0) / .62), a = sm(0, .55, k), b = 1 - Math.pow(1 - clamp((k - .4) / .6), 3); const col = c.n % 3, fil = Math.floor(c.n / 3); const o = [1.62 + (col - 1) * .415, .225 + (2 - fil) * .335, -3.35 - (col - 1) * .13]; g.position.set(mix(o[0], c.x, a), mix(o[1], c.y + .03 * (1 - b), a) + Math.sin(a * Math.PI) * .22, mix(mix(o[2], z0 - .55, a), c.z, b)); g.rotation.y = mix(.32, 0, a); }); const q = sm(10.8, 14.6, u); mira([mix(-2.4, -1.5, q), mix(1.8, 1.65, q), mix(-11.3, -10.5, q)], [mix(.78, .62, q), mix(1.95, 1.9, q), -1.8], 35); } };
  })();

  // === ESCENA 5: en ruta; furgón, camioneta y flota completa ===
  const E5 = (() => {
    const s = base({ niebla: .013, cc: { x0: 13, z0: 60, z1: -150 } }); const A = fab.crear('furgon', { haz: .8 }), B = fab.crear('camioneta', { haz: .8 }); const C = [A, B, fab.crear('camioneta', { haz: .5 }), fab.crear('furgon', { haz: .5 })]; C.forEach((g) => s.add(g));
    foco(s, 0xffb060, 380, [-5, 7.6, 7], [0, .6, 0], .8, 1); foco(s, 0xffd9a8, 170, [7, 5, 5], [0, .8, -2], .8); foco(s, 0xffe0b0, 90, [0, 1.6, 3], [0, 0, 14], .8); lluvia(s);
    return { s, f(t, q) { const d = t * 14, u = t - V; s.userData.movil.position.z = d % 18; s.userData.av = -d; rueda(C, d); C.forEach((g, i) => bamb(g, t, i, 1.6)); const k = sm(14, 18.8, u);
      A.visible = q !== 1; B.visible = q > 0; C[2].visible = C[3].visible = q === 2; if (q < 2) { (q ? B : A).position.set(0, 0, 0); const g = q ? 1.1 : 1; mira([mix(7.0, 5.6, k) * g, mix(.85, 1.1, k), mix(10.6, 11.4, k) * g], [q ? -.25 : 0, 2.05, -.2], 35); } else { A.position.set(0, 0, .6); B.position.set(3.0, 0, -5.6); C[2].position.set(-3.1, 0, -7); C[3].position.set(0, 0, -12); const z = sm(16.6, 18.9, u); mira([mix(3.8, 2.8, z), mix(3.2, 4.0, z), mix(15.2, 16.4, z)], [mix(.1, .05, z), 1.7, -3], 36); } } };
  })();

  // === ESCENA 6: cierre sobrio ===
  const E6 = (() => {
    const s = base({ niebla: .02, fc: [.028, .022, .018], cc: { x0: 16, z0: 0, z1: -160 }, carril: 0 }); const f = [['camioneta', -2.05, -3.9, .06], ['furgon', 0, 0, 0], ['camioneta', 2.05, -3.9, -.06]].map(([k, x, z, r]) => { const g = fab.crear(k, { haz: .55 }); g.position.set(x, 0, z); g.rotation.y = r; s.add(g); return g; });
    foco(s, 0xffb060, 210, [-4, 7, 7], [0, .6, 0], .8, 1); foco(s, 0xffd9a8, 90, [5, 5, 7], [1, .8, 0], .8); lluvia(s);
    return { s, f(t) { const u = t - V - 18.3, k = sm(0, 7.2, u); f.forEach((g, i) => g.userData.encender(clamp(.25 + sm(.1 + i * .16, .5 + i * .16, u) * .75))); mira([0, mix(1.35, 1.2, k), mix(19.6, 18.2, k)], [0, mix(5.5, 5.2, k), 0], 36); } };
  })();

  // Tomas entre cortes: [escena, variante]
  const TOMAS = [[E1, 0], [E2, 0], [E2, 1], [E3, 0], [E4, 0], [E5, 0], [E5, 1], [E5, 2], [E6, 0]];

  // --- Posproceso: brillo, corrección de color, viñeta y grano ---
  const rt = (w, h, sa = 0) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: sa, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const RA = rt(W, H, 4), RB = rt(W, H, 4); const NB = 5, B1 = [], B2 = []; for (let i = 0; i < NB; i++) { B1.push(rt(W >> (i + 1), H >> (i + 1))); B2.push(rt(W >> (i + 1), H >> (i + 1))); } const RC = rt(W, H);
  const oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new THREE.Scene(), qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); qm.frustumCulled = false; qs.add(qm);
  const fs = (u, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + f });
  const pasa = (m, t) => { qm.material = m; R.setRenderTarget(t); R.render(qs, oc); };
  const mMez = fs({ a: { value: null }, b: { value: null }, x: { value: 9 }, n: { value: 1 }, on: { value: 0 }, t: uTime }, NOISE + `uniform sampler2D a,b;uniform float x,on,t;uniform float n;void main(){vec3 c=texture2D(a,u).rgb;if(on>.5){float p=x+.012*(u.y-.5);float l=0.;float s=u.x<p?1.:0.;vec3 d=texture2D(b,u).rgb;c=mix(c,d,s);
    for(float i=0.;i<n;i++){float q=p-i*.16;float e=abs(u.x-q);float w=i<.5?1.:.55;l+=w*(exp(-e*430.)*13.+exp(-e*62.)*.75+exp(-e*11.)*.10*(.7+.6*fbm(vec2(u.y*6.,t*3.+i))));}c+=vec3(1.,.66,.30)*l;}gl_FragColor=vec4(c,1.);}`);
  const mUmb = fs({ a: { value: null } }, 'uniform sampler2D a;void main(){vec3 c=min(texture2D(a,u).rgb,vec3(14.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.55,1.5,l),1.);}');
  const mBaj = fs({ a: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D a;uniform vec2 d;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-6;i<=6;i++){float f=float(i),w=exp(-f*f*.075);c+=w*texture2D(a,u+d*f).rgb;s+=w;}gl_FragColor=vec4(c/s,1.);}');
  const mFin = fs({ a: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, b4: { value: null }, t: uTime, osc: { value: 0 }, exp_: { value: 1 }, neg: { value: 0 } }, NOISE + `uniform sampler2D a,b0,b1,b2,b3,b4;uniform float t,osc,exp_,neg;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 k=u-.5;vec3 c;float ca=dot(k,k)*.0035;c.r=texture2D(a,u+k*ca).r;c.g=texture2D(a,u).g;c.b=texture2D(a,u-k*ca).b;
    vec3 bl=texture2D(b0,u).rgb*.30+texture2D(b1,u).rgb*.28+texture2D(b2,u).rgb*.26+texture2D(b3,u).rgb*.24+texture2D(b4,u).rgb*.22;c+=bl*.5;c*=exp_;
    c=aces(c*1.08);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);c=mix(c*vec3(.90,.98,1.13),c*vec3(1.07,1.0,.90),smoothstep(.03,.5,l));
    c*=1.-.55*smoothstep(.30,.95,length(k*vec2(.95,1.05)));c*=1.-.62*smoothstep(.62,.97,u.y);
    float cu=osc*smoothstep(.24,.44,u.y);c=mix(c,vec3(.0194)*(1.+.1*c),cu*.94);c*=1.-osc*.12;
    c=pow(c,vec3(1./2.2));c+=(h21(u*vec2(1080.,1920.)+fract(t)*91.)-.5)*.026;c*=1.-neg;gl_FragColor=vec4(c,1.);}`);

  // --- Render de una toma ---
  const vc = new THREE.PerspectiveCamera(), pln = new THREE.Plane(), cp = new THREE.Vector4(), q4 = new THREE.Vector4();
  function toma([E, q], t, target) {
    E.f(t, q); const s = E.s, u = s.userData; uAv.value = u.av || 0; uCar.value = u.carril; uMoj.value = u.mojado; uF.value = u.niebla; uFC.value.setRGB(...u.fc); cam.updateMatrixWorld(true); s.updateMatrixWorld(true);
    // reflejo: cámara espejada bajo el suelo, con plano de recorte oblicuo
    const p = cam.position, dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); vc.position.set(p.x, -p.y, p.z); vc.up.set(0, -1, 0); vc.lookAt(p.x + dir.x, -(p.y + dir.y), p.z + dir.z); vc.updateMatrixWorld(true); vc.projectionMatrix.copy(cam.projectionMatrix);
    const fl = new THREE.Matrix4().makeScale(-1, 1, 1);
    pln.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, .004, 0)); vc.matrixWorldInverse.copy(vc.matrixWorld).invert(); pln.applyMatrix4(vc.matrixWorldInverse); cp.set(pln.normal.x, pln.normal.y, pln.normal.z, pln.constant); const m = vc.projectionMatrix; q4.x = (Math.sign(cp.x) + m.elements[8]) / m.elements[0]; q4.y = (Math.sign(cp.y) + m.elements[9]) / m.elements[5]; q4.z = -1; q4.w = (1 + m.elements[10]) / m.elements[14]; cp.multiplyScalar(2 / cp.dot(q4)); m.elements[2] = cp.x; m.elements[6] = cp.y; m.elements[10] = cp.z + 1; m.elements[14] = cp.w; vc.projectionMatrixInverse.copy(m).invert();
    const oc_ = []; s.traverse((o) => { if (o.userData.noEspejo && o.visible) { o.visible = false; oc_.push(o); } }); R.shadowMap.autoUpdate = true; R.setRenderTarget(espejo); R.render(s, vc); oc_.forEach((o) => (o.visible = true)); R.shadowMap.autoUpdate = false; R.setRenderTarget(target); R.render(s, cam);
  }
  for (const E of [E1, E2, E3, E4, E5, E6]) { E.s.environmentIntensity = 1; E.s.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.userData.e) { o.material.userData.e = 1; o.material.envMapIntensity *= E.s.userData.amb * 1.1; } }); }

  function render(t) {
    uTime.value = t; let i = 0, c = null; CORTES.forEach(([a, d], k) => { if (t >= a - d / 2) i = k + 1; if (t >= a - d / 2 && t < a + d / 2) c = k; });
    if (c === null) { toma(TOMAS[i], t, RA); mMez.uniforms.on.value = 0; } else { const [a, d, n] = CORTES[c], k = clamp((t - a + d / 2) / d); toma(TOMAS[c], t, RA); toma(TOMAS[c + 1], t, RB); mMez.uniforms.on.value = 1; mMez.uniforms.n.value = n; mMez.uniforms.x.value = mix(-.06, 1.06 + (n - 1) * .16, k * k * (3 - 2 * k) * .55 + k * .45); }
    mMez.uniforms.a.value = RA.texture; mMez.uniforms.b.value = RB.texture; pasa(mMez, RC); mUmb.uniforms.a.value = RC.texture; pasa(mUmb, B1[0]);
    for (let j = 0; j < NB; j++) { const w = W >> (j + 1), h = H >> (j + 1); if (j) { mBaj.uniforms.a.value = B1[j - 1].texture; mBaj.uniforms.d.value.set(0, 0); pasa(mBaj, B1[j]); } mBaj.uniforms.a.value = B1[j].texture; mBaj.uniforms.d.value.set(1 / w, 0); pasa(mBaj, B2[j]); mBaj.uniforms.a.value = B2[j].texture; mBaj.uniforms.d.value.set(0, 1 / h); pasa(mBaj, B1[j]); mFin.uniforms['b' + j].value = B1[j].texture; }
    mFin.uniforms.a.value = RC.texture; mFin.uniforms.osc.value = sm(V + 18.5, V + 19.3, t); mFin.uniforms.neg.value = sm(TOTAL - .45, TOTAL - .05, t); pasa(mFin, null);
  }
  return { render, logoSVG };
}
