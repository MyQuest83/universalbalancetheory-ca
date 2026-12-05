/* A short, decorative return to the homepage. No storage, tracking or network API. */
(() => {
  'use strict';
  const links = document.querySelectorAll('a[data-home-warp]');
  if (!links.length) return;
  let pending = false;
  let timer = 0;
  const reset = () => {
    window.clearTimeout(timer);
    pending = false;
    document.documentElement.classList.remove('ubt-home-warp');
  };
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const link of links) {
    link.addEventListener('click', event => {
      // Preserve ordinary browser navigation, modified clicks and accessibility.
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey || (link.target && link.target !== '_self') ||
          link.hasAttribute('download') || reduceMotion()) return;
      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin || destination.hash !== '#home-return') return;
      event.preventDefault();
      if (pending) return;
      pending = true;
      document.documentElement.classList.add('ubt-home-warp');
      timer = window.setTimeout(() => {
        window.location.assign(destination.href);
      }, 380);
    });
  }
  // A back/forward-cache restoration must never restore a darkened page.
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', reset);
})();
