#include <math.h>
#include <string.h>
// puntos con z-buffer; P: 3x4 fila; col BGR uint8; reveal: altura/dist por punto r[i]<=rv; brillo de frente de barrido
void splat(int n,const float*p,const unsigned char*col,const float*r,float rv,float band,const float*P,int W,int H,float fscale,float fog0,float fog1,const unsigned char*bg,unsigned char*img,float*zb){
 for(int i=0;i<W*H;i++)zb[i]=1e9f;
 for(int i=0;i<n;i++){ if(r[i]>rv)continue; const float*q=p+3*i;
  float w=P[8]*q[0]+P[9]*q[1]+P[10]*q[2]+P[11]; if(w<0.05f)continue;
  float x=(P[0]*q[0]+P[1]*q[1]+P[2]*q[2]+P[3])/w, y=(P[4]*q[0]+P[5]*q[1]+P[6]*q[2]+P[7])/w;
  int xi=(int)floorf(x), yi=(int)floorf(y); if(xi<1||yi<1||xi>=W-3||yi>=H-3)continue;
  float s=fscale/w; int k=s>3.2f?3:(s>1.7f?2:1);
  float a=(fog1-w)/(fog1-fog0); a=a<0?0:(a>1?1:a); float al=k==1?(s<0.35f?0.35f:(s>1?1:s)):1; a*=al;
  float g=rv-r[i]<band?1-(rv-r[i])/band:0;
  for(int dy=0;dy<k;dy++)for(int dx=0;dx<k;dx++){int o=(yi+dy)*W+xi+dx; if(w<zb[o]){zb[o]=w; for(int c=0;c<3;c++){float t=c==0?142:(c==1?239:237); float v=col[3*i+c]*(1-g)+t*g; img[3*o+c]=(unsigned char)(bg[3*o+c]*(1-a)+v*a);}}}
 }}
