# Quita el fondo verde del video de la mascota y deja un WebM con transparencia. Uso: python recortar-elefante.py <video> <salida.webm> [segundo inicial]
# Los cuadros de 24 fps se reproducen a 30 fps (1,25x): todos son reales, sin interpolar.
import sys, subprocess, numpy as np, cv2
src, out, ini = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 0
W, H = 1280, 720; X0, X1, Y0, Y1 = 660, 1080, 110, 720; K = 1.5
r = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", str(ini), "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
w, h = X1 - X0, Y1 - Y0; ow, oh = int(w * K) // 2 * 2, int(h * K) // 2 * 2
o = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{w}x{h}", "-r", "30", "-i", "-", "-vf", f"scale={ow}:{oh}:flags=bicubic",
  "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-crf", "14", "-b:v", "0", "-g", "15", "-auto-alt-ref", "0", "-row-mt", "1", "-cpu-used", "3", out], stdin=subprocess.PIPE)
n = 0
while True:
    b = r.stdout.read(W * H * 3)
    if len(b) < W * H * 3: break
    f = np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32)[Y0:Y1, X0:X1]
    R, G, B = f[..., 0], f[..., 1], f[..., 2]
    m = np.maximum(R, B); d = G - m                       # exceso de verde: ~122 en el fondo, <= 0 en la figura
    a = np.clip(1 - (d - 14) / (104 - 14), 0, 1)          # transparencia proporcional en los bordes
    bg = np.array([32, 188, 65], np.float32); aa = np.maximum(a, 0.08)[..., None]
    c = np.clip((f - (1 - a[..., None]) * bg) / aa, 0, 255)   # quita del borde el color del fondo
    c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]) * 1.0 + 2)  # sin reflejo verde
    # el color del borde se toma del interior de la figura y la transparencia se suaviza apenas
    k = np.where(a > 0.97, 1.0, 0.002 * a).astype(np.float32)[..., None]; kc = cv2.GaussianBlur(c.astype(np.float32) * k, (0, 0), 2.2); kk = cv2.GaussianBlur(k[..., 0], (0, 0), 2.2)[..., None]
    c = np.where(a[..., None] > 0.97, c, kc / np.maximum(kk, 1e-6)); a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), 0.7); a = np.clip((a - 0.12) / 0.86, 0, 1); c = np.clip(c, 0, 255)
    o.stdin.write(np.dstack([c, a * 255]).astype(np.uint8).tobytes()); n += 1
o.stdin.close(); o.wait(); print(n, "cuadros", ow, oh)
