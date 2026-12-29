import urllib.request,math,io,sys,numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
def get(name,lat,lon,z,nx,ny):
    n=2**z; X=(lon+180)/360*n; Y=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n; x0=int(X-nx/2+.5);y0=int(Y-ny/2+.5)
    def t(a):
        i,j=a; r=urllib.request.Request(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x0+i}/{y0+j}.png',headers={'User-Agent':'Mozilla/5.0'}); return i,j,np.array(Image.open(io.BytesIO(urllib.request.urlopen(r,timeout=30).read())).convert('RGB')).astype(float)
    Z=np.zeros((ny*256,nx*256),np.float32)
    with ThreadPoolExecutor(12) as e:
        for i,j,a in e.map(t,[(i,j) for i in range(nx) for j in range(ny)]): Z[j*256:j*256+256,i*256:i*256+256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    np.save(f'dem/{name}.npy',Z); print(name,Z.shape,Z.min(),Z.max())
get('andes',-33.55,-70.05,12,8,6); get('elqui',-29.98,-70.55,12,8,6); get('salar',-22.93,-68.0,11,8,6)
