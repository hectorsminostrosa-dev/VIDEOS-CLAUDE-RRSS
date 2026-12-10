# Recap "Paseo de Fin de Año - Centro Mentes en Movimiento"
# Reel vertical 1080x1920, 30 fps, cortes sobre el pulso de la canción (123 BPM).
# Uso: python3 scripts/build.py [salida.mp4]
import os, sys, math, random, subprocess, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
SRC, IMG, WORK = '_src', '_work/img', '_work/seg'
os.makedirs(WORK, exist_ok=True)
OUT = sys.argv[1] if len(sys.argv) > 1 else 'paseo-fin-de-ano.mp4'
W, H, FPS = 1080, 1920, 30

C = dict(magenta='#EA278D', magenta_p='#C2156F', magenta_s='#FCE4F0', naranja='#F28735',
         naranja_p='#B0521A', naranja_s='#FDEBDD', verde='#519A8C', verde_p='#2F6E62',
         verde_s='#E3F1EE', amarillo='#FFF114', malva='#C95B84', tinta='#2A2A29',
         crema='#FFF9F1', blanco='#FFFFFF')

def font(name, size, var=None):
    f = ImageFont.truetype(f'assets/fonts/{name}', size)
    if var: f.set_variation_by_name(var)
    return f

# ---------- música y pulso ----------
beats = np.load('_work/beats.npy')
I0 = int(np.argmin(abs(beats - 29.6)))      # empieza 16 pulsos antes del coro (~37,5 s)
MUSIC_START = float(beats[I0])

# ---------- montaje: (tipo, archivo, inicio en el clip, pulsos) ----------
# tipos: vid = video a pantalla completa, card = video horizontal en tarjeta,
#        photo = foto en tarjeta, end = cierre con logo
CHAPTERS = [
    (None, None, [('vid', 'VIDEO_INTRO_1.MOV', 4.5, 12), ('vid', 'VIDEO_INTRO_2.MOV', 0.5, 4)]),
    ('A la piscina', 'verde', [('vid', 'IMG_9200.MOV', 0.0, 5), ('vid', 'IMG_9185.MOV', 0.3, 5),
                               ('vid', 'IMG_9265.MP4', 1.5, 6)]),
    ('Hora del asado', 'naranja', [('vid', 'IMG_9186.MOV', 0.0, 5), ('vid', 'IMG_9191.MOV', 2.0, 6),
                                   ('vid', 'IMG_9192.MOV', 0.0, 5)]),
    ('¡Feliz cumpleaños!', 'magenta', [('photo', 'IMG_9196', 0, 5), ('vid', 'IMG_9195.MOV', 1.5, 10),
                                       ('vid', 'IMG_9199.MOV', 0.0, 5)]),
    ('Bingo y baile', 'verde', [('vid', 'IMG_9212.MOV', 2.0, 4), ('vid', 'IMG_9213.MOV', 0.0, 4),
                                ('vid', 'IMG_9205.MOV', 0.0, 6)]),
    ('Amigo secreto', 'magenta', [('vid', 'IMG_9204.MOV', 0.0, 3), ('vid', 'IMG_9315.MOV', 8.0, 6),
                                  ('vid', 'IMG_9217.MOV', 15.8, 8), ('photo', 'IMG_9218', 0, 5),
                                  ('vid', 'IMG_9220.MOV', 0.4, 5), ('vid', 'IMG_9229.MOV', 0.0, 6),
                                  ('photo', 'IMG_9227', 0, 3), ('photo', 'IMG_9232', 0, 3)]),
    ('Más piscina', 'verde', [('card', 'IMG_9253.MP4', 0.0, 3), ('card', 'IMG_9316.MOV', 0.0, 5),
                              ('photo', 'IMG_9260', 0, 3), ('photo', 'IMG_9255', 0, 3),
                              ('card', 'IMG_9317.MOV', 0.5, 5), ('vid', 'IMG_9292.MP4', 0.0, 6),
                              ('vid', 'IMG_9318.MOV', 0.5, 4)]),
    ('La foto oficial', 'naranja', [('photo', 'formales', 0, 6)]),
    ('HAND:...y la foto real', 'magenta', [('photo', 'desordenados', 0, 8)]),
    (None, 'verde', [('vid', 'video_de_cierre.MOV', 0.0, 10), ('end', None, 0, 4)]),
]

# ---------- dibujo ----------
S2 = 2  # se dibuja al doble y se reduce, para bordes suaves

def astro_star(d, cx, cy, r, fill, stroke=True):
    pts = []
    for i in range(64):
        a = 2 * math.pi * i / 64
        pts.append((cx + r * math.copysign(abs(math.cos(a)) ** 3, math.cos(a)),
                    cy + r * math.copysign(abs(math.sin(a)) ** 3, math.sin(a))))
    off = r * 0.12
    d.polygon([(x + off, y + off) for x, y in pts], fill=fill)
    if stroke: d.line(pts + [pts[0]], fill=C['tinta'], width=4 * S2, joint='curve')

def blob(d, cx, cy, rx, ry, fill, seed):
    rnd = random.Random(seed)
    k = [rnd.uniform(-.08, .08) for _ in range(4)]
    ph = [rnd.uniform(0, 6.28) for _ in range(4)]
    pts = []
    for i in range(120):
        a = 2 * math.pi * i / 120
        m = 1 + sum(k[j] * math.sin((j + 2) * a + ph[j]) for j in range(4))
        pts.append((cx + rx * m * math.cos(a), cy + ry * m * math.sin(a)))
    d.polygon(pts, fill=fill)

def background(tone, seed):
    """Fondo crema con manchas planas y estrellitas de la marca (zonas libres arriba y abajo)."""
    im = Image.new('RGB', (W * S2, H * S2), C['crema'])
    d = ImageDraw.Draw(im)
    rnd = random.Random(seed)
    blob(d, rnd.uniform(0, 300) * S2, rnd.uniform(300, 600) * S2, 420 * S2, 360 * S2, C[tone + '_s'], seed)
    blob(d, rnd.uniform(800, 1080) * S2, rnd.uniform(1350, 1650) * S2, 460 * S2, 380 * S2, C[tone + '_s'], seed + 1)
    other = {'verde': 'naranja', 'naranja': 'magenta', 'magenta': 'verde'}[tone]
    blob(d, rnd.uniform(850, 1050) * S2, rnd.uniform(500, 650) * S2, 160 * S2, 140 * S2, C[other + '_s'], seed + 2)
    for (x, y, r, col) in [(150, 330, 34, 'amarillo'), (960, 1560, 40, 'amarillo'), (110, 1640, 22, 'naranja'),
                           (700, 300, 18, 'verde')]:
        astro_star(d, x * S2, y * S2, r * S2, C[col])
    for (x, y, r, col) in [(260, 420, 11, 'magenta'), (820, 1680, 13, 'verde'), (330, 1600, 9, 'naranja'),
                           (560, 1740, 8, 'magenta')]:
        d.ellipse([(x - r) * S2, (y - r) * S2, (x + r) * S2, (y + r) * S2], fill=C[col])
    return im.resize((W, H), Image.LANCZOS)

def rounded_mask(w, h, r):
    m = Image.new('L', (w * S2, h * S2), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w * S2 - 1, h * S2 - 1], r * S2, fill=255)
    return m.resize((w, h), Image.LANCZOS)

def cover(im, w, h):
    return ImageOps.fit(im, (w, h), Image.LANCZOS, centering=(0.5, 0.45))

def photo_card(img, w, h, tone, border=16):
    """Foto con esquinas redondeadas, marco blanco, trazo tinta y mancha de color que asoma detrás."""
    pad = 40
    cw, ch = w + 2 * border, h + 2 * border
    card = Image.new('RGBA', (cw + pad * 2 + 30, ch + pad * 2 + 30), (0, 0, 0, 0))
    big = Image.new('RGBA', (card.width * S2, card.height * S2), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    d.rounded_rectangle([(pad + 26) * S2, (pad + 26) * S2, (pad + 26 + cw) * S2, (pad + 26 + ch) * S2], 40 * S2, fill=C[tone])
    d.rounded_rectangle([pad * S2, pad * S2, (pad + cw) * S2, (pad + ch) * S2], 40 * S2, fill='white',
                        outline=C['tinta'], width=4 * S2)
    card = big.resize(card.size, Image.LANCZOS)
    ph = cover(img, w, h).convert('RGBA')
    ph.putalpha(rounded_mask(w, h, 28))
    card.alpha_composite(ph, (pad + border, pad + border))
    return card, (pad + border, pad + border)

def pill(text, tone, size=60):
    f = font('Baloo2.ttf', size * S2, 'ExtraBold')
    l, t, r, b = f.getbbox(text)
    tw, th = r - l, b - t
    px, py = 40 * S2, 20 * S2
    im = Image.new('RGBA', (tw + 2 * px + 60 * S2, th + 2 * py + 60 * S2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x0, y0 = 10 * S2, 30 * S2
    d.rounded_rectangle([x0 + 8 * S2, y0 + 8 * S2, x0 + tw + 2 * px + 8 * S2, y0 + th + 2 * py + 8 * S2], 999, fill=C['tinta'])
    d.rounded_rectangle([x0, y0, x0 + tw + 2 * px, y0 + th + 2 * py], 999, fill=C[tone + '_p'])
    d.text((x0 + px - l, y0 + py - t), text, font=f, fill='white')
    astro_star(d, x0 + tw + 2 * px - 4 * S2, y0 + 4 * S2, 26 * S2, C['amarillo'])
    return im.resize((im.width // S2, im.height // S2), Image.LANCZOS)

def hand_label(text):
    f = font('PatrickHand.ttf', 92 * S2)
    l, t, r, b = f.getbbox(text)
    im = Image.new('RGBA', (r - l + 260 * S2, b - t + 120 * S2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([20 * S2, (b - t) * 0.55 + 40 * S2, r - l + 40 * S2, (b - t) + 52 * S2], fill=C['amarillo'] + '')
    d.text((30 * S2 - l, 30 * S2 - t), text, font=f, fill=C['tinta'])
    # flecha curva hacia la foto
    x0, y0 = r - l + 70 * S2, 70 * S2
    pts = [(x0 + 150 * S2 * u, y0 - 50 * S2 * math.sin(math.pi * u) - 30 * S2 * u) for u in np.linspace(0, 1, 30)]
    d.line(pts, fill=C['tinta'], width=6 * S2, joint='curve')
    ex, ey = pts[-1]
    d.line([(ex - 34 * S2, ey - 6 * S2), (ex, ey), (ex - 14 * S2, ey + 30 * S2)], fill=C['tinta'], width=6 * S2, joint='curve')
    return im.resize((im.width // S2, im.height // S2), Image.LANCZOS)

def title_card():
    w, h = 900, 560
    pad = 60
    big = Image.new('RGBA', ((w + 2 * pad) * S2, (h + 2 * pad) * S2), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    o = pad * S2
    d.rounded_rectangle([o + 26 * S2, o + 26 * S2, o + (w + 26) * S2, o + (h + 26) * S2], 48 * S2, fill=C['naranja'])
    d.rounded_rectangle([o, o, o + w * S2, o + h * S2], 48 * S2, fill=C['crema'], outline=C['tinta'], width=4 * S2)
    f1 = font('Baloo2.ttf', 84 * S2, 'Bold')
    f2 = font('Baloo2.ttf', 150 * S2, 'ExtraBold')
    def ctext(txt, f, y, col):
        l, t, r, b = f.getbbox(txt)
        d.text((o + (w * S2 - (r - l)) / 2 - l, y - t), txt, font=f, fill=col)
        return b - t
    ctext('Paseo de', f1, o + 60 * S2, C['tinta'])
    ctext('Fin de Año', f2, o + 160 * S2, C['magenta'])
    # píldora con el nombre del centro
    f3 = font('Baloo2.ttf', 52 * S2, 'ExtraBold')
    txt = 'Centro Mentes en Movimiento'
    l, t, r, b = f3.getbbox(txt)
    pw, ph = r - l + 70 * S2, b - t + 40 * S2
    px, py = o + (w * S2 - pw) / 2, o + 400 * S2
    d.rounded_rectangle([px, py, px + pw, py + ph], 999, fill=C['magenta_p'])
    d.text((px + 35 * S2 - l, py + 20 * S2 - t), txt, font=f3, fill='white')
    astro_star(d, o + 40 * S2, o + 30 * S2, 46 * S2, C['amarillo'])
    astro_star(d, o + (w - 30) * S2, o + (h - 60) * S2, 30 * S2, C['verde'])
    im = big.resize((big.width // S2, big.height // S2), Image.LANCZOS)
    return im.rotate(3, resample=Image.BICUBIC, expand=True)

def logo_badge(d_out):
    lg = Image.open('assets/img/logo-mentes.jpg').convert('RGBA')
    n = lg.width
    big = Image.new('RGBA', (d_out * 4, d_out * 4), (0, 0, 0, 0))
    ImageDraw.Draw(big).ellipse([0, 0, d_out * 4 - 1, d_out * 4 - 1], fill='white')
    inner = int(d_out * 4 * 0.97)
    l2 = lg.resize((inner, inner), Image.LANCZOS)
    m = Image.new('L', (inner, inner), 0)
    ImageDraw.Draw(m).ellipse([0, 0, inner - 1, inner - 1], fill=255)
    l2.putalpha(m)
    o = (d_out * 4 - inner) // 2
    big.alpha_composite(l2, (o, o))
    return big.resize((d_out, d_out), Image.LANCZOS)

# ---------- segmentos ----------
def ease(u):
    u = min(max(u, 0), 1)
    return 1 - (1 - u) ** 3

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print(r.stderr[-2500:]); raise SystemExit('ffmpeg falló')

ENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-an']

def seg_vid(src, ss, n, out):
    vf = (f'fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},setsar=1,'
          f'tpad=stop_mode=clone:stop_duration=2')
    run(['ffmpeg', '-y', '-v', 'error', '-ss', str(ss), '-i', f'{SRC}/{src}', '-vf', vf, '-frames:v', str(n)] + ENC + [out])

CARD_W, CARD_H, CARD_X, CARD_Y = 932, 524, 74, 660

def seg_card(src, ss, n, tone, seed, out):
    bg = background(tone, seed).convert('RGBA')
    shell, (ix, iy) = photo_card(Image.new('RGB', (CARD_W, CARD_H), 'black'), CARD_W, CARD_H, tone)
    bg.alpha_composite(shell, (CARD_X - ix, CARD_Y - iy))
    bgp, mp = f'{WORK}/_bg.png', f'{WORK}/_mask.png'
    bg.convert('RGB').save(bgp)
    rounded_mask(CARD_W, CARD_H, 28).save(mp)
    fc = (f'[1:v]fps={FPS},scale={CARD_W}:{CARD_H}:force_original_aspect_ratio=increase:flags=lanczos,'
          f'crop={CARD_W}:{CARD_H},setsar=1,format=rgba,tpad=stop_mode=clone:stop_duration=2[v];'
          f'[2:v]format=gray[m];[v][m]alphamerge[vm];[0:v][vm]overlay={CARD_X}:{CARD_Y}:shortest=0,format=yuv420p')
    run(['ffmpeg', '-y', '-v', 'error', '-loop', '1', '-i', bgp, '-ss', str(ss), '-i', f'{SRC}/{src}',
         '-loop', '1', '-i', mp, '-filter_complex', fc, '-frames:v', str(n)] + ENC + [out])

def pipe_frames(frames_fn, n, out):
    p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                          '-r', str(FPS), '-i', '-'] + ENC + [out], stdin=subprocess.PIPE)
    for i in range(n):
        p.stdin.write(frames_fn(i).convert('RGB').tobytes())
    p.stdin.close(); p.wait()

def seg_photo(name, n, tone, seed, out, angle=0.0):
    img = Image.open(f'{IMG}/{name}.jpg').convert('RGB')
    land = img.width > img.height
    w, h = (CARD_W, CARD_H) if land else (720, 960)
    card, _ = photo_card(img, w, h, tone)
    card = card.rotate(angle, resample=Image.BICUBIC, expand=True)
    bg = background(tone, seed).convert('RGBA')
    cy = CARD_Y + CARD_H / 2 if land else 950
    def frame(i):
        t = i / FPS
        s = (0.93 + 0.07 * ease(t / 0.4)) * (1 + 0.025 * t / (n / FPS))
        c = card.resize((int(card.width * s), int(card.height * s)), Image.BICUBIC)
        a = ease(t / 0.2)
        if a < 1:
            al = c.getchannel('A').point(lambda v: int(v * a)); c.putalpha(al)
        f = bg.copy()
        f.alpha_composite(c, (int(W / 2 - c.width / 2 + 4), int(cy - c.height / 2)))
        return f
    pipe_frames(frame, n, out)

def seg_end(n, out):
    bg = background('magenta', 99).convert('RGBA')
    lg = logo_badge(600)
    def frame(i):
        t = i / FPS
        s = 0.94 + 0.06 * ease(t / 0.5)
        c = lg.resize((int(600 * s), int(600 * s)), Image.LANCZOS)
        a = ease(t / 0.35)
        c.putalpha(c.getchannel('A').point(lambda v: int(v * a)))
        f = bg.copy(); f.alpha_composite(c, (W // 2 - c.width // 2, 900 - c.height // 2))
        return f
    pipe_frames(frame, n, out)

# ---------- armar ----------
def main():
    k = 0
    segs, overlays = [], []
    for ci, (label, tone, items) in enumerate(CHAPTERS):
        ch_start = None
        for j, (kind, src, ss, nb) in enumerate(items):
            t0 = beats[I0 + k] - MUSIC_START
            t1 = beats[I0 + k + nb] - MUSIC_START
            f0, f1 = round(t0 * FPS), round(t1 * FPS)
            n = f1 - f0
            out = f'{WORK}/{len(segs):02d}.mp4'
            seed = 10 * ci + j
            tn = tone or 'verde'
            print(f'{len(segs):02d} {t0:6.2f}s {n:4d} cuadros  {kind:5s} {src}')
            if kind == 'vid': seg_vid(src, ss, n, out)
            elif kind == 'card': seg_card(src, ss, n, tn, seed, out)
            elif kind == 'photo':
                ang = {'desordenados': -4, 'formales': 0}.get(src, [-3, 2.5, -2, 3][seed % 4])
                seg_photo(src, n, tn, seed, out, ang)
            elif kind == 'end': seg_end(n, out); end_start = f0 / FPS
            segs.append(out)
            if ch_start is None: ch_start = f0 / FPS
            k += nb
        ch_end = f1 / FPS
        if label:
            png = f'{WORK}/_label{ci}.png'
            if label.startswith('HAND:'):
                hand_label(label[5:]).save(png); pos = (40, 1395)
            else:
                pill(label, tone).save(png); pos = (54, 1375)
            overlays.append((png, ch_start + 0.12, min(ch_start + 2.6, ch_end - 0.1), pos))
    total = f1 / FPS
    title = f'{WORK}/_title.png'; title_card().save(title)
    tc = Image.open(title)
    overlays.insert(0, (title, 0.0, beats[I0 + 12] - MUSIC_START - 0.15, (W // 2 - tc.width // 2, 840 - tc.height // 2)))
    logo = f'{WORK}/_logo.png'; logo_badge(170).save(logo)

    with open(f'{WORK}/list.txt', 'w') as fh:
        for s in segs: fh.write(f"file '{os.path.basename(s)}'\n")
    run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', f'{WORK}/list.txt', '-c', 'copy', f'{WORK}/_cuts.mp4'])

    inputs = ['-i', f'{WORK}/_cuts.mp4']
    fc, last = [], '0:v'
    for i, (png, a, b, (x, y)) in enumerate(overlays):
        inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{b - a + 0.05:.3f}', '-i', png]
        d = b - a
        fc.append(f'[{i + 1}:v]format=rgba,' + ('' if a == 0 else 'fade=t=in:st=0:d=0.35:alpha=1,') + f'fade=t=out:st={d - 0.28:.3f}:d=0.28:alpha=1,'
                  f'setpts=PTS+{a:.3f}/TB[o{i}]')
        fc.append(f'[{last}][o{i}]overlay={x}:{y}:eof_action=pass[b{i}]')
        last = f'b{i}'
    li = len(overlays) + 1
    inputs += ['-loop', '1', '-i', logo]
    fc.append(f"[{last}][{li}:v]overlay={W - 64 - 170}:250:shortest=1:enable='lt(t,{end_start:.3f})',format=yuv420p[vout]")
    mi = li + 1
    inputs += ['-ss', f'{MUSIC_START:.3f}', '-t', f'{total:.3f}', '-i', 'assets/musica.mp3']
    fc.append(f'[{mi}:a]afade=t=in:d=0.25,afade=t=out:st={total - 2.6:.3f}:d=2.6,loudnorm=I=-14:TP=-1.5:LRA=11,'
              f'aresample=48000[aout]')
    run(['ffmpeg', '-y', '-v', 'error'] + inputs + ['-filter_complex', ';'.join(fc), '-map', '[vout]', '-map', '[aout]',
         '-t', f'{total:.3f}', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p', '-r', str(FPS),
         '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', OUT])
    print(f'listo: {OUT}  {total:.2f} s  música desde {MUSIC_START:.2f} s')

main()
