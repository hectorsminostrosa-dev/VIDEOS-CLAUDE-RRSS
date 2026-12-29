# Difumina la patente siguiendo el auto. Uso: python patente.py clip.mp4 x y ancho alto   (posición en el primer cuadro)
import sys, os, subprocess, numpy as np, cv2
f = sys.argv[1]; x, y, w, h = map(float, sys.argv[2:6]); c = cv2.VideoCapture(f); W, H = 1920, 1080; o = f[:-4]+'.tmp.mp4'
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-g', '15', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', o], stdin=subprocess.PIPE)
Q = np.float32([[x-w/2, y-h/2], [x+w/2, y-h/2], [x+w/2, y+h/2], [x-w/2, y+h/2]]); g0 = None
while True:
    ok, im = c.read()
    if not ok: break
    g = cv2.cvtColor(im, 6)
    if g0 is not None:
        cx, cy = Q.mean(0); s = np.linalg.norm(Q[1]-Q[0])/w; m = np.zeros_like(g); cv2.rectangle(m, (int(cx-330*s), int(cy-190*s)), (int(cx+70*s), int(cy+120*s)), 255, -1)
        a = cv2.goodFeaturesToTrack(g0, 300, .01, 5, mask=m); b, st, _ = cv2.calcOpticalFlowPyrLK(g0, g, a, None, winSize=(31, 31), maxLevel=4); k = st.ravel() == 1; M, _ = cv2.estimateAffinePartial2D(a[k], b[k], ransacReprojThreshold=2); Q = Q@M[:, :2].T.astype(np.float32)+M[:, 2].astype(np.float32)
    g0 = g; ce = Q.mean(0); L = max(np.linalg.norm(Q[1]-Q[0]), 6); mk = np.zeros((H, W), np.float32); cv2.fillConvexPoly(mk, ((Q-ce)*1.25+ce).astype(np.int32), 1.0); mk = cv2.GaussianBlur(mk, (0, 0), max(1, L*.07))[..., None]
    q = cv2.GaussianBlur(im, (0, 0), L*.3); p.stdin.write((im*(1-mk)+q*mk).astype(np.uint8).tobytes())
p.stdin.close(); p.wait(); os.replace(o, f); print(f, 'final', Q.mean(0))
