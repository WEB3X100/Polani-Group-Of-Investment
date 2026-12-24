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
      h('p', { className: 'heading-3' }, space.area), h('p', {className:'paragraph'}, 'Planned retail shell · Ground floor'),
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
    function highlight(shell) {
      const next = shell?.id ?? null;
      if (highlighted.current === next) return;
      highlighted.current = next;
      for (const item of shells) {
        scene.getObjectByName(item.id)?.traverse(mesh => {
          if (!mesh.isMesh) return;
          if (!mesh.userData.flagshipFinish) {
            mesh.material = mesh.material.clone();
            mesh.userData.flagshipFinish = true;
          }
          mesh.material.emissive?.setHex(item.id === next ? 0x332410 : 0);
        });
      }
    }
    function hit(object) {
      while (object) {
        const shell = shells.find(item => item.id === object.name);
        if (shell) return shell;
        object = object.parent;
      }
    }
    return h('group', null, h('hemisphereLight', { intensity: 1.05, color:'#fff6df', groundColor:'#817b70' }),
      h('primitive', {object:scene,onClick:event=>{const shell=hit(event.object);if(shell){event.stopPropagation();onSelect(shell);}},
      onPointerMove:event=>{const shell=hit(event.object);highlight(shell);document.body.style.cursor=shell?'pointer':'';},
      onPointerOut:()=>{highlight(null);document.body.style.cursor='';}}));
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
