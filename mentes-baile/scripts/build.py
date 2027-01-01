# Montaje "detras de escena vs el resultado" para Mentes en Movimiento.
# Cada cierre de manos queda justo en un golpe de la musica del video de ejemplo.
# Uso: python -I scripts/build.py  (desde la carpeta mentes-baile)
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLIPS = r"D:\Centro\video baile"
FPS = 30
FR = os.path.join(ROOT, "_frames")
A = lambda *p: os.path.join(ROOT, *p)

def run(args):
    subprocess.run(args, check=True)

# --- 1. cuadros de cada clip -------------------------------------------------
IDS = [9290, 9291, 9292, 9293, 9294, 9295, 9296]
for i in IDS:
    d = os.path.join(FR, str(i))
    if not os.path.isdir(d):
        os.makedirs(d)
        run(["ffmpeg", "-hide_banner", "-v", "error", "-i", os.path.join(CLIPS, "IMG_%d.MP4" % i),
             "-q:v", "2", "-start_number", "0", os.path.join(d, "%04d.jpg")])
NFR = {i: len(os.listdir(os.path.join(FR, str(i)))) for i in IDS}
black = os.path.join(FR, "negro.jpg")
if not os.path.exists(black):
    run(["ffmpeg", "-hide_banner", "-v", "error", "-f", "lavfi", "-i", "color=black:s=576x768", "-frames:v", "1", black])

# --- 2. cierres de manos (centro de cada cierre, en cuadros) -----------------
CLOSED = {int(k): v for k, v in json.load(open(A("assets", "cierres-detectados.json"))).items()}

def cycles(i):
    c = CLOSED[i]
    return [(c[k], c[k + 1]) for k in range(len(c) - 1) if 13 <= c[k + 1] - c[k] <= 17]

# --- 3. golpes de la musica (tiempos del video de ejemplo) -------------------
REF_BEATS = [8.42, 8.90, 9.36, 9.85, 10.32, 10.81, 11.27, 11.75, 12.21, 12.71, 13.18, 13.64, 14.13,
             14.62, 15.07, 15.56, 16.02, 16.50, 16.99, 17.46, 17.93, 18.40, 18.88, 19.38, 19.84,
             20.33, 20.78]
n = len(REF_BEATS); xs = list(range(n))
mx = sum(xs) / n; my = sum(REF_BEATS) / n
per = sum((x - mx) * (y - my) for x, y in zip(xs, REF_BEATS)) / sum((x - mx) ** 2 for x in xs)
b0 = my - per * mx
REF_END = 21.313            # fin de la musica en el ejemplo
REF_RESULT = 8.367          # en el ejemplo, el resultado empieza aqui (tras el negro)
beats_ref = [b0 + k * per for k in range(40) if b0 + k * per <= REF_END - 0.03]

# --- 4. linea de tiempo ------------------------------------------------------
BTS_ID, BTS_END = 9290, CLOSED[9290][-1]        # detras de escena: clip entero hasta su ultimo cierre
BLACK_N = 28                                    # "El resultado": 0,93 s, como en el ejemplo
frames = [os.path.join(FR, str(BTS_ID), "%04d.jpg" % f) for f in range(BTS_END + 1)]
frames += [black] * BLACK_N
R0 = len(frames) / FPS                          # inicio del resultado en el video final
SHIFT = R0 - REF_RESULT                         # tiempo final = tiempo del ejemplo + SHIFT
beats = [b + SHIFT for b in beats_ref]
END = REF_END + SHIFT

ORDER_BASE = [9291, 9294, 9290, 9295, 9292, 9296, 9293]
nseg = len(beats) - 1
order = [ORDER_BASE[k % len(ORDER_BASE)] for k in range(nseg)]
uses = {i: order.count(i) for i in IDS}
seen = {i: 0 for i in IDS}
segs = []
for k, i in enumerate(order):
    cy = cycles(i)
    u = seen[i]; seen[i] += 1
    j = round(u * (len(cy) - 1) / max(1, uses[i] - 1)) if uses[i] > 1 else len(cy) // 2
    segs.append((beats[k], beats[k + 1], i, cy[j]))

total = int(round(END * FPS))
for f in range(len(frames), total):
    t = f / FPS
    seg = segs[0] if t < beats[0] else next((s for s in segs if s[0] <= t < s[1]), segs[-1])
    t0, t1, i, (c0, c1) = seg
    src = c0 + (t - t0) / (t1 - t0) * (c1 - c0)
    src = max(0, min(NFR[i] - 1, int(round(src))))
    frames.append(os.path.join(FR, str(i), "%04d.jpg" % src))

with open(A("_frames", "lista.txt"), "w", encoding="utf-8") as fh:
    fh.write("ffconcat version 1.0\n")
    for p in frames:
        fh.write("file '%s'\nduration %.6f\n" % (p.replace("\\", "/"), 1 / FPS))
    fh.write("file '%s'\n" % frames[-1].replace("\\", "/"))

json.dump({"R0": R0, "SHIFT": SHIFT, "periodo": per, "golpes": beats, "fin": END,
           "segmentos": [(round(a, 3), round(b, 3), i, c) for a, b, i, c in segs]},
          open(A("_frames", "linea-de-tiempo.json"), "w"), indent=1)
print("periodo %.4f s (%.1f BPM), resultado desde %.3f s, %d tomas, total %.3f s"
      % (per, 60 / per, R0, len(segs), total / FPS))

# --- 5. textos ---------------------------------------------------------------
open(A("_frames", "t1.txt"), "w", encoding="utf-8").write("Paso 1: Convencer a todo el equipo")
open(A("_frames", "t2.txt"), "w", encoding="utf-8").write("de hacer el ridículo en el parque")
open(A("_frames", "t3.txt"), "w", encoding="utf-8").write("El resultado")
# Atkinson (fuente de la marca) no carga en el drawtext de FFmpeg; Segoe UI Bold se parece a la del ejemplo
FONT = "C\\:/Windows/Fonts/segoeuib.ttf"
def tf(name): return A("_frames", name).replace("\\", "/").replace(":", "\\:")
bts_end = (BTS_END + 1) / FPS
txt = ("fontfile='%s':fontcolor=white:shadowcolor=black@0.55:shadowx=0:shadowy=2" % FONT)
vf = ("scale=1440:1920:flags=lanczos,crop=1080:1920,setsar=1,"
      "drawtext=%s:textfile='%s':fontsize=46:x=(w-tw)/2:y=330:enable='lt(t,%.3f)',"
      "drawtext=%s:textfile='%s':fontsize=46:x=(w-tw)/2:y=388:enable='lt(t,%.3f)',"
      "drawtext=%s:textfile='%s':fontsize=40:x=(w-tw)/2:y=(h-th)/2:enable='between(t,%.3f,%.3f)',"
      "format=yuv420p"
      % (txt, tf("t1.txt"), bts_end, txt, tf("t2.txt"), bts_end, txt, tf("t3.txt"), bts_end, R0 - 0.001))

# --- 6. audio: sonido propio del clip en el detras de escena, musica del ejemplo en el resultado ---
af = ("[1:a]atrim=0:%.4f,asetpts=PTS-STARTPTS,aresample=48000,loudnorm=I=-17:TP=-2:LRA=11,aresample=48000,"
      "afade=t=out:st=%.4f:d=0.12,apad=whole_dur=%.4f[bts];"
      "[2:a]atrim=start=%.4f,asetpts=PTS-STARTPTS,volume=%sdB,adelay=%d|%d[mus];"
      "[bts][mus]amix=inputs=2:normalize=0:duration=longest,atrim=0:%.4f,alimiter=limit=0.79:level=0[a]"
      % (bts_end, bts_end - 0.12, R0, REF_RESULT, sys.argv[1] if len(sys.argv) > 1 else "0",
         int(R0 * 1000), int(R0 * 1000), total / FPS))
out = A(sys.argv[2] if len(sys.argv) > 2 else "mentes-baile.mp4")
run(["ffmpeg", "-hide_banner", "-v", "error", "-y",
     "-f", "concat", "-safe", "0", "-r", str(FPS), "-i", A("_frames", "lista.txt"),
     "-i", os.path.join(CLIPS, "IMG_%d.MP4" % BTS_ID), "-i", A("assets", "referencia-audio.wav"),
     "-filter_complex", "[0:v]" + vf + "[v];" + af,
     "-map", "[v]", "-map", "[a]", "-r", str(FPS), "-c:v", "libx264", "-preset", "slow", "-crf", "18",
     "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-t", "%.4f" % (total / FPS), out])
print("listo:", out)
