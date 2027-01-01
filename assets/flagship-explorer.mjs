import { flagshipPath } from './flagship.mjs';

// The wider orbit keeps each reference waypoint's subject, tilt and transition.
function flagshipComponents(React, useGLTF, useFrame, useThree, detailPath) {
  const h = React.createElement;
  const handheld = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse), (max-width: 700px)').matches;
  class MobileSceneBoundary extends React.Component {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    componentDidCatch() { window.location.replace('/en/3d?view=plan'); }
    render() { return this.state.failed ? null : this.props.children; }
  }
  function ExplorerButton({ onClick, buttonRef, children, ...props }) {
    const start = React.useRef(null), lastTap = React.useRef(-Infinity);
    function touchEnd(event) {
      const down = start.current, up = event.changedTouches[0];
      start.current = null;
      if (!down || !up || event.touches.length || down.id !== up.identifier ||
          Math.hypot(up.clientX - down.x, up.clientY - down.y) > 8) return;
      // Chrome can omit the compatibility click on the first tap after a canvas swipe.
      if (event.cancelable) event.preventDefault();
      lastTap.current = performance.now();
      onClick();
    }
    return h('button', { ...props, ref: buttonRef, type: 'button', onTouchStart: event => {
      const point = event.touches[0];
      start.current = event.touches.length === 1 ? { id: point.identifier, x: point.clientX, y: point.clientY } : null;
    }, onTouchCancel: () => { start.current = null; }, onTouchEnd: touchEnd, onClick: event => {
      const pointer = event.nativeEvent.pointerType;
      if (event.detail && pointer !== 'mouse' && pointer !== 'pen' && performance.now() - lastTap.current < 750) return;
      onClick();
    } }, children);
  }
  function MobileAngles({ index, select, count }) {
    return h('nav', { className: 'flagship-camera-stepper', 'aria-label': 'Camera views' },
      h(ExplorerButton, { 'aria-label': 'Previous view angle', onClick: () => select((index + count - 1) % count) }, '‹'),
      h('span', { 'aria-live': 'polite', 'aria-atomic': true }, 'View ' + (index + 1) + ' / ' + count),
      h(ExplorerButton, { 'aria-label': 'Next view angle', onClick: () => select((index + 1) % count) }, '›'));
  }
  const shells = [{ id: 'Building_1', name: 'Building 1', area: '11,000 SF' },
    { id: 'Building_2', name: 'Building 2', area: '2,500 SF' }];
  // Google Maps public place pins. Distances are straight-line from SH 205 / FM 550.
  const places = [
    ['Seven_Eleven','7-Eleven','Convenience & fuel',32.84914,-96.38557,'ChIJk-HgCdFVSYYR0qCCJwn-Gx4'],
    ['Republic_Coffee','1776 Republic Coffee','Village of Chisholm · Suite 101',32.8478867,-96.3869251,'ChIJgTrZbJFVSYYRX-y9R4ovg2Y'],
    ['Village_of_Chisholm','Village of Chisholm','Neighborhood retail',32.847501,-96.3870175,'ChIJYS5RC85VSYYRG8DLXzHIgeU'],
    ['Fire_Department','McLendon-Chisholm Fire Department','Public safety',32.8371426,-96.399413,'ChIJtajq1OxRSYYRByihm3LkgIk'],
    ['City_Hall','McLendon-Chisholm City Hall','City services',32.8367652,-96.4000549,'ChIJ6aX4Ka5USYYRrQ7vlgjBVVM']
  ].map(([id,name,type,lat,lon,placeId]) => {
    const north=(lat-32.849045)*69.0, east=(lon+96.386086)*69.17*Math.cos(32.849045*Math.PI/180);
    const direction=['N','NE','E','SE','S','SW','W','NW'][(Math.round(Math.atan2(east,north)*4/Math.PI)+8)%8];
    return {id,name,type,direction,distance:Math.hypot(east,north),
      url:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(name+', McLendon-Chisholm TX')+'&query_place_id='+placeId};
  }).filter(place=>place.distance<=1.5).sort((a,b)=>a.distance-b.distance);
  function Nearby({selected,setSelected,covered}) {
    const container=React.useRef(null), toggle=React.useRef(null);
    React.useEffect(()=>{
      if(covered) setSelected(null);
    },[covered,setSelected]);
    React.useEffect(()=>{
      if(!selected) return;
      function outside(event) {
        if(!container.current?.contains(event.target)) setSelected(null);
      }
      function escape(event) {
        if(event.key==='Escape') {setSelected(null);toggle.current?.focus();}
      }
      document.addEventListener('pointerdown',outside);
      document.addEventListener('keydown',escape);
      return ()=>{ document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape); };
    },[selected,setSelected]);
    if(covered) return null;
    return h('aside',{className:'flagship-nearby',ref:container,'aria-label':'Around McLendon-Chisholm'},
      h(ExplorerButton,{className:'flagship-nearby-toggle menu',buttonRef:toggle,
        'aria-controls':'flagship-nearby-list','aria-expanded':!!selected,
        onClick:()=>setSelected(selected?null:'all')},
        h('span',{'aria-hidden':true,className:'flagship-map-dot'}),'Nearby places'),
      selected && h('section',{id:'flagship-nearby-list',className:'flagship-nearby-panel','data-lenis-prevent':true},
        h('h2',{className:'heading-3'},'Around the crossroads'),
        h('p',null,'Within 1.5 miles of SH 205 and FM 550, measured in a straight line.'),
        h('ul',null,places.map(place=>h('li',{key:place.id,'data-selected':selected===place.id},
          h('a',{href:place.url,target:'_blank',rel:'noopener noreferrer','aria-label':place.name+' on Google Maps'},
            h('span',null,h('strong',null,place.name),h('small',null,place.type)),
            h('span',{className:'flagship-distance'},place.distance.toFixed(2)+' mi '+place.direction+' ↗'))))),
        handheld && h('a',{className:'flagship-utilities',href:'/en/3d?view=map'},'Portfolio map →'),
        h('a',{className:'flagship-utilities',href:'https://mclendon-chisholm.com/new-resident-information',target:'_blank',rel:'noopener noreferrer'},'City utility contacts ↗'),
        h('small',{className:'flagship-aerial-credit'},'Places on Google Maps · Aerial imagery: USDA NAIP / USGS. Neighboring buildings are illustrative.')));
  }
  function useFilter() {
    const [ids, setIds] = React.useState(shells.map(shell => shell.id));
    return { filteredIds: new Set(ids), filtersProps: { ids, setIds } };
  }
  function Filters({ ids, setIds }) {
    return h('fieldset', null, h('legend', { className: 'kicker mb-5' }, 'Retail shells'),
      shells.map(shell => h('label', { key: shell.id, className: 'paragraph flex items-center gap-3 py-4' },
        h('input', { type: 'checkbox', checked: ids.includes(shell.id), onChange: () => setIds(current =>
          current.includes(shell.id) ? current.filter(id => id !== shell.id) : [...current,shell.id]) }),
        shell.name + ' · ' + shell.area)));
  }
  function Panel({ space, onClose }) {
    return h('section', { className: 'flex flex-col gap-8 p-10' },
      h('button', { className: 'link self-end', onClick: onClose }, 'Close ×'),
      h('p', { className: 'kicker' }, 'McLendon-Chisholm Retail Center'),
      h('h1', { className: 'heading-1 text-golden' }, space.name),
      h('p', { className: 'heading-3' }, space.area), h('p', {className:'paragraph'}, (space.frontage ? 'Storefront frontage '+space.frontage+' · ' : '')+'Total planned building area. Shells are divisible. Contact leasing for current availability.'),
      h('p',{className:'paragraph'},'Proposed uses include cafés, quick-service restaurants, medical or dental offices, salons, pet services, tutoring and fitness.'),
      h('img', {src:'/__polani/flagship/plan.webp',alt:'Site plan of both retail shells'}),
      h('a', {className:'link',href:detailPath}, 'View flagship project →'),
      h('a', {className:'link',href:'/en/contact?project=mclendon-chisholm'}, 'Submit an inquiry →'));
  }
  function Scene({ filteredIds, onSelect, onNearby, retail, dayProgress, onReady }) {
    const { scene } = useGLTF('/__polani/flagship/center.glb');
    React.useEffect(() => { if (handheld) onReady(true); }, [onReady]);
    const renderer = useThree(state => state.gl);
    const atmosphere = React.useMemo(() => ({
      clock: {value: 0}, breeze: {value: 1}, dusk: {value: 0}
    }), []);
    const fill = React.useRef(null);
    const haze = React.useRef(null);
    React.useLayoutEffect(() => {
      const media = window.matchMedia('(prefers-reduced-motion: reduce)');
      const syncMotion = () => { atmosphere.breeze.value = media.matches ? 0 : 1; };
      syncMotion();
      media.addEventListener('change', syncMotion);
      const materials = new Set();
      scene.traverse(mesh => { if (mesh.isMesh) materials.add(mesh.material); });
      const turf = Array.from(materials).find(m=>m.name==='grass')?.map;
      const restore = [];
      const anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
      for (const material of materials) {
        if (material.map && material.map.anisotropy !== anisotropy) {
          material.map.anisotropy = anisotropy;
          material.map.needsUpdate = true;
        }
        const kind = material.name;
        const leaf = kind === 'oak', grass = kind === 'grass_blade' || kind === 'gold_grass';
        if (!leaf && !grass && kind !== 'grass' && kind !== 'aerial' && kind !== 'lamp' && kind !== 'glass') continue;
        const previous = material.onBeforeCompile;
        const key = material.customProgramCacheKey;
        material.customProgramCacheKey = () => 'polani-atmosphere-' + kind;
        material.onBeforeCompile = function(shader,gl) {
          previous.call(this,shader,gl);
          if (leaf || grass) {
            shader.uniforms.polaniClock = atmosphere.clock;
            shader.uniforms.polaniWind = atmosphere.breeze;
            const weight = leaf ? '(1.0-uv.y)' : 'smoothstep(0.014,0.052,position.y)';
            shader.vertexShader = 'uniform float polaniClock, polaniWind;\n' +
              shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' +
                'float phase = dot(position.xz,vec2(1.17,0.73));' +
                'float gust = sin(phase+polaniClock*1.08)+0.33*sin(phase*2.3-polaniClock*1.57);' +
                'transformed.xz += vec2(0.011,0.0038)*gust*polaniWind*'+weight+';');
          } else if (kind === 'grass' || kind === 'aerial') {
            // Break up repetition across the pasture. Geometry is exported in
            // site coordinates, so both sides of a parcel seam use the same tint.
            shader.vertexShader = 'varying vec2 polaniTerrain;\n' +
              shader.vertexShader.replace('#include <begin_vertex>',
                '#include <begin_vertex>\npolaniTerrain = position.xz;');
            let surface = '';
            if (kind === 'aerial' && turf) {
              shader.uniforms.polaniTurf={value:turf};
              shader.fragmentShader='uniform sampler2D polaniTurf;\n'+shader.fragmentShader;
              // Resolve grass grain in the foreground. The aerial supplies the
              // large fields, roads and canopy patterns at neighborhood scale.
              surface='vec3 sward=texture2D(polaniTurf,polaniTerrain/0.299).rgb;' +
                'float nearSite=1.0-smoothstep(4.5,16.0,length(polaniTerrain));' +
                'diffuseColor.rgb=mix(diffuseColor.rgb,sward*(0.8+diffuseColor.g),0.78*nearSite);';
            }
            shader.fragmentShader = 'varying vec2 polaniTerrain;\n' +
              shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' +surface+
                'float field = sin(dot(polaniTerrain,vec2(0.78,1.19))' +
                '+0.75*sin(polaniTerrain.x*0.44))*cos(polaniTerrain.y*0.93);' +
                'diffuseColor.rgb *= vec3(1.0) + field*vec3(0.09,0.073,0.045);');
          } else {
            shader.uniforms.polaniDusk = atmosphere.dusk;
            const warmLight = kind === 'lamp' ? 'vec3(1.9,0.99,0.37)' :
              'vec3(0.24,0.115,0.043)*(0.28+diffuseColor.r)';
            shader.fragmentShader = 'uniform float polaniDusk;\n' +
              shader.fragmentShader.replace('#include <emissivemap_fragment>',
                '#include <emissivemap_fragment>\ntotalEmissiveRadiance += polaniDusk*'+warmLight+';');
          }
        };
        material.needsUpdate = true;
        restore.push(() => {
          material.onBeforeCompile = previous; material.customProgramCacheKey = key;
          material.needsUpdate = true;
        });
      }
      return () => {
        media.removeEventListener('change',syncMotion);
        restore.forEach(reset => reset());
      };
    }, [scene, renderer, atmosphere]);
    useFrame((_,delta) => {
      const dt = Math.min(delta,.08);
      if (atmosphere.breeze.value && !document.hidden) atmosphere.clock.value += dt;
      const twilight = Math.max(0, Math.min(1, Math.max((.25-dayProgress)/.17,(dayProgress-.68)/.19)));
      const target = twilight*twilight*(3-2*twilight);
      atmosphere.dusk.value += (target-atmosphere.dusk.value)*(1-Math.exp(-dt*6));
      if (fill.current) fill.current.intensity = 1.05-.85*atmosphere.dusk.value;
      if (haze.current) {
        const daylight=1-atmosphere.dusk.value;
        haze.current.color.setRGB(.09+.55*daylight,.10+.62*daylight,.105+.65*daylight);
      }
    });
    React.useEffect(() => {
      for (const shell of shells) {
        const object = scene.getObjectByName(shell.id);
        if (object) object.visible = !retail || filteredIds.has(shell.id);
      }
    }, [scene, filteredIds, retail]);
    const highlighted = React.useRef(null);
    const hint = React.useRef(null);
    const hintSize = React.useRef([0,0]);
    React.useEffect(() => {
      const element = document.createElement('div');
      element.className = 'flagship-vendor-hint';
      element.setAttribute('role','tooltip');
      element.hidden = true;
      element.style.left = element.style.top = '0';
      document.body.append(element);
      hint.current = element;
      return () => { element.remove(); document.body.style.cursor = ''; };
    }, []);
    const variants = React.useMemo(() => new Map(), [scene]);
    function highlight(name) {
      if (highlighted.current === name) return;
      if (highlighted.current) scene.getObjectByName(highlighted.current)?.traverse(mesh => {
        if (mesh.userData.restingFinish) {
          mesh.material = mesh.userData.restingFinish;
          delete mesh.userData.restingFinish;
        }
      });
      highlighted.current = name;
      if (!name) return;
      scene.getObjectByName(name)?.traverse(mesh => {
        if (!mesh.isMesh) return;
        const original = mesh.material;
        let active = variants.get(original);
        if (!active) {
          active = original.clone();
          active.onBeforeCompile = original.onBeforeCompile;
          active.customProgramCacheKey = original.customProgramCacheKey;
          active.emissive.setHex(0x332410);
          variants.set(original,active);
        }
        mesh.userData.restingFinish = original;
        mesh.material = active;
      });
    }
    React.useEffect(() => () => {
      highlight(null);
      variants.forEach(material => material.dispose());
      variants.clear();
    }, [variants]);
    function hit(object) {
      while (object) {
        const match = /^(Building_[12])(?:_Frontage_([0-9]+))?$/.exec(object.name);
        if (match) return { ...shells.find(shell => shell.id === match[1]), frontage: match[2], target: object.name };
        const place = places.find(place=>place.id===object.name);
        if(place) return {place,target:object.name};
        object = object.parent;
      }
    }
    function clear() {
      highlight(null);
      if (hint.current) hint.current.hidden = true;
      document.body.style.cursor = '';
    }
    function move(event) {
      const target = hit(event.object);
      if (!target || event.nativeEvent?.pointerType === 'touch') return clear();
      event.stopPropagation();
      const changed = highlighted.current !== target.target;
      highlight(target.target);
      document.body.style.cursor = 'pointer';
      const element = hint.current;
      if (!element) return;
      if (changed || element.hidden) {
        element.textContent = target.place ? target.place.name+' · '+target.place.type :
          target.name + (target.frontage ? ' · Storefront '+target.frontage : '') + ' · Divisible retail shell. Potential uses include food, services and fitness. Ask leasing for current availability.';
        element.hidden = false;
        hintSize.current = [element.offsetWidth,element.offsetHeight];
      }
      const [width,height] = hintSize.current;
      const x = Math.max(8,Math.min(event.clientX+14,innerWidth-width-8));
      const y = Math.max(8,Math.min(event.clientY+14,innerHeight-height-8));
      element.style.transform = 'translate3d('+x+'px,'+y+'px,0)';
    }
    return h(React.Fragment, null,h('fog',{attach:'fog',ref:haze,args:['#c7d1cb',15,104]}),
      h('hemisphereLight', { ref:fill, intensity: 1.05, color:'#fff6df', groundColor:'#817b70' }),
      h('primitive', {object:scene,onClick:event=>{if(event.delta>6)return;const target=hit(event.object);if(target){event.stopPropagation();clear();if(target.place)onNearby(target.place.id);else onSelect(target);}},
      onPointerMove:move,onPointerOut:clear}));
  }
  return { Scene, Panel, Filters, useFilter, Nearby, MobileAngles, MobileSceneBoundary, handheld };
}

export function integrateFlagshipExplorer(script) {
  if (!script.includes('function sR({waypoints:') || !script.includes('/glb/test2/lokali.glb')) return script;
  const start = script.indexOf('(0,F.jsx)(eW,{selectedId:n');
  const end = script.indexOf('(0,F.jsx)(sA,{})', start);
  if (start < 0 || end < 0) throw Error('Unexpected explorer scene structure');
  return (script.slice(0,start) + '(0,F.jsx)(flagship.Scene,{filteredIds:P,onSelect:y,onNearby:setNearbyPlace,retail:c==="retail",dayProgress:h,onReady:setSceneReady}),' + script.slice(end))
    .replace('function sI(){', 'const flagship=('+flagshipComponents.toString()+')(N,eh.f,j.f,V.f,'+JSON.stringify(flagshipPath)+');const districtOrbit=sD.map(({position,lookAt})=>({lookAt,position:position.map((p,i)=>lookAt[i]+(p-lookAt[i])*1.24)}));function sI(){const [nearbyPlace,setNearbyPlace]=N.useState(null),[sceneReady,setSceneReady]=N.useState(false);')
    // Dismiss the touch loader when the model mounts. A briefly idle download manager
    // can otherwise uncover a blank canvas before the first model request starts.
    .replace('function eK(){let{active:e,progress:t}=ec()', 'function eK({sceneReady}){let{active:e,progress:t}=ec()')
    .replace('e||setTimeout(()=>{a(!1)},1e3)},[e])', 'if(sceneReady!==undefined){a(!sceneReady);return}if(!e){const timer=setTimeout(()=>a(!1),1e3);return()=>clearTimeout(timer)}},[e,sceneReady])')
    .replace('(0,F.jsx)(eK,{})', '(0,F.jsx)(eK,{sceneReady:flagship.handheld?sceneReady:undefined})')
    .replace('(0,F.jsx)(eQ,{delay:1e3})', '(0,F.jsx)(eQ,{delay:flagship.handheld?0:1e3,ready:!flagship.handheld||sceneReady})')
    .replace('function eQ({delay:e=1e3})', 'function eQ({delay:e=1e3,ready=true})')
    .replace('if(!r){let t=setTimeout(()=>i(!0),e);return()=>clearTimeout(t)}},[r,e])', 'if(ready&&!r){let t=setTimeout(()=>i(!0),e);return()=>clearTimeout(t)}},[r,e,ready])')
    .replace('(0,F.jsx)(sR,{startIndex:3,index:a,onIndexChange:i})','(0,F.jsx)(sR,{waypoints:districtOrbit,startIndex:3,index:a,onIndexChange:i})')
    .replace('V,(0,F.jsx)(sB,{activeIndex:a,onSelect:i})','V,flagship.handheld?(!z&&(0,F.jsx)(flagship.MobileAngles,{index:a,select:i,count:districtOrbit.length})):(0,F.jsx)(sB,{activeIndex:a,onSelect:i}),(0,F.jsx)(flagship.Nearby,{selected:nearbyPlace,setSelected:setNearbyPlace,covered:z})')
    // Keep the same model, camera path, picking and daylight controls, at a phone-sized GPU budget.
    .replace('dpr:t,shadows:{type:L.i8},gl:{toneMappingExposure:1.1}', 'className:flagship.handheld?"polani-touch-scene":void 0,dpr:flagship.handheld?1:t,shadows:flagship.handheld?false:{type:L.i8},gl:{toneMappingExposure:1.1,antialias:!flagship.handheld}')
    .replaceAll('(0,F.jsx)(au,{depthBuffer:!0})','!flagship.handheld&&(0,F.jsx)(au,{depthBuffer:!0})')
    .replaceAll('(0,F.jsx)(n3,{preset:"dawn"', '!flagship.handheld&&(0,F.jsx)(n3,{preset:"dawn"')
    .replaceAll('(0,F.jsx)(sA,{})','!flagship.handheld&&(0,F.jsx)(sA,{y:16,domeHeight:12,opacity:.28})')
    .replaceAll('{filteredIds:P,filtersProps:B}=sl()', '{filteredIds:P,filtersProps:B}=flagship.useFilter()')
    .replaceAll('(0,F.jsx)(aO,{space:w,onClose:G})', '(0,F.jsx)(flagship.Panel,{space:w,onClose:G})')
    .replace('(0,F.jsx)(sn.U,{className:"h-full justify-between",is3d:!0,...i})','(0,F.jsx)(flagship.Filters,i)')
    .replace('src:"/navigation.svg",alt:"Navigation"', 'src:"/__polani/flagship/orientation.svg",alt:"McLendon-Chisholm retail buildings"')
    .replace('children:r("3DResidencies.navigation.navigation")', 'children:"McLendon-Chisholm"')
    .replace('{key:"residences",label:n("3DResidencies.menu.overlay.residences")},','')
    .replace('e?(0,F.jsx)(sI,{}):(0,F.jsx)(sC,{})', 'flagship.handheld?(0,F.jsx)(flagship.MobileSceneBoundary,{children:(0,F.jsx)(sI,{})}):(0,F.jsx)(sI,{})')
    .replace(/eh\.f\.preload\("\/glb\/test2\/[^"]+"\)[;,]/g,';')
    .replace('ex.f.preload(eE);', '');
}
