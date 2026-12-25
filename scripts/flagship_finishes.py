"""Small, repeatable PBR finishes for the McLendon scale model, authored in feet."""
import numpy as np
from PIL import Image

# Scale of one square tile for world-space texture projection.
TILE_FEET = {"wall": 6, "stone": 8, "curb": 5, "roof": 8, "asphalt": 9,
             "grass": 13, "soil": 3, "bark": 2, "wood": 3, "glass": 14}
FINISH = {"glass": (.27,.16), "frame": (.46,.67), "metal": (.34,.74),
          "cornice": (.48,.36), "silver": (.32,.72), "reflection": (.24,.3),
          "roof": (.69,.23), "wood": (.70,0), "bark": (.98,0),
          "asphalt": (.96,0), "wall": (.91,0), "stone": (.82,0)}

def material_tiles():
    size = 384
    y,x = np.mgrid[:size,:size]
    random = np.random.default_rng(205550)
    def grain(span=1):
        n = size//span
        noise=random.normal(0,1,(n,n))
        # Wrap the coarse grid before interpolation so the tile joins cleanly.
        if span==1: return noise
        a=np.pad(noise,1,mode="wrap").astype("float32")
        return np.asarray(Image.fromarray(a).resize(((n+2)*span,)*2,Image.Resampling.BICUBIC))[span:-span,span:-span]
    def tile(color,tone,relief):
        rgb=np.clip(np.array(color)+tone[:,:,None],0,255).astype("uint8")
        dx=(np.roll(relief,1,1)-np.roll(relief,-1,1))*.5
        dy=(np.roll(relief,-1,0)-np.roll(relief,1,0))*.5
        norm=np.sqrt(dx*dx+dy*dy+1)
        normal=np.stack([dx/norm,dy/norm,1/norm],axis=-1)
        return Image.fromarray(rgb),Image.fromarray(((normal*.5+.5)*255).astype("uint8"))
    fine, medium, broad = grain(), grain(8), grain(48)
    # Running bond. Set individual fired faces into a pale, recessed mortar bed.
    xx=(x+(y//16%2)*24)%48
    joint=np.minimum.reduce([xx,47-xx,y%16,15-y%16])
    face=np.clip((joint-.1)/1.25,0,1)
    batches=random.normal(0,6,(24,8))
    tone=face*(batches[y//16,((x+(y//16%2)*24)//48)%8]+medium*2+fine*4)+(1-face)*17
    yield "wall",tile((182,151,122),tone,face*2.3+fine*.18)
    # Light sawn limestone has restrained shell flecks and shallow bed joints.
    seam=(np.minimum((x+(y//96%2)*96)%192,y%96)<1).astype(float)
    yield "stone",tile((216,203,178),broad*2+medium*1.6+fine*1.9-seam*16,medium*.35+fine*.17-seam*1.3)
    yield "asphalt",tile((89,88,85),fine*7+medium*1.8+broad*1.4,fine*.34)
    yield "curb",tile((203,193,171),fine*4+broad*2.6,fine*.2)
    yield "roof",tile((186,182,170),fine*2+broad*2,fine*.12)
    yield "grass",tile((124,132,92),fine*8+medium*4+broad*5,fine*.38)
    yield "soil",tile((97,77,55),fine*6+medium*4,fine*.55)
    furrow=np.sin(x*np.pi/8+np.sin(y*np.pi/96)*2+medium*.22)
    yield "bark",tile((100,87,69),furrow*11+fine*4,furrow*2+fine*.2)
    yield "wood",tile((153,120,84),furrow*5+fine*2,furrow*.65)
