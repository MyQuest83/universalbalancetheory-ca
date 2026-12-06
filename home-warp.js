/* A short, decorative return to the homepage. No storage, tracking or network API. */
(() => {
  'use strict';
  const links = document.querySelectorAll('a[data-home-warp]');
  if (!links.length) return;
  const root = document.documentElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = null;
  let timer = 0;
  let inertRecords = [];
  const reset = (restore = false) => {
    window.clearTimeout(timer);
    if (active?.overlay) active.overlay.remove();
    for (const [node, prior] of inertRecords) node.inert = prior;
    inertRecords = [];
    const before = active?.focusBefore;
    active = null;
    root.classList.remove('ubt-home-warp');
    if (restore && before?.isConnected) before.focus({preventScroll:true});
  };
  const isQuiet = () => motion.matches || document.hidden || root.classList.contains('motion-paused');
  const navigate = () => {
    if (!active || active.committed) return;
    active.committed = true;
    window.clearTimeout(timer);
    // Protect the page during navigation; always fail open if loading stalls.
    timer = window.setTimeout(() => reset(true),10000);
    try { window.location.assign(active.destination.href); } catch (_) { reset(true); }
  };
  const dismiss = () => {
    if (!active) return;
    active.overlay.dataset.mode = 'waiting';
    navigate();
  };
  for (const link of links) {
    link.addEventListener('click', event => {
      // Preserve ordinary browser navigation, modified clicks and accessibility.
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey || (link.target && link.target !== '_self') ||
          link.hasAttribute('download') || isQuiet()) return;
      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin || destination.hash !== '#home-return') return;
      event.preventDefault();
      if (active || root.classList.contains('ubt-portal-active')) return;
      try {
        const overlay = document.createElement('div');
        overlay.className = 'ubt-home-warp-shield';
        overlay.dataset.mode = 'depart';
        overlay.setAttribute('role','dialog');
        overlay.setAttribute('aria-modal','true');
        overlay.setAttribute('aria-label','Returning to the homepage. Click or tap anywhere, or press Enter, Space or Escape to skip animation.');
        overlay.setAttribute('tabindex','0');
        overlay.setAttribute('aria-keyshortcuts','Enter Space Escape');
        active = {destination,overlay,focusBefore:document.activeElement};
        document.body.appendChild(overlay);
        root.classList.add('ubt-home-warp');
        for (const node of document.body.children) {
          if (node === overlay || node.tagName === 'SCRIPT' || node.tagName === 'STYLE') continue;
          inertRecords.push([node,node.inert]);
          node.inert = true;
        }
        overlay.addEventListener('click',e => {
          e.preventDefault();
          e.stopPropagation();
          dismiss();
        });
        overlay.focus({preventScroll:true});
        timer = window.setTimeout(navigate,380);
      } catch (_) { reset(false); window.location.assign(destination.href); }
    });
  }
  document.addEventListener('keydown',event => {
    if (!active) return;
    if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) dismiss();
    } else if (event.key === 'Tab') {
      event.preventDefault();
      active.overlay.focus({preventScroll:true});
    }
  });
  const quietChange = () => { if (active && isQuiet()) dismiss(); };
  motion.addEventListener?.('change',quietChange);
  document.addEventListener('visibilitychange',quietChange);
  // A back/forward-cache restoration must never restore a darkened page.
  window.addEventListener('pagehide',() => reset());
  window.addEventListener('pageshow',event => { if (event.persisted) reset(); });
})();
