# Convierte la caminata de Kimodo (NVIDIA, trayectoria sin texto) en datos para Three.js: malla, pesos y huesos por cuadro.
# Los brazos se corrigen con cinemática inversa para que sostengan la caja. Uso: python operario.py <kimodo> <kim.npz> <salida>
import numpy as np, json, sys
K=sys.argv[1]+'/kimodo/assets/skeletons/somaskel77/'; m=np.load(sys.argv[2]); out=sys.argv[3]
s=np.load(K+'skin_standard.npz',allow_pickle=True)
R=m['global_rot_mats'][0].astype(float).copy(); J=m['posed_joints'][0].astype(float).copy(); B=s['bind_rig_transform'].astype(float)
N=[str(x) for x in s['rig_joint_names']]; ix={n:i for i,n in enumerate(N)}
def rot(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b
    x=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+x+x@x/(1+c)
BOX=[]
for f in range(len(J)):
    ch=J[f,ix['Chest']]; hips=J[f,ix['Hips']]
    c=np.array([hips[0]*.5+ch[0]*.5, ch[1]*.35+hips[1]*.65+.10, ch[2]+.40]); BOX.append(c)
    for sd,sg in (('Left',1),('Right',-1)):
        a,e,h=[ix[sd+n] for n in ('Arm','ForeArm','Hand')]
        T=c+np.array([sg*.235,-.10,-.06]); A=J[f,a].copy(); E=J[f,e].copy(); H=J[f,h].copy()
        l1=np.linalg.norm(E-A); l2=np.linalg.norm(H-E); d=T-A; L=min(np.linalg.norm(d),l1+l2-.01); u=d/np.linalg.norm(d)
        x=(l1*l1-l2*l2+L*L)/(2*L); y=np.sqrt(max(0,l1*l1-x*x)); pole=np.array([sg*.75,-.8,-.55]); pole-=u*(pole@u); pole/=np.linalg.norm(pole)
        E2=A+u*x+pole*y; H2=A+u*L; r1=rot(E-A,E2-A); r2=rot(r1@(H-E),H2-E2)@r1
        kids=[i for n,i in ix.items() if n.startswith(sd+'Hand')]
        for i in kids: J[f,i]=H2+r2@(J[f,i]-H); R[f,i]=r2@R[f,i]
        R[f,a]=r1@R[f,a]; J[f,e]=E2; R[f,e]=r2@R[f,e]
Bi=np.linalg.inv(B); G=np.zeros((len(J),77,4,4)); G[:,:,:3,:3]=R; G[:,:,:3,3]=J; G[:,:,3,3]=1; M=(G@Bi)[:,:,:3,:].astype(np.float32)
W=s['lbs_weights']; I=s['lbs_indices']; o=np.argsort(-W,1)[:,:4]; W4=np.take_along_axis(W,o,1); W4/=W4.sum(1,keepdims=True); I4=np.take_along_axis(I,o,1)
V=s['bind_vertices']; dom=I4[:,0]
cls=np.zeros(len(V),np.uint8) # 0 piel 1 chaleco 2 manga 3 pantalón 4 bota 5 guante
for i,j in enumerate(dom):
    n=N[j]
    if 'Hand' in n: cls[i]=5
    elif 'Arm' in n and 'Shoulder' not in n: cls[i]=2
    elif n in('Hips',) or 'Leg' in n or 'Shin' in n: cls[i]=3
    elif 'Foot' in n or 'Toe' in n: cls[i]=4
    elif n in('Spine1','Spine2','Chest') or 'Shoulder' in n: cls[i]=1
    if cls[i]==1 and V[i,1]<.93: cls[i]=3
    if cls[i]==3 and V[i,1]<.17: cls[i]=4
    if n=='Neck1' and V[i,1]<1.47: cls[i]=2
F=s['faces']
b=b''.join(x.tobytes() for x in (V.astype(np.float32),W4.astype(np.float32),I4.astype(np.uint8),cls,F.astype(np.uint16) if len(V)<65536 else F,M,np.array(BOX,np.float32)))
open(out+'.bin','wb').write(b); json.dump(dict(nv=len(V),nf=len(F),frames=len(J),huesos=77,cabeza=ix['Head'],fps=30,orden='V f32x3, W f32x4, I u8x4, cls u8, F u16x3, M f32 12x77xframes, caja f32x3'),open(out+'.json','w')); print(len(b)//1024,'KB')
