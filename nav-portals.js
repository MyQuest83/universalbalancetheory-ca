/* Original decorative page portals. Only a transient, allowlisted URL fragment
   carries the entrance effect across documents. No tracking or storage. */
(() => {
  'use strict';
  const ZOOM_MS = 1100;
  const FLAIR_MS = 700;
  const ARRIVAL_MS = 1200;
  const themes = {
    trigon: {
      page: 'trigon-challenge.html', label: 'Trigon', channel: 'TRIAD • COORDINATES ALIGNED', colour: '#f2c76a',
      icon: '<path d="M12 3 22 21H2Z"/><path d="m12 9 4 8H8Z"/>',
      world: '<defs><linearGradient id="ubt-world-trigon" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#83c9ff" stop-opacity=".18"/><stop offset=".55" stop-color="#f2c76a" stop-opacity=".03"/><stop offset="1" stop-color="#f2c76a" stop-opacity=".18"/></linearGradient></defs><g class="portal-world-far" fill="none" stroke="#d4b779"><path d="M160 3 313 266H7Z M160 24 295 257H25Z" opacity=".23"/><path d="M160 3 160 24M313 266 295 257M7 266 25 257"/><path d="M160 24 295 257H25Z" fill="url(#ubt-world-trigon)" opacity=".8"/><path d="M160 24 160 110 25 257M295 257 160 110 160 210" stroke="#f1d599" opacity=".25"/></g><g class="portal-world-near"><path stroke="#9ad5ff" stroke-width="3" d="M104 121 160 24 216 121"/><path stroke="#77f2a1" stroke-width="3" d="M239 161 295 257H185"/><path stroke="#ff7784" stroke-width="3" d="M135 257H25L81 161"/><path stroke="#f2c76a" opacity=".3" d="M160 110 246 257H74Z M160 210 115 134H205Z"/></g>',
      detail: '<g class="portal-orbit"><circle cx="160" cy="160" r="130"/><circle cx="160" cy="160" r="113" stroke-dasharray="3 8"/><path d="M160 30 273 225H47Z"/><path d="M160 290 47 95H273Z" opacity=".5"/><circle class="portal-blue" cx="160" cy="30" r="6"/><circle class="portal-green" cx="273" cy="225" r="6"/><circle class="portal-red" cx="47" cy="225" r="6"/></g>'
    },
    luna: {
      page: 'luna.html', label: 'Luna', channel: 'LUNAR • ORBITAL TRANSIT', colour: '#9acbff',
      icon: '<path d="M20.7 13A9 9 0 0 1 11 3.3 9 9 0 1 0 20.7 13Z"/>',
      world: '<defs><radialGradient id="ubt-world-luna" cx=".34" cy=".31" r=".73"><stop stop-color="#263c64"/><stop offset=".68" stop-color="#10243d"/><stop offset=".93" stop-color="#152a48"/><stop offset="1" stop-color="#719dc8"/></radialGradient></defs><g class="portal-world-far" fill="none"><ellipse cx="160" cy="160" rx="151" ry="62" transform="rotate(-25 160 160)" stroke="#9acbff" opacity=".22"/><ellipse cx="160" cy="160" rx="157" ry="101" transform="rotate(33 160 160)" stroke="#9acbff" opacity=".25" stroke-dasharray="1 11"/><circle cx="160" cy="160" r="101" fill="url(#ubt-world-luna)" stroke="#9acbff" stroke-opacity=".18"/><path d="M91 88A101 101 0 0 1 229 85" stroke="#e4f3ff" stroke-width="2" opacity=".6"/><g fill="#b7dafa" stroke="none" opacity=".28"><circle cx="121" cy="93" r="8"/><circle cx="198" cy="210" r="12"/><circle cx="97" cy="188" r="5"/><circle cx="209" cy="116" r="4"/></g></g><g class="portal-world-near" fill="none" stroke="#d1e9ff"><path d="M23 211C-3 240 81 259 183 218S322 121 294 103" opacity=".58" stroke-width="2"/><path d="M23 211C-3 240 81 259 183 218" opacity=".22" stroke-width="6"/><circle cx="294" cy="103" r="5" fill="#d1e9ff"/><path d="M64 54v10m-5-5h10M260 256v12m-6-6h12M282 38v8m-4-4h8" opacity=".75"/></g>',
      detail: '<g class="portal-orbit"><ellipse cx="160" cy="160" rx="143" ry="72" transform="rotate(-27 160 160)"/><circle cx="160" cy="160" r="128" stroke-dasharray="2 11"/><path d="M60 92v16m-8-8h16M260 216v20m-10-10h20M218 48v10m-5-5h10M92 251v14m-7-7h14"/><circle fill="currentColor" cx="280" cy="91" r="4"/><circle fill="currentColor" cx="44" cy="217" r="3"/></g>'
    },
    aria: {
      page: 'aria.html', label: 'Aria', channel: 'HOLO-LAB • SCAN COMPLETE', colour: '#77f2a1',
      icon: '<path d="M9 3h6M10 3v7L4 20h16l-6-10V3M7 15h10"/>',
      world: '<defs><linearGradient id="ubt-world-aria" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#77f2a1" stop-opacity=".05"/><stop offset="1" stop-color="#77f2a1" stop-opacity=".2"/></linearGradient></defs><g class="portal-world-far"><path d="M20 36 97 104H223L300 36V284L223 216H97L20 284Z" stroke="#77f2a1" opacity=".24" fill="url(#ubt-world-aria)"/><path d="M97 104V216H223V104Z M20 36H300M20 284H300M20 104H97M223 104H300M20 216H97M223 216H300" opacity=".25"/><path d="M68 240 252 240M47 259H273M97 216 62 284M223 216 258 284M160 216V284" stroke="#91ffbc" opacity=".25"/><path d="M36 76 69 108V198L36 230Z M284 76 251 108V198L284 230Z" fill="#14392c" stroke="#7cfeb0" opacity=".68"/></g><g class="portal-world-near"><path d="M40 110h22m-22 17h22m-22 17h22m-22 17h22m-22 17h22m196-68h22m-22 17h22m-22 17h22m-22 17h22m-22 17h22" opacity=".6"/><path d="M31 75 45 61 82 98V221L45 258 31 244M289 75 275 61 238 98V221L275 258 289 244" stroke-width="2.2" opacity=".55"/><path d="M110 232H210" stroke="#d6ffe3" opacity=".55" stroke-width="3"/><path d="M109 79h13l5-5 8 10 7-5h19l5-15 9 23 8-8h27" opacity=".65"/></g>',
      detail: '<g class="portal-circuit"><path d="M28 70h47l38 38M292 70h-47l-38 38M28 250h47l38-38M292 250h-47l-38-38M160 18v56M160 302v-56"/><path d="M45 124v72l36 36m194-108v72l-36 36" stroke-dasharray="5 5"/><rect x="23" y="65" width="10" height="10"/><rect x="287" y="65" width="10" height="10"/><rect x="23" y="245" width="10" height="10"/><rect x="287" y="245" width="10" height="10"/><circle class="portal-bubble" cx="143" cy="180" r="6"/><circle class="portal-bubble portal-bubble-2" cx="169" cy="164" r="4"/><circle class="portal-bubble portal-bubble-3" cx="184" cy="190" r="5"/><path class="portal-scan" d="M44 160H276"/></g>'
    },
    shadow: {
      page: 'shadow.html', label: 'Shadow', channel: 'AEGIS • CHANNEL SECURED', colour: '#ff626d',
      icon: '<path d="m12 3 8 4v6c0 4-8 8-8 8s-8-4-8-8V7Z"/><path d="m9 12 2 2 4-4"/>',
      world: '<defs><radialGradient id="ubt-world-shadow"><stop stop-color="#5f1625" stop-opacity=".32"/><stop offset="1" stop-color="#160912" stop-opacity=".85"/></radialGradient></defs><g class="portal-world-far"><path d="M160 6 301 67V158Q301 246 160 311 19 246 19 158V67Z" fill="url(#ubt-world-shadow)" stroke="#f37680" stroke-opacity=".2"/><path d="M19 67 48 93 160 38 272 93 301 67M19 158 48 151M301 158 272 151M160 311V280M160 38V6" stroke="#ff7885" opacity=".3"/><path d="M160 38 48 93V151Q48 222 160 280V224Q89 193 89 151V121L160 88Z" fill="#5f1b29" opacity=".35"/><path d="M160 38 272 93V151Q272 222 160 280V224Q231 193 231 151V121L160 88Z" fill="#4d1724" opacity=".35"/></g><g class="portal-world-near"><path d="M19 67V158M301 67V158M160 311 106 285M160 311 214 285" stroke-width="3" stroke="#fb6876" opacity=".5"/><path d="M12 114 19 109M301 109 308 114M60 270l9-11M251 259l9 11" stroke="#ffd1d4" stroke-width="2" opacity=".7"/><path d="M160 33v-14M160 301v-14" stroke="#ffb1b9" opacity=".55"/></g>',
      detail: '<g class="portal-shield"><path d="M160 17 280 68v86c0 85-120 149-120 149S40 239 40 154V68Z"/><path d="M160 41 258 84v70c0 66-98 120-98 120S62 220 62 154V84Z" stroke-dasharray="8 5"/><path d="M160 17v42M40 68l34 25M280 68l-34 25M40 154l35 4M280 154l-35 4M160 303v-47"/><path class="portal-sparks" d="m22 103 10 15m266-15-10 15M21 217l19-9m259 9-19-9M106 29l9 18m99-18-9 18"/></g>'
    },
    links: {
      page: 'links.html', label: 'Links', channel: 'NEXUS • NETWORK LINKED', colour: '#f2c76a',
      icon: '<path d="m10 13 4-4m-6 6-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m0 6a4 4 0 0 1 6 0l-5 5a4 4 0 0 1-6 0"/>',
      world: '<defs><radialGradient id="ubt-world-links"><stop stop-color="#f2c76a" stop-opacity=".14"/><stop offset="1" stop-color="#f2c76a" stop-opacity="0"/></radialGradient></defs><g class="portal-world-far"><circle cx="160" cy="160" r="145" fill="url(#ubt-world-links)" stroke="none"/><path d="M160 19 272 58 304 160 272 262 160 301 48 262 16 160 48 58Z" opacity=".25"/><path d="M160 19 48 262 304 160 48 58 160 301 272 58 16 160 272 262Z" opacity=".15"/><ellipse cx="160" cy="160" rx="151" ry="50" transform="rotate(43 160 160)" stroke="#d8b56d" opacity=".5" stroke-dasharray="2 9"/><ellipse cx="160" cy="160" rx="151" ry="50" transform="rotate(-43 160 160)" stroke="#d8b56d" opacity=".5" stroke-dasharray="2 9"/></g><g class="portal-world-near" stroke="#ffdfa0"><path d="M16 160 69 143 109 101M304 160 251 177 211 219M48 58 109 101M272 262 211 219M160 19v57M160 301v-57" stroke-width="1.8" opacity=".58"/><g fill="#f9da91"><circle cx="16" cy="160" r="4"/><circle cx="304" cy="160" r="4"/><circle cx="48" cy="58" r="3"/><circle cx="272" cy="262" r="3"/><circle cx="160" cy="19" r="4"/><circle cx="160" cy="301" r="4"/></g></g>',
      detail: '<g class="portal-network"><ellipse cx="160" cy="160" rx="129" ry="74" transform="rotate(-37 160 160)"/><ellipse cx="160" cy="160" rx="129" ry="74" transform="rotate(37 160 160)"/><path d="M160 29v37M160 291v-37M29 160h37M291 160h-37M69 69l26 26M251 251l-26-26M69 251l26-26M251 69l-26 26"/><circle cx="160" cy="29" r="5"/><circle cx="160" cy="291" r="5"/><circle cx="29" cy="160" r="5"/><circle cx="291" cy="160" r="5"/><circle cx="69" cy="69" r="4"/><circle cx="251" cy="251" r="4"/><circle cx="69" cy="251" r="4"/><circle cx="251" cy="69" r="4"/></g>'
    }
  };

  const root = document.documentElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const getTheme = key => Object.prototype.hasOwnProperty.call(themes,key) ? themes[key] : null;
  const pageName = pathname => pathname.split('/').pop() || 'index.html';
  const isQuiet = () => motion.matches || document.hidden || root.classList.contains('motion-paused');
  const initialMatch = /^#ubt-arrive-(trigon|luna|aria|shadow|links)$/.exec(window.location.hash);
  const arrivalKey = initialMatch && pageName(window.location.pathname) === themes[initialMatch[1]].page ? initialMatch[1] : null;
  let active = null;
  let timer = 0;
  let inertRecords = [];
  let focusBefore = null;

  // Consume the navigation hint before first paint; no stored browser identity.
  if (arrivalKey) {
    try { window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); } catch (_) {}
    if (!isQuiet()) root.dataset.ubtArrival = arrivalKey;
  }

  function cleanup(restore = true) {
    window.clearTimeout(timer); timer = 0;
    if (active?.overlay) active.overlay.remove();
    for (const [node, prior] of inertRecords) node.inert = prior;
    inertRecords = [];
    active = null;
    root.classList.remove('ubt-portal-active');
    delete root.dataset.ubtArrival;
    if (restore && focusBefore?.isConnected) focusBefore.focus({preventScroll:true});
    focusBefore = null;
  }

  // Keep a protective overlay during document loading. A second click must
  // never route twice or hit a control underneath the transition.
  function navigate(animated) {
    if (!active || active.committed) return;
    active.committed = true;
    const destination = new URL(active.destination.href);
    if (animated) destination.hash = 'ubt-arrive-' + active.key;
    if (!animated) active.overlay.dataset.mode = 'waiting';
    window.clearTimeout(timer);
    // A stalled/failed navigation must not leave the current page inert forever.
    timer = window.setTimeout(() => cleanup(true), 10000);
    try { window.location.assign(destination.href); } catch (_) { cleanup(true); }
  }

  function finish() {
    if (!active) return;
    if (active.mode === 'depart') navigate(true);
    else {
      cleanup(false);
      const heading = document.querySelector('main h1, header.hero h1, h1');
      if (heading) {
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex','-1');
        heading.focus({preventScroll:true});
      }
    }
  }

  function skip() {
    if (!active) { delete root.dataset.ubtArrival; return; }
    if (active.mode === 'depart') {
      // An already-issued animated navigation cannot be issued again. Stop
      // the source animation visually while awaiting its document.
      if (active.committed) active.overlay.dataset.mode = 'waiting';
      else navigate(false);
    } else finish();
  }

  function mount(key,mode,destination,anchor) {
    const theme = getTheme(key);
    if (!theme || !document.body) return false;
    const overlay = document.createElement('div');
    overlay.className = 'ubt-portal-overlay';
    overlay.dataset.portal = key;
    overlay.dataset.mode = mode;
    overlay.setAttribute('role','dialog');
    overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-label','Entering ' + theme.label + '. Click or tap anywhere, or press Enter, Space or Escape to skip animation.');
    overlay.setAttribute('tabindex','0');
    overlay.setAttribute('aria-keyshortcuts','Enter Space Escape');
    overlay.style.setProperty('--portal-accent',theme.colour);
    overlay.style.setProperty('--portal-zoom-ms',ZOOM_MS+'ms');
    overlay.style.setProperty('--portal-flair-ms',FLAIR_MS+'ms');
    overlay.style.setProperty('--portal-arrival-ms',ARRIVAL_MS+'ms');
    // The markup is entirely static and selected by the fixed theme allowlist.
    overlay.innerHTML = '<div class="portal-field" aria-hidden="true"></div><div class="portal-tunnel" aria-hidden="true"></div><div class="portal-stage" aria-hidden="true"><svg class="portal-world" viewBox="0 0 320 320" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">' + theme.world + '</svg><svg class="portal-hud" viewBox="0 0 320 320" fill="none" stroke="currentColor" stroke-width=".75"><circle cx="160" cy="160" r="153" stroke-dasharray="3 9"/><circle cx="160" cy="160" r="142" opacity=".35"/><circle cx="160" cy="160" r="98" stroke-dasharray="1 12" opacity=".65"/><path d="M160 3v18m0 278v18M3 160h18m278 0h18M57 25H25v32m238-32h32v32M25 263v32h32m206 0h32v-32"/><path class="portal-hud-arc" stroke-width="2" d="M29 120A137 137 0 0 1 120 29M291 200a137 137 0 0 1-91 91"/></svg><svg class="portal-detail" viewBox="0 0 320 320" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">' + theme.detail + '</svg><div class="portal-glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">' + theme.icon + '</svg></div><div class="portal-caption"><span>' + theme.label + '</span><small>' + theme.channel + '</small></div></div><p class="portal-hint" aria-hidden="true">Tap anywhere to skip</p><p class="portal-wait" aria-hidden="true">Opening ' + theme.label + '…</p>';
    focusBefore = document.activeElement;
    document.body.appendChild(overlay);
    active = {key,mode,destination,overlay};
    const stage = overlay.querySelector('.portal-glyph');
    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      const width = Math.max(1,stage.offsetWidth);
      overlay.style.setProperty('--portal-dx',(rect.left+rect.width/2-overlay.clientWidth/2)+'px');
      overlay.style.setProperty('--portal-dy',(rect.top+rect.height/2-overlay.clientHeight/2)+'px');
      overlay.style.setProperty('--portal-start',Math.max(.015,Math.min(1,Math.max(rect.width,rect.height)/width)));
    }
    root.classList.add('ubt-portal-active');
    delete root.dataset.ubtArrival;
    for (const node of document.body.children) {
      if (node === overlay || node.tagName === 'SCRIPT' || node.tagName === 'STYLE') continue;
      inertRecords.push([node,node.inert]);
      node.inert = true;
    }
    // The opening link's click path never includes this newly mounted
    // overlay. Dismiss on click (not pointerdown) to avoid touch click-through.
    overlay.addEventListener('click',event => {
      event.preventDefault();
      event.stopPropagation();
      skip();
    });
    overlay.focus({preventScroll:true});
    timer = window.setTimeout(finish, mode === 'depart' ? ZOOM_MS + FLAIR_MS : ARRIVAL_MS);
    return true;
  }

  function start() {
    if (arrivalKey && !isQuiet()) {
      try { mount(arrivalKey,'arrival',null,null); } catch (_) { cleanup(false); }
    } else delete root.dataset.ubtArrival;
    for (const link of document.querySelectorAll('a[data-ubt-portal]')) {
      link.addEventListener('click',event => {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey ||
            event.altKey || (link.target && link.target !== '_self') || link.hasAttribute('download') || isQuiet()) return;
        const key = link.dataset.ubtPortal;
        const theme = getTheme(key);
        if (!theme) return;
        const destination = new URL(link.href,window.location.href);
        if (destination.origin !== window.location.origin || pageName(destination.pathname) !== theme.page ||
            destination.hash || destination.search || pageName(window.location.pathname) === theme.page) return;
        event.preventDefault();
        if (active || root.classList.contains('ubt-home-warp')) return;
        try {
          if (!mount(key,'depart',destination,link.querySelector('svg.nav-icon') || link)) window.location.assign(destination.href);
        } catch (_) {
          cleanup(false);
          window.location.assign(destination.href);
        }
      });
    }
  }
  document.addEventListener('keydown',event => {
    if (!active) return;
    if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) skip();
    } else if (event.key === 'Tab') {
      event.preventDefault();
      active.overlay.focus({preventScroll:true});
    }
  });
  const quietChange = () => { if (active && !active.committed && isQuiet()) skip(); };
  motion.addEventListener?.('change',quietChange);
  document.addEventListener('visibilitychange',quietChange);
  window.addEventListener('pagehide',() => cleanup(false));
  window.addEventListener('pageshow',event => { if (event.persisted) cleanup(false); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
