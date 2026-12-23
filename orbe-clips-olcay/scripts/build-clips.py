# Arma clips verticales (1080x1920) desde una entrevista horizontal, al estilo OpusClip:
# recorte que sigue la cara con movimiento suave, subtítulos ORBE (franja verde, palabra dicha en lima),
# título y rótulo arriba, audio nivelado para redes y tarjeta de cierre.
#
# Uso: python scripts/build-clips.py <video-original.mp4> [id-del-clip ...]
#   Lee scripts/clips.json, _datos/transcripcion.json (Whisper con tiempos por palabra),
#   _datos/caras.json (scripts/caras.py) y _overlays/ (node scripts/overlays.cjs). Escribe en salida/.
import json, os, re, subprocess, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
ONLY = set(sys.argv[2:])
FPS = 30000 / 1001
VW, VH = 3840, 2160
PRE, POST, CARD, XF = 0.15, 0.45, 2.5, 0.4
VERSION = '-v2'        # 2026-12-01 v2: título solo al inicio (fade out a los 3,5 s), barra más chica, logo aparte
TITLE_OUT = 3.5

clips = json.load(open(os.path.join(ROOT, 'scripts', 'clips.json'), encoding='utf-8'))
words = [w for s in json.load(open(os.path.join(ROOT, '_datos', 'transcripcion.json'), encoding='utf-8'))['segments'] for w in s['words']]
faces = json.load(open(os.path.join(ROOT, '_datos', 'caras.json')))
FT = np.array([f[0] for f in faces])
FV = np.array([f[1][:3] if f[1] else [np.nan] * 3 for f in faces], dtype=float)
for k in range(3):  # rellena cuadros sin cara con el valor más cercano
    v = FV[:, k]; ok = ~np.isnan(v); FV[:, k] = np.interp(FT, FT[ok], v[ok])
FIX = {}
# palabras que no deben quedar al final de una línea
WEAK = {'de', 'la', 'el', 'los', 'las', 'y', 'que', 'a', 'en', 'por', 'para', 'con', 'una', 'un', 'del', 'al', 'se', 'lo', 'nos', 'es', 'esté', 'sea', 'son', 'más', 'muy', 'o', 'sino', 'como'}

def gauss(x, sigma_frames):
    r = int(sigma_frames * 3); k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma_frames) ** 2); k /= k.sum()
    return np.convolve(np.pad(x, r, mode='edge'), k, mode='valid')

def crop_path(A, n):
    t = A + np.arange(n) / FPS
    cx, cy, fh = (np.interp(t, FT, FV[:, k]) for k in range(3))
    Hc = int(np.clip(np.median(fh) / 0.2, 1300, VH)) // 2 * 2
    Wc = int(round(Hc * 9 / 16)) // 2 * 2
    sx, sy = gauss(cx, FPS * 0.9), gauss(cy, FPS * 1.2)
    x = np.clip(sx - Wc / 2, 0, VW - Wc); y = np.clip(sy - 0.36 * Hc, 0, VH - Hc)
    return Wc, Hc, x.round().astype(int), y.round().astype(int)

def ass_time(s):
    s = max(0, s); h = int(s // 3600); m = int(s % 3600 // 60); return f'{h}:{m:02d}:{s % 60:05.2f}'

def captions(ws, A, end):
    # líneas de hasta 3 palabras o 20 letras; corta en pausas y en puntuación
    MAXC = 20  # caracteres por línea (Montserrat ExtraBold 72 px cabe en ~960 px)
    lines, cur = [], []
    for i, w in enumerate(ws):
        cur.append(w)
        nxt = ws[i + 1] if i + 1 < len(ws) else None
        txt = ' '.join(x['t'] for x in cur)
        if nxt is None or re.search(r'[.,:;?!]$', w['raw']) or nxt['start'] - w['end'] > 0.35:
            lines.append(cur); cur = []; continue
        fits = len(txt) + 1 + len(nxt['t']) <= MAXC
        weak = w['t'].lower() in WEAK
        if not fits or (len(cur) >= 3 and not weak):
            lines.append(cur); cur = []
    # si una línea termina en palabra débil y la siguiente cabe junta, pasa la palabra débil a la siguiente
    for k in range(len(lines) - 1):
        L, N = lines[k], lines[k + 1]
        if len(L) > 1 and L[-1]['t'].lower() in WEAK and len(' '.join(x['t'] for x in [L[-1]] + N)) <= MAXC:
            N.insert(0, L.pop())
    ev = []
    for li, L in enumerate(lines):
        l0 = L[0]['start'] - 0.05
        l1 = min(L[-1]['end'] + 0.3, lines[li + 1][0]['start'] - 0.05 if li + 1 < len(lines) else end)
        for j, w in enumerate(L):
            s0 = l0 if j == 0 else w['start']
            s1 = L[j + 1]['start'] if j + 1 < len(L) else l1
            parts = [('{\\c&H8EEFED&}' + x['t'] + '{\\c&HFFFFFF&}') if k == j else x['t'] for k, x in enumerate(L)]
            ev.append(f'Dialogue: 0,{ass_time(s0 - A)},{ass_time(s1 - A)},Cap,,0,0,0,,' + ' '.join(parts))
    head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Montserrat ExtraBold,72,&H00FFFFFF,&H00FFFFFF,&H007A9200,&H007A9200,0,0,0,0,100,100,0,0,3,16,0,2,60,60,520,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    return head + '\n'.join(ev) + '\n'

os.makedirs(os.path.join(ROOT, 'salida'), exist_ok=True)
tmp = os.path.join(ROOT, '_tmp'); os.makedirs(tmp, exist_ok=True)
for c in clips:
    if ONLY and c['id'] not in ONLY: continue
    if c.get('solo_registro'): continue
    A, B = c.get('inicio', c['a'] - PRE), c['b'] + POST
    FIN = c.get('fade_in', 0.04)  # v4: entrada suave del sonido, en segundos
    D = B - A; n = int(np.ceil(D * FPS)) + 2
    Wc, Hc, X, Y = crop_path(A, n)
    with open(os.path.join(tmp, c['id'] + '.cmd'), 'w') as f:
        for i in range(n): f.write(f'{i / FPS:.4f} crop x {X[i]}, crop y {Y[i]};\n')
    ws = []
    for w in words:
        if not (w['start'] >= c['a'] - 0.2 and w['end'] <= c['b'] + 0.2): continue
        raw = w['word'].strip()
        if raw.startswith('-') and ws:  # Whisper separa "know" y "-how"
            ws[-1]['raw'] += raw; ws[-1]['end'] = w['end']; ws[-1]['t'] = re.sub(r'[.,:;]+$', '', ws[-1]['raw']); continue
        ws.append({'t': FIX.get(raw, re.sub(r'[.,:;]+$', '', raw)), 'raw': raw, 'start': w['start'], 'end': w['end']})
    with open(os.path.join(tmp, c['id'] + '.ass'), 'w', encoding='utf-8') as f: f.write(captions(ws, A, B))
    O = os.path.join(ROOT, '_overlays')
    fonts = os.path.join(ROOT, 'assets', 'fonts').replace(':', '\\:')
    cmd_f = os.path.join(tmp, c['id'] + '.cmd').replace(':', '\\:')
    ass_f = os.path.join(tmp, c['id'] + '.ass').replace(':', '\\:')
    fc = (f"[0:v]sendcmd=f='{cmd_f}',crop=w={Wc}:h={Hc}:x={X[0]}:y={Y[0]},scale=1080:1920:flags=lanczos,setsar=1,"
          f"ass='{ass_f}':fontsdir='{fonts}'[v0];"
          f"[2:v]format=rgba,fade=in:st=0.35:d=0.35:alpha=1,fade=out:st=4.6:d=0.28:alpha=1[tag];"
          f"[1:v]format=rgba,fade=out:st={TITLE_OUT}:d=0.28:alpha=1[tit];"
          f"[v0][4:v]overlay=0:0[vl];[vl][tit]overlay=0:0[v1];[v1][tag]overlay=0:0,format=yuv420p,fps={FPS}[vm];"
          f"[3:v]fps={FPS},format=yuv420p,setsar=1[vc];"
          f"[vm][vc]xfade=transition=fade:duration={XF}:offset={D - XF:.3f}[v];"
          f"[0:a]aformat=channel_layouts=stereo,afade=in:d={FIN}:curve=exp,afade=out:st={D - 0.35:.3f}:d=0.35,apad=pad_dur={CARD - XF:.3f},"
          f"loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")
    out = os.path.join(ROOT, 'salida', c['id'] + c.get('version', VERSION) + '.mp4')
    args = ['ffmpeg', '-v', 'error', '-y', '-ss', f'{A:.3f}', '-t', f'{D:.3f}', '-i', SRC,
            '-loop', '1', '-t', f'{D:.3f}', '-i', os.path.join(O, c['id'] + '-titulo.png'),
            '-loop', '1', '-t', f'{D:.3f}', '-i', os.path.join(O, 'rotulo.png'),
            '-loop', '1', '-t', f'{CARD:.3f}', '-i', os.path.join(O, 'cierre.png'),
            '-loop', '1', '-t', f'{D:.3f}', '-i', os.path.join(O, 'logo.png'),
            '-filter_complex', fc, '-map', '[v]', '-map', '[a]',
            '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
            '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out]
    print(f"{c['id']}: {D:.1f} s + cierre | recorte {Wc}x{Hc} | {len(ws)} palabras", flush=True)
    subprocess.run(args, check=True)
print('listo')
