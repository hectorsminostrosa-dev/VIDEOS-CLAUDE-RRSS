# v2: mismo montaje que la v1, más efectos de sonido (click, pop, whoosh, shutter).
# La imagen se copia tal cual desde el MP4 de la v1; solo se rehace el audio.
# Uso: python3 scripts/add-sfx.py [video_v1.mp4] [salida.mp4]
import os, sys, subprocess
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
SRC_VIDEO = sys.argv[1] if len(sys.argv) > 1 else '../mentes-pase-fin-de-ano/paseo-fin-de-ano.mp4'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'paseo-fin-de-ano-v2.mp4'
FRAME = 1 / 30

beats = np.load('../mentes-pase-fin-de-ano/_work/beats.npy')
MUSIC_START = float(beats[int(np.argmin(abs(beats - 29.6)))])
TOTAL = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                       '-of', 'csv=p=0', SRC_VIDEO]).strip())

# Sonido: (archivo, inicio audible dentro del archivo, punto que se alinea, ganancia en dB)
#   whoosh se alinea por su pico (0,795 s) con el corte; los demás, por su inicio, un cuadro después de la imagen.
SFX = {
    'click':   ('assets/sfx/click.wav',   0.133, -8),
    'pop':     ('assets/sfx/pop.wav',     0.005, -9),
    'shutter': ('assets/sfx/shutter.wav', 0.562, -11),
    'whoosh':  ('assets/sfx/whoosh.wav',  0.795, -5),
}
# Momentos (s del video) y qué marcan
CUES = [
    ('pop',     0.00,  'entra el título'),
    ('whoosh',  7.60,  'cambio: del viaje a la piscina'),
    ('click',  15.32,  'entra rótulo "Hora del asado"'),
    ('shutter', 22.83, 'foto del cumpleaños'),
    ('click',  32.48,  'entra rótulo "Bingo y baile"'),
    ('whoosh', 39.03,  'cambio: al amigo secreto'),
    ('shutter', 47.13, 'foto posando con el regalo'),
    ('whoosh', 57.60,  'cambio: de vuelta a la piscina'),
    ('click',  59.03,  'entra la tarjeta con video (caras en el agua)'),
    ('shutter', 61.43, 'selfie grupal en la piscina'),
    ('pop',    64.27,  'entra la tarjeta con video (risas en el agua)'),
    ('shutter', 71.40, 'la foto oficial'),
    ('shutter', 74.27, '...y la foto real'),
    ('pop',    82.83,  'entra el logo final'),
]

inputs = ['-i', SRC_VIDEO, '-ss', f'{MUSIC_START:.3f}', '-t', f'{TOTAL:.3f}', '-i', 'assets/musica.mp3']
fc = [f'[1:a]aresample=48000,afade=t=in:d=0.25,afade=t=out:st={TOTAL - 2.6:.3f}:d=2.6,'
      f'loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[mus]']
mix = ['[mus]']
for i, (name, t, why) in enumerate(CUES):
    f, align, gain = SFX[name]
    start = t + (0 if name == 'whoosh' else FRAME) - align
    trim = 0.0
    if start < 0: trim, start = -start, 0.0
    inputs += ['-i', f]
    fc.append(f'[{i + 2}:a]atrim=start={trim:.3f},asetpts=PTS-STARTPTS,volume={gain}dB,'
              f'adelay={int(start * 1000)}|{int(start * 1000)}[s{i}]')
    mix.append(f'[s{i}]')
    print(f'{t:6.2f}s  {name:8s} {why}')
fc.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0:dropout_transition=0,"
          f'alimiter=limit=0.89:level=false,atrim=end={TOTAL:.3f}[aout]')
r = subprocess.run(['ffmpeg', '-y', '-v', 'error'] + inputs + ['-filter_complex', ';'.join(fc), '-map', '0:v',
                    '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', OUT],
                   capture_output=True, text=True)
if r.returncode: print(r.stderr[-2000:]); raise SystemExit(1)
print('listo:', OUT, f'{len(CUES)} sonidos')
