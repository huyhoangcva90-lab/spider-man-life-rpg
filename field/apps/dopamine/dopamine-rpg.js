// Dialog focus handling belongs to presentation; save/roll/sync functions remain in index.html.
(() => {
  'use strict';
  document.documentElement.toggleAttribute('data-spider-embed', new URLSearchParams(location.search).get('spiderEmbed') === '1');
  const lifetime = new AbortController();
  let active = null, returnFocus = null;
  const selector = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]';
  const controls = node => [...node.querySelectorAll(selector)].filter(el => el.getClientRects().length);
  const sync = () => {
    const next = [...document.querySelectorAll('.sh-ov.on, .as-ov.on')].at(-1) || null;
    if (next === active) return;
    const previousFocus = returnFocus;
    active = next;
    if (!active) {
      document.getElementById('app').inert = false;
      returnFocus = null;
      if (previousFocus?.isConnected) previousFocus.focus({preventScroll: true});
      return;
    }
    returnFocus = document.activeElement;
    const content = active.querySelector('.sheet, .as');
    content.setAttribute('role', 'dialog');
    content.setAttribute('aria-modal', 'true');
    content.setAttribute('aria-label', active.querySelector('.sh-title, .as-lbl')?.textContent.trim() || 'Tuỳ chọn hoạt động');
    content.tabIndex = -1;
    document.getElementById('app').inert = true;
    (controls(content)[0] || content).focus();
  };
  const observer = new MutationObserver(sync);
  observer.observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ['class']});
  document.addEventListener('keydown', event => {
    if (!active) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      const cancel = active.querySelector('.as-cancel, .btn-ghost');
      if (cancel) cancel.click();
      else active.classList.remove('on');
    } else if (event.key === 'Tab') {
      const list = controls(active), first = list[0], last = list.at(-1);
      if (!first) {event.preventDefault(); return;}
      if (event.shiftKey && (document.activeElement === first || !active.contains(document.activeElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !active.contains(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
    }
  }, {signal: lifetime.signal});
  window.addEventListener('pagehide', () => {observer.disconnect(); lifetime.abort();}, {once: true});
})();
