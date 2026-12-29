# Cartografía con relieve real (Terrarium, AWS): mapas sombreados, curvas de nivel, vuelos LiDAR y logo formado con puntos.
# Uso (desde una carpeta con dem/*.npy): python cartografia.py mapas|vuelo1|vuelo2|logo  <carpeta del proyecto>
import sys, os, subprocess, ctypes, numpy as np, cv2, contourpy
from scipy.ndimage import gaussian_filter
from PIL import Image, ImageDraw, ImageFont
modo, B = sys.argv[1], sys.argv[2]; W, H = 1920, 1080
hx = lambda h: np.array([int(h[i:i+2], 16) for i in (5, 3, 1)], float)
BASE, VP, LIMA = hx('#08201A'), hx('#0F3D2E'), hx('#EDEF8E')
st = np.array([0, .14, .38, .64, .86, 1]); cs = np.array([hx(c) for c in ('#1B9C86', '#0B7A66', '#00A98C', '#7FCDB2', '#EDEF8E', '#FFFFFF')])
ramp = lambda v: np.stack([np.interp(v, st, cs[:, c]) for c in range(3)], -1)
sm = lambda t: (lambda t: t*t*(3-2*t))(np.clip(t, 0, 1)); eo = lambda t: 1-(1-np.clip(t, 0, 1))**3
AREA = {'andes': (60, 30, 1500, 875), 'elqui': (300, 300, 1500, 875), 'salar': (430, 330, 1500, 875)}
def dem(n): x, y, w, h = AREA[n]; return np.load(f'dem/{n}.npy')[y:y+h, x:x+w]
def mapas():
    F = ImageFont.truetype(f'{B}/assets/fonts/m500.ttf', 19)
    for n, iv in (('andes', 125), ('elqui', 125), ('salar', 60)):
        Z = cv2.resize(gaussian_filter(dem(n), 1.6), (2400, 1400), interpolation=cv2.INTER_CUBIC); Z = gaussian_filter(Z, 2.2)
        gy, gx = np.gradient(Z); sh = np.clip(.62+(-gx-gy)*.028, .12, 1.5); z = (Z-Z.min())/(Z.max()-Z.min())
        im = (VP*(.25+.95*sh[..., None])+ramp(z)*.16*sh[..., None]); cv2.imwrite(f'{B}/assets/img/relieve-{n}.jpg', np.clip(im, 0, 255).astype(np.uint8), [1, 92])
        g = contourpy.contour_generator(z=Z); lay = np.zeros((1400, 2400), np.uint8); lab = []
        for l in np.arange(np.ceil(Z.min()/iv)*iv, Z.max(), iv):
            big = round(l/iv) % 5 == 0
            for ln in g.lines(l):
                if len(ln) < 90: continue
                cv2.polylines(lay, [(ln*16).astype(np.int32)], False, 225 if big else 105, 2 if big else 1, cv2.LINE_AA, 4)
                if big and len(ln) > 900: lab.append((*ln[len(ln)//3], l))
        p = Image.fromarray(lay); d = ImageDraw.Draw(p)
        for x, y, l in lab:
            t = f'{int(l)//1000}.{int(l)%1000:03d}' if l >= 1000 else str(int(l)); b = d.textbbox((x, y), t, font=F, anchor='mm'); d.rectangle([b[0]-7, b[1]-5, b[2]+7, b[3]+5], fill=0); d.text((x, y), t, font=F, fill=255, anchor='mm')
        lay = np.array(p); o = np.full((1400, 2400, 4), 255, np.uint8); o[..., 3] = lay; Image.fromarray(o).save(f'{B}/assets/img/curvas-{n}.png', optimize=True); print(n, Z.min(), Z.max(), len(lab))
# ---- nube LiDAR
def nube(n, M, seed=3, side=860, x0=300, y0=0):
    r = np.random.default_rng(seed); Z = np.load(f'dem/{n}.npy')[y0:y0+side, x0:x0+side]; Z = gaussian_filter(Z, .8); lo, hi = np.percentile(Z, [.5, 99.8]); z = np.clip((Z-lo)/(hi-lo), 0, 1.03).astype(np.float32)
    u, v = r.random(M), r.random(M); s = lambda A: cv2.remap(A.astype(np.float32), (u*(side-1)).astype(np.float32).reshape(-1, 1000), (v*(side-1)).astype(np.float32).reshape(-1, 1000), cv2.INTER_LINEAR).ravel()
    gy, gx = np.gradient(z); sh = s(np.clip(.8+(-gx-gy*.8)*16, .3, 1.35)); h = s(z)
    veg = (r.random(M) < .14) & (h < .45); hh = h+veg*r.random(M)*.03
    return np.stack([u-.5, v-.5, hh*.20], -1).astype(np.float32), np.clip(ramp(h)*sh[:, None], 0, 255).astype(np.uint8)
so = '/tmp/claude-0/splat_orbe.so' if os.path.isdir('/tmp/claude-0') else './splat.so'
def carga():
    global lib
    subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', f'{B}/scripts/splat.c', '-o', so, '-lm'], check=True); lib = ctypes.CDLL(so)
fp = lambda a: a.ctypes.data_as(ctypes.c_void_p); fl = ctypes.c_float; zb = np.empty(W*H, np.float32)
def cam(e, t, fov=42):
    e, t = np.array(e, float), np.array(t, float); f = t-e; f /= np.linalg.norm(f); r = np.cross(f, (0, 0, 1)); r /= np.linalg.norm(r); d = np.cross(f, r); F = H/2/np.tan(np.radians(fov/2)); R = np.stack([r, d, f])
    return (np.array([[F, 0, W/2], [0, F, H/2], [0, 0, 1]])@np.c_[R, -R@e]).astype(np.float32)
def splat(P, C, R, rv, band, K, size, fog, bg):
    o = bg.copy(); lib.splat(len(P), fp(P), fp(C), fp(R), fl(rv), fl(band), fp(K), W, H, fl(size*1320), fl(fog[0]), fl(fog[1]), fp(bg), fp(o), fp(zb)); return o
class Sal:
    def __init__(s, n, crf=17): s.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', str(crf), '-g', '15', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', f'{B}/assets/video/{n}.mp4'], stdin=subprocess.PIPE)
    def __call__(s, f): s.p.stdin.write(f.tobytes())
    def fin(s): s.p.stdin.close(); assert s.p.wait() == 0
def vuelo(n, area, dur, a, b, negro=True, t_scan=None):
    P, C = nube(area, 1500000); R = np.hypot(P[:, 0]-a[1][0], P[:, 1]-a[1][1]).astype(np.float32); bg = np.zeros((H, W, 3), np.uint8)
    if not negro: bg[:] = BASE
    s = Sal(n); N = int(dur*30)
    for i in range(N):
        k = i/(N-1); k = k*.7+sm(k)*.3; L = lambda x, y: np.array(x)+(np.array(y)-np.array(x))*k
        rv = 9 if t_scan is None else .02+1.3*eo(i/30/t_scan); s(splat(P, C, R, rv, .035, cam(L(a[0], b[0]), L(a[1], b[1])), .0021, (.55, 1.5), bg))
    s.fin(); print(n, N)
def logo():
    P, C = nube('andes', 900000); R = np.zeros(len(P), np.float32); r = np.random.default_rng(5)
    L = np.array(Image.open(f'{B}/assets/img/logo-orbe-hd.png').convert('RGBA')); w = 800; h = round(w*L.shape[0]/L.shape[1]); x0, y0 = (W-w)//2, 262
    f = L.astype(np.float32); al = f[..., 3:]/255; pm = np.dstack([f[..., :3]*al, f[..., 3:]]); q = cv2.resize(pm, (w, h), interpolation=cv2.INTER_AREA); A = np.clip(q[..., 3]/255, 0, 1); col = np.clip(q[..., :3]/np.maximum(A[..., None], .02), 0, 255)[..., ::-1]
    ys, xs = np.where(A > .5); Nl = 210000; ii = r.integers(0, len(ys), Nl); tx, ty = x0+xs[ii]+r.random(Nl), y0+ys[ii]+r.random(Nl); tc = col[ys[ii], xs[ii]]
    j = r.integers(0, len(P), Nl); src, sc = P[j], C[j].astype(np.float32); d = r.random(Nl); ph = r.random(Nl)*6.283; print('logo', x0, y0, w, h)
    s = Sal('lidar-logo', 15); N = 315; yy, xx = np.mgrid[0:H, 0:W]; vig = np.exp(-(((xx-W/2)/1150)**2+((yy-H/2)/760)**2))[..., None]
    fondo = (BASE*(1-vig)+VP*vig)
    for i in range(N):
        t = i/30; k = sm(t/4.2); K = cam((.03-.05*k, .62-.44*k, .24+.52*k), (.02, -.08+.06*k, .05)); bg = fondo.astype(np.uint8)
        ter = splat(P, C, R, 9, .03, K, .0019, (.5, 1.6), bg); fade = 1-.90*sm((t-1.3)/2.4); f = (ter*fade+fondo*(1-fade)).astype(np.float32)
        # los puntos vuelan del terreno al logo siguiendo una línea de barrido
        W_ = src@K[2, :3]+K[2, 3]; sx = (src@K[0, :3]+K[0, 3])/W_; sy = (src@K[1, :3]+K[1, 3])/W_
        xs_ = x0-60+(w+160)*sm((t-1.15)/2.5); t0 = 1.15+2.5*np.clip((tx-x0+60)/(w+160), 0, 1)*.86-.15+d*.35; u = np.clip((t-t0)/(.75+.25*d), 0, 1); e = u*u*(3-2*u)
        am = 90*np.sin(np.pi*u)*(.4+d); X = sx+(tx-sx)*e+np.cos(ph)*am*.6; Y = sy+(ty-sy)*e-np.abs(np.sin(ph))*am
        X += (r.random(Nl)-.5)*(1.6*(1-e)+.7*(t < 4.6)); g = np.clip(1-np.abs(u-.92)/.16, 0, 1)[:, None]*(u < 1)[:, None]
        cc = sc*(1-e[:, None])+tc*e[:, None]; cc = cc*(1-g)+LIMA*g; op = np.where(u <= 0, 0, np.clip(u*4, 0, 1))*(1-sm((t-4.7)/.35))+1e-6*(u > 0)
        xi, yi = X.astype(int), Y.astype(int); m = (xi > 1) & (yi > 1) & (xi < W-3) & (yi < H-3) & (op > 0); xi, yi, c_, o_ = xi[m], yi[m], cc[m], op[m, None]
        lay = np.zeros((H, W, 3), np.float32); cnt = np.zeros((H, W), np.float32); idx = yi*W+xi; cnt = np.bincount(idx, o_[:, 0], W*H).reshape(H, W).astype(np.float32)
        for c in range(3): lay[..., c] = np.bincount(idx, c_[:, c]*o_[:, 0], W*H).reshape(H, W)
        cnt = cv2.GaussianBlur(cnt, (0, 0), .62); lay = cv2.GaussianBlur(lay, (0, 0), .62); a = np.clip(cnt*1.5, 0, 1)[..., None]; f = f*(1-a)+lay/np.maximum(cnt[..., None], 1e-4)*a
        if 1.15 < t < 3.75: # línea de barrido
            bx = int(xs_); al_ = .85*np.sin(np.pi*np.clip((t-1.15)/2.6, 0, 1))**.5
            for dx in range(-70, 3): 
                if 0 <= bx+dx < W: q_ = al_*(1 if dx >= 0 else .22*(1+dx/70)); f[y0-90:y0+h+90, bx+dx] = f[y0-90:y0+h+90, bx+dx]*(1-q_)+LIMA*q_
        s(np.clip(f, 0, 255).astype(np.uint8))
    s.fin()
if modo == 'mapas': mapas()
else:
    carga()
    if modo == 'vuelo1': vuelo('lidar-1', 'andes', 5, ((-.05, .62, .30), (.0, .0, .06)), ((.03, .38, .19), (.04, -.2, .07)), t_scan=2.6)
    if modo == 'vuelo2': vuelo('lidar-2', 'elqui', 5.2, ((.10, .60, .26), (.0, .0, .05)), ((-.05, .36, .20), (-.02, -.22, .05)), negro=False)
    if modo == 'logo': logo()
