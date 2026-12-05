/* Original decorative page portals. Only a transient, allowlisted URL fragment
   carries the entrance effect across documents. No tracking or storage. */
(() => {
  'use strict';
  const ZOOM_MS = 2000;
  const FLAIR_MS = 1000;
  const ARRIVAL_MS = 2000;
  const themes = {
    trigon: {
      page: 'trigon-challenge.html', label: 'Trigon', colour: '#f2c76a',
      icon: '<path d="M12 3 22 21H2Z"/><path d="m12 9 4 8H8Z"/>',
      detail: '<g class="portal-orbit"><circle cx="160" cy="160" r="130"/><circle cx="160" cy="160" r="113" stroke-dasharray="3 8"/><path d="M160 30 273 225H47Z"/><path d="M160 290 47 95H273Z" opacity=".5"/><circle class="portal-blue" cx="160" cy="30" r="6"/><circle class="portal-green" cx="273" cy="225" r="6"/><circle class="portal-red" cx="47" cy="225" r="6"/></g>'
    },
    luna: {
      page: 'luna.html', label: 'Luna', colour: '#9acbff',
      icon: '<path d="M20.7 13A9 9 0 0 1 11 3.3 9 9 0 1 0 20.7 13Z"/>',
      detail: '<g class="portal-orbit"><ellipse cx="160" cy="160" rx="143" ry="72" transform="rotate(-27 160 160)"/><circle cx="160" cy="160" r="128" stroke-dasharray="2 11"/><path d="M60 92v16m-8-8h16M260 216v20m-10-10h20M218 48v10m-5-5h10M92 251v14m-7-7h14"/><circle fill="currentColor" cx="280" cy="91" r="4"/><circle fill="currentColor" cx="44" cy="217" r="3"/></g>'
    },
    aria: {
      page: 'aria.html', label: 'Aria', colour: '#77f2a1',
      icon: '<path d="M9 3h6M10 3v7L4 20h16l-6-10V3M7 15h10"/>',
      detail: '<g class="portal-circuit"><path d="M28 70h47l38 38M292 70h-47l-38 38M28 250h47l38-38M292 250h-47l-38-38M160 18v56M160 302v-56"/><path d="M45 124v72l36 36m194-108v72l-36 36" stroke-dasharray="5 5"/><rect x="23" y="65" width="10" height="10"/><rect x="287" y="65" width="10" height="10"/><rect x="23" y="245" width="10" height="10"/><rect x="287" y="245" width="10" height="10"/><circle class="portal-bubble" cx="143" cy="180" r="6"/><circle class="portal-bubble portal-bubble-2" cx="169" cy="164" r="4"/><circle class="portal-bubble portal-bubble-3" cx="184" cy="190" r="5"/><path class="portal-scan" d="M44 160H276"/></g>'
    },
    shadow: {
      page: 'shadow.html', label: 'Shadow', colour: '#ff626d',
      icon: '<path d="m12 3 8 4v6c0 4-8 8-8 8s-8-4-8-8V7Z"/><path d="m9 12 2 2 4-4"/>',
      detail: '<g class="portal-shield"><path d="M160 17 280 68v86c0 85-120 149-120 149S40 239 40 154V68Z"/><path d="M160 41 258 84v70c0 66-98 120-98 120S62 220 62 154V84Z" stroke-dasharray="8 5"/><path d="M160 17v42M40 68l34 25M280 68l-34 25M40 154l35 4M280 154l-35 4M160 303v-47"/><path class="portal-sparks" d="m22 103 10 15m266-15-10 15M21 217l19-9m259 9-19-9M106 29l9 18m99-18-9 18"/></g>'
    },
    links: {
      page: 'links.html', label: 'Links', colour: '#f2c76a',
      icon: '<path d="m10 13 4-4m-6 6-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m0 6a4 4 0 0 1 6 0l-5 5a4 4 0 0 1-6 0"/>',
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

  function finish() {
    if (!active) return;
    if (active.mode === 'depart') {
      if (active.committed) return;
      active.committed = true;
      const destination = new URL(active.destination.href);
      destination.hash = 'ubt-arrive-' + active.key;
      window.clearTimeout(timer);
      const button = active.overlay.querySelector('.portal-skip');
      button.disabled = true;
      button.textContent = 'Opening page…';
      // A stalled/failed navigation must not leave the current page inert forever.
      timer = window.setTimeout(() => cleanup(true), 10000);
      try { window.location.assign(destination.href); } catch (_) { cleanup(true); }
    } else {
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
    if (active.committed) return;
    const destination = active.mode === 'depart' ? active.destination.href : null;
    if (destination) { cleanup(false); window.location.assign(destination); }
    else finish();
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
    overlay.setAttribute('aria-label','Entering ' + theme.label);
    overlay.style.setProperty('--portal-accent',theme.colour);
    // The markup is entirely static and selected by the fixed theme allowlist.
    overlay.innerHTML = '<div class="portal-field" aria-hidden="true"></div><div class="portal-stage" aria-hidden="true"><svg class="portal-detail" viewBox="0 0 320 320" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">' + theme.detail + '</svg><div class="portal-glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">' + theme.icon + '</svg></div><div class="portal-caption">' + theme.label + '</div></div><button class="portal-skip" type="button">Skip transition</button>';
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
    const button = overlay.querySelector('.portal-skip');
    button.addEventListener('click',skip);
    button.focus({preventScroll:true});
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
    if (event.key === 'Escape') { event.preventDefault(); skip(); }
    else if (event.key === 'Tab') { event.preventDefault(); active.overlay.querySelector('.portal-skip').focus(); }
  });
  const quietChange = () => { if (active && !active.committed && isQuiet()) skip(); };
  motion.addEventListener?.('change',quietChange);
  document.addEventListener('visibilitychange',quietChange);
  window.addEventListener('pagehide',() => cleanup(false));
  window.addEventListener('pageshow',event => { if (event.persisted) cleanup(false); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
