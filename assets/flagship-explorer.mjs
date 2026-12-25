import { flagshipPath } from './flagship.mjs';

// Connect the local scale model to the existing R3F viewer without replacing its
// waypoint controller, pointer tilt, transition easing or day/night slider.
function flagshipComponents(React, useGLTF, useFrame, useThree, detailPath) {
  const h = React.createElement;
  const shells = [{ id: 'Building_1', name: 'Building 1', area: '11,000 SF' },
    { id: 'Building_2', name: 'Building 2', area: '2,500 SF' }];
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
  function Scene({ filteredIds, onSelect, retail, dayProgress }) {
    const { scene } = useGLTF('/__polani/flagship/center.glb');
    const renderer = useThree(state => state.gl);
    const atmosphere = React.useMemo(() => ({
      clock: {value: 0}, breeze: {value: 1}, dusk: {value: 0}
    }), []);
    const fill = React.useRef(null);
    React.useLayoutEffect(() => {
      const media = window.matchMedia('(prefers-reduced-motion: reduce)');
      const syncMotion = () => { atmosphere.breeze.value = media.matches ? 0 : 1; };
      syncMotion();
      media.addEventListener('change', syncMotion);
      const materials = new Set();
      scene.traverse(mesh => { if (mesh.isMesh) materials.add(mesh.material); });
      const restore = [];
      const anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
      for (const material of materials) {
        if (material.map && material.map.anisotropy !== anisotropy) {
          material.map.anisotropy = anisotropy;
          material.map.needsUpdate = true;
        }
        const kind = material.name;
        const leaf = kind === 'oak', grass = kind === 'grass_blade' || kind === 'gold_grass';
        if (!leaf && !grass && kind !== 'grass' && kind !== 'lamp' && kind !== 'glass') continue;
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
          } else if (kind === 'grass') {
            // Break up repetition across the pasture. Geometry is exported in
            // site coordinates, so both sides of a parcel seam use the same tint.
            shader.vertexShader = 'varying vec2 polaniTerrain;\n' +
              shader.vertexShader.replace('#include <begin_vertex>',
                '#include <begin_vertex>\npolaniTerrain = position.xz;');
            shader.fragmentShader = 'varying vec2 polaniTerrain;\n' +
              shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' +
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
        element.textContent = target.name + (target.frontage ? ' · Storefront '+target.frontage : '') + ' · Divisible retail shell. Potential uses include food, services and fitness. Ask leasing for current availability.';
        element.hidden = false;
        hintSize.current = [element.offsetWidth,element.offsetHeight];
      }
      const [width,height] = hintSize.current;
      const x = Math.max(8,Math.min(event.clientX+14,innerWidth-width-8));
      const y = Math.max(8,Math.min(event.clientY+14,innerHeight-height-8));
      element.style.transform = 'translate3d('+x+'px,'+y+'px,0)';
    }
    return h('group', null, h('hemisphereLight', { ref:fill, intensity: 1.05, color:'#fff6df', groundColor:'#817b70' }),
      h('primitive', {object:scene,onClick:event=>{const shell=hit(event.object);if(shell){event.stopPropagation();clear();onSelect(shell);}},
      onPointerMove:move,onPointerOut:clear}));
  }
  return { Scene, Panel, Filters, useFilter };
}

export function integrateFlagshipExplorer(script) {
  if (!script.includes('function sR({waypoints:') || !script.includes('/glb/test2/lokali.glb')) return script;
  const start = script.indexOf('(0,F.jsx)(eW,{selectedId:n');
  const end = script.indexOf('(0,F.jsx)(sA,{})', start);
  if (start < 0 || end < 0) throw Error('Unexpected explorer scene structure');
  return (script.slice(0,start) + '(0,F.jsx)(flagship.Scene,{filteredIds:P,onSelect:y,retail:c==="retail",dayProgress:h}),' + script.slice(end))
    .replace('function sI(){', 'const flagship=('+flagshipComponents.toString()+')(N,eh.f,j.f,V.f,'+JSON.stringify(flagshipPath)+');function sI(){')
    .replaceAll('{filteredIds:P,filtersProps:B}=sl()', '{filteredIds:P,filtersProps:B}=flagship.useFilter()')
    .replaceAll('(0,F.jsx)(aO,{space:w,onClose:G})', '(0,F.jsx)(flagship.Panel,{space:w,onClose:G})')
    .replace('(0,F.jsx)(sn.U,{className:"h-full justify-between",is3d:!0,...i})','(0,F.jsx)(flagship.Filters,i)')
    .replace('src:"/navigation.svg",alt:"Navigation"', 'src:"/__polani/flagship/orientation.svg",alt:"McLendon-Chisholm retail buildings"')
    .replace('children:r("3DResidencies.navigation.navigation")', 'children:"McLendon-Chisholm"')
    .replace('{key:"residences",label:n("3DResidencies.menu.overlay.residences")},','')
    .replace('e?(0,F.jsx)(sI,{}):(0,F.jsx)(sC,{})', '(0,F.jsx)(sI,{})')
    .replace(/eh\.f\.preload\("\/glb\/test2\/[^"]+"\)[;,]/g,';');
}
