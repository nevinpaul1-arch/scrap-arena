import cv2, numpy as np, sys
pairs=[('town','town_style'),('junk','junkyard_style'),('docks','sunset_docks_style'),('depot','depot_style')]
def grad(g):
    g=cv2.GaussianBlur(g,(0,0),2); gx=cv2.Sobel(g,cv2.CV_32F,1,0); gy=cv2.Sobel(g,cv2.CV_32F,0,1); m=cv2.magnitude(gx,gy); return m/(m.max()+1e-6)
for k,n in pairs:
    cur=cv2.imread(f'assets_k/bg_{k}.jpg'); H,W=cur.shape[:2]
    up=cv2.imread(f'/home/claude/sr/out/{n}_x2.png'); new=cv2.resize(up,(W,H),interpolation=cv2.INTER_AREA)
    s=0.35; a=grad(cv2.resize(cv2.cvtColor(cur,cv2.COLOR_BGR2GRAY),None,fx=s,fy=s).astype(np.float32))
    b=grad(cv2.resize(cv2.cvtColor(new,cv2.COLOR_BGR2GRAY),None,fx=s,fy=s).astype(np.float32))
    M=np.eye(2,3,dtype=np.float32)
    try: cc,M=cv2.findTransformECC(a,b,M,cv2.MOTION_AFFINE,(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,300,1e-6),None,5)
    except cv2.error as e: cc=-1; print(k,'ECC fail',e)
    M[:,2]/=s
    print(k,'cc %.3f'%cc,'scale %.4f %.4f'%(M[0,0],M[1,1]),'shear %.4f %.4f'%(M[0,1],M[1,0]),'shift %.1f %.1f'%(M[0,2],M[1,2]))
    warped=cv2.warpAffine(new,M,(W,H),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
    cv2.imwrite(f'bg_new/bg_{k}.png',warped)
    # check overlay: edges of cur in red over warped
    e=(grad(cv2.cvtColor(cur,cv2.COLOR_BGR2GRAY).astype(np.float32))>.18)
    ov=warped.copy(); ov[e]=(0,0,255); cv2.imwrite(f'/home/claude/shots/reg_{k}.jpg',cv2.resize(ov,None,fx=.5,fy=.5),[cv2.IMWRITE_JPEG_QUALITY,80])
