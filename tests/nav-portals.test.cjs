'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const source=read('nav-portals.js');
const css=read('nav-portals.css');

function scene({href='https://example.test/index.html',arrival='',route='luna',target='https://example.test/luna.html',reduced=false,hidden=false,loading=false,blockedHistory=false}={}) {
  const timers=new Map(), events={}, wevents={}, history=[], nav=[], bodyChildren=[];
  let clock=0, sequence=0, mediaChange, activeElement;
  const media={matches:reduced,addEventListener:(t,cb)=>{mediaChange=cb}};
  const classes=new Set(), attrs={};
  function element(tagName='DIV') {
    const handlers={}, attributes={}, styles={};
    const el={tagName,inert:false,isConnected:true,dataset:{},style:{setProperty:(k,v)=>styles[k]=v},styles,
      offsetWidth:180,clientWidth:390,clientHeight:844,
      getBoundingClientRect:()=>({left:56,top:10,width:19,height:19}),
      setAttribute:(k,v)=>attributes[k]=v,hasAttribute:k=>k in attributes,
      focus:()=>activeElement=el,addEventListener:(t,cb)=>handlers[t]=cb,
      remove(){el.isConnected=false;const i=bodyChildren.indexOf(el);if(i>=0)bodyChildren.splice(i,1)},
      emit:(t,evt={})=>handlers[t]?.(evt)
    };
    return el;
  }
  const heading=element('H1'), main=element('MAIN'), footer=element('FOOTER');
  footer.inert=true;bodyChildren.push(main,footer);
  const link=element('A');link.href=target;link.target='';link.dataset.ubtPortal=route;
  link.querySelector=()=>element('SVG');
  const root={dataset:{},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)}};
  const document={documentElement:root,hidden,readyState:loading?'loading':'complete',
    body:{children:bodyChildren,appendChild:e=>bodyChildren.push(e)},
    querySelector:()=>heading,querySelectorAll:()=>[link],
    get activeElement(){return activeElement},
    addEventListener:(t,cb)=>events[t]=cb,
    createElement(tag){const overlay=element(tag.toUpperCase());const glyph=element('DIV'),button=element('BUTTON');overlay.button=button;overlay.querySelector=q=>q==='.portal-glyph'?glyph:button;return overlay}
  };
  activeElement=link;
  const location=new URL(href+arrival);
  location.assign=url=>nav.push(url);
  const window={location,history:{state:{existing:'state'},replaceState(state,_,url){if(blockedHistory)throw Error('blocked');history.push({state,url});location.hash='';}},
    matchMedia:()=>media,setTimeout(cb,ms){timers.set(++sequence,{at:clock+ms,cb});return sequence},
    clearTimeout:id=>timers.delete(id),addEventListener:(t,cb)=>wevents[t]=cb};
  vm.runInNewContext(source,{window,document,URL,Object});
  function advance(ms){const end=clock+ms;for(;;){const a=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!a||a[1].at>end)break;clock=a[1].at;timers.delete(a[0]);a[1].cb()}clock=end;}
  return {root,classes,nav,history,timers,document,main,footer,heading,link,advance,
    get overlay(){return bodyChildren.find(e=>e.className==='ubt-portal-overlay')},
    get focused(){return activeElement},
    click(options={}){let prevented=false;link.emit('click',{button:0,preventDefault(){prevented=true},...options});return prevented},
    key(key){let prevented=false;events.keydown({key,preventDefault(){prevented=true}});return prevented},
    setReduced(v){media.matches=v;mediaChange()},
    emit:(t,e)=>wevents[t](e||{}),
    ready(){document.readyState='complete';events.DOMContentLoaded()}
  };
}
test('All five portal journeys use the requested 2 + 1 + 2 second timing',()=>{
  for(const [key,page] of Object.entries({trigon:'trigon-challenge',luna:'luna',aria:'aria',shadow:'shadow',links:'links'})){
    const s=scene({route:key,target:'https://example.test/'+page+'.html'});
    assert.equal(s.click(),true);assert.equal(s.overlay.dataset.portal,key);
    assert.equal(s.overlay.dataset.mode,'depart');assert.equal(s.main.inert,true);
    assert.equal(s.overlay.styles['--portal-start'],19/180);
    s.advance(2999);assert.deepEqual(s.nav,[]);s.advance(1);
    assert.deepEqual(s.nav,['https://example.test/'+page+'.html#ubt-arrive-'+key]);
    const a=scene({href:'https://example.test/'+page+'.html',arrival:'#ubt-arrive-'+key,loading:true});
    assert.equal(a.root.dataset.ubtArrival,key);a.ready();assert.equal(a.overlay.dataset.mode,'arrival');
    assert.equal(a.root.dataset.ubtArrival,undefined);assert.equal(a.history[0].url,'/'+page+'.html');
    a.advance(1999);assert.ok(a.overlay);a.advance(1);assert.equal(a.overlay,undefined);
    assert.equal(a.main.inert,false);assert.equal(a.footer.inert,true);assert.equal(a.focused,a.heading);
  }
  assert.match(css,/portal-zoom 2s/);assert.match(css,/portal-glyph-flair 1s 2s/);assert.match(css,/portal-land 2s/);
  assert.match(css,/portal-glyph-flair 1s 2s ease-in-out forwards/);
});
test('Skip and Escape leave immediately, without a landing fragment',()=>{
  const s=scene();s.click();assert.equal(s.key('Escape'),true);
  assert.deepEqual(s.nav,['https://example.test/luna.html']);assert.equal(s.overlay,undefined);s.advance(5000);assert.equal(s.nav.length,1);
  const a=scene({href:'https://example.test/luna.html',arrival:'#ubt-arrive-luna'});a.overlay.button.emit('click');assert.equal(a.overlay,undefined);assert.equal(a.main.inert,false);
});
test('Repeated taps, page restoration, and cancelled navigation do not double route',()=>{
 const s=scene();s.click();s.click();assert.equal(s.timers.size,1);s.emit('pagehide');s.advance(5000);assert.equal(s.nav.length,0);assert.equal(s.main.inert,false);
 s.emit('pageshow',{persisted:true});assert.equal(s.click(),true);s.advance(3000);assert.equal(s.nav.length,1);
 s.setReduced(true);s.key('Escape');s.overlay.button.emit('click');assert.equal(s.nav.length,1);
 s.advance(10000);assert.equal(s.overlay,undefined);assert.equal(s.main.inert,false);
});
test('Reduced motion and modified/native links bypass the effect',()=>{
 const s=scene({reduced:true});assert.equal(s.click(),false);assert.equal(s.overlay,undefined);
 const a=scene({href:'https://example.test/luna.html',arrival:'#ubt-arrive-luna',reduced:true});assert.equal(a.overlay,undefined);assert.equal(a.history.length,1);
 for(const options of [{button:1},{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{defaultPrevented:true}])assert.equal(scene().click(options),false);
 const d=scene();d.click();d.setReduced(true);assert.deepEqual(d.nav,['https://example.test/luna.html']);
});
test('Only matching destination fragments and approved same-origin primary routes animate',()=>{
 for(const options of [{route:'__proto__'},{target:'https://evil.test/luna.html'},{target:'https://example.test/aria.html'},{target:'https://example.test/luna.html#section'},{href:'https://example.test/luna.html'}])assert.equal(scene(options).click(),false);
 const a=scene({href:'https://example.test/aria.html',arrival:'#ubt-arrive-luna'});assert.equal(a.overlay,undefined);assert.equal(a.history.length,0);
 const b=scene({href:'https://example.test/luna.html',arrival:'#ubt-arrive-luna',blockedHistory:true});assert.ok(b.overlay);b.advance(2000);assert.equal(b.overlay,undefined);
});
test('Markup keeps ordinary links, top-left home, art and privacy boundaries',()=>{
 for(const name of ['index','luna','aria','shadow','links','trigon-challenge','evidence','michael']){
  const html=read(name+'.html');
  for(const [page,key] of Object.entries({'trigon-challenge':'trigon',luna:'luna',aria:'aria',shadow:'shadow',links:'links'}))assert.match(html,new RegExp('href="'+page+'\\.html" data-ubt-portal="'+key+'"'));
  assert.match(html,/<script src="nav-portals\.js\?[^"]+"><\/script>\s*(?:<style>[^<]*<\/style>\s*)?<\/head>/);
  assert.doesNotMatch(html,/visitor-counter\.js|data-first-party-counter/);
 }
 assert.match(read('index.html'),/class="brand-mini" href="#"/);
 assert.match(read('michael.html'),/\.mobile-hero-back \{[\s\S]*?position: absolute;\s*top: \.75rem;\s*left: \.75rem;/);
 assert.doesNotMatch(source,/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\s*\(|sendBeacon|XMLHttpRequest/);
});
