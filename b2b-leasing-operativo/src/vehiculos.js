import * as THREE from 'three';
const V3 = THREE.Vector3;
export const uTime = { value: 0 };
export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;

// Une las piezas de un GLB por tipo de material, en metros, con el frente hacia +z y el suelo en y=0
function hornear(gltf, xf, clase, ruedas) {
  gltf.updateMatrixWorld(true); const out = {};
  const put = (k, p, n) => { const o = out[k] || (out[k] = { p: [], n: [] }); o.p.push(...p); o.n.push(...n); };
  gltf.traverse((m) => {
    if (!m.isMesh) return; const c = clase(m); if (!c) return;
    const g = m.geometry, M = xf.clone().multiply(m.matrixWorld), N = new THREE.Matrix3().getNormalMatrix(M), P = g.attributes.position, Q = g.attributes.normal;
    const ix = g.index ? g.index.array : [...Array(P.count).keys()], flip = M.determinant() < 0; const v = new V3(), pp = [], nn = [];
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); pp.push(v.x, v.y, v.z); v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); nn.push(v.x, v.y, v.z); }
    const esR = c === 'llanta' || c === 'goma';
    for (let t = 0; t < ix.length; t += 3) {
      const a = [ix[t], ix[t + (flip ? 2 : 1)], ix[t + (flip ? 1 : 2)]], A = [], B = [];
      for (const i of a) { A.push(pp[i * 3], pp[i * 3 + 1], pp[i * 3 + 2]); B.push(nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2]); }
      let k = c;
      if (esR) { const cx = (A[0] + A[3] + A[6]) / 3, cz = (A[2] + A[5] + A[8]) / 3, w = (cx > 0 ? 0 : 1) + (cz > (ruedas.zf + ruedas.zr) / 2 ? 0 : 2); const zz = w < 2 ? ruedas.zf : ruedas.zr; for (let i = 0; i < 9; i += 3) { A[i + 1] -= ruedas.r; A[i + 2] -= zz; } k = c + w; }
      put(k, A, B);
    }
  });
  const G = {}; for (const k in out) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out[k].p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out[k].n, 3)); G[k] = g; }
  return G;
}

// Pintura: polvo, óxido y rayones (uso = 1) o recién entregada (uso = 0), luces traseras y gráfica B2B
function pintura(color, o) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.16, metalness: 0, envMapIntensity: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uUso = { value: o.uso }; s.uniforms.tLogo = { value: o.logo }; s.uniforms.uDecal = { value: new THREE.Vector4(...o.decal) }; s.uniforms.uTras = { value: o.tras }; s.uniforms.uFuga = { value: o.fuga ?? 1 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vN0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vN0=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP;varying vec3 vN0;uniform float uUso,uTras;uniform sampler2D tLogo;uniform vec4 uDecal;${NOISE}
      float suc,oxi,ltr;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q=abs(vN0.x)>.55?vP.zy:(abs(vN0.y)>.6?vP.xz:vP.xy);
      float f1=fbm(q*2.3),f2=fbm(q*9.+3.),f3=fbm(vec2(q.x*26.,q.y*1.7));
      suc=uUso*clamp(smoothstep(1.15,.25,vP.y+f1*.5)*1.1+smoothstep(.42,.75,f1)*.55+smoothstep(.5,.8,f3)*.45*step(abs(vN0.y),.7),0.,1.);
      oxi=uUso*smoothstep(.66,.74,fbm(q*6.5+11.)*.62+f2*.36+smoothstep(.95,.35,vP.y)*.16);
      float ray=uUso*smoothstep(.93,.99,vn(vec2(q.x*2.+q.y*38.,q.y*7.)))*.35;
      // gráfica del costado
      if(abs(vN0.x)>.35){vec2 d=vec2((vP.z-uDecal.x)/uDecal.z*(vN0.x>0.?-1.:1.)+.5,(vP.y-uDecal.y)/uDecal.w+.5);
        if(d.x>0.&&d.x<1.&&d.y>0.&&d.y<1.){vec4 L=texture2D(tLogo,d);diffuseColor.rgb=mix(diffuseColor.rgb,L.rgb,L.a*(1.-uUso*.55));}}
      diffuseColor.rgb*=1.-uUso*.35*f1;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.095,.06)*(.6+f2),suc*.82);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.16,.05,.018),vec3(.34,.12,.03),f2),oxi);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3),ray);
      ltr=0.;if(uTras>0.){float zt=smoothstep(-uTras+.10,-uTras+.03,vP.z);ltr=zt*smoothstep(.62,.66,abs(vP.x))*smoothstep(.72,.75,vP.y)*smoothstep(1.22,1.19,vP.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.35,.01,.008),ltr);}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.85,clamp(suc+oxi+uUso*.35,0.,1.));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(2.6,.10,.05)*ltr*(.55+.45*step(.5,fract(vP.y*22.)))*(1.-uUso);');
  };
  m.customProgramCacheKey = () => 'pintura'; return m;
}
const M = {
  negro: new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.55 }),
  vidrio: new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.04, metalness: 0.35, envMapIntensity: 1.6 }),
  cromo: new THREE.MeshStandardMaterial({ color: 0x9a9a9c, roughness: 0.28, metalness: 0.95 }),
  llanta: new THREE.MeshStandardMaterial({ color: 0x8d8f92, roughness: 0.35, metalness: 0.85 }),
  goma: new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.8 }),
  lente: new THREE.MeshStandardMaterial({ color: 0xbfc4c8, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false }),
  foco: new THREE.MeshStandardMaterial({ color: 0x8f9396, roughness: 0.15, metalness: 0.9 }),
  rojo: new THREE.MeshStandardMaterial({ color: 0x3a0202, roughness: 0.2, emissive: 0xff1408, emissiveIntensity: 1.6 }),
  sucio: new THREE.MeshStandardMaterial({ color: 0x2b2219, roughness: 0.95 }),
  llantaV: new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 0.9, metalness: 0.3 }),
};
const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.12, 'rgba(255,255,255,.55)'); g.addColorStop(.4, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
export const destello = (color, s, op = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); return m; };

// Haz de luz volumétrico: cono aditivo con ruido de niebla
export function haz(largo, r0, r1, color, fuerza, abre = 1) {
  const g = new THREE.CylinderGeometry(r0, r1, largo, 40, 1, true); g.translate(0, -largo / 2, 0); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, k: { value: fuerza }, L: { value: largo }, t: uTime, ab: { value: abre } },
    vertexShader: 'varying vec3 p,w,n,v;void main(){p=position;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: NOISE + 'varying vec3 p,w,n,v;uniform vec3 c;uniform float k,L,t,ab;void main(){float d=abs(p.z)/L;float e=pow(abs(dot(normalize(n),normalize(v))),1.6);float f=.55+.9*fbm(w.xy*1.1+w.z*.7+vec2(t*.35,-t*.12));float a=k*e*f*pow(1.-d,1.7)*smoothstep(0.,.02,d)*smoothstep(-.02,.25,w.y);gl_FragColor=vec4(c*a,1.);}' });
  const o = new THREE.Mesh(g, m); o.renderOrder = 5; return o;
}

export function fabrica(glbF, glbP, tex) {
  const box = (g) => new THREE.Box3().setFromObject(g);
  // Furgón
  const L = 4.511856, F = glbF.scene, bF = box(F), cF = bF.getCenter(new V3());
  const yF = -(cF.y - 0) + 0.038 * L + (cF.y - 0) - 0; // el suelo queda en la base de las ruedas
  const minY = bF.min.y;
  const gF = hornear(F, new THREE.Matrix4().makeTranslation(0, -minY, 0), (m) => {
    const n = m.name; if (/^Text|antena|Circle005/.test(n)) return null;
    if (/cristal_parabrisas|crist_puerta_Material006|cristal_puerta/.test(n)) return 'vidrio';
    if (/^cajuela|crist_cajuela|detalle_cajuela/.test(n)) return /detalle/.test(n) ? 'portonN' : 'porton';
    if (/CARROCERIA|cofre_0|puertas_|cristales_lat/.test(n) && !/detalle/.test(n)) return 'pintura';
    if (/parrilla_Iron/.test(n)) return 'cromo'; if (/Rim_Tyre|Material004_0/.test(n) && /Tyre/.test(n)) return 'goma'; if (/Stainless/.test(n)) return 'llanta';
    if (/Material009/.test(n)) return 'lente'; if (/Material010/.test(n)) return 'foco'; return 'negro';
  }, { zf: 0.302 * L, zr: -0.325 * L, r: 0.08 * L });
  // Camioneta
  const e = 0.9, Pk = glbP.scene, bP = box(Pk), Lp = 5.942884;
  const X = new THREE.Matrix4().makeScale(e, e, e).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0.049, -bP.min.y, 0.0092));
  const cl = { 2: 'pintura', 3: 'negro', 4: 'llanta', 5: 'rojo', 6: 'lente', 7: 'negro', 10: 'foco', 11: 'vidrio', 12: 'negro', 13: 'goma', 14: 'cromo', 15: 'foco', 16: 'negro' };
  const Lp2 = Lp * e;
  const gP = hornear(Pk, X, (m) => cl[+m.name.split('_')[1]] || null, { zf: 0.373 * Lp2, zr: -0.276 * Lp2, r: 0.0665 * Lp2 });
  for (const G of [gF, gP]) for (const k in G) G[k].computeBoundingSphere();
  // sombra de contacto
  const cs = document.createElement('canvas'); cs.width = 128; cs.height = 256; const x = cs.getContext('2d'); x.filter = 'blur(14px)'; x.fillStyle = '#000'; x.fillRect(26, 26, 76, 204); x.fillRect(26, 26, 76, 204); const ts = new THREE.CanvasTexture(cs);

  function crear(tipo, o = {}) {
    const fur = tipo === 'furgon', G = fur ? gF : gP, g = new THREE.Group(), u = o.uso ? 1 : 0; g.userData.ruedas = []; const luz = g.userData.luces = [];
    const color = o.color ?? (fur ? 0xd2d2d0 : 0xb3150f);
    const pin = pintura(color, { uso: u, logo: fur ? tex.decal : tex.decalB, decal: fur ? [-1.13, 1.40, 1.2, 0.60] : [0.32, 0.93, 1.0, 0.5], tras: fur ? 2.2 : 0 });
    const add = (k, mat, par = g) => { if (!G[k]) return; const m = new THREE.Mesh(G[k], mat); m.castShadow = true; m.receiveShadow = false; par.add(m); return m; };
    add('pintura', pin); add('negro', u ? M.sucio : M.negro); add('vidrio', M.vidrio); add('cromo', M.cromo); add('lente', M.lente); add('foco', M.foco); add('rojo', M.rojo);
    if (fur) { const h = new THREE.Group(); const y = 0.42 * L, z = -0.405 * L; h.position.set(0, y, z); const inn = new THREE.Group(); inn.position.set(0, -y, -z); h.add(inn); pin.side = THREE.DoubleSide; add('porton', pin, inn); add('portonN', M.negro, inn); g.add(h); g.userData.porton = h; }
    const R = fur ? { zf: 0.302 * L, zr: -0.325 * L, r: 0.08 * L } : { zf: 0.373 * Lp2, zr: -0.276 * Lp2, r: 0.0665 * Lp2 };
    for (let w = 0; w < 4; w++) { const q = new THREE.Group(); q.position.set(0, R.r, w < 2 ? R.zf : R.zr); add('goma' + w, u ? M.sucio : M.goma, q); add('llanta' + w, u ? M.llantaV : M.llanta, q); g.add(q); g.userData.ruedas.push(q); }
    g.userData.r = R.r;
    const caja = (w, h, d, X, Y, Z, m, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(X, Y, Z); b.rotation.x = rx; b.castShadow = true; g.add(b); return b; };
    if (fur) caja(.42, .17, .06, 0, .90, .478 * L - .075, M.negro);
    if (!fur) { const zf = 0.468 * Lp2; for (let i = 0; i < 4; i++) caja(0.78 - i * 0.025, 0.028, 0.05, 0, 1.095 - i * 0.052, zf - 0.035 + i * 0.006, M.cromo); for (let i = 0; i < 3; i++) caja(0.62, 0.022, 0.04, 0, 0.66 - i * 0.07, zf - 0.02, M.negro); }
    // patente con el logo, como en las fotos de su flota
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.17), new THREE.MeshStandardMaterial({ map: tex.patente, roughness: 0.4 })); pl.position.set(0, fur ? 0.60 : 0.82, fur ? 0.4965 * L : 0.4925 * Lp2); pl.rotation.x = fur ? -0.05 : 0; g.add(pl);
    // focos
    const H = fur ? [0.6, 0.94, 0.425 * L] : [0.67, 1.02, 0.462 * Lp2];
    for (const s of [-1, 1]) {
      const n = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7.6, 5.4), fog: false })); n.position.set(H[0] * s, H[1], H[2]); g.add(n); luz.push(n);
      const d = destello(0xffdca8, 1.5, 0.75); d.position.set(H[0] * s, H[1], H[2] + 0.12); g.add(d); luz.push(d); d.userData.halo = 1;
      if (o.haz !== 0) { const z = haz(9, 0.07, 1.5, 0xffd9a0, 0.16 * (o.haz ?? 1)); z.position.set(H[0] * s, H[1], H[2]); z.rotation.set(0.035, s * 0.03 + Math.PI, 0); g.add(z); luz.push(z); }
    }
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(fur ? 2.5 : 2.6, fur ? 5.3 : 6.1), new THREE.MeshBasicMaterial({ map: ts, transparent: true, opacity: 0.92, depthWrite: false, color: 0 })); sm.rotation.x = -Math.PI / 2; sm.position.y = 0.012; sm.renderOrder = 1; sm.userData.noEspejo = 1; g.add(sm);
    g.userData.encender = (k) => luz.forEach((l) => { l.visible = k > 0.01; if (l.material.uniforms) l.material.uniforms.k.value = 0.16 * (o.haz ?? 1) * k; else if (l.isSprite) l.material.opacity = 0.75 * k; else l.material.color.setRGB(9 * k, 7.6 * k, 5.4 * k); });
    g.userData.avanzar = (m) => g.userData.ruedas.forEach((q) => (q.rotation.x = m / R.r));
    return g;
  }
  return { crear, M, L };
}
