# Textos lúdicos, música y efectos sobre el video de Christina (Navidad), Centro Mentes en Movimiento.
# Uso: python3 scripts/render.py [salida.mp4]
import os, sys, math, json, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
SRC = '_src/cristina.mp4'
OUT = sys.argv[1] if len(sys.argv) > 1 else 'especialidades-navidad.mp4'
W, H, FPS = 1080, 1920, 30
DUR = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC]))
NF = int(round(DUR * FPS))

C = dict(magenta='#EA278D', magenta_p='#C2156F', magenta_s='#FCE4F0', naranja='#F28735', naranja_p='#B0521A',
         verde='#519A8C', verde_p='#2F6E62', verde_s='#E3F1EE', amarillo='#FFF114', amarillo_s='#FFFBC2',
         malva='#C95B84', tinta='#2A2A29', tinta_s='#5E5B57', crema='#FFF9F1')
S2 = 2
INK = 4 * S2

def font(name, size, var=None):
    f = ImageFont.truetype(f'assets/fonts/{name}', size)
    if var: f.set_variation_by_name(var)
    return f

def down(im): return im.resize((im.width // S2, im.height // S2), Image.LANCZOS)

def star(d, cx, cy, r, fill):
    pts = [(cx + r * math.copysign(abs(math.cos(a)) ** 3, math.cos(a)), cy + r * math.copysign(abs(math.sin(a)) ** 3, math.sin(a)))
           for a in np.linspace(0, 2 * math.pi, 64, endpoint=False)]
    d.polygon([(x + r * .12, y + r * .12) for x, y in pts], fill=fill)
    d.line(pts + [pts[0]], fill=C['tinta'], width=INK, joint='curve')

def gift(d, x, y, s, col):
    """Cajita de regalo con lazo, trazo tinta y mancha de color desplazada."""
    d.rounded_rectangle([x + 8 * S2, y + 30 * s + 8 * S2, x + 100 * s + 8 * S2, y + 110 * s + 8 * S2], 10 * S2, fill=col)
    d.rounded_rectangle([x, y + 30 * s, x + 100 * s, y + 110 * s], 10 * S2, outline=C['tinta'], width=INK)
    d.rounded_rectangle([x - 8 * s, y + 14 * s, x + 108 * s, y + 38 * s], 8 * S2, fill='white', outline=C['tinta'], width=INK)
    d.line([(x + 50 * s, y + 14 * s), (x + 50 * s, y + 110 * s)], fill=C['tinta'], width=INK)
    d.ellipse([x + 22 * s, y - 6 * s, x + 50 * s, y + 16 * s], outline=C['tinta'], width=INK)
    d.ellipse([x + 50 * s, y - 6 * s, x + 78 * s, y + 16 * s], outline=C['tinta'], width=INK)

# ---------- piezas ----------
def question_card(line1, line2):
    w, h, pad = 900, 330, 70
    im = Image.new('RGBA', ((w + 2 * pad) * S2, (h + 2 * pad) * S2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im); o = pad * S2
    d.rounded_rectangle([o + 24 * S2, o + 24 * S2, o + (w + 24) * S2, o + (h + 24) * S2], 48 * S2, fill=C['naranja'])
    d.rounded_rectangle([o, o, o + w * S2, o + h * S2], 48 * S2, fill=C['crema'], outline=C['tinta'], width=INK)
    f1, f2 = font('Baloo2.ttf', 70 * S2, 'Bold'), font('Baloo2.ttf', 122 * S2, 'ExtraBold')
    for txt, f, y, col in [(line1, f1, 52, C['tinta']), (line2, f2, 140, C['magenta'])]:
        l, t, r, b = f.getbbox(txt)
        d.text((o + (w * S2 - (r - l)) / 2 - l + 40 * S2, o + y * S2 - t), txt, font=f, fill=col)
    gift(d, o - 40 * S2, o - 50 * S2, 1.25 * S2, C['magenta'])
    star(d, o + (w - 20) * S2, o + 10 * S2, 40 * S2, C['amarillo'])
    star(d, o + (w - 70) * S2, o + (h - 10) * S2, 24 * S2, C['verde'])
    return down(im)

def tag(text, fill, txt_col='white', size=58):
    f = font('Baloo2.ttf', size * S2, 'ExtraBold')
    l, t, r, b = f.getbbox(text)
    tw, th = r - l, b - t
    hgt = th + 44 * S2; wid = tw + 130 * S2
    im = Image.new('RGBA', (wid + 60 * S2, hgt + 60 * S2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x0, y0, k = 20 * S2, 20 * S2, hgt / 2
    shape = [(x0 + k, y0), (x0 + wid, y0), (x0 + wid, y0 + hgt), (x0 + k, y0 + hgt), (x0, y0 + k)]
    d.polygon([(x + 10 * S2, y + 10 * S2) for x, y in shape], fill=C['tinta'])
    d.polygon(shape, fill=fill)
    d.line(shape + [shape[0]], fill=C['tinta'], width=INK, joint='curve')
    hx, hy, hr = x0 + k * 0.75, y0 + k, 11 * S2
    d.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill='white', outline=C['tinta'], width=INK)
    d.text((x0 + 90 * S2 - l, y0 + 22 * S2 - t), text, font=f, fill=txt_col)
    return down(im)

def pill(text, fill, txt_col='white', size=44, dot=None):
    f = font('Baloo2.ttf', size * S2, 'ExtraBold')
    l, t, r, b = f.getbbox(text)
    tw, th = r - l, b - t
    px = 34 * S2 + (40 * S2 if dot else 0)
    im = Image.new('RGBA', (tw + px + 34 * S2 + 30 * S2, th + 36 * S2 + 30 * S2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    w_, h_ = tw + px + 34 * S2, th + 36 * S2
    d.rounded_rectangle([8 * S2, 8 * S2, w_ + 8 * S2, h_ + 8 * S2], 999, fill=C['tinta'])
    d.rounded_rectangle([0, 0, w_, h_], 999, fill=fill, outline=C['tinta'], width=INK)
    if dot:
        d.ellipse([28 * S2, h_ / 2 - 13 * S2, 54 * S2, h_ / 2 + 13 * S2], fill=dot, outline=C['tinta'], width=3 * S2)
    d.text((px - l, 18 * S2 - t), text, font=f, fill=txt_col)
    return down(im)

def hand_note(text, size=84):
    f = font('PatrickHand.ttf', size * S2)
    l, t, r, b = f.getbbox(text)
    im = Image.new('RGBA', (r - l + 60 * S2, b - t + 60 * S2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([10 * S2, 10 * S2, r - l + 50 * S2, b - t + 46 * S2], 14 * S2, fill=C['amarillo_s'], outline=C['tinta'], width=3 * S2)
    d.line([(24 * S2, b - t + 34 * S2), (r - l + 36 * S2, b - t + 28 * S2)], fill=C['amarillo'], width=12 * S2)
    d.text((30 * S2 - l, 22 * S2 - t), text, font=f, fill=C['tinta'])
    return down(im)

# íconos de las especialidades (trazo tinta + mancha de color, como en la web del centro)
def icon(kind, col, s=96):
    im = Image.new('RGBA', (s * S2, s * S2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    u = s * S2 / 100
    P = lambda *xy: [(x * u, y * u) for x, y in zip(xy[::2], xy[1::2])]
    d.ellipse([34 * u, 30 * u, 96 * u, 92 * u], fill=col)
    lw = int(5 * u)
    if kind == 'cometa':
        d.polygon(P(48, 6, 78, 36, 48, 70, 18, 36), outline=C['tinta'], width=lw)
        d.line(P(48, 6, 48, 70), fill=C['tinta'], width=lw); d.line(P(18, 36, 78, 36), fill=C['tinta'], width=lw)
        d.line(P(48, 70, 40, 82, 54, 88, 46, 98), fill=C['tinta'], width=lw, joint='curve')
    elif kind == 'voz':
        d.rounded_rectangle([8 * u, 16 * u, 84 * u, 66 * u], 22 * u, outline=C['tinta'], width=lw)
        d.line(P(22, 64, 12, 84, 36, 66), fill=C['tinta'], width=lw, joint='curve')
        for x, hh in [(34, 10), (46, 18), (58, 10)]:
            d.line(P(x, 41 - hh, x, 41 + hh), fill=C['tinta'], width=lw)
    elif kind == 'puzzle':
        m = Image.new('L', im.size, 0); md = ImageDraw.Draw(m)
        md.rounded_rectangle([12 * u, 30 * u, 70 * u, 88 * u], 6 * u, fill=255)
        md.ellipse([29 * u, 12 * u, 53 * u, 36 * u], fill=255)       # saliente arriba
        md.ellipse([64 * u, 47 * u, 88 * u, 71 * u], fill=255)       # saliente a la derecha
        md.ellipse([2 * u, 49 * u, 22 * u, 69 * u], fill=0)          # entrante a la izquierda
        edge = m.filter(ImageFilter.MaxFilter(lw // 2 * 2 + 1))
        ring = Image.eval(Image.merge('LA', (edge, edge)).split()[0], lambda v: v)
        outline = Image.new('RGBA', im.size, C['tinta']); outline.putalpha(Image.fromarray(
            np.clip(np.asarray(edge, int) - np.asarray(m.filter(ImageFilter.MinFilter(lw // 2 * 2 + 1)), int), 0, 255).astype(np.uint8)))
        im.alpha_composite(outline)
    elif kind == 'libro':
        d.polygon(P(8, 22, 48, 30, 48, 86, 8, 78), outline=C['tinta'], width=lw)
        d.polygon(P(88, 22, 48, 30, 48, 86, 88, 78), outline=C['tinta'], width=lw)
        for y in (44, 56):
            d.line(P(58, y, 78, y - 4), fill=C['tinta'], width=int(3.5 * u))
    elif kind == 'personas':
        for cx, r in [(32, 13), (62, 15)]:
            d.ellipse([(cx - r) * u, (28 - r * .9) * u, (cx + r) * u, (28 + r * 1.1) * u], outline=C['tinta'], width=lw)
        d.arc([10 * u, 48 * u, 54 * u, 96 * u], 180, 360, fill=C['tinta'], width=lw)
        d.arc([38 * u, 50 * u, 88 * u, 104 * u], 180, 360, fill=C['tinta'], width=lw)
    elif kind == 'chat':
        d.rounded_rectangle([6 * u, 14 * u, 60 * u, 54 * u], 14 * u, fill=C['crema'], outline=C['tinta'], width=lw)
        d.line(P(16, 52, 10, 68, 30, 54), fill=C['tinta'], width=lw, joint='curve')
        d.rounded_rectangle([40 * u, 40 * u, 92 * u, 78 * u], 14 * u, outline=C['tinta'], width=lw)
        d.line(P(80, 76, 88, 92, 68, 78), fill=C['tinta'], width=lw, joint='curve')
    return im

SPECS = [('Psicología', 'infanto-juvenil', 'cometa', 'magenta'), ('Fonoaudiología', '', 'voz', 'naranja'),
         ('Terapia', 'ocupacional', 'puzzle', 'verde'), ('Educadora', 'diferencial', 'libro', 'amarillo'),
         ('Trabajo', 'social', 'personas', 'malva'), ('Psicología', 'adulto', 'chat', 'verde')]

def spec_card(l1, l2, kind, col):
    w, h = 470, 158
    im = Image.new('RGBA', ((w + 40) * S2, (h + 40) * S2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([12 * S2, 12 * S2, (w + 12) * S2, (h + 12) * S2], 30 * S2, fill=C[col])
    d.rounded_rectangle([0, 0, w * S2, h * S2], 30 * S2, fill=C['crema'], outline=C['tinta'], width=INK)
    ic = icon(kind, C[col], 104)
    im.alpha_composite(ic, (20 * S2, (h * S2 - ic.height) // 2))
    f = font('Baloo2.ttf', 44 * S2, 'ExtraBold')
    lines = [x for x in (l1, l2) if x]
    lh = 50 * S2
    y = (h * S2 - lh * len(lines)) / 2
    for ln in lines:
        l, t, r, b = f.getbbox(ln)
        d.text((140 * S2 - l, y + (lh - (b - t)) / 2 - t + 2 * S2), ln, font=f, fill=C['tinta'])
        y += lh
    return down(im)

# ---------- línea de tiempo (s) ----------
# (imagen, centro x, centro y, entra, sale, giro°, balanceo)
EL = []
q1 = question_card('¿Y tú qué vas a regalar', 'esta Navidad?')
EL.append((q1, 540, 1110, 0.35, 3.95, -2.5, 0))
for (txt, fill, tc), (x, y, ang), t0 in zip([('Amor', C['magenta_p'], 'white'), ('Compañía', C['verde_p'], 'white'),
                                             ('Respeto', C['naranja'], C['tinta'])],
                                            [(250, 840, -7), (790, 1000, 6), (270, 1160, -4)], [7.04, 7.86, 8.84]):
    EL.append((tag(txt, fill, tc), x, y, t0, 9.84, ang, 1))   # el video trae una transición de círculo en 9,85–10,45 s
for (txt, dot), y, t0 in zip([('Escucha activa', C['magenta']), ('Contención', C['naranja']), ('Compañía', C['verde'])],
                             [1060, 1170, 1280], [14.32, 15.68, 16.62]):
    EL.append((pill(txt, C['crema'], C['tinta'], 50, dot), 300, y, t0, 17.28, -2, 0))   # salto de cámara en 17,3 s
EL.append((pill('Nuestras especialistas', C['magenta_p'], 'white', 52), 540, 860, 21.45, 28.35, 0, 0))
for i, (l1, l2, kind, col) in enumerate(SPECS):
    cx = 290 if i % 2 == 0 else 800
    cy = 1010 + (i // 2) * 182
    EL.append((spec_card(l1, l2, kind, col), cx, cy, 21.95 + 0.38 * i, 28.35, [-2, 2, 1.5, -1.5, -2, 2][i], 1))
EL.append((hand_note('¡todo el año!', 92), 330, 1180, 32.9, 35.9, -4, 0))
q2 = question_card('¿Y tú qué vas a regalar', 'para Navidad?')
EL.append((q2, 540, 1185, 37.18, 39.35, -2.5, 0))

# ---------- sonidos: (archivo, inicio audible, dB, momento) ----------
SFX = [('pop', 0.35), ('click', 7.04), ('click', 7.86), ('click', 8.84), ('whoosh', 10.15), ('whoosh', 21.45), ('pop', 21.95),
       ('pop', 37.18), ('whoosh', 39.6)]
SFX_INFO = {'click': (0.133, -13), 'pop': (0.005, -14), 'whoosh': (0.795, -12), 'shutter': (0.562, -16)}

# ---------- animación ----------
def back_out(u):
    u = min(max(u, 0), 1); c = 1.9
    return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2

def frame_overlay(t):
    layer = None
    for im, cx, cy, a, b, ang, swing in EL:
        if t < a or t > b: continue
        u = t - a
        s = 0.55 + 0.45 * back_out(u / 0.42)
        op = min(1, u / 0.15) * min(1, max(0, (b - t) / 0.28))
        if op <= 0: continue
        rot = ang + (1.6 * math.sin(2 * math.pi * 0.55 * u) if swing else 0)
        c = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.BICUBIC).rotate(rot, Image.BICUBIC, expand=True)
        if op < 1: c.putalpha(c.getchannel('A').point(lambda v: int(v * op)))
        if layer is None: layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        layer.alpha_composite(c, (int(cx - c.width / 2), int(cy - c.height / 2)))
    return layer

def main():
    os.makedirs('_work', exist_ok=True)
    dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', SRC, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    enc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                            '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p',
                            '_work/video.mp4'], stdin=subprocess.PIPE)
    n = 0
    while True:
        raw = dec.stdout.read(W * H * 3)
        if len(raw) < W * H * 3: break
        lay = frame_overlay(n / FPS)
        if lay is None: enc.stdin.write(raw)
        else:
            f = Image.frombytes('RGB', (W, H), raw).convert('RGBA'); f.alpha_composite(lay)
            enc.stdin.write(f.convert('RGB').tobytes())
        n += 1
    enc.stdin.close(); enc.wait(); dec.wait()
    print('cuadros:', n)

    # audio: voz original + canción 18 dB bajo la voz (sube en el cierre sin voz) + efectos
    inputs = ['-i', SRC, '-i', 'assets/musica.mp3']
    fc = ['[0:a]aresample=48000[voz]',
          f"[1:a]aresample=48000,atrim=0:{DUR:.3f},volume=-23.7dB,"
          f"volume='if(lt(t,39.2),1,if(lt(t,40.2),1+3.47*(t-39.2),4.47))':eval=frame,"
          f"afade=t=in:d=0.4,afade=t=out:st={DUR - 1.8:.3f}:d=1.8[mus]"]
    mix = ['[voz]', '[mus]']
    for i, (name, t) in enumerate(SFX):
        align, g = SFX_INFO[name]
        start = t + (0 if name == 'whoosh' else 1 / FPS) - align
        inputs += ['-i', f'assets/sfx/{name}.wav']
        fc.append(f'[{i + 2}:a]volume={g}dB,adelay={int(start * 1000)}|{int(start * 1000)}[s{i}]')
        mix.append(f'[s{i}]')
    fc.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0:dropout_transition=0,atrim=0:{DUR:.3f}[pre]")
    subprocess.run(['ffmpeg', '-y', '-v', 'error'] + inputs + ['-filter_complex', ';'.join(fc), '-map', '[pre]',
                    '-c:a', 'pcm_s16le', '_work/mix.wav'], check=True)
    # ganancia fija (sin comprimir la voz) para dejar todo cerca de −14 LUFS, con limitador de picos
    st = subprocess.run(['ffmpeg', '-hide_banner', '-i', '_work/mix.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = float([l for l in st.splitlines() if l.strip().startswith('I:')][-1].split()[1])
    gain = -14 - I
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '_work/video.mp4', '-i', '_work/mix.wav', '-map', '0:v', '-map', '1:a',
                    '-af', f'volume={gain:.2f}dB,alimiter=limit=0.89:level=false', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
                    '-movflags', '+faststart', '-shortest', OUT], check=True)
    print(f'listo: {OUT}  mezcla {I:.1f} LUFS, ganancia {gain:+.1f} dB')

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--preview':
        for t in map(float, sys.argv[2:]):
            raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', SRC, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
            f = Image.frombytes('RGB', (W, H), raw).convert('RGBA')
            lay = frame_overlay(t)
            if lay: f.alpha_composite(lay)
            f.convert('RGB').save(f'_work/prev_{t:05.2f}.jpg', quality=85)
    else:
        main()
