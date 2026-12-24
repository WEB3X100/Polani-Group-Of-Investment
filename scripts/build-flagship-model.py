"""Build the illustrative McLendon scene, using feet for layout and explorer units for output."""
import io, json, math, random, struct
from PIL import Image, ImageDraw
from pathlib import Path
from collections import defaultdict

target = Path(__file__).resolve().parents[1] / "assets/flagship/center.glb"
colors = dict(asphalt="555657", curb="c8bca9", wall="bf9d79", cornice="816d5d",
              glass="384d50", frame="303a39", stone="dbc8ae", roof="aeaaa1",
              grass="808857", tree="64754e", stripe="e6dfce", bark="705b46")
parts = defaultdict(list)
def solid(name, material, border, bottom, top):
    # Convex footprint in the XZ plane, in clockwise screen coordinates.
    points = [(x, bottom, z) for x,z in border] + [(x, top, z) for x,z in border]
    n=len(border)
    faces=[]
    for i in range(1,n-1):
        faces.extend([(0,i,i+1),(n,n+i+1,n+i)])
    for a in range(n):
        b=(a+1)%n
        faces.extend([(a,n+a,b),(b,n+a,n+b)])
    for face in faces:
        parts[name,material].extend(points[i] for i in face)
def box(name, material,x,z,w,d,b,h):
    solid(name,material,[(x,z),(x+w,z),(x+w,z+d),(x,z+d)],b,b+h)
def oval(name,material,x,z,rx,rz,b,h):
    solid(name,material,[(x+rx*math.cos(i*math.pi/8),z+rz*math.sin(i*math.pi/8)) for i in range(16)],b,b+h)

solid("Parcel","grass",[(-129,-68),(119,-68),(119,140),(-66,140),(-129,40)],-.6,-.15)
solid("Court","asphalt",[(-124,-63),(112,-63),(112,133),(-62,133),(-124,39)],-.15,0)
# The two-shell plan shows the small angled building beside the long bar.
for name,x,w,d,bays in [("Building_1",-47,150,73.33,8),("Building_2",-101,43,62,2)]:
    front=10
    left=x+12 if name=="Building_2" else x
    plan=[(x,front-d),(x+w,front-d),(x+w,front),(left,front),(x,front-14)] if left!=x else [(x,front-d),(x+w,front-d),(x+w,front),(x,front)]
    solid(name,"wall",plan,0,17)
    solid(name,"cornice",plan,17,17.8)
    solid(name,"roof",plan,17.8,18)
    width=(x+w-left)/bays
    for i in range(bays):
        start=left+i*width
        box(name,"stone",start,front-.2,width,.9,10,7+(i%3==1)*2)
        box(name,"glass",start+1,front,width-2,.65,.5,9.6)
        box(name,"frame",start+1,front+.7,width-2,2.6,10,.45)
        for j in range(1,5):
            box(name,"frame",start+width*j/5,front+.65,.18,.22,.5,9.6)
        box(name,"stone",start,front,1.1,1.2,0,15)
    box(name,"curb",left,front+.9,x+w-left,5,0,.23)
    # Shallow relief keeps the roof edge, glazing and pilasters readable from the original cameras.
    box(name,"cornice",left,front+.2,x+w-left,.8,16.5,.45)
    box(name,"stone",left,front+.3,x+w-left,.7,.1,.65)
    for i in range(bays):
        start=left+i*width
        box(name,"frame",start+1,front+.7,width-2,.2,7.8,.2)
        box(name,"frame",start+width*.5,front+.85,.15,.18,.6,7.2)
        box(name,"stone",start,front+.5,1.3,1.2,0,2.6)
    for i in range(max(1,bays//2)):
        px=left+4+i*2*width
        box(name,"cornice",px,front-d*.60,4.5,3,18,1.35)
        box(name,"roof",px-.12,front-d*.60-.12,4.74,3.24,19.35,.2)
        for j in range(5):
            box(name,"frame",px+.35+j*.72,front-d*.60+.2,.26,2.5,19.55,.05)
# Three double/single-loaded parking runs with a shared circulation aisle.
for count,x,z in [(16,-48,18),(18,-70,56),(18,-70,74),(14,-33,113)]:
    for i in range(count+1):
        box("Parking","stripe",x+i*8.4,z,.32,16,.015,.035)
for x,z in [(-75,67),(86,67),(-40,122),(94,122),(-110,25)]:
    oval("Islands","curb",x,z,4.3,8,0,.4)
    oval("Islands","grass",x,z,3.9,7.5,.4,.3)
    oval("Trees","bark",x,z,.55,.55,.6,5.3)
    oval("Trees","tree",x,z,3.8,3.5,5.4,3)
    oval("Trees","tree",x+.4,z,2.7,2.5,8.4,1.6)

blob=bytearray(); views=[]; accessors=[]; meshes=[]; nodes=[]
materials=[{"name":k,"pbrMetallicRoughness":{"baseColorFactor":[(int(v[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1],"metallicFactor":0,"roughnessFactor":.8},"doubleSided":True} for k,v in colors.items()]
# Repeatable brick, cast-stone and paving textures are embedded for offline rendering.
images=[];textures=[]
rng=random.Random(205)
for material,tile_height in [("wall",16),("stone",48),("asphalt",0),("roof",0)]:
    image=Image.new("RGB",(192,192),(211,207,195));draw=ImageDraw.Draw(image)
    if tile_height:
        tw=48 if material=="wall" else 96
        for row,y in enumerate(range(0,192,tile_height)):
            for x in range(-tw,192,tw):
                shade=rng.randint(204,251)
                left=x+(row%2)*tw//2
                draw.rectangle((left+1,y+1,left+tw-1,y+tile_height-1),fill=(shade,shade-4,shade-8))
    else:
        image.putdata([(v,v,v) for v in (rng.randrange(195,237) for _ in range(192*192))])
    buf=io.BytesIO();image.save(buf,format="PNG");data=buf.getvalue()
    views.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(data)))
    blob.extend(data);blob.extend(b"\0"*(-len(blob)%4))
    images.append(dict(bufferView=len(views)-1,mimeType="image/png"))
    textures.append(dict(source=len(images)-1))
    materials[list(colors).index(material)]["pbrMetallicRoughness"]["baseColorTexture"]={"index":len(textures)-1}
for name in dict.fromkeys(n for n,m in parts):
    primitives=[]
    for (part,material),points in parts.items():
        if part!=name:continue
        coords=[(x*.023,y*.023,z*.023) for x,y,z in points]
        start=len(blob)
        for xyz in coords:blob.extend(struct.pack("<3f",*xyz))
        views.append(dict(buffer=0,byteOffset=start,byteLength=len(blob)-start,target=34962))
        accessors.append(dict(bufferView=len(views)-1,componentType=5126,count=len(coords),type="VEC3",min=list(map(min,zip(*coords))),max=list(map(max,zip(*coords)))))
        attributes={"POSITION":len(accessors)-1}
        uv_start=len(blob)
        for i in range(0,len(points),3):
            a,b,c=points[i:i+3]
            ab=[b[j]-a[j] for j in range(3)];ac=[c[j]-a[j] for j in range(3)]
            normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]]
            axis=max(range(3),key=lambda j:abs(normal[j]))
            for x,y,z in (a,b,c):
                u,v=((z,y),(x,z),(x,y))[axis]
                blob.extend(struct.pack("<2f",u/6,-v/6))
        views.append(dict(buffer=0,byteOffset=uv_start,byteLength=len(blob)-uv_start,target=34962))
        accessors.append(dict(bufferView=len(views)-1,componentType=5126,count=len(coords),type="VEC2"))
        attributes["TEXCOORD_0"]=len(accessors)-1
        primitives.append(dict(attributes=attributes,material=list(colors).index(material)))
    nodes.append(dict(name=name,mesh=len(meshes)));meshes.append(dict(name=name,primitives=primitives))
doc=dict(asset=dict(version="2.0",generator="Polani illustrative shell model"),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,images=images,textures=textures,materials=materials,buffers=[dict(byteLength=len(blob))],bufferViews=views,accessors=accessors)
js=json.dumps(doc,separators=(",",":")).encode();js+=b" "*(-len(js)%4)
target.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(js)+len(blob))+struct.pack("<I4s",len(js),b"JSON")+js+struct.pack("<I4s",len(blob),b"BIN\0")+blob)
