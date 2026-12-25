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
    # Ear clipping is needed for the site's concave driveway and curb returns.
    def cross(a,b,c):
        return ((border[b][0]-border[a][0])*(border[c][1]-border[a][1])
                -(border[b][1]-border[a][1])*(border[c][0]-border[a][0]))
    sign=1 if sum(border[i-1][0]*border[i][1]-border[i][0]*border[i-1][1] for i in range(n))>0 else -1
    ring=list(range(n))
    while len(ring)>2:
        for i,b in enumerate(ring):
            a,c=ring[i-1],ring[(i+1)%len(ring)]
            if sign*cross(a,b,c)<=0: continue
            if any(min(sign*cross(a,b,j),sign*cross(b,c,j),sign*cross(c,a,j))>1e-8
                   for j in ring if j not in (a,b,c)): continue
            faces.extend([(a,b,c),(n+c,n+b,n+a)])
            ring.pop(i)
            break
        else:
            raise ValueError(f"Degenerate polygon in {name}")
    for a in range(n):
        b=(a+1)%n
        faces.extend([(a,n+a,b),(b,n+a,n+b)])
    for face in faces:
        parts[name,material].extend(points[i] for i in face)
def box(name, material,x,z,w,d,b,h):
    solid(name,material,[(x,z),(x+w,z),(x+w,z+d),(x,z+d)],b,b+h)
def oval(name,material,x,z,rx,rz,b,h):
    solid(name,material,[(x+rx*math.cos(i*math.pi/8),z+rz*math.sin(i*math.pi/8)) for i in range(16)],b,b+h)

# Register deck page 5 to plan feet using the 174.12-foot frontage (435 image pixels).
# Page 3 confirms the parcel is on the south side of SH 205 beside FM 550.
def plan_xy(px, py):
    return ((px-550)*.4, (478-py)*.4+10)
def trace(points):
    return [plan_xy(px,py) for px,py in points]
solid("Parcel","grass",trace([(69,689),(965,689),(965,130),(398,180),(100,564)]),-.60,-.15)
# Trace the through aisle, curb returns and 26-foot highway throat separately.
solid("Court","asphalt",trace([(198,665),(899,665),(897,311),(909,277),(933,266),(966,266),(966,206),(425,206),(394,220),(372,248),(361,283),(359,327),(372,365),(391,388),(325,429),(217,508)]),-.15,0)
solid("Driveway","asphalt",trace([(777,207),(804,202),(822,189),(830,172),(833,145),(833,83),(828,63),(814,49),(784,39),(939,25),(916,35),(901,51),(896,70),(896,164),(900,184),(916,198),(945,207)]),-.14,.02)
solid("Court","asphalt",trace([(894,542),(943,542),(943,308),(953,275),(897,275)]),-.15,0)
solid("Shared_drives","asphalt",trace([(817,633),(899,632),(919,673),(936,689),(808,689),(820,672)]),-.14,.02)
# Footprint trace from the civil sheet (1060 x 720). Both shells share a rear
# baseline. Building 2 has TWO oblique front walls; the peak is forward of B1.
rear = 10 - 62.47
b1_left = plan_xy(344,478)[0]
b2_left = plan_xy(216,634)[0]
b2_right = b2_left + 39.59
b2_tip = plan_xy(267,442)
b2_right_front = (b2_right,rear+63.69)
b2_left_front = (b2_left,plan_xy(216,509)[1])
b2_outline = [(b2_left,rear),(b2_right,rear),b2_right_front,b2_tip,b2_left_front]

def wall_strip(name, material, a, b, offset, depth, base, height):
    """Extrude a band along a facade, with positive offset facing the court."""
    dx,dz=b[0]-a[0],b[1]-a[1]
    length=math.hypot(dx,dz)
    nx,nz=-dz/length,dx/length
    def point(p,t):
        return (p[0]+nx*t,p[1]+nz*t)
    solid(name,material,[point(a,offset-depth),point(b,offset-depth),
                         point(b,offset),point(a,offset)],base,base+height)

name="Building_2"
solid(name,"wall",b2_outline,0,21.5)
solid(name,"roof",b2_outline,21.5,22)
for i,(a,b) in enumerate([(b2_left_front,b2_tip),(b2_tip,b2_right_front)],1):
    bay=f"{name}_Frontage_{i}"
    dx,dz=b[0]-a[0],b[1]-a[1]
    def along(frac):
        return (a[0]+dx*frac,a[1]+dz*frac)
    wall_strip(bay,"wall",a,b,.08,1.1,0,28)
    wall_strip(bay,"stone",a,b,.14,1.2,19.25,8.4)
    wall_strip(bay,"cornice",a,b,.68,2,27.55,.45)
    wall_strip(bay,"stone",a,b,.32,1.4,19.05,.32)
    for left,right in [(.07,.40),(.46,.60),(.66,.93)]:
        wall_strip(bay,"frame",along(left),along(right),.25,.22,.18,10.3)
        wall_strip(bay,"glass",along(left+.012),along(right-.012),.28,.10,.38,7.25)
        wall_strip(bay,"glass",along(left+.012),along(right-.012),.28,.10,7.82,2.4)
        wall_strip(bay,"frame",along((left+right)/2),along((left+right)/2+.008),.36,.12,.38,9.9)
        wall_strip(bay,"metal",along(left-.006),along(right+.006),3.1,3.2,10.6,.42)
    wall_strip(bay,"curb",a,b,6,6.2,0,.25)
# The shell plan marks a lower metal patio cover between the buildings.
gap=b1_left-b2_right
box("Patio_cover","metal",b2_right+.6,rear+5,gap-1.2,54,10.75,.36)
for z in [rear+6,rear+57]:
    box("Patio_cover","frame",b2_right+1,z,.32,.32,0,10.75)
    box("Patio_cover","frame",b1_left-1.3,z,.32,.32,0,10.75)
def build_main_shell():
    name,x,w,d,bays="Building_1",b1_left,174.12,62.47,8
    front=10
    left=x
    plan=[(x,front-d),(x+w,front-d),(x+w,front),(x,front)]
    solid(name,"wall",plan,0,17)
    solid(name,"cornice",plan,17,17.8)
    solid(name,"roof",plan,17.8,18)
    width=(x+w-left)/bays
    box(name,"curb",left-1,front+.2,x+w-left+2,7.15,0,.35)
    for i in range(bays):
        bay=f"{name}_Frontage_{i+1}"
        start=left+i*width
        kind=i%3
        height=(28,28,22,26,26,22,28,28)[i]
        box(bay,"wall",start,front-1.5,width,1.6,0,height)
        panel(bay,("elevation_a","elevation_b","elevation_c")[kind],start,front+.14,width,height)
        box(bay,"cornice",start-.12,front-.95,width+.24,1.45,height,.24)
        box(bay,"stone",start,front-.25,.62,.94,0,height-.25)
        box(bay,"stone",start-.12,front-.2,.90,1.12,0,1.55)
        # Bronze storefront hoods with projected fascia and two hanging rods.
        box(bay,"metal",start+.8,front+.19,width-1.65,3.18,10.1,.36)
        box(bay,"frame",start+.72,front+3.12,width-1.48,.35,9.76,.58)
        for anchor in [.19,.81]:
            px=start+width*anchor
            solid(bay,"metal",[(px,front+.22),(px+.09,front+.22),(px+.09,front+3.15),(px,front+3.15)],10.47,10.53)
            box(bay,"metal",px,front+.26,.13,.2,10.43,1.35)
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
build_main_shell()

# Roof joints and perimeter flashing follow the angled shell rather than filling
# its pointed end with a rectangular roof. Draw all joints inside the outline.
for n in range(1,11):
    fx=b2_left+n*(b2_right-b2_left)/11
    a,b=(b2_left_front,b2_tip) if fx<b2_tip[0] else (b2_tip,b2_right_front)
    edge=a[1]+(b[1]-a[1])*(fx-a[0])/(b[0]-a[0])
    box("Building_2","seam",fx,rear+.5,.065,edge-rear-1.35,22,.025)
for a,b in zip(b2_outline,b2_outline[1:]+b2_outline[:1]):
    wall_strip("Building_2","cornice",a,b,.12,.55,22,.45)
for n in range(1,35):
    box("Building_1","seam",b1_left+n*5,rear+.6,.065,62,18,.025)
# Three double/single-loaded parking runs with a shared circulation aisle.
for count,x,z in [(14,-36,17.2),(15,-37.6,59.2),(15,-37.6,77.2)]:
    for i in range(count+1):
        box("Parking","stripe",x+i*9,z,.32,17.9,.015,.035)
for count,x,z in [(8,97,-52),(10,138,-16)]:
    for i in range(count+1):
        box("Parking","stripe",x,z+i*9,17.8,.32,.015,.035)
for i in range(5):
    box("Parking","stripe",-95+i*8.4,18,.32,16,.015,.035)
for x,z in [(-45,77),(104,77),(-112,45),(100,27)]:
    oval("Islands","curb",x,z,4.3,8,0,.4)
    oval("Islands","grass",x,z,3.9,7.5,.4,.3)
    oval("Trees","bark",x,z,.55,.55,.6,5.3)
    crown("Trees","leaves",x,z,3.8,3,4.0,7,int(x+200))
    crown("Trees","leaves_light",x+.9,z+.3,2.4,2.4,6.0,5,int(z))
    for j in [-1,1]:
        crown("Shrubs","leaves",x-.8,z+4.2*j,1.5,1.7,.66,1.6,int(x+z+200*j))

# Keep the marked circulation aisles open. A handful of parked vehicles gives
# scale without filling the court or obscuring the retail entrances.
for i,(x,z) in enumerate([(-35,25),(22,25),(72,25),(-27,64),(45,64),(65,81),(-14,83)]):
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
for i in range(14):
    box("Parking","curb",-36+(i+.5)*9-2.4,18.8,4.8,.65,0,.35)
for i in range(6):
    x,z=-47.7,19+i*2.35
    solid("Parking","blue",[(x,z),(x+.28,z),(x+7.7,z+2.6),(x+7.42,z+2.6)],.045,.06)


site_nodes = set(name for name,material in parts)
def ribbon(name,material,a,b,width,y,depth):
    dx,dz=b[0]-a[0],b[1]-a[1]
    length=math.hypot(dx,dz)
    nx,nz=-dz/length*width/2,dx/length*width/2
    solid(name,material,[(a[0]+nx,a[1]+nz),(b[0]+nx,b[1]+nz),(b[0]-nx,b[1]-nz),(a[0]-nx,a[1]-nz)],y,y+depth)

# Schematic road context, aligned to the traced frontage and driveway on sheet 38.
junction=(-30,191)
box("Surroundings","grass",-730,-600,1460,1250,-1.3,.60)
def road(name,direction,width):
    dx,dz=direction
    length=math.hypot(dx,dz);dx/=length;dz/=length
    def pos(along, across):
        return (junction[0]+along*dx-across*dz,junction[1]+along*dz+across*dx)
    ribbon(name,"asphalt",pos(-680,0),pos(680,0),width,-.63,.15)
    for side in [-1,1]:
        for offset,material in [(.42,"yellow"),(width*.5-1.1,"stripe")]:
            for start,end in [(-680,-28),(28,680)]:
                ribbon(name,material,pos(start,side*offset),pos(end,side*offset),.32,-.44,.025)
    return pos
colors.update(yellow="ceac4f",signal="393e3c",green="538363")
hwy=road("SH_205",(1,.103),34)
farm=road("FM_550",(.77,1),27)
ribbon("SH_205","asphalt",plan_xy(866,203),hwy((plan_xy(866,203)[0]-junction[0])*math.hypot(1,.103),0),26,-.42,.43)
# Two adjacent-property connections at the far end and eastern side of the drive.
for a,b in [((128,-59),(128,-112)),((151,101),(220,101))]:
    ribbon("Shared_access","asphalt",a,b,22,-.42,.42)
for x,z in [hwy(-22,23),hwy(23,-22)]:
    oval("Signals","frame",x,z,.45,.45,-.5,18)
    box("Signals","signal",x-7,z-.2,7.2,.35,16.4,.4)
    box("Signals","signal",x-7,z-.45,1.3,.85,13.8,2.9)
    box("Signals","green",x-6.8,z+.40,.85,.12,14,.6)
# Surrounding properties are contextual massing. No planned neighbor is depicted as open.
for x,z,w,d in [(-223,190,42,23),(-235,-118,63,25),(-365,315,34,20),(299,322,48,25)]:
    box("Neighboring_sites","asphalt",x-12,z-16,w+24,d+32,-.68,.12)
    box("Neighboring_sites","stone",x,z,w,d,-.53,10)
    box("Neighboring_sites","roof",x-.5,z-.5,w+1,d+1,9.47,.6)
for n in range(50):
    rng=random.Random(490+n)
    x=rng.uniform(-455,460);z=rng.choice([rng.uniform(-275,-147),rng.uniform(300,460)])
    if abs(x-junction[0]-(z-junction[1])*.77)<36: continue
    oval("Landscape","bark",x,z,.65,.65,-.6,6)
    crown("Landscape","leaves",x,z,6,5,4,10,n)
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
# Independent storefront textures from the approved architectural rendering.
for material in ("elevation_a","elevation_b","elevation_c"):
    data=(Path(__file__).parent/"flagship-materials"/(material+".jpg")).read_bytes()
    views.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(data)))
    blob.extend(data);blob.extend(b"\0"*(-len(blob)%4))
    images.append(dict(bufferView=len(views)-1,mimeType="image/jpeg"))
    textures.append(dict(source=len(images)-1))
    materials[list(colors).index(material)]["pbrMetallicRoughness"]["baseColorTexture"]={"index":len(textures)-1}
for name in dict.fromkeys(n for n,m in parts):
    primitives=[]
    for (part,material),points in parts.items():
        if part!=name:continue
        # Plan +x runs right on paper, +z toward the top. With Y up that
        # basis needs a reflection when exporting to right-handed glTF.
        order=[j for i in range(0,len(points),3) for j in (i,i+2,i+1)]
        points=[points[j] for j in order]
        coords=[(-x*.023,y*.023,z*.023) for x,y,z in points]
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
                uv = facade_uv[name,material][order[i+j]] if (name,material) in facade_uv else (u/18,-v/18) if material=="asphalt" else (u/6,-v/6)
                if (name,material) in facade_uv: uv=(1-uv[0],uv[1])
                blob.extend(struct.pack("<2f",*uv))
        views.append(dict(buffer=0,byteOffset=uv_start,byteLength=len(blob)-uv_start,target=34962))
        accessors.append(dict(bufferView=len(views)-1,componentType=5126,count=len(coords),type="VEC2"))
        attributes["TEXCOORD_0"]=len(accessors)-1
        primitives.append(dict(attributes=attributes,material=list(colors).index(material)))
    nodes.append(dict(name=name,mesh=len(meshes)));meshes.append(dict(name=name,primitives=primitives))
doc=dict(asset=dict(version="2.0",generator="Polani illustrative shell model"),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,images=images,textures=textures,materials=materials,buffers=[dict(byteLength=len(blob))],bufferViews=views,accessors=accessors)
def write_scene(output,scene_nodes):
    doc["scenes"]=[dict(nodes=scene_nodes)]
    js=json.dumps(doc,separators=(",",":")).encode();js+=b" "*(-len(js)%4)
    output.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(js)+len(blob))+struct.pack("<I4s",len(js),b"JSON")+js+struct.pack("<I4s",len(blob),b"BIN\0")+blob)

indices={node["name"]:i for i,node in enumerate(nodes)}
for shell in ["Building_1","Building_2"]:
    nodes[indices[shell]]["children"]=[i for name,i in indices.items() if name.startswith(shell+"_Frontage_")]
roots=[i for name,i in indices.items() if "_Frontage_" not in name]
write_scene(target,roots)
write_scene(target.with_name("site.glb"),[i for i in roots if nodes[i]["name"] in site_nodes])
