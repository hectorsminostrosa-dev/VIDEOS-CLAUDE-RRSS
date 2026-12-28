# Locución con Kokoro (voz em_alex, licencia Apache 2.0, corre sin internet). Uso: python voz.py <carpeta modelos> <salida.wav>
import soundfile as sf, numpy as np, sys, json
from kokoro_onnx import Kokoro
k=Kokoro(sys.argv[1]+'/kokoro-v1.0.onnx',sys.argv[1]+'/voices-v1.0.bin')
F=[("Optimizar la flota de tu empresa, no debería comprometer tu capital de trabajo.",0.62),
("Al elegir el lísin operativo, renuevas tus vehículos constantemente,",0.30),
("deduces el cien por ciento de la renta como gasto,",0.30),
("y te olvidas de los costos de mantención y depreciación.",0.75),
("En bi tu bi réntal, diseñamos soluciones a la medida de tu operación.",0.5),
("Visita bi tu bi réntal, punto ce ele, y solicita tu cotización hoy.",0)]
def trim(a,th=0.012):
    i=np.where(np.abs(a)>th)[0]; return a[max(0,i[0]-600):i[-1]+1500]
sr=24000; t=0.6; out=[np.zeros(int(t*sr))]; T=[]
for tx,p in F:
    a,sr=k.create(tx,voice='em_alex',speed=0.92,lang='es-419'); a=trim(a); T.append([round(t,3),round(t+len(a)/sr,3)]); out+=[a,np.zeros(int(p*sr))]; t+=len(a)/sr+p
x=np.concatenate(out); sf.write(sys.argv[2],x,sr); print(T,len(x)/sr)
