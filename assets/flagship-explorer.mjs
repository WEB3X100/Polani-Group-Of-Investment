import { flagshipPath } from './flagship.mjs';

// Connect the local scale model to the existing R3F viewer without replacing its
// waypoint controller, pointer tilt, transition easing or day/night slider.
function flagshipComponents(React, useGLTF, detailPath) {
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
  function Scene({ filteredIds, onSelect, retail }) {
    const { scene } = useGLTF('/__polani/flagship/center.glb');
    React.useEffect(() => {
      for (const shell of shells) {
        const object = scene.getObjectByName(shell.id);
        if (object) object.visible = !retail || filteredIds.has(shell.id);
      }
    }, [scene, filteredIds, retail]);
    const highlighted = React.useRef(null);
    const hint = React.useRef(null);
    React.useEffect(() => {
      const element = document.createElement('div');
      element.className = 'flagship-vendor-hint';
      element.setAttribute('role','tooltip');
      element.hidden = true;
      document.body.append(element);
      hint.current = element;
      return () => { element.remove(); document.body.style.cursor = ''; };
    }, []);
    function highlight(name) {
      if (highlighted.current === name) return;
      function tint(target,color) {
        if (!target) return;
        scene.getObjectByName(target)?.traverse(mesh => {
          if (!mesh.isMesh) return;
          if (!mesh.userData.flagshipFinish) {
            mesh.material = mesh.material.clone();
            mesh.userData.flagshipFinish = true;
          }
          mesh.material.emissive?.setHex(color);
        });
      }
      tint(highlighted.current,0);
      tint(name,0x332410);
      highlighted.current = name;
    }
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
      highlight(target.target);
      document.body.style.cursor = 'pointer';
      const element = hint.current;
      if (!element) return;
      element.textContent = target.name + (target.frontage ? ' · Storefront '+target.frontage : '') + ' · Divisible retail shell. Potential uses include food, services and fitness. Ask leasing for current availability.';
      element.hidden = false;
      element.style.left = Math.max(8,Math.min(event.clientX+14,innerWidth-element.offsetWidth-8))+'px';
      element.style.top = Math.max(8,Math.min(event.clientY+14,innerHeight-element.offsetHeight-8))+'px';
    }
    return h('group', null, h('hemisphereLight', { intensity: 1.05, color:'#fff6df', groundColor:'#817b70' }),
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
  return (script.slice(0,start) + '(0,F.jsx)(flagship.Scene,{filteredIds:P,onSelect:y,retail:c==="retail"}),' + script.slice(end))
    .replace('function sI(){', 'const flagship=('+flagshipComponents.toString()+')(N,eh.f,'+JSON.stringify(flagshipPath)+');function sI(){')
    .replaceAll('{filteredIds:P,filtersProps:B}=sl()', '{filteredIds:P,filtersProps:B}=flagship.useFilter()')
    .replaceAll('(0,F.jsx)(aO,{space:w,onClose:G})', '(0,F.jsx)(flagship.Panel,{space:w,onClose:G})')
    .replace('(0,F.jsx)(sn.U,{className:"h-full justify-between",is3d:!0,...i})','(0,F.jsx)(flagship.Filters,i)')
    .replace('src:"/navigation.svg",alt:"Navigation"', 'src:"/__polani/flagship/orientation.svg",alt:"McLendon-Chisholm retail buildings"')
    .replace('children:r("3DResidencies.navigation.navigation")', 'children:"McLendon-Chisholm"')
    .replace('{key:"residences",label:n("3DResidencies.menu.overlay.residences")},','')
    .replace('e?(0,F.jsx)(sI,{}):(0,F.jsx)(sC,{})', '(0,F.jsx)(sI,{})')
    .replace(/eh\.f\.preload\("\/glb\/test2\/[^"]+"\)[;,]/g,';');
}
