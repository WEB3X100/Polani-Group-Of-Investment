"""Build the illustrative McLendon scene, using feet for layout and explorer units for output."""
import io, json, math, random, struct
from PIL import Image, ImageDraw
from pathlib import Path
from collections import defaultdict

target = Path(__file__).resolve().parents[1] / "assets/flagship/center.glb"
colors = dict(asphalt="555657", curb="c8bca9", wall="bf9d79", cornice="816d5d",
              glass="384d50", frame="303a39", stone="dbc8ae", roof="aeaaa1",
              grass="808857", tree="64754e", stripe="e6dfce", bark="705b46")
colors.update(elevation_a="ffffff", elevation_b="ffffff", elevation_c="ffffff",
              metal="4a4844", seam="968b7e", blue="6f97b0", soil="635645",
              leaves="687047", leaves_light="899058", tire="292929", silver="b4b7b2",
              car_white="deded5", car_slate="586773", car_gray="86847d", shade="49443f", rubber="343537", reflection="66777b")
parts = defaultdict(list)
facade_uv = defaultdict(list)

def panel(name, material, x, z, width, height):
    # Bind the rectified elevation to the front face; mullions, canopy and piers
    # project forward in 3D, so the silhouette and shadows respond to the camera.
    corners = [(x,0,z),(x+width,0,z),(x+width,height,z),(x,height,z)]
    uv = [(0,1),(1,1),(1,0),(0,0)]
    for i in [0,1,2,0,2,3]:
        parts[name,material].append(corners[i])
        facade_uv[name,material].append(uv[i])

def crown(name, material, cx, cz, rx, rz, base, height, seed):
    rng = random.Random(seed)
    rings = []
    for y, radius in [(0,.45),(.28,.92),(.68,1),(.92,.57),(1,.13)]:
        ring = []
        for i in range(9):
            angle = (i+y*.4)*math.tau/9
            scale = radius*rng.uniform(.83,1.14)
            ring.append((cx+rx*scale*math.cos(angle),base+y*height,cz+rz*scale*math.sin(angle)))
        rings.append(ring)
    for low,high in zip(rings,rings[1:]):
        for i in range(9):
            j=(i+1)%9
            parts[name,material].extend([low[i],high[i],low[j],low[j],high[i],high[j]])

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
    box(name,"curb",left-1,front+.2,x+w-left+2,7.15,0,.35)
    for i in range(bays):
        start=left+i*width
        kind=i%3
        height=(17.4,19.4,20.2)[kind]
        box(name,"wall",start,front-1.5,width,1.6,0,height)
        panel(name,("elevation_a","elevation_b","elevation_c")[kind],start,front+.14,width,height)
        box(name,"cornice",start-.12,front-.95,width+.24,1.45,height,.24)
        box(name,"stone",start,front-.25,.62,.94,0,height-.25)
        box(name,"stone",start-.12,front-.2,.90,1.12,0,1.55)
        # Bronze storefront hoods with projected fascia and two hanging rods.
        box(name,"metal",start+.8,front+.19,width-1.65,3.18,10.1,.36)
        box(name,"frame",start+.72,front+3.12,width-1.48,.35,9.76,.58)
        for anchor in [.19,.81]:
            px=start+width*anchor
            solid(name,"metal",[(px,front+.22),(px+.09,front+.22),(px+.09,front+3.15),(px,front+3.15)],10.47,10.53)
            box(name,"metal",px,front+.26,.13,.2,10.43,1.35)
    for side in [x,x+w-.17]:
        box(name,"stone",side,front-d,.2,d,1.0,.45)
        box(name,"cornice",side,front-d,.22,d,15.8,.28)
    # A recessed membrane roof with perimeter coping.
    box(name,"cornice",x,front-d,w,.45,18,.65)
    box(name,"cornice",x+w-.45,front-d,.45,d,18,.65)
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
    crown("Trees","leaves",x,z,3.8,3,4.0,7,int(x+200))
    crown("Trees","leaves_light",x+.9,z+.3,2.4,2.4,6.0,5,int(z))
    for j in [-1,1]:
        crown("Shrubs","leaves",x-.8,z+4.2*j,1.5,1.7,.66,1.6,int(x+z+200*j))

# Keep the marked circulation aisles open. A handful of parked vehicles gives
# scale without filling the court or obscuring the retail entrances.
for i,(x,z) in enumerate([(-35,25),(22,25),(72,25),(-48,64),(45,64),(65,81),(-7,120)]):
    name="Vehicles";paint=("car_white","car_slate","car_gray")[i%3]
    def outline(w,l,cut):
        return [(x-w+cut,z-l),(x+w-cut,z-l),(x+w,z-l+cut),(x+w,z+l-cut),
                (x+w-cut,z+l),(x-w+cut,z+l),(x-w,z+l-cut),(x-w,z-l+cut)]
    solid(name,"shade",outline(3.35,7.6,.9),.055,.07)
    def tapered(material, lower, upper, low_y, high_y):
        for i in range(len(lower)):
            j=(i+1)%len(lower)
            a,b=lower[i],lower[j]; c,d=upper[i],upper[j]
            def at(point, y):
                return (point[0],y,point[1])
            parts[name,material].extend([at(a,low_y),at(c,high_y),at(b,low_y),
                                         at(b,low_y),at(c,high_y),at(d,high_y)])
        solid(name,material,upper,high_y,high_y+.025)
    tapered(paint,outline(2.73,6.85,.75),outline(2.98,7.18,.85),.92,1.9)
    tapered(paint,outline(2.98,7.18,.85),outline(2.83,6.91,.8),1.9,2.55)
    tapered("reflection",outline(2.75,4.58,.83),outline(2.27,2.58,.7),2.56,4.38)
    tapered(paint,outline(2.3,2.63,.72),outline(2.14,2.36,.7),4.38,4.52)
    for side in [-1,1]:
        for axle in [-4.5,4.5]:
            for radius,offset,material in [(1.05,2.91,"rubber"),(.57,2.96,"silver")]:
                center=(x+side*offset,1.09,z+axle)
                for j in range(12):
                    angles=[math.tau*j/12,math.tau*(j+1)/12]
                    parts[name,material].extend([center]+[(center[0],center[1]+radius*math.sin(a),
                                                            center[2]+radius*math.cos(a)) for a in angles])
    for side in [-2,2]:
        box(name,"silver",x+side-.48,z+6.91,.96,.19,1.84,.3)
# Painted access aisle and wheel stops at the storefront-side row.
for i in range(16):
    box("Parking","curb",-48+(i+.5)*8.4-2.4,18.8,4.8,.65,0,.35)
for i in range(6):
    x,z=-47.7,19+i*2.35
    solid("Parking","blue",[(x,z),(x+.28,z),(x+7.7,z+2.6),(x+7.42,z+2.6)],.045,.06)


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
    if material=="asphalt":
        # Broad tonal variation remains visible when the fine aggregate mipmaps away.
        coarse=Image.new("L",(12,12))
        coarse.putdata([rng.randrange(100,235) for _ in range(144)])
        coarse=coarse.resize(image.size,Image.Resampling.BICUBIC).convert("RGB")
        image=Image.blend(image,coarse,.4)
    buf=io.BytesIO();image.save(buf,format="PNG");data=buf.getvalue()
    views.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(data)))
    blob.extend(data);blob.extend(b"\0"*(-len(blob)%4))
    images.append(dict(bufferView=len(views)-1,mimeType="image/png"))
    textures.append(dict(source=len(images)-1))
    materials[list(colors).index(material)]["pbrMetallicRoughness"]["baseColorTexture"]={"index":len(textures)-1}
# Rectify three actual shop bays from the approved court rendering. Coordinates
# reference a 900 x 506 proof, then scale to the full asset before resampling.
reference=Image.open(target.parent/"court.webp").convert("RGB")
for material,quad in [
    ("elevation_a",[(87,156),(85,344),(246,339),(247,177)]),
    ("elevation_b",[(256,158),(252,339),(398,335),(400,181)]),
    ("elevation_c",[(506,174),(503,332),(598,330),(599,191)])]:
    corners=tuple(value for x,y in quad for value in (x*reference.width/900,y*reference.height/506))
    patch=reference.transform((384,384),Image.Transform.QUAD,corners,Image.Resampling.BICUBIC)
    buf=io.BytesIO();patch.save(buf,format="JPEG",quality=91)
    data=buf.getvalue();views.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(data)))
    blob.extend(data);blob.extend(b"\0"*(-len(blob)%4))
    images.append(dict(bufferView=len(views)-1,mimeType="image/jpeg"))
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
            for j,(x,y,z) in enumerate((a,b,c)):
                u,v=((z,y),(x,z),(x,y))[axis]
                uv = facade_uv[name,material][i+j] if (name,material) in facade_uv else (u/18,-v/18) if material=="asphalt" else (u/6,-v/6)
                blob.extend(struct.pack("<2f",*uv))
        views.append(dict(buffer=0,byteOffset=uv_start,byteLength=len(blob)-uv_start,target=34962))
        accessors.append(dict(bufferView=len(views)-1,componentType=5126,count=len(coords),type="VEC2"))
        attributes["TEXCOORD_0"]=len(accessors)-1
        primitives.append(dict(attributes=attributes,material=list(colors).index(material)))
    nodes.append(dict(name=name,mesh=len(meshes)));meshes.append(dict(name=name,primitives=primitives))
doc=dict(asset=dict(version="2.0",generator="Polani illustrative shell model"),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,images=images,textures=textures,materials=materials,buffers=[dict(byteLength=len(blob))],bufferViews=views,accessors=accessors)
js=json.dumps(doc,separators=(",",":")).encode();js+=b" "*(-len(js)%4)
target.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(js)+len(blob))+struct.pack("<I4s",len(js),b"JSON")+js+struct.pack("<I4s",len(blob),b"BIN\0")+blob)
