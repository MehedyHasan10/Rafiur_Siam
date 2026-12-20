"""Rebuild the stylised four-cusp, two-root molar mesh with NumPy and VTK."""
from pathlib import Path
import numpy as np
import vtk
from vtk.util import numpy_support as ns
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

out=Path(__file__).with_name('molar.js')
step=.026
x,y,z=[v.astype('f') for v in np.ogrid[-1.7:1.7:step,-2.35:2.35:step,-1.55:1.55:step]]
def smin(a,b,k):
    v=np.maximum(0,k-np.abs(a-b))/k
    return np.minimum(a,b)-v*v*k/4
# Shallow facial grooves blend into a narrower neck and forked root.
t=np.clip((y+.44)/1.32,0,1)
width=1.075+.245*t
depth=.855+.145*t
u=(x-.033*y)/width
w=z/depth
ax=np.abs(u);az=np.abs(w)
superell=(ax**3.2+az**3.2)**(1/3.2)
fold=.063*np.exp(-((x-.06-.15*z)/.16)**2)*np.exp(-((y-1.19)/.63)**2)
body=((superell+fold)**2.8+np.abs((y-.585)/.955)**2.8)**(1/2.8)-1
for sx,sz,dx,dz,dy,rx,rz,ry in [
    (-1,1,.615,.434,1.099,.657,.588,.705),
    (1,1,.641,.456,1.086,.681,.584,.606),
    (-1,-1,.595,.408,1.085,.649,.565,.61),
    (1,-1,.609,.43,1.12,.629,.567,.718)]:
    a=np.abs((x-sx*dx)/rx)**2.35
    b=np.abs((z-sz*dz)/rz)**2.35
    c=np.abs((y-dy)/ry)**2.35
    cusp=((a+b+c)**(1/2.35)-1)*.65
    body=smin(body,cusp,.183)
for s in [-1,1]:
    length=1.64 if s==1 else 1.525
    h=np.clip((-.063-y)/length,0,1)
    center=s*(.586+.145*np.sin(2.82*h)+.096*h**2)
    radius=.592-.414*h**.85+.012*np.sin(7*h)
    radius_z=radius*(1.31-.27*h)
    bend=.040*np.sin(4*h)*s
    ydiff=np.maximum(y+.063,0)+np.minimum(y+.063+length,0)
    curved=np.sqrt((x-center)**2+((z-bend)*radius/radius_z)**2+(ydiff/1.32)**2)-radius
    body=smin(body,curved,.32)
data=gaussian_filter(body,1.92)
cube=vtk.vtkImageData()
cube.SetDimensions(*data.shape)
cube.SetOrigin(float(x[0,0,0]),float(y[0,0,0]),float(z[0,0,0]))
cube.SetSpacing(step,step,step)
cube.GetPointData().SetScalars(ns.numpy_to_vtk(data.flatten(order='F'),deep=1))
iso=vtk.vtkFlyingEdges3D()
iso.SetInputData(cube);iso.SetValue(0,0.);iso.ComputeNormalsOff();iso.Update()
rr=vtk.vtkQuadricDecimation()
rr.SetInputConnection(iso.GetOutputPort());rr.SetTargetReduction(max(0,1-18500/iso.GetOutput().GetNumberOfPolys()));rr.VolumePreservationOn();rr.Update()
sm=vtk.vtkWindowedSincPolyDataFilter()
sm.SetInputConnection(rr.GetOutputPort());sm.SetNumberOfIterations(26);sm.SetPassBand(.025);sm.NormalizeCoordinatesOn();sm.Update()
n=vtk.vtkPolyDataNormals()
n.SetInputConnection(sm.GetOutputPort());n.SplittingOff();n.AutoOrientNormalsOn();n.Update()
m=n.GetOutput()
v=ns.vtk_to_numpy(m.GetPoints().GetData())
normals=ns.vtk_to_numpy(m.GetPointData().GetNormals())
f=ns.vtk_to_numpy(m.GetPolys().GetConnectivityArray()).reshape(-1,3)
# Spatially weighted occlusion gives definition to the chewing surface and root fork.
p=v[f]
c=p.mean(1);delta=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]);a=np.linalg.norm(delta,axis=1)*.5
fn=delta/(a*2)[:,None]
occ=[]
for points,no in zip(np.array_split(v,260),np.array_split(normals,260)):
    d=c[None,:,:]-points[:,None,:];d2=np.einsum('ijk,ijk->ij',d,d)+.0003
    cosa=np.maximum(np.einsum('ijk,ik->ij',d,no),0)
    cosb=np.maximum(-np.einsum('ijk,jk->ij',d,fn),0)
    occ.extend((cosa*cosb*a/(np.pi*d2*d2*(1+d2))).sum(1))
occ=np.clip(1-np.array(occ)*.91,.49,1)
import base64
def enc(q):return base64.b64encode(q.tobytes()).decode()
buf=(v*12000).round().astype('<i2')
idx=f.astype('<u2')
nr=(normals*127).round().astype('i1')
ao=(occ*255).round().astype('u1')
out.write_text('// Four-cusp molar. Packed positions, normals, occlusion and triangle indices.\n'+'\n'.join("export const "+k+"='"+enc(z)+"';" for k,z in zip(['positions','normals','occlusion','triangles'],(buf,nr,ao,idx))))
print('vertices',len(v),'faces',len(f),'radius',v.min(0),v.max(0),'occlusion',occ.min(),occ.mean())
