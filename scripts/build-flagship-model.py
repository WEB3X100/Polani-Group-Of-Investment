"""Build the illustrative McLendon scene, using feet for layout and explorer units for output."""
import io, json, math, random, struct
from PIL import Image, ImageDraw, ImageFont
from flagship_finishes import FINISH, TILE_FEET, material_tiles
from pathlib import Path
from collections import defaultdict

target = Path(__file__).resolve().parents[1] / "assets/flagship/center.glb"
colors = dict(asphalt="555657", curb="c8bca9", wall="bf9d79", cornice="816d5d",
              glass="384d50", frame="303a39", stone="dbc8ae", roof="aeaaa1",
              grass="808857", tree="64754e", stripe="e6dfce", bark="705b46")
colors.update(metal="4a4844", seam="968b7e", blue="6f97b0", soil="635645",
              leaves="687047", leaves_light="899058", tire="292929", silver="b4b7b2",
              car_white="deded5", car_slate="586773", car_gray="86847d", shade="49443f", rubber="343537", reflection="66777b")
colors.update(oak="f2f1e4", ground_shadow="ffffff", wood="ac8861", grass_blade="949565",
              linen="b49a77", lamp="f4d7a4", pot="baad96", gravel="bcb29d", sage="808768", blooms="aca1ac", gold_grass="b3a077")
parts = defaultdict(list)
facade_uv = defaultdict(list)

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

def card(name, finish, corners):
    for i in (0,1,2,0,2,3):
        parts[name,finish].append(corners[i])
        facade_uv[name,finish].append(((0,1),(1,1),(1,0),(0,0))[i])

def soft_shadow(name,x,z,rx,rz,y):
    card(name,"ground_shadow",[(x-rx,y,z-rz),(x+rx,y,z-rz),(x+rx,y,z+rz),(x-rx,y,z+rz)])

def branch(name,a,b,r0,r1):
    # Offset the upper ring to create a tapered, leaning limb.
    for i in range(6):
        corners=[]
        for point,r,k in [(a,r0,i),(a,r0,i+1),(b,r1,i+1),(b,r1,i)]:
            angle=k*math.tau/6
            corners.append((point[0]+r*math.cos(angle),point[1],point[2]+r*math.sin(angle)))
        parts[name,"bark"].extend(corners[k] for k in (0,1,2,0,2,3))

def sprig(name,x,y,z,azimuth,width,height,reach):
    # The leaves fan away from their twig. Varying inclinations give an overhead
    # camera a canopy too; these quads never pivot to follow the viewer.
    dx,dz=math.cos(azimuth),math.sin(azimuth)
    wx,wz=-dz*width*.5,dx*width*.5
    tx,tz=x+dx*reach,z+dz*reach
    card(name,"oak",[(x-wx,y,z-wz),(x+wx,y,z+wz),
                     (tx+wx,y+height,tz+wz),(tx-wx,y+height,tz-wz)])

def oak(name,x,z,base,height,seed,near):
    rng=random.Random(seed)
    radius=height*rng.uniform(.38,.47)
    fork=(x+.2,base+height*.38,z-.25)
    branch(name,(x,base,z),fork,height*.021,height*.013)
    limbs=7 if near else 5
    for i in range(limbs):
        t=math.tau*(i+rng.uniform(-.19,.19))/limbs
        vx,vz=math.cos(t),math.sin(t)
        reach=radius*rng.uniform(.34,.67)
        tip=(x+vx*reach,base+height*rng.uniform(.55,.71),z+vz*reach)
        branch(name,fork,tip,height*.012,height*.005)
        for offset in (-.7,.3,1.1) if near else (-.55,.5):
            sprig(name,*tip,t+offset,radius*.98,height*rng.uniform(.19,.29),radius*.65)
        sprig(name,x+vx*reach*.35,base+height*.64,z+vz*reach*.35,
              t+.46,radius*1.25,height*.31,radius*.41)
    # An off-centre central leader breaks the flat silhouette of the radial boughs.
    top=(x+rng.uniform(-.7,.7),base+height*.78,z+rng.uniform(-.7,.7))
    branch(name,fork,top,height*.011,height*.004)
    for j in range(5 if near else 3):
        t=j*2.4+rng.uniform(-.45,.45)
        sprig(name,*top,t,radius*rng.uniform(.69,1.05),height*rng.uniform(.22,.39),radius*.49)
    soft_shadow(name,x+.7,z-.8,radius*1.1,radius*.87,base+.035)

def tuft(name,x,z,base,size,rng):
    for i in range(11):
        angle=i*2.4+rng.random()*.4
        dx,dz=math.cos(angle),math.sin(angle)
        reach=size*rng.uniform(.3,.82)
        parts[name,"grass_blade"].extend([(x-dz*.09,base,z+dx*.09),
             (x+dz*.09,base,z-dx*.09),(x+dx*reach,base+size*rng.uniform(.72,1.2),z+dz*reach)])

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

def shopfront(bay,a,b,shared_canopy=False):
    """Use the same recessed glazing, transoms, sills and sconces on both shells."""
    def along(fraction):
        return (a[0]+(b[0]-a[0])*fraction, a[1]+(b[1]-a[1])*fraction)
    for left,right in [(.07,.40),(.46,.60),(.66,.93)]:
        wall_strip(bay,"frame",along(left),along(right),.25,.22,.18,10.3)
        wall_strip(bay,"glass",along(left+.012),along(right-.012),.28,.10,.38,7.25)
        wall_strip(bay,"glass",along(left+.012),along(right-.012),.28,.10,7.82,2.4)
        wall_strip(bay,"frame",along((left+right)/2),along((left+right)/2+.008),.36,.12,.38,9.9)
        # A projecting sill catches the light along each separate angled face.
        wall_strip(bay,"stone",along(left-.006),along(right+.006),.55,.62,.12,.22)
        if left==.46:
            wall_strip(bay,"metal",along(.575),along(.581),.63,.26,3,1.45)
        if not shared_canopy:
            wall_strip(bay,"metal",along(left-.006),along(right+.006),3.1,3.2,10.6,.42)
        for post in (left+.015,right-.015):
            wall_strip(bay,"frame",along(post),along(post+.006),2.8,2.7,10.48,.13)
    for pos in (.04,.96):
        wall_strip(bay,"metal",along(pos),along(pos+.012),.52,.45,8.15,.9)
        wall_strip(bay,"lamp",along(pos+.002),along(pos+.010),.54,.12,8.33,.45)

name="Building_2"
solid(name,"wall",b2_outline,0,21.5)
solid(name,"roof",b2_outline,21.5,22)
for i,(a,b) in enumerate([(b2_left_front,b2_tip),(b2_tip,b2_right_front)],1):
    bay=f"{name}_Frontage_{i}"
    wall_strip(bay,"wall",a,b,.08,1.1,0,28)
    wall_strip(bay,"wall",a,b,.14,1.2,19.25,8.4)
    wall_strip(bay,"stone",a,b,.38,1.5,26.7,.85)
    wall_strip(bay,"stone",a,b,.22,1.3,.25,1.32)
    wall_strip(bay,"cornice",a,b,.68,2,27.55,.45)
    wall_strip(bay,"stone",a,b,.32,1.4,19.05,.32)
    shopfront(bay,a,b)
    wall_strip(bay,"curb",a,b,6,6.2,0,.25)
# Return the storefront partway along the FM 550 elevation, as seen on deck p. 8.
# Assign it to the adjacent angled frontage so picking glazing opens the same shell.
outer="Building_2_Frontage_1"
wx=b2_left
sz=b2_left_front[1]
box(outer,"curb",wx-5.8,rear,5.86,sz-rear,0,.28)
for z in (sz-26,sz-14):
    box(outer,"frame",wx-.23,z,.27,9.8,.33,10.4)
    box(outer,"glass",wx-.30,z+.18,.13,9.44,.49,9.98)
    box(outer,"frame",wx-.38,z+4.85,.14,.12,.47,10)
    box(outer,"frame",wx-.38,z+.10,.14,9.6,7.94,.15)
    box(outer,"metal",wx-3,z-.24,3.08,10.28,10.8,.38)
    box(outer,"stone",wx-.48,z-.16,.54,10.14,.24,.27)
box("Building_2","stone",wx-.24,rear,.26,sz-rear,14.8,.46)
box("Building_2","cornice",wx-.35,rear,.39,sz-rear,21.92,.42)
# Step the front parapets back along the returns so their depth reads from the side.
for x,z in ((b2_left,b2_left_front[1]),(b2_right-.8,b2_right_front[1])):
    box("Building_2","wall",x,z-6,.84,6,21.5,6.35)
    box("Building_2","stone",x-.12,z-6.05,1.06,6.18,26.8,.75)
    box("Building_2","cornice",x-.21,z-6.1,1.24,6.25,27.55,.45)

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
        height=(28,28,22,26,26,22,28,28)[i]
        box(bay,"wall",start,front-1.5,width,1.6,0,height)
        shopfront(bay,(start,front+.18),(start+width,front+.18),shared_canopy=True)
        box(bay,"stone",start,front-.15,width,.45,14.7,.46)
        box(bay,"stone",start-.06,front-.33,width+.12,.79,height-.84,.75)
        # The light cast-stone sign band spans the higher parapets on the elevation.
        if height>=26:
            box(bay,"stone",start+1.1,front+.12,width-2.2,.30,19.5,height-21.2)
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
    # Finish the service elevations visible on the second half of the orbit.
    box(name,"curb",x-.4,rear-2.2,w+.8,2.3,0,.19)
    for i in range(3):
        service_entry(name,x+w*(i+.5)/3,rear)
    for side in (x-.02,x+w-.18):
        box(name,"stone",side,rear,.20,d,.20,1.05)
        for offset in (8,28,50):
            box(name,"seam",side-.03,rear+offset,.27,.08,1.25,15.6)
    for i in range(4):
        roof_equipment(name,x+10+i*2*width,front-d*.60,18)
    for edge in (x,x+w-.45):
        box(name,"cornice",edge,rear,.45,d,18,.52)
    for i in (1,3,5,7):
        leader(name,x+i*width,rear,17.6)

def service_entry(shell,x,z):
    box(shell,"frame",x-1.67,z-.18,3.34,.22,.18,7.1)
    box(shell,"metal",x-1.52,z-.22,3.04,.12,.24,6.87)
    box(shell,"silver",x+.97,z-.30,.29,.11,3.07,.07)
    box(shell,"metal",x-1.73,z-.46,3.46,.62,7.38,.13)
    box(shell,"frame",x+2.22,z-.26,.42,.37,7.63,.62)
    box(shell,"lamp",x+2.28,z-.28,.30,.23,7.67,.15)

def leader(shell,x,z,h):
    box(shell,"cornice",x-.33,z-.45,.66,.53,h-1,.94)
    box(shell,"seam",x-.15,z-.32,.30,.31,.8,h-1.8)
    for y in (3,9,14): box(shell,"frame",x-.18,z-.36,.36,.37,y,.09)

def roof_equipment(shell,x,z,y):
    box(shell,"seam",x-.22,z-.22,5.54,3.92,y,.35)
    box(shell,"roof",x,z,5.1,3.48,y+.35,1.87)
    box(shell,"cornice",x-.10,z-.10,5.30,3.68,y+2.22,.16)
    for j in range(4):
        box(shell,"frame",x+.23,z-.035,4.60,.06,y+.60+j*.32,.08)
    for dx in (1.33,3.77):
        oval(shell,"frame",x+dx,z+1.74,.96,.96,y+2.38,.09)
        for i in range(-3,4):
            offset=i*.22
            span=2*math.sqrt(.82**2-offset**2)
            box(shell,"seam",x+dx-span/2,z+1.74+offset,span,.055,y+2.47,.03)

service_entry("Building_2",b2_left+16,rear)
leader("Building_2",b2_right-2,rear,21.8)
roof_equipment("Building_2",b2_left+18,rear+17,22)
build_main_shell()

# A continuous walk and paving joints connect the two frontages under the cover.
box("Patio_cover","curb",b2_right,rear,gap,63.6,0,.26)
for i in range(10):
    box("Patio_cover","seam",b2_right+.14,rear+3+6*i,gap-.28,.055,.26,.012)
for i in range(26):
    box("Patio_cover","frame",b2_right+.6,rear+5.3+2.1*i,gap-1.2,.12,10.36,.40)

def cafe_table(x,z,umbrella=False):
    n="Patio_furniture"
    oval(n,"frame",x,z,.63,.63,.31,.13)
    box(n,"frame",x-.11,z-.11,.22,.22,.43,2.33)
    oval(n,"wood",x,z,1.27,1.27,2.75,.14)
    for direction in (-1,1):
        cx=x+direction*2.05
        for off in (-.52,.52):
            box(n,"frame",cx+off-.055,z-.64,.11,1.28,.32,.12)
            for side in (-.58,.58):
                box(n,"frame",cx+off-.05,z+side-.05,.10,.10,.4,1.1)
        for j in range(4):
            box(n,"wood",cx-.7,z-.67+j*.36,1.4,.29,1.45,.12)
        box(n,"wood",cx+direction*.66-.06,z-.71,.12,1.42,1.53,1.27)
    if umbrella:
        box(n,"wood",x-.065,z-.065,.13,.13,2.89,4.43)
        for j in range(8):
            def rim(k):
                a=k*math.tau/8
                return (x+3.5*math.cos(a),6.55,z+3.5*math.sin(a))
            parts[n,"linen"].extend([(x,7.7,z),rim(j),rim(j+1)])
    soft_shadow(n,x,z,3.5,2.4,.30)

for z in (rear+14,rear+30,rear+46):
    cafe_table(b2_right+gap*.49,z)
# Extend the walk to the patio's forecourt, leaving a continuous clear approach.
box("Patio_cover","curb",b2_right-5,10,16,8,0,.27)
cafe_table(b2_right+.7,14.7,True)
for x in (b2_right-3.8,b1_left+.7):
    oval("Patio_furniture","pot",x,16.2,.94,.94,.28,1.43)
    oval("Patio_furniture","soil",x,16.2,.82,.82,1.71,.065)
    for i in range(7):
        sprig("Patio_furniture",x,1.75,16.2,i*.9,1.22,1.45,.72)
for x in (-35,4,41,78):
    box("Building_1","seam",x,10.3,.065,7,.35,.018)
for x,z in [(-45,80),(104,80)]:
    oval("Court_lighting","curb",x,z,.62,.62,.60,1.12)
    box("Court_lighting","frame",x-.17,z-.17,.34,.34,1.7,15.3)
    box("Court_lighting","frame",x-.16,z-.14,2.05,.28,16.75,.29)
    box("Court_lighting","metal",x+1.3,z-.52,1.36,1.04,16.57,.26)
    box("Court_lighting","lamp",x+1.48,z-.37,1.02,.74,16.55,.04)

# Cafe apron follows the diagonal wall. Furniture sits clear of the doors.
wall_strip(outer,"curb",b2_left_front,b2_tip,12.25,6.4,0,.25)
cafe_table(b2_left+1,sz+14.6,True)
cafe_table(b2_left+9.8,sz+24.3)
for x,z in [(b2_left-5.9,sz+6.5),(b2_left+14.2,sz+27.5)]:
    oval("Patio_furniture","pot",x,z,.97,.97,.25,1.55)
    oval("Patio_furniture","soil",x,z,.84,.84,1.80,.05)
    for j in range(8):
        sprig("Patio_furniture",x,1.85,z,j*2.4,1.5,1.7,.89)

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
    oval("Islands","soil",x,z,3.9,7.5,.4,.18)
    rng=random.Random(int(x+200))
    oak("Trees",x,z,.61,rng.uniform(13,17),int(x+200),True)
    for j in (-1,1):
        for k in range(5):
            tuft("Shrubs",x+rng.uniform(-1.9,1.9),z+j*(3.3+k*.61),.60,rng.uniform(1,1.8),rng)

# Lawn margin behind the shells and the small landscaped setbacks along SH 205.
for i,(x,z,h) in enumerate([(-165,-62,15),(-110,-68,14),(-43,-67,18),(24,-68,15),
                             (92,-66,16),(158,-60,15),(83,138,16),(46,133,15),
                             (-9,127,14),(-156,-27,12)]):
    oak("Perimeter",x,z,-.11,h,81+i,True)

# Keep the marked circulation aisles open. A handful of parked vehicles gives
# scale without filling the court or obscuring the retail entrances.
def wheel(x,z,side):
    # Two tire shoulders and a tread are visible from the front and rear.
    hub_y=1.04
    def ring(offset,radius):
        return [(x+side*offset,hub_y+radius*math.sin(j*math.tau/16),
                 z+radius*math.cos(j*math.tau/16)) for j in range(16)]
    inner,outer,rim = ring(2.38,1.03),ring(3.02,1.03),ring(3.05,.54)
    hub=(x+side*3.07,hub_y,z)
    for j in range(16):
        k=(j+1)%16
        parts["Vehicles","rubber"].extend([inner[j],outer[j],inner[k],inner[k],outer[j],outer[k],
                                            outer[j],rim[j],outer[k],outer[k],rim[j],rim[k]])
        parts["Vehicles","silver"].extend([rim[j],hub,rim[k]])

for i,(x,z) in enumerate([(-35,25),(22,25),(72,25),(-27,64),(45,64),(65,81),(-14,83)]):
    name="Vehicles";paint=("car_white","car_slate","car_gray")[i%3]
    def outline(w,l,cut):
        return [(x-w+cut,z-l),(x+w-cut,z-l),(x+w,z-l+cut),(x+w,z+l-cut),
                (x+w-cut,z+l),(x-w+cut,z+l),(x-w,z+l-cut),(x-w,z-l+cut)]
    soft_shadow(name,x,z,4.8,9.9,.09)
    solid(name,"rubber",outline(2.58,6.45,.65),.72,.96)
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
            wheel(x,z+axle,side)
        # B-pillar follows the rake of the glass; slim mirrors pick up body paint.
        corners=[(x+side*2.72,2.60,z-.16),(x+side*2.72,2.60,z+.15),
                 (x+side*2.30,4.38,z+.15),(x+side*2.30,4.38,z-.16)]
        parts[name,"frame"].extend(corners[k] for k in (0,1,2,0,2,3))
        box(name,paint,x+side*3.04-.31,z+2.68,.62,.65,2.87,.33)
    for side in [-2,2]:
        box(name,"silver",x+side-.48,z+6.91,.96,.19,1.84,.3)
# Painted access aisle and wheel stops at the storefront-side row.
for i in range(14):
    box("Parking","curb",-36+(i+.5)*9-2.4,18.8,4.8,.65,0,.35)
for i in range(6):
    x,z=-47.7,19+i*2.35
    solid("Parking","blue",[(x,z),(x+.28,z),(x+7.7,z+2.6),(x+7.42,z+2.6)],.045,.06)


# Mulched beds sit in the planted verge, outside the shared court and walk.
# Repeat small masses of ornamental grasses and flowering perennials.
def planted_bed(x,z,rx,rz,seed):
    rng=random.Random(seed)
    oval("Verge_beds","gravel",x,z,rx,rz,-.13,.25)
    oval("Verge_beds","soil",x,z,rx-.34,rz-.34,.12,.11)
    for i in range(14):
        t=i*2.4
        dist=.84*math.sqrt((i+.5)/14)
        px=x+dist*(rx-1)*math.cos(t);pz=z+dist*(rz-1)*math.sin(t)
        if i%3:
            tuft("Verge_plants",px,pz,.24,rng.uniform(1.2,2.3),rng)
            for j in range(3):
                a=t+j*2.1
                parts["Verge_plants","gold_grass"].extend([(px-.05,.24,pz),(px+.06,.24,pz),
                    (px+math.cos(a)*.7,rng.uniform(1.65,2.25),pz+math.sin(a)*.7)])
        else:
            for j in range(5):
                sprig("Verge_plants",px,.24,pz,t+j*1.25,1.35,1.1,.95)
            for j in range(7):
                qx=px+rng.uniform(-.49,.49);qz=pz+rng.uniform(-.49,.49)
                parts["Verge_plants","blooms"].extend([(qx-.07,1.05,qz),(qx+.08,1.12,qz),
                                                        (qx+.06,1.68+rng.random()*.42,qz+.1)])
for i,(x,z,rx,rz) in enumerate([(-146,-13,3.6,11),(-151,-42,5,10),(84,137,12,3.5),
                                 (48,132,12,3.1),(-103,-67,12,2.65)]):
    planted_bed(x,z,rx,rz,814+i)

site_nodes = set(name for name,material in parts)
def ribbon(name,material,a,b,width,y,depth):
    dx,dz=b[0]-a[0],b[1]-a[1]
    length=math.hypot(dx,dz)
    nx,nz=-dz/length*width/2,dx/length*width/2
    solid(name,material,[(a[0]+nx,a[1]+nz),(b[0]+nx,b[1]+nz),(b[0]-nx,b[1]-nz),(a[0]-nx,a[1]-nz)],y,y+depth)

# The aerial is USDA NAIP via the USGS National Map, north-up, 4,200 ft square
# around the SH 205 / FM 550 intersection (-96.386086, 32.849045). The plan's
# rear baseline runs S 60°57' E. All geometry below is off-parcel context.
aerial_file=Path(__file__).parent/"flagship-materials/junction-naip.jpg"
junction=(-167,177)
bearing=math.radians(119.05)
def from_map(px,py):
    east=(px-450)*4200/900
    north=(450-py)*4200/900
    return (junction[0]+east*math.sin(bearing)+north*math.cos(bearing),
            junction[1]-east*math.cos(bearing)+north*math.sin(bearing))

colors.update(aerial="ffffff", destination_sign="ffffff", prairie="9a9b79", siding="c2b8a8",
              shingle="72716a", clay="877867", yellow="ceac4f", signal="393e3c", green="538363")
box("Outer_plain","prairie",-6400,-6400,12800,12800,-2,.6)
# UVs are supplied in the importer's mirrored X convention.
quad=[(*from_map(i,j),u,v) for i,j,u,v in
      [(0,0,1,0),(900,0,0,0),(900,900,0,1),(0,900,1,1)]]
for k in (0,1,2,0,2,3):
    x,z,u,v=quad[k]
    parts["Crossroads_aerial","aerial"].append((x,-.72,z))
    facade_uv["Crossroads_aerial","aerial"].append((u,v))

def roadside(a,b,distance,side):
    dx,dz=b[0]-a[0],b[1]-a[1]
    length=math.hypot(dx,dz)
    return (a[0]+(distance*dx-side*dz)/length,
            a[1]+(distance*dz+side*dx)/length)

def road(name,pixels,width):
    points=[from_map(*p) for p in pixels]
    for a,b in zip(points,points[1:]):
        span=math.dist(a,b)
        ribbon(name,"gravel",a,b,width+3,-.68,.075)
        ribbon(name,"asphalt",a,b,width,-.58,.09)
        # Stop pavement markings short of the signalized crossing.
        start=29 if a==junction else 0
        end=span-(29 if b==junction else 0)
        for sign in (-1,1):
            for offset,finish in ((.45,"yellow"),(width/2-.95,"stripe")):
                ribbon(name,finish,roadside(a,b,start,sign*offset),
                       roadside(a,b,end,sign*offset),.29,-.46,.025)
    return points

highway=road("SH_205",[(0,247),(193,332),(325,391),(450,450),(522,484),
                       (625,541),(702,596),(776,656),(900,781)],36)
farm=road("FM_550",[(0,893),(111,785),(163,689),(205,638),(335,554),
                    (388,507),(450,450),(548,345),(663,221),(799,77),(900,0)],27)
# Join the approved access throat to the actual highway centerline.
entry=plan_xy(866,145)
a,b=highway[3:5]
dx,dz=b[0]-a[0],b[1]-a[1]
fraction=((entry[0]-a[0])*dx+(entry[1]-a[1])*dz)/(dx*dx+dz*dz)
ribbon("SH_205","asphalt",entry,(a[0]+fraction*dx,a[1]+fraction*dz),26,-.43,.46)
def driveway(name,entry,road_points,width):
    # Terminate at the nearest point on the road, including curved segments.
    options=[]
    for a,b in zip(road_points,road_points[1:]):
        dx,dz=b[0]-a[0],b[1]-a[1]
        t=max(0,min(1,((entry[0]-a[0])*dx+(entry[1]-a[1])*dz)/(dx*dx+dz*dz)))
        p=(a[0]+t*dx,a[1]+t*dz)
        options.append((math.dist(p,entry),p))
    endpoint=min(options)[1]
    ribbon(name,"asphalt",entry,endpoint,width,-.59,.09)

subdivision=[from_map(*p) for p in [(335,554),(361,601),(379,626),(408,645),(469,673),
                                    (533,712),(600,747),(674,801),(737,868),(757,900)]]
for a,b in zip(subdivision,subdivision[1:]):
    ribbon("Cattle_Barron_Drive","curb",a,b,26,-.67,.07)
    ribbon("Cattle_Barron_Drive","asphalt",a,b,24,-.59,.09)
for a,b in [((128,-59),(128,-112)),((151,101),(220,101))]:
    ribbon("Shared_access","asphalt",a,b,22,-.42,.42)
for direction in (-1,1):
    x,z=roadside(junction,highway[4],direction*25,direction*25)
    oval("Signals","frame",x,z,.5,.5,-.5,19)
    box("Signals","frame",x-9,z-.2,9.2,.4,18,.4)
    box("Signals","signal",x-9,z-.45,1.35,.9,15.25,2.9)
    box("Signals","green",x-8.8,z+.40,.86,.12,15.45,.62)

# Massing at the three nearby business pins. Elevations and storefront fit-outs
# are illustrative; public listings identify the destinations.
def retail_context(name,px,py,w,d,h,units,tenant=None):
    cx,cz=from_map(px,py)
    x,z=cx-w/2,cz-d/2
    box(name,"asphalt",x-14,z-10,w+28,d+62,-.67,.19)
    box(name,"curb",x-5,z-2,w+10,d+10,-.48,.45)
    box(name,"wall",x,z,w,d,-.03,h)
    box(name,"roof",x-.36,z-.36,w+.72,d+.72,h-.03,.42)
    box(name,"cornice",x-.4,z+d-.1,w+.8,.65,h+.34,.38)
    for i in range(units):
        start=x+w*i/units
        bay=w/units
        frontage=tenant if tenant and i>=units-2 else name
        box(frontage,"glass",start+1.6,z+d-.05,bay-3.2,.24,.38,8.1)
        box(frontage,"frame",start+bay*.48,z+d,.3,.27,.38,8.1)
        box(frontage,"metal",start+.8,z+d-.25,bay-1.6,3.3,9.3,.42)
        box(name,"stone",start+.1,z+d-.16,.85,.9,-.02,h+.2)
    for i in range(int(w//10)):
        box(name,"stripe",x+i*9.25,z+d+11,.28,16,-.46,.028)
    for side in (-1,1):
        px=cx+side*(w/2+7)
        oval(name,"curb",px,z+d+23,3.6,7,-.46,.43)
        oval(name,"soil",px,z+d+23,3.2,6.5,-.03,.13)
        oak(name,px,z+d+23,.10,15,int(px),True)
    return cx,cz
# Stores are positioned at verified Maps pins relative to the junction.
def pin_pixel(lat,lon):
    return (450+(lon+96.386086)*364900*math.cos(math.radians(32.849045))*900/4200,
            450-(lat-32.849045)*364000*900/4200)

fuel=retail_context("Seven_Eleven",*pin_pixel(32.84914,-96.38557),63,37,15,4)
fx,fz=fuel
# Forecourt on the highway side, set back from the roadway.
box("Seven_Eleven","asphalt",fx-54,fz-54,108,46,-.65,.19)
box("Seven_Eleven","stone",fx-39,fz-51,78,21,13.2,1.3)
box("Seven_Eleven","cornice",fx-39.2,fz-51.2,78.4,21.4,14.5,.48)
for k in (-27,0,27):
    box("Seven_Eleven","curb",fx+k-2.2,fz-47,4.4,12,-.46,.6)
    box("Seven_Eleven","stone",fx+k-.58,fz-42,1.16,1.16,.14,13.06)
    box("Seven_Eleven","metal",fx+k-1.4,fz-39,2.8,1.75,.14,4.9)
village=from_map(*pin_pixel(32.847501,-96.3870175))
coffee=from_map(*pin_pixel(32.8478867,-96.3869251))
# The permit places the coffee shop in Suite 101 of the Village retail shell.
# Orient the shared frontage between the center and tenant pins, facing FM 550.
center=retail_context("Village_of_Chisholm",*pin_pixel((32.847501+32.8478867)/2,
                      (-96.3870175-96.3869251)/2),178,57,17,8,"Republic_Coffee")
vx=(coffee[0]-village[0])/math.dist(coffee,village)
vz=(coffee[1]-village[1])/math.dist(coffee,village)
def village_point(x,z):
    return (center[0]+vx*(x-center[0])-vz*(z-center[1]),
            center[1]+vz*(x-center[0])+vx*(z-center[1]))
driveway("Fuel_access",(fx+44,fz-44),highway,23)
driveway("Village_access",village_point(center[0]-72,center[1]+63),farm,22)
for k in (-26,-4,18):
    box("Seven_Eleven","frame",fx+k,fz-18.7,.38,.4,.22,10)
box("Seven_Eleven","glass",fx-29,fz-18.65,58,.22,.6,8)
box("Seven_Eleven","metal",fx-32,fz-21.4,64,3,9.1,.45)

# One small atlas for wayfinding on the illustrative exteriors. Plain place
# names, independent of the businesses' actual logos or architectural signage.
signs=[("Seven_Eleven","7-Eleven",fx,fz-51.25,-1,27,13.0,2.8),
       ("Republic_Coffee","1776 Republic Coffee",center[0]+67,center[1]+28.8,1,37,10.2,4.6),
       ("Village_of_Chisholm","Village of Chisholm",center[0]-26,center[1]+28.8,1,43,11.5,5)]
sign_atlas=Image.new("RGB",(512,192),"#423e36")
lettering=ImageDraw.Draw(sign_atlas)
for row,(name,title,cx,z,side,w,y,h) in enumerate(signs):
    font=ImageFont.load_default(size=34)
    lettering.text((256,row*64+32),title,font=font,fill="#f7edda",anchor="mm")
    # For a camera on the positive-Z side the model's reflected X axis points left.
    corners=[(cx+side*w/2,y,z),(cx-side*w/2,y,z),(cx-side*w/2,y+h,z),(cx+side*w/2,y+h,z)]
    v0,v1=(row*64+1)/192,((row+1)*64-1)/192
    coords=[(1,v1),(0,v1),(0,v0),(1,v0)]
    for k in (0,1,2,0,2,3):
        parts[name,"destination_sign"].append(corners[k])
        facade_uv[name,"destination_sign"].append(coords[k])
for (name,finish),vertices in parts.items():
    if name not in ("Village_of_Chisholm","Republic_Coffee"): continue
    for i,(x,y,z) in enumerate(vertices):
        x,z=village_point(x,z)
        vertices[i]=(x,y,z)

# The short post-and-rail runs and roadside planting mark adjoining fields.
for roadline,segment,side in ((farm,3,-1),(highway,2,1),(highway,5,1)):
    a,b=roadline[segment:segment+2]
    for t in range(24,int(math.dist(a,b))-30,12):
        px,pz=roadside(a,b,t,side*41)
        box("Fence","wood",px-.22,pz-.22,.44,.44,-.7,4.4)
        for y in (.95,2.45):
            ribbon("Fence","wood",(px,pz),roadside(a,b,t+12,side*41),.16,y,.28)
for k in range(23):
    rng=random.Random(610+k)
    a,b=farm[4:6]
    px,pz=roadside(a,b,48+9*k,19+rng.uniform(.6,7))
    tuft("Road_verge",px,pz,-.48,rng.uniform(1.3,2.6),rng)

# Roof and yard locations read from the north-up aerial. These are street-scale
# silhouettes, not surveyed representations of individual homes.
def house(px,py,i):
    rng=random.Random(i+152)
    x,z=from_map(px,py)
    w,d=rng.uniform(43,60),rng.uniform(30,44)
    h=rng.uniform(10,14)
    n="Residential_roofs"
    box(n,"siding",x-w/2,z-d/2,w,d,-.65,h)
    def at(a,b,y): return (x+a,y,z+b)
    a,b=w/2+1.8,d/2+1.8
    e=[at(-a,-b,h),at(a,-b,h),at(a,b,h),at(-a,b,h)]
    r=[at(-a+b*.73,0,h+7.6),at(a-b*.73,0,h+7.6)]
    finish="shingle" if i%4 else "clay"
    for face in ((e[0],e[1],r[1],r[0]),(e[2],e[3],r[0],r[1]),
                 (e[0],r[0],e[3]),(e[1],e[2],r[1])):
        parts[n,finish].extend(face[j] for j in ((0,1,2,0,2,3) if len(face)==4 else (0,1,2)))
    for dw in (-.30,.29):
        box(n,"reflection",x+dw*w-3.4,z+d/2,6.8,.2,3.3,4.8)
for i,p in enumerate([(384,205),(414,246),(449,196),(518,260),(445,278),(474,304),(497,343),
                      (592,228),(718,230),(721,268),(615,365),(581,400),(643,399),(638,432),
                      (694,513),(749,536),(829,633),(864,667),(417,671),(459,697),(501,716),
                      (543,743),(586,783),(627,813),(664,839),(413,767),(416,831),(468,828),
                      (132,452),(164,400),(157,360),(137,489),(175,562),(89,565),(76,508),
                      (80,414),(721,79),(691,89),(68,201),(774,36)]):
    house(*p,i)

# Sparse shelterbelts, yards and riparian stands follow canopy pixels on the
# orthophoto. They give parallax against the flat prairie without a skyline wall.
aerial=Image.open(aerial_file).convert("RGB").resize((900,900),Image.Resampling.LANCZOS)
rng=random.Random(205550)
for i in range(2200):
    px,py=rng.uniform(4,896),rng.uniform(4,896)
    red,green,blue=aerial.getpixel((int(px),int(py)))
    if green<=red or green-blue<14 or red>115: continue
    x,z=from_map(px,py)
    if abs(x)<194 and -85<z<173: continue
    if any(abs(x-cx)<105 and abs(z-cz)<75 for cx,cz in (fuel,village,coffee)): continue
    height=rng.uniform(18,35)
    # A distant crown needs only a trunk and a few crossed foliage clusters.
    box("County_trees","bark",x-.42,z-.42,.84,.84,-.70,height*.56)
    for j in range(5):
        angle=j*math.tau/5+i
        sprig("County_trees",x,height*.40,z,angle,height*.82,height*.57,height*.45)

blob=bytearray(); views=[]; accessors=[]; meshes=[]; nodes=[]
materials=[{"name":k,"pbrMetallicRoughness":{"baseColorFactor":[(int(v[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1],"metallicFactor":0,"roughnessFactor":.8},"doubleSided":True} for k,v in colors.items()]
# Each finish has its own reflectance and roughness; very small normal maps
# give mortar, aggregate and bark relief without adding mesh subdivisions.
images=[];textures=[]
def embedded(data, mime):
    views.append(dict(buffer=0,byteOffset=len(blob),byteLength=len(data)))
    blob.extend(data);blob.extend(b"\0"*(-len(blob)%4))
    images.append(dict(bufferView=len(views)-1,mimeType=mime))
    textures.append(dict(source=len(images)-1))
    return {"index":len(textures)-1}
def texture(image,kind):
    buf=io.BytesIO()
    image.save(buf,format=kind,quality=86)
    return embedded(buf.getvalue(),"image/"+kind.lower())
def get_material(name):
    return materials[list(colors).index(name)]
for finish,(roughness,metallic) in FINISH.items():
    get_material(finish)["pbrMetallicRoughness"].update(roughnessFactor=roughness,metallicFactor=metallic)
for finish,(albedo,normal) in material_tiles():
    mat=get_material(finish)
    mat["pbrMetallicRoughness"].update(baseColorFactor=[1,1,1,1],baseColorTexture=texture(albedo,"JPEG"))
    if finish in ("wall","stone","asphalt","bark"):
        mat["normalTexture"]=dict(**texture(normal,"JPEG"),scale=.64)
sample_dir=Path(__file__).parent/"flagship-materials"
glass_texture=embedded((sample_dir/"glass.jpg").read_bytes(),"image/jpeg")
get_material("glass")["pbrMetallicRoughness"].update(baseColorFactor=[1,1,1,1],baseColorTexture=glass_texture)
for finish in ("oak","ground_shadow"):
    mat=get_material(finish)
    mat["alphaMode"]="BLEND" if finish=="ground_shadow" else "MASK"
    if mat["alphaMode"]=="MASK": mat["alphaCutoff"]=.42
    mat["pbrMetallicRoughness"]["baseColorTexture"]=embedded((sample_dir/(finish+".png")).read_bytes(),"image/png")
    # Clamp the edges of the foliage and shadow cutouts at distant mip levels.
    textures[-1]["sampler"]=0

def attribute_buffer(data, target_type, component_type, shape, count, **bounds):
    start=len(blob)
    blob.extend(data)
    views.append(dict(buffer=0,byteOffset=start,byteLength=len(data),target=target_type))
    blob.extend(b"\0"*(-len(blob)%4))
    accessors.append(dict(bufferView=len(views)-1,componentType=component_type,type=shape,count=count,**bounds))
    return len(accessors)-1

for name in dict.fromkeys(n for n,m in parts):
    primitives=[]
    for (part,material),points in parts.items():
        if part!=name:continue
        # Plan +x runs right on paper, +z toward the top. With Y up that
        # basis needs a reflection when exporting to right-handed glTF.
        order=[j for i in range(0,len(points),3) for j in (i,i+2,i+1)]
        points=[points[j] for j in order]
        coords=[(-x*.023,y*.023,z*.023) for x,y,z in points]
        vertices={}
        elements=[]
        for i in range(0,len(points),3):
            a,b,c=points[i:i+3]
            ab=[b[j]-a[j] for j in range(3)];ac=[c[j]-a[j] for j in range(3)]
            normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]]
            axis=max(range(3),key=lambda j:abs(normal[j]))
            for j,(x,y,z) in enumerate((a,b,c)):
                if axis==1:
                    u,v=x,z
                else:
                    nx,nz=normal[0],normal[2]
                    length=math.hypot(nx,nz)
                    u,v=(nz*x-nx*z)/length,y
                uv = facade_uv[name,material][order[i+j]] if (name,material) in facade_uv else (u/TILE_FEET.get(material,6),-v/TILE_FEET.get(material,6))
                if (name,material) in facade_uv: uv=(1-uv[0],uv[1])
                # Only reuse vertices whose position AND projected UV agree.
                # Corners on either side of a UV seam keep separate identities.
                vertex=struct.pack("<5f",*coords[i+j],*uv)
                elements.append(vertices.setdefault(vertex,len(vertices)))
        positions=b"".join(v[:12] for v in vertices)
        texcoords=b"".join(v[12:] for v in vertices)
        attributes={
            "POSITION":attribute_buffer(positions,34962,5126,"VEC3",len(vertices),
                         min=list(map(min,zip(*coords))),max=list(map(max,zip(*coords)))),
            "TEXCOORD_0":attribute_buffer(texcoords,34962,5126,"VEC2",len(vertices)),
        }
        fmt,component=("H",5123) if len(vertices)<65536 else ("I",5125)
        index_data=struct.pack(f"<{len(elements)}{fmt}",*elements)
        indices=attribute_buffer(index_data,34963,component,"SCALAR",len(elements))
        primitives.append(dict(attributes=attributes,indices=indices,material=list(colors).index(material)))
    nodes.append(dict(name=name,mesh=len(meshes)));meshes.append(dict(name=name,primitives=primitives))
doc=dict(asset=dict(version="2.0",generator="Polani illustrative shell model"),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,images=images,textures=textures,samplers=[dict(wrapS=10497,wrapT=33071)],materials=materials,buffers=[dict(byteLength=len(blob))],bufferViews=views,accessors=accessors)
def write_scene(output,scene_nodes):
    # Ship only the meshes reachable in this view. The detail-page orbit has
    # no use for the highway, horizon vegetation or neighboring properties.
    active_nodes=sorted(set(scene_nodes).union(*(nodes[i].get("children",[]) for i in scene_nodes)))
    remap={old:new for new,old in enumerate(active_nodes)}
    active_meshes=[meshes[nodes[i]["mesh"]] for i in active_nodes]
    active_accessors=sorted({a for mesh in active_meshes for prim in mesh["primitives"]
                               for a in (*prim["attributes"].values(),prim["indices"])})
    remap_accessor={old:new for new,old in enumerate(active_accessors)}
    active_views=sorted({accessors[i]["bufferView"] for i in active_accessors} |
                        {image["bufferView"] for image in images})
    remap_view={old:new for new,old in enumerate(active_views)}
    payload=bytearray()
    trimmed_views=[]
    for i in active_views:
        view=views[i]
        trimmed_views.append(dict(view,byteOffset=len(payload)))
        start=view["byteOffset"]
        payload.extend(blob[start:start+view["byteLength"]])
        payload.extend(b"\0"*(-len(payload)%4))
    graph=[]
    for i in active_nodes:
        n=dict(nodes[i],mesh=remap[i])
        if "children" in n:
            n["children"]=[remap[j] for j in n["children"]]
        graph.append(n)
    trimmed_meshes=[]
    for mesh in active_meshes:
        primitives=[dict(prim,indices=remap_accessor[prim["indices"]],
                         attributes={k:remap_accessor[v] for k,v in prim["attributes"].items()})
                    for prim in mesh["primitives"]]
        trimmed_meshes.append(dict(mesh,primitives=primitives))
    scene=dict(doc,scenes=[dict(nodes=[remap[i] for i in scene_nodes])],nodes=graph,meshes=trimmed_meshes,
               bufferViews=trimmed_views,buffers=[dict(byteLength=len(payload))],
               accessors=[dict(accessors[i],bufferView=remap_view[accessors[i]["bufferView"]]) for i in active_accessors],
               images=[dict(im,bufferView=remap_view[im["bufferView"]]) for im in images])
    if output==target:
        # Keep off-site imagery out of the project-detail download.
        atlas=io.BytesIO()
        sign_atlas.save(atlas,format="PNG")
        scene["textures"]=list(textures)
        scene["materials"]=list(materials)
        for finish,data,mime in [("aerial",aerial_file.read_bytes(),"image/jpeg"),
                                 ("destination_sign",atlas.getvalue(),"image/png")]:
            scene["bufferViews"].append(dict(buffer=0,byteOffset=len(payload),byteLength=len(data)))
            payload.extend(data)
            payload.extend(b"\0"*(-len(payload)%4))
            scene["images"].append(dict(bufferView=len(scene["bufferViews"])-1,mimeType=mime))
            scene["textures"].append(dict(source=len(scene["images"])-1))
            index=list(colors).index(finish)
            mat=materials[index]
            scene["materials"][index]=dict(mat,pbrMetallicRoughness=dict(mat["pbrMetallicRoughness"],
                    baseColorTexture=dict(index=len(scene["textures"])-1)))
        scene["buffers"]=[dict(byteLength=len(payload))]
    js=json.dumps(scene,separators=(",",":")).encode();js+=b" "*(-len(js)%4)
    output.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(js)+len(payload))+struct.pack("<I4s",len(js),b"JSON")+js+struct.pack("<I4s",len(payload),b"BIN\0")+payload)

indices={node["name"]:i for i,node in enumerate(nodes)}
for shell in ["Building_1","Building_2"]:
    nodes[indices[shell]]["children"]=[i for name,i in indices.items() if name.startswith(shell+"_Frontage_")]
roots=[i for name,i in indices.items() if "_Frontage_" not in name]
write_scene(target,roots)
write_scene(target.with_name("site.glb"),[i for i in roots if nodes[i]["name"] in site_nodes])
