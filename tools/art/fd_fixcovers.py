# Repair the floors under three covers in chat's Foundry layers: old light pools / puddles left as tan cut-outs.
import json, math, cv2, numpy as np, sys
F=json.load(open('foundry.json')); TK=math.cos(math.radians(25))
P=lambda x,y:(int((x-F['bx0'])*F['bpu']), int((y-F['by0'])*F['bpu']*TK))
src=sys.argv[1] if len(sys.argv)>1 else '/home/claude/incoming/fd_new'
lay={'lit':cv2.imread(f'{src}/1312992d-foundry_lit/foundry_new_lit.png'),'ground':cv2.imread(f'{src}/d0a6b737-foundry_ground/foundry_new_ground.png')}
for cid in ['parklow','wash']:   # tunnel pools are lamp pools that continue outside the cover, so left as chat made them
    c=[c for c in F['covers'] if c['id']==cid][0]; x0,y0=P(c['r'][0],c['r'][1]); x1,y1=P(c['r'][2],c['r'][3])
    for name,im in lay.items():
        reg=im[y0:y1,x0:x1]; lab=cv2.cvtColor(reg,cv2.COLOR_BGR2LAB).astype(np.float32)
        H,W=reg.shape[:2]; m=12 if cid=='wash' else 4
        inner=np.zeros((H,W),bool); inner[m:H-m,m:W-m]=True
        base=np.median(lab[inner].reshape(-1,3),axis=0)          # floor colour (dominant)
        hsv=cv2.cvtColor(reg,cv2.COLOR_BGR2HSV).astype(np.float32)
        warm=(hsv[...,0]>5)&(hsv[...,0]<32)&(hsv[...,1]>40)        # tan / orange leftovers
        light=lab[...,0]>base[0]+(22 if cid=='wash' else 12)       # pale puddle bits / old pools on dark floors
        arrow=(hsv[...,0]>15)&(hsv[...,0]<38)&(hsv[...,1]>110)&(hsv[...,2]>150)   # keep the yellow road arrows
        if cid=='tunnel': light=lab[...,0]>np.percentile(lab[...,0][inner],25)+10   # half the tunnel was pools: judge by the darkest asphalt
        mask=(warm|light)&inner&~arrow
        mask=cv2.morphologyEx(mask.astype(np.uint8)*255,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
        mask=cv2.dilate(mask,np.ones((7,7),np.uint8))&(inner.astype(np.uint8)*255)
        fixed=cv2.inpaint(reg,mask,9,cv2.INPAINT_TELEA)
        if cid!='wash':   # big pools on dark asphalt: plain floor colour is cleaner than smearing the rims inwards
            kk=(mask==0)&inner; med=np.median(reg[kk].reshape(-1,3),axis=0)
            fixed=np.where(mask[...,None]>0, med[None,None,:], reg).astype(np.uint8)
        # floor texture back over the filled area: noise borrowed from the untouched floor
        keep=(mask==0)&inner
        g=cv2.cvtColor(reg,cv2.COLOR_BGR2GRAY).astype(np.float32); hp=g-cv2.GaussianBlur(g,(0,0),3)
        noise=np.random.default_rng(1).choice(hp[keep],size=g.shape)*.8
        f2=fixed.astype(np.float32); mm=(cv2.GaussianBlur(mask.astype(np.float32)/255,(0,0),2))[...,None]
        f2=f2+noise[...,None]*mm
        # soft warm light pools along the door edges, so the lights still read
        yy,xx=np.mgrid[0:H,0:W]
        if cid in ('wash','parklow'):
            n=3 if cid=='wash' else 4
            for k in range(n):
                cx=W*(k+.5)/n
                for cy in ([0,H] if cid=='wash' else [H]):
                    r=min(W/n,H)*.45; a=np.clip(1-np.hypot(xx-cx,(yy-cy)*1.4)/r,0,1)**2*(.28 if name=='lit' else .2)
                    f2=f2*(1-a[...,None])+np.array([150,205,245],np.float32)*a[...,None]
        else:
            for cy in (0,H):
                r=W*.55; a=np.clip(1-np.hypot(xx-W/2,(yy-cy)*1.2)/r,0,1)**2*.3
                f2=f2*(1-a[...,None])+np.array([150,205,245],np.float32)*a[...,None]
        im[y0:y1,x0:x1]=np.clip(f2,0,255).astype(np.uint8)
        print(cid,name,'fixed px',int((mask>0).sum()))
cv2.imwrite('/home/claude/r3d/fd_lit.png',lay['lit']); cv2.imwrite('/home/claude/r3d/fd_ground.png',lay['ground'])
