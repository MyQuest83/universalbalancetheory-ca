'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const script = read('home-warp.js');

function scene({reduced = false,href = 'https://example.test/index.html#home-return',target = '',download=false} = {}) {
  const classes = new Set(), listeners = {}, documentEvents = {}, navigation = [], timers = new Map();
  const bodyChildren = [];
  let sequence = 0, clock = 0, handler, mediaChange, activeElement;
  const media={matches:reduced,addEventListener:(t,cb)=>{mediaChange=cb}};
  const element=tagName=>{
    const attributes={}, handlers={};
    const el={tagName,attributes,dataset:{},inert:false,isConnected:true,
      focus(){activeElement=el;},setAttribute:(k,v)=>attributes[k]=v,
      addEventListener:(t,cb)=>{handlers[t]=cb;},emit:(t,e)=>handlers[t]?.(e),
      remove(){el.isConnected=false;const i=bodyChildren.indexOf(el);if(i>=0)bodyChildren.splice(i,1);}
    };
    return el;
  };
  const main=element('MAIN'),footer=element('FOOTER');footer.inert=true;bodyChildren.push(main,footer);
  const link = {...element('A'),href,target,hasAttribute: key => key === 'download' && download,
    addEventListener: (name,cb) => { assert.equal(name,'click');handler = cb; }};
  activeElement=link;
  const document = {querySelectorAll: () => [link],documentElement: {classList: {
    add: name => classes.add(name),remove: name => classes.delete(name),contains: name=>classes.has(name)
  }},body:{appendChild:e=>bodyChildren.push(e),children:bodyChildren},
    createElement:tag=>element(tag.toUpperCase()),get activeElement(){return activeElement;},
    addEventListener:(t,cb)=>documentEvents[t]=cb,hidden:false};
  const window = {
    location: {href:'https://example.test/michael.html',origin:'https://example.test',assign: url => navigation.push(url)},
    matchMedia: () => media,
    setTimeout: (cb,ms) => {timers.set(++sequence,{at:clock+ms,cb});return sequence;},
    clearTimeout: id => timers.delete(id),
    addEventListener: (type,cb) => listeners[type]=cb
  };
  vm.runInNewContext(script,{window,document,URL});
  return {classes,navigation,timers,main,footer,link,
    click(options={}) {let prevented=false;handler({button:0,preventDefault(){prevented=true},...options});return prevented;},
    get overlay(){return bodyChildren.find(e=>e.className==='ubt-home-warp-shield');},
    get focused(){return activeElement;},
    tap(){let prevented=false,stopped=false;this.overlay.emit('click',{preventDefault(){prevented=true},stopPropagation(){stopped=true}});return {prevented,stopped};},
    key(key){let prevented=false;documentEvents.keydown({key,preventDefault(){prevented=true},stopPropagation(){}});return prevented;},
    setReduced(v){media.matches=v;mediaChange();},
    advance(ms){const end=clock+ms;for(;;){const a=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!a||a[1].at>end)break;clock=a[1].at;timers.delete(a[0]);a[1].cb()}clock=end;},
    emit: (type,event={}) => listeners[type](event)
  };
}

test('Return plays one bounded animation and navigates directly home once',()=>{
  const s=scene();assert.equal(s.click(),true);assert.ok(s.classes.has('ubt-home-warp'));
  assert.equal(s.click(),true);assert.equal(s.timers.size,1);
  assert.deepEqual(s.navigation,[]);s.advance(379);assert.deepEqual(s.navigation,[]);s.advance(1);
  assert.deepEqual(s.navigation,['https://example.test/index.html#home-return']);
  s.emit('pagehide');assert.equal(s.classes.size,0);s.emit('pageshow');assert.equal(s.classes.size,0);
});
test('Reduced motion, modified links and native browser actions do not wait',()=>{
  for(const options of [{reduced:true},{target:'_blank'},{download:true},{href:'https://other.test/index.html#home-return'},{href:'https://example.test/index.html'}]){
    const s=scene(options);assert.equal(s.click(),false);assert.equal(s.timers.size,0);
  }
  for(const event of [{button:1},{metaKey:true},{ctrlKey:true},{shiftKey:true},{altKey:true},{defaultPrevented:true}]){
    const s=scene();assert.equal(s.click(event),false);assert.equal(s.timers.size,0);
  }
});
test('Page hide safely cancels in-flight pulse and restoration permits another click',()=>{
  const s=scene();s.click();s.emit('pagehide');s.advance(380);assert.deepEqual(s.navigation,[]);
  s.emit('pageshow',{persisted:true});assert.equal(s.click(),true);s.advance(380);assert.equal(s.navigation.length,1);
});
test('Quick home warp accepts tap anywhere or keyboard and keeps pending navigation guarded',()=>{
  const s=scene();assert.equal(s.click(),true);assert.equal(s.focused,s.overlay);
  assert.equal(s.main.inert,true);assert.equal(s.overlay.attributes.tabindex,'0');
  assert.deepEqual(s.tap(),{prevented:true,stopped:true});
  assert.deepEqual(s.navigation,['https://example.test/index.html#home-return']);
  assert.equal(s.overlay.dataset.mode,'waiting');
  s.tap();s.key('Escape');s.advance(380);assert.equal(s.navigation.length,1);
  s.advance(10000);assert.equal(s.overlay,undefined);assert.equal(s.main.inert,false);assert.equal(s.footer.inert,true);
  for(const key of ['Escape','Enter',' ','Spacebar']){
    const a=scene();a.click();assert.equal(a.key('Tab'),true);assert.equal(a.focused,a.overlay);
    assert.equal(a.key(key),true);assert.equal(a.navigation.length,1);a.emit('pagehide');assert.equal(a.overlay,undefined);
  }
  const b=scene();b.click();b.setReduced(true);assert.equal(b.navigation.length,1);assert.equal(b.overlay.dataset.mode,'waiting');
});
test('Triadic home lens is decorative, 380ms, and absent in reduced motion',()=>{
  const css=read('home-warp.css');
  assert.match(css,/\[data-mode="depart"\]::after\s*\{[^}]*pointer-events:none;[^}]*animation:ubtLensFold 380ms/s);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\[data-mode="depart"\]::after\s*\{[^}]*display:none;[^}]*animation:none;/);
  assert.doesNotMatch(css,/@import|url\(/i);
});
test('Home controls use real links, local assets and no visitor identity mechanism',()=>{
  for(const file of ['luna','aria','shadow','links','evidence','michael','trigon-challenge','ai-index']){
    const html=read(file+'.html');assert.match(html,/href="index\.html#home-return" data-home-warp/);
    assert.match(html,/src="home-warp\.js\?/);assert.match(html,/href="home-warp\.css\?/);
  }
  assert.match(read('index.html'),/<body[^>]*id="home-return"/);
  assert.doesNotMatch(script,/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\s*\(|sendBeacon|XMLHttpRequest/);
});
test('Each character page uses its own uncropped responsive WebP with descriptive alt',()=>{
  for(const id of ['luna','aria','shadow']){
    const html=read(id+'.html');assert.match(html,/persona-page/);
    assert.match(html,new RegExp('src="assets/personas/'+id+'-960\\.webp"'));
    assert.match(html,new RegExp(id+'-480\\.webp 480w'));
    assert.match(html,/<figure class="persona-portrait">.*?<img[^>]* alt="[^"]+"/s);
    for(const width of [480,960]){
      const file=fs.readFileSync(path.join(__dirname,'..','assets','personas',id+'-'+width+'.webp'));
      assert.equal(file.toString('ascii',0,4),'RIFF');assert.equal(file.toString('ascii',8,12),'WEBP');
      assert.ok(file.length < 350000,'optimized WebP size');
    }
  }
});
