import sys,torch,numpy as np,time
if not hasattr(torch.jit,"script"): torch.jit.script=lambda f=None,**k: f
sys.path.insert(0,'/tmp/claude-0/s/712763461916/scratchpad/repos/kimodo')
class Vacio(torch.nn.Module):   # sin texto: Kimodo pone el texto vacío en cero (código original)
    def forward(self,t): return torch.zeros(len(t),1,4096),[1]*len(t)
    def __call__(self,t): return self.forward(t)
from kimodo.model.load_model import load_model
from kimodo.constraints import Root2DConstraintSet
torch.manual_seed(7)
m=load_model('Kimodo-SOMA-RP-v1.1',device='cpu',text_encoder=Vacio())
sk=m.skeleton; N=165; sp=0.98
t=torch.arange(N)/30.
z=sp*t; x=torch.zeros(N)
c=Root2DConstraintSet(sk,torch.arange(N),torch.stack([x,z],-1),global_root_heading=torch.stack([torch.ones(N),torch.zeros(N)],-1))
t0=time.time()
o=m([''],N,60,constraint_lst=[c],num_samples=1,return_numpy=True,cfg_weight=[1.0,2.0],progress_bar=lambda i:i)
print('segundos',round(time.time()-t0)); 
for k,v in o.items(): print(k,getattr(v,'shape',type(v)))
np.savez('/tmp/claude-0/s/712763461916/scratchpad/kim.npz',**{k:v for k,v in o.items() if hasattr(v,'shape')})
s2=m.output_skeleton; print(len(s2.bone_order_names) if hasattr(s2,'bone_order_names') else '', getattr(s2,'bone_order_names',None))
