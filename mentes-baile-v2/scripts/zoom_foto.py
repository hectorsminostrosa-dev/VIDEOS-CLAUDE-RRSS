# Cuadros de la foto final con zoom lento y suave (muestreo bilineal, sin saltos de pixel).
# Uso: python -I scripts/zoom_foto.py <foto.jpg> <carpeta_salida> <n_cuadros>
import numpy as np, subprocess, sys, os

foto, out, N = sys.argv[1], sys.argv[2], int(sys.argv[3])
W, H = 1200, 1600                 # tamano de la foto
OW, OH = 1440, 1920               # mismo formato 3:4 que los clips ampliados
ZOOM = (1.0, 1.12)
ANCHOR = (560.0, 1060.0)          # centro del grupo en la foto
DX = ANCHOR[0] - W / 2            # corre el encuadre para que el grupo quede al centro del recorte

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", foto, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                     capture_output=True, check=True).stdout
img = np.frombuffer(raw, np.uint8).reshape(H, W, 3).astype(np.float32)
os.makedirs(out, exist_ok=True)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                        "-s", "%dx%d" % (OW, OH), "-i", "-", "-q:v", "2", "-start_number", "0",
                        os.path.join(out, "%04d.jpg")], stdin=subprocess.PIPE)
s = W / OW
X, Y = np.meshgrid(np.arange(OW, dtype=np.float32), np.arange(OH, dtype=np.float32))
for f in range(N):
    p = f / max(1, N - 1)
    e = 1 - (1 - p) ** 2 * 0.35 - (1 - p) * 0.65   # casi lineal, frena un poco al final
    z = ZOOM[0] + (ZOOM[1] - ZOOM[0]) * e
    sx = ANCHOR[0] + ((X + 0.5) * s + DX - ANCHOR[0]) / z - 0.5
    sy = ANCHOR[1] + ((Y + 0.5) * s - ANCHOR[1]) / z - 0.5
    x0 = np.clip(np.floor(sx).astype(int), 0, W - 2); y0 = np.clip(np.floor(sy).astype(int), 0, H - 2)
    fx = np.clip(sx - x0, 0, 1)[..., None]; fy = np.clip(sy - y0, 0, 1)[..., None]
    a = img[y0, x0]; b = img[y0, x0 + 1]; c = img[y0 + 1, x0]; d = img[y0 + 1, x0 + 1]
    px = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy
    enc.stdin.write(np.clip(px + 0.5, 0, 255).astype(np.uint8).tobytes())
enc.stdin.close(); enc.wait()
print("foto:", N, "cuadros")
