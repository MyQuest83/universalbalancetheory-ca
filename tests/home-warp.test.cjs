'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const script = read('home-warp.js');

function scene({reduced = false,href = 'https://example.test/index.html#home-return',target = '',download=false} = {}) {
  const classes = new Set(), listeners = {}, navigation = [], timers = new Map();
  let sequence = 0, handler;
  const link = {href,target,hasAttribute: key => key === 'download' && download,
    addEventListener: (name,cb) => { assert.equal(name,'click');handler = cb; }};
  const document = {querySelectorAll: () => [link],documentElement: {classList: {
    add: name => classes.add(name),remove: name => classes.delete(name)
  }}};
  const window = {
    location: {href:'https://example.test/michael.html',origin:'https://example.test',assign: url => navigation.push(url)},
    matchMedia: () => ({matches:reduced}),
    setTimeout: (cb,ms) => {assert.equal(ms,380);timers.set(++sequence,cb);return sequence;},
    clearTimeout: id => timers.delete(id),
    addEventListener: (type,cb) => listeners[type]=cb
  };
  vm.runInNewContext(script,{window,document,URL});
  return {classes,navigation,timers,
    click(options={}) {let prevented=false;handler({button:0,preventDefault(){prevented=true},...options});return prevented;},
    tick() {for(const [id,cb] of [...timers]){timers.delete(id);cb();}},
    emit: type => listeners[type]()
  };
}

test('Return plays one bounded animation and navigates directly home once',()=>{
  const s=scene();assert.equal(s.click(),true);assert.ok(s.classes.has('ubt-home-warp'));
  assert.equal(s.click(),true);assert.equal(s.timers.size,1);
  assert.deepEqual(s.navigation,[]);s.tick();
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
  const s=scene();s.click();s.emit('pagehide');s.tick();assert.deepEqual(s.navigation,[]);
  s.emit('pageshow');assert.equal(s.click(),true);s.tick();assert.equal(s.navigation.length,1);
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
