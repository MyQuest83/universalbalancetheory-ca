'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '..', 'gateway-intro.js'), 'utf8');

function scene(options = {}) {
  let clock = 0, sequence = 0, seed = options.seed || 17;
  const cancelled = new Set();
  const queue = [];
  const invalid = [];
  const schedule = (cb, delay, raf = false) => {
    const id = ++sequence;
    queue.push({ id, at: clock + Math.max(0, delay), cb, raf });
    return id;
  };
  function advance(ms) {
    const end = clock + ms;
    let count = 0;
    while (true) {
      queue.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!queue.length || queue[0].at > end) break;
      const task = queue.shift();
      if (cancelled.has(task.id)) continue;
      clock = task.at;
      if (++count > 15000) throw Error('Unbounded task queue');
      task.cb(task.raf ? clock : undefined);
    }
    clock = end;
  }
  function el(classes = [], width = 220) {
    const names = new Set(classes);
    const listeners = {};
    const style = { setProperty(name, val) { this[name] = val; } };
    let transform = '';
    Object.defineProperty(style, 'transform', {
      get() { return transform; },
      set(value) {
        transform = String(value);
        if (/NaN|Infinity|scale\(-/.test(transform)) invalid.push(transform);
      }
    });
    const element = {
      clientWidth: width, clientHeight: width, dataset: {}, style,
      isConnected: true, inert: false, attrs: {},
      classList: {
        add(...xs) { xs.forEach(x => names.add(x)); },
        remove(...xs) { xs.forEach(x => names.delete(x)); },
        contains(x) { return names.has(x); },
        toggle(x, force) {
          const enabled = force === undefined ? !names.has(x) : Boolean(force);
          if (enabled) names.add(x); else names.delete(x);
          return enabled;
        }
      },
      setAttribute(key, value) { this.attrs[key] = String(value); },
      appendChild(child) { (this.children ||= []).push(child); return child; },
      getBoundingClientRect() {
        return { left: 78, top: 70, width: this.clientWidth, height: this.clientHeight };
      },
      closest(selector) {
        return selector === '.home-title' ? { getBoundingClientRect() { return { top: 0 }; } } : null;
      },
      addEventListener(name, handler) { (listeners[name] ||= []).push(handler); },
      emit(name, extra = {}) {
        const event = Object.assign({ currentTarget: element, target: element,
          preventDefault() { this.defaultPrevented = true; },
          stopPropagation() { this.propagationStopped = true; } }, extra);
        for (const cb of listeners[name] || []) cb(event);
        return event;
      },
      focus() { this.focusCount = (this.focusCount || 0) + 1; document.activeElement = this; },
      querySelector() { return null; },
      querySelectorAll() { return []; }
    };
    return element;
  }
  const colors = ['red', 'green', 'blue'];
  function orbRoot(classes, width) {
    const root = el(classes, width);
    root.lanes = colors.map(color => {
      const widthRatio = color === 'red' ? 1 : color === 'green' ? .68 : .36;
      const lane = el([classes[0] === 'triad-orbit' ? 'intro-lane' : 'orbit-lane', color], width * widthRatio);
      lane.color = color;
      lane.dot = el([color === 'red' ? 'node' : 'node']);
      lane.querySelector = selector => /node|intro-dot/.test(selector) ? lane.dot : null;
      return lane;
    });
    root.querySelectorAll = selector => /orbit-lane|intro-lane/.test(selector) ? root.lanes : [];
    return root;
  }
  const home = orbRoot(['home-sigil'], 220);
  const intro = orbRoot(['triad-orbit'], 156);
  const gate = el(['intro-gate'], 390);
  const copy = el(['intro-copy']);
  gate.clientHeight = 844;
  gate.querySelector = q => q === '.triad-orbit' ? intro : q === '.intro-copy' ? copy : null;
  const trigger = home;
  const body = el(['body']);
  const documentElement = el(['html']);
  const background = el(['background']);
  const events = {};
  const dispatched = [];
  const document = {
    hidden: !!options.hidden, prerendering: !!options.prerendering, body, documentElement, activeElement: body,
    currentScript: { dataset: options.auto ? {autoGateway:'enabled'} : {} },
    dispatchEvent(event) { dispatched.push(event.type); (events[event.type] || []).forEach(fn => fn(event)); },
    getElementById(id) {
      return ({ introGate: gate, gatewayWarp: el(['canvas']) })[id] || null;
    },
    querySelectorAll(q) { return q === '[data-intro-trigger]' ? [trigger] : [background]; },
    createElement() { return el([]); },
    addEventListener(name, handler) { (events[name] ||= []).push(handler); },
    emit(name, extra = {}) {
      const event = Object.assign({ preventDefault() { this.defaultPrevented = true; },
        stopPropagation() { this.propagationStopped = true; } }, extra);
      (events[name] || []).forEach(fn => fn(event));
      return event;
    }
  };
  const mediaListeners = [];
  const media = {
    matches: Boolean(options.reduced),
    addEventListener(name, fn) { if (name === 'change') mediaListeners.push(fn); }
  };
  const windowListeners = {};
  const window = {
    innerWidth: 390, innerHeight: 844, devicePixelRatio: 3,
    location: { hash: options.homeReturn ? '#home-return' : '', pathname: '/index.html', search: '' },
    history: { state: null, replaceState(state, title, url) { this.replaced = url; window.location.hash = ''; } },
    matchMedia() { return media; },
    crypto: { getRandomValues(arr) {
      for (let i = 0; i < arr.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        arr[i] = seed;
      }
      return arr;
    } },
    createUBTWarp() { return { resize() {}, draw() {}, dispose() {} }; },
    addEventListener(name, fn) { (windowListeners[name] ||= []).push(fn); },
    emit(name, event) { (windowListeners[name] || []).forEach(fn => fn(event || {})); }
  };
  const context = {
    window, document,
    performance: { now: () => clock },
    getComputedStyle(item) {
      if (item.color) {
        return { getPropertyValue(name) {
          const angle = { red: '150deg', green: '30deg', blue: '-90deg' };
          const rate = { red: '1.1547005383792517', green: '1.1381966011250105', blue: '1' };
          return name === '--start-angle' ? angle[item.color] : rate[item.color];
        } };
      }
      return { opacity: '1', clipPath: 'none', getPropertyValue() { return ''; } };
    },
    MutationObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame: cb => schedule(cb, 16, true),
    cancelAnimationFrame: id => cancelled.add(id),
    setTimeout: (cb, ms) => schedule(cb, ms),
    clearTimeout: id => cancelled.add(id),
    Uint32Array, Math, Number, Event: class { constructor(type) { this.type=type; } }
  };
  vm.runInNewContext(source, context, { filename: 'gateway-intro.js' });
  function untilPhase(want, limit = 16000) {
    for (let i = 0; i <= limit / 16; i++) {
      if (gate.dataset.phase === want) return;
      advance(16);
    }
    throw Error('Never reached phase ' + want + '; got ' + gate.dataset.phase);
  }
  return {
    home, intro, gate, body, document, window, trigger, background, copy,
    advance, untilPhase, invalid, dispatched,
    setReduced(val) { media.matches = val; mediaListeners.forEach(fn => fn()); },
    now() { return clock; }
  };
}

test('Intro shows no forming orbs, then begins formation on returned page', () => {
  const s = scene();
  assert.equal(s.home.dataset.orbState, 'capturing');
  assert.equal(s.intro.dataset.orbState, 'hidden');
  s.trigger.emit('click');
  s.untilPhase('warp');
  s.untilPhase('intro');
  assert.equal(s.intro.dataset.orbState, 'hidden');
  assert.ok(s.intro.lanes.every(l => Number(l.dot.style.opacity) === 0));
  const introShownAt = s.now();
  s.untilPhase('closing');
  assert.ok(s.now() - introShownAt >= 2700 && s.now() - introShownAt <= 2900,
    'manual title-only card holds for about 2.8 seconds');
  s.advance(730);
  assert.notEqual(s.gate.dataset.phase, 'idle');
  s.untilPhase('idle');
  assert.equal(s.gate.classList.contains('on'), false);
  s.advance(38);
  assert.equal(s.home.dataset.orbState, 'capturing');
  assert.equal(s.invalid.length, 0, 'all transforms remain finite and nonnegative');
});

test('Exact triangle-tip locking and staggered release survive random trajectories', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = scene({ seed });
    s.advance(4100);
    const size = s.home.clientWidth;
    for (const lane of s.home.lanes) {
      assert.equal(lane.dot.dataset.orbStage, 'locked');
      const match = /translate3d\(([-\d.]+)px, ([-\d.]+)px, 0\)/.exec(lane.dot.style.transform);
      assert.ok(match, lane.color + ' has a rendered position');
      const angle = { red: 150, green: 30, blue: -90 }[lane.color] * Math.PI / 180;
      const r = .66 * 128 / 320 * size;
      assert.ok(Math.abs(Number(match[1]) - r * Math.cos(angle)) < .002, 'tip x');
      assert.ok(Math.abs(Number(match[2]) - r * Math.sin(angle)) < .002, 'tip y');
    }
    s.advance(1500);
    const stages = Object.fromEntries(s.home.lanes.map(l => [l.color, l.dot.dataset.orbStage]));
    assert.equal(stages.blue, 'release');
    assert.equal(stages.green, 'locked');
    assert.equal(stages.red, 'locked');
    s.advance(5500);
    assert.ok(s.home.lanes.every(l => l.dot.dataset.orbStage === 'orbit'));
    assert.equal(s.invalid.length, 0, 'no NaN, infinity or negative scale');
  }
});

for (const cancelAt of ['alignment', 'translucent warp']) {
  test(`Early manual skip during ${cancelAt} keeps visible orbs and resumes without a new arrival`, () => {
    const s = scene();
    s.advance(9000); // A visible, steady orbit before the manual replay.
    const arrival = s.home.dataset.arrival;
    s.trigger.emit('click');
    if (cancelAt === 'alignment') s.advance(320);
    else { s.untilPhase('warp'); s.advance(100); }
    const before = s.home.lanes.map(l => l.dot.style.transform);
    s.gate.emit('click');
    assert.deepEqual(s.home.lanes.map(l => l.dot.style.transform), before,
      'cancelling preserves the currently rendered pose');
    for (let i = 0; i < 55 && s.gate.dataset.phase !== 'idle'; i++) {
      s.advance(16);
      assert.ok(s.home.lanes.every(l => Number(l.dot.style.opacity) === 1),
        'the clear return overlay never hides an already visible orb');
      assert.notEqual(s.home.dataset.orbState, 'hidden');
      assert.notEqual(s.home.dataset.orbState, 'capturing');
      assert.equal(s.home.dataset.arrival, arrival, 'no fresh randomized shot');
    }
    assert.equal(s.gate.dataset.phase, 'idle');
    s.advance(4300);
    assert.equal(s.home.dataset.orbState, 'orbiting');
    assert.equal(s.home.dataset.arrival, arrival);
    assert.ok(s.home.lanes.every(l => l.dot.dataset.orbStage === 'orbit'));
    assert.equal(s.intro.dataset.orbState, 'hidden');
    assert.ok(s.trigger.focusCount >= 1, 'focus returns to the replay trigger');
    assert.equal(s.dispatched.filter(x => x === 'ubt:gateway-entry').length, 0);
    assert.equal(s.dispatched.filter(x => x === 'ubt:gateway-return').length, 1);
    assert.equal(s.invalid.length, 0);
  });
}

test('A hidden tab during intro waits until visible to launch new orbs', () => {
  const s = scene();
  s.trigger.emit('click');
  s.advance(350);
  s.document.hidden = true;
  s.document.emit('visibilitychange');
  assert.equal(s.gate.dataset.phase, 'idle');
  s.advance(1000);
  assert.equal(s.home.dataset.orbState, 'parked');
  s.document.hidden = false;
  s.document.emit('visibilitychange');
  assert.equal(s.document.activeElement, s.trigger, 'focus restores after visibility interruption');
  s.advance(40);
  assert.equal(s.home.dataset.orbState, 'capturing');
});

test('A hidden tab during the post-intro paint gap still launches on return', () => {
  const s = scene();
  s.trigger.emit('click');
  s.untilPhase('intro'); // The completed opaque overlay requires a fresh arrival.
  s.gate.emit('click');
  s.untilPhase('idle', 1600);
  s.document.hidden = true;
  s.document.emit('visibilitychange');
  s.advance(500);
  s.document.hidden = false;
  s.document.emit('visibilitychange');
  s.advance(40);
  assert.equal(s.home.dataset.orbState, 'capturing');
});

test('Back-forward cache return after interrupted intro restarts formation', () => {
  const s = scene();
  s.trigger.emit('click');
  s.window.emit('pagehide');
  assert.equal(s.home.dataset.orbState, 'parked');
  s.window.emit('pageshow', { persisted: true });
  s.advance(40);
  assert.equal(s.home.dataset.orbState, 'capturing');
});

for (const order of ['pageshow-first', 'visibility-first']) {
  test(`Restoration event pair ${order} keeps orbs hidden until their arrival`, () => {
    const s = scene({ auto: true });
    s.document.hidden = true;
    s.document.emit('visibilitychange');
    s.window.emit('pagehide');
    assert.equal(s.gate.dataset.phase, 'idle');
    s.document.hidden = false;
    const show = () => s.window.emit('pageshow', { persisted: true });
    const visible = () => s.document.emit('visibilitychange');
    if (order === 'pageshow-first') { show(); visible(); }
    else { visible(); show(); }

    // Both events belong to the same restoration. The homepage gets one
    // paint with hidden orbs, not an opaque parked frame before the launch.
    s.advance(16);
    assert.equal(s.home.dataset.orbState, 'hidden');
    assert.ok(s.home.lanes.every(l => Number(l.dot.style.opacity) === 0));
    s.advance(16);
    assert.equal(s.home.dataset.orbState, 'capturing');
    assert.equal(s.home.dataset.arrival, '1');
    assert.equal(s.dispatched.filter(x => x === 'ubt:gateway-entry').length, 1);
    s.advance(400);
    assert.equal(s.home.dataset.arrival, '1', 'only one arrival was scheduled');
    show(); visible();
    assert.equal(s.home.dataset.orbState, 'capturing', 'late duplicate restoration preserves the incoming flight');
    s.advance(16);
    assert.equal(s.home.dataset.arrival, '1');
  });
}

test('Reduced-motion intro does not wait through a motionless seven-second warp', () => {
  const s = scene({ reduced: true });
  assert.equal(s.home.dataset.orbState, 'parked');
  s.trigger.emit('click');
  assert.equal(s.gate.dataset.phase, 'warp');
  s.advance(260);
  assert.equal(s.gate.dataset.phase, 'intro');
  assert.equal(s.intro.dataset.orbState, 'hidden');
  s.untilPhase('idle', 8000);
  assert.equal(s.home.dataset.orbState, 'parked');
});

test('Enabling reduced motion mid-warp advances directly to readable intro', () => {
  const s = scene();
  s.trigger.emit('click');
  s.untilPhase('warp');
  s.setReduced(true);
  assert.equal(s.gate.dataset.phase, 'intro');
  assert.equal(s.intro.dataset.orbState, 'hidden');
});

test('Automatic entry begins before orb formation, returns to orbits, and emits once', () => {
  const s=scene({auto:true});
  assert.equal(s.gate.dataset.phase,'warp');
  assert.equal(s.home.dataset.orbState,'hidden');
  assert.equal(s.intro.dataset.orbState,'hidden');
  assert.equal(s.dispatched.filter(x=>x==='ubt:gateway-entry').length,1);
  assert.equal(s.document.documentElement.dataset.gatewayEntry,'started');
  s.advance(4399);
  assert.equal(s.gate.dataset.phase,'warp');
  s.advance(1);
  assert.equal(s.gate.dataset.phase,'intro');
  s.advance(1819);
  assert.equal(s.gate.dataset.phase,'intro');
  s.advance(1);
  assert.equal(s.gate.dataset.phase,'closing');
  assert.equal(s.now(),6220);
  s.advance(779);
  assert.equal(s.gate.dataset.phase,'closing');
  s.advance(1);
  assert.equal(s.now(),7000);
  assert.equal(s.gate.dataset.phase,'idle');
  s.advance(40);
  assert.equal(s.home.dataset.orbState,'capturing');
  assert.equal(s.dispatched.filter(x=>x==='ubt:gateway-return').length,1);
  s.trigger.emit('click'); // replay
  s.gate.emit('click');
  s.untilPhase('idle',2000);
  assert.equal(s.dispatched.filter(x=>x==='ubt:gateway-entry').length,1);
});
test('Background/prerender startup waits for a visible new document', () => {
  const s=scene({auto:true,hidden:true,prerendering:true});
  assert.equal(s.gate.dataset.phase,'idle');
  assert.equal(s.dispatched.length,0);
  s.document.hidden=false; s.document.emit('visibilitychange');
  assert.equal(s.dispatched.length,0);
  s.document.prerendering=false; s.document.emit('prerenderingchange');
  assert.equal(s.dispatched.filter(x=>x==='ubt:gateway-entry').length,1);
  s.document.hidden=true; s.document.emit('visibilitychange');
  s.document.hidden=false; s.document.emit('visibilitychange');
  s.window.emit('pageshow',{persisted:true});
  assert.equal(s.dispatched.filter(x=>x==='ubt:gateway-entry').length,1);
});
test('Automatic reduced motion presents a short static card and counts once', () => {
  const s=scene({auto:true,reduced:true});
  assert.equal(s.gate.dataset.phase,'intro');
  assert.equal(s.dispatched.filter(x=>x==='ubt:gateway-entry').length,1);
  s.untilPhase('idle',2000);
  assert.equal(s.home.dataset.orbState,'parked');
});
test('Manual mode does not emit an automatic entry', () => {
  const s=scene();
  s.trigger.emit('click');
  s.gate.emit('click');
  s.untilPhase('idle',2000);
  assert.equal(s.dispatched.filter(x=>x==='ubt:gateway-entry').length,0);
});

test('Explicit homepage return skips automatic entry, restores orbit and retains manual replay', () => {
  const s = scene({auto:true,homeReturn:true});
  assert.equal(s.window.history.replaced, '/index.html');
  assert.equal(s.window.location.hash, '');
  assert.equal(s.gate.dataset.phase, 'idle');
  assert.equal(s.home.dataset.orbState, 'capturing');
  s.advance(5000);
  assert.equal(s.gate.dataset.phase, 'idle');
  assert.ok(!s.dispatched.includes('ubt:gateway-entry'));
  s.trigger.emit('click');
  assert.notEqual(s.gate.dataset.phase, 'idle');
  s.gate.emit('click');
  s.advance(1600);
  assert.ok(!s.dispatched.includes('ubt:gateway-entry'));
});

test('Full-screen gateway has a passive hint and no separate dismissal buttons', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'gateway-intro.css'), 'utf8');
  const gate = html.slice(html.indexOf('id="introGate"'), html.indexOf('<header class="top">'));
  assert.match(gate, /role="dialog" tabindex="-1"/);
  assert.match(gate, /Tap or click anywhere to continue/);
  assert.doesNotMatch(gate, /<button\b|id="skip(?:Warp|Intro)"/);
  assert.doesNotMatch(css, /\.intro-gate\.hide\{[^}]*pointer-events:none/);
});

for (const stage of ['warp', 'intro', 'closing']) {
  test('A tap in ' + stage + ' is consumed and promptly restores the page', () => {
    const s = scene({auto:true});
    if (stage !== 'warp') s.untilPhase(stage);
    assert.ok(s.background.inert);
    assert.equal(s.document.activeElement,s.gate);
    const event = s.gate.emit('click',{target:s.copy});
    assert.ok(event.defaultPrevented && event.propagationStopped);
    if (stage !== 'closing') {
      assert.equal(s.gate.dataset.phase,'closing');
      assert.ok(s.gate.classList.contains('dismissed'));
      s.advance(179);
      assert.ok(s.background.inert,'background remains blocked during fade');
      assert.ok(s.gate.classList.contains('on'));
      s.advance(1);
    }
    assert.equal(s.gate.dataset.phase,'idle');
    assert.equal(s.background.inert,false);
    assert.equal(s.document.activeElement,s.trigger);
    assert.equal(s.dispatched.filter(x=>x==='ubt:gateway-entry').length,1);
    assert.equal(s.dispatched.filter(x=>x==='ubt:gateway-return').length,1);
  });
}

test('Repeated tap during the quick fade cannot leak through or duplicate return', () => {
  const s = scene({auto:true});
  s.gate.emit('click');
  s.advance(20);
  const second = s.gate.emit('click');
  assert.ok(second.defaultPrevented && second.propagationStopped);
  assert.equal(s.gate.dataset.phase,'idle');
  s.advance(1500);
  assert.equal(s.dispatched.filter(x=>x==='ubt:gateway-return').length,1);
});

for (const key of ['Enter',' ','Escape']) {
  test('Keyboard ' + JSON.stringify(key) + ' dismisses without repeat activation', () => {
    const s = scene({auto:true});
    const repeat = s.document.emit('keydown',{key,repeat:true});
    assert.ok(repeat.defaultPrevented && repeat.propagationStopped);
    assert.equal(s.gate.dataset.phase,'warp','a held opener does not dismiss');
    const tab = s.document.emit('keydown',{key:'Tab'});
    assert.ok(tab.defaultPrevented);
    assert.equal(s.document.activeElement,s.gate);
    const event = s.document.emit('keydown',{key,repeat:false});
    assert.ok(event.defaultPrevented && event.propagationStopped);
    assert.equal(s.gate.dataset.phase,'closing');
    s.advance(180);
    assert.equal(s.gate.dataset.phase,'idle');
    assert.equal(s.document.activeElement,s.trigger);
    const after = s.document.emit('keydown',{key,repeat:true});
    assert.ok(after.defaultPrevented && after.propagationStopped);
    const release = s.document.emit('keyup',{key});
    assert.ok(release.defaultPrevented && release.propagationStopped);
    // Once released, the underlying page's ordinary keyboard behavior resumes.
    assert.equal(s.document.emit('keydown',{key,repeat:false}).defaultPrevented,undefined);
    assert.equal(s.dispatched.filter(x=>x==='ubt:gateway-return').length,1);
  });
}

test('Gateway visual renderer keeps finite bounded geometry and original RGB accents', () => {
  const rendererSource = fs.readFileSync(path.join(__dirname, '..', 'gateway-warp-renderer.js'), 'utf8');
  const window = {};
  vm.runInNewContext(rendererSource, {window});
  const colors = new Set();
  let operations = 0;
  function finite(...values) {
    assert.ok(values.every(Number.isFinite), 'finite canvas coordinates');
    operations++;
  }
  const gradient = {addColorStop(offset){assert.ok(offset >= 0 && offset <= 1);}};
  const ctx = new Proxy({
    createRadialGradient(...args){finite(...args); return gradient;},
    createLinearGradient(...args){finite(...args); return gradient;}
  },{
    set(obj,key,value){
      if (key === 'strokeStyle') colors.add(value);
      if (key === 'globalAlpha') assert.ok(Number.isFinite(value) && value >= 0 && value <= 1);
      if (key === 'lineWidth') assert.ok(Number.isFinite(value) && value > 0);
      obj[key]=value;
      return true;
    },
    get(obj,key){return key in obj ? obj[key] : finite;}
  });
  const canvas = {width:1,height:1,getContext:()=>ctx};
  for (const [width,height,dpr] of [[390,844,3],[320,568,2],[1440,900,2]]) {
    const warp = window.createUBTWarp(canvas);
    warp.resize(width,height,dpr);
    assert.ok(canvas.width * canvas.height < 2806000,'canvas DPR/area cap');
    for (const p of [0,.1,.24,.38,.55,.65,.76,.87,.94,1]) {
      operations=0;
      warp.draw(p,{x:width/2,y:Math.min(270,height/2),radius:100});
      assert.ok(operations < 4500,'bounded drawing workload per frame');
    }
    warp.dispose();
  }
  for (const color of ['#85cfff','#77f2a1','#ff7f8e']) assert.ok(colors.has(color),'triad accent: '+color);
});

test('Cinematic gateway layers remain reproducible, bounded, and anchored through flight', () => {
  const rendererSource = fs.readFileSync(path.join(__dirname, '..', 'gateway-warp-renderer.js'), 'utf8');
  const window = {};
  vm.runInNewContext(rendererSource, {window});
  let trace = [], depth = 0, methods = 0;
  const calls = (name, args) => {
    assert.ok(args.every(Number.isFinite), 'finite canvas geometry in ' + name);
    trace.push([name, ...args]); methods++;
  };
  const gradient = name => (...args) => {
    calls(name, args);
    return {addColorStop(offset,color){assert.ok(offset >= 0 && offset <= 1); trace.push(['stop',offset,color]);}};
  };
  const ctx = new Proxy({
    createRadialGradient:gradient('radial'), createLinearGradient:gradient('linear'),
    save(){depth++;calls('save',[]);},
    restore(){assert.ok(depth > 0);depth--;calls('restore',[]);}
  }, {
    set(obj,key,value){
      if (key === 'globalAlpha') assert.ok(Number.isFinite(value) && value >= 0 && value <= 1);
      if (key === 'lineWidth') assert.ok(Number.isFinite(value) && value > 0);
      trace.push([key, typeof value === 'object' ? 'gradient' : value]);
      obj[key]=value;return true;
    },
    get(obj,key){return key in obj ? obj[key] : (...args) => calls(key,args);}
  });
  const canvas = {width:1,height:1,getContext:()=>ctx};
  const warp = window.createUBTWarp(canvas);
  for (const [w,h,dpr] of [[390,844,3],[844,390,3],[1440,900,2],[1,1,4],[7680,4320,4]]) {
    warp.resize(w,h,dpr);
    assert.ok(canvas.width*canvas.height < 2806000, 'bounded drawing buffer');
    const anchor = {x:w*.31,y:h*.42,radius:Math.min(w,h)*.19};
    const render = progress => {
      trace = []; methods = 0;
      warp.draw(progress,anchor);
      assert.equal(depth,0,'balanced canvas state');
      assert.ok(methods < 4500,'bounded per-frame methods');
      return trace;
    };
    const first = render(.79);
    assert.ok(first.some(entry => entry[0] === 'translate' && entry[1] === anchor.x && entry[2] === anchor.y));
    render(.26); render(.95);
    assert.deepEqual(render(.79),first,'frame history must not affect camera/lighting');
    const final = render(1);
    const lastFill = final.findLastIndex(entry => entry[0] === 'fillRect');
    assert.deepEqual(final[lastFill],['fillRect',0,0,w,h]);
    assert.deepEqual(final[lastFill-1],['fillStyle','#03040a'],'final frame matches intro ground');
    assert.deepEqual(final[lastFill-2],['globalAlpha',1]);
  }
  warp.dispose(); trace=[]; warp.draw(.5,{x:10,y:10,radius:4});
  assert.equal(trace.length,0,'disposed renderer draws nothing');
});
