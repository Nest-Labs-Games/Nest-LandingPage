/* Nest programs: floating glass switch + seamless switching between the Mobile and Roblox pages.
   Add to each page:  <script src="../js/dock.js" data-current="mobile"></script>   (or "roblox")

   How it works: every page is a normal, complete page (good for search engines and for people without JS).
   When a page has loaded, it quietly loads the OTHER program in a hidden iframe. Pressing the switch (or any link
   to the other program) fades that iframe in and updates the address bar with history.pushState, so there is no
   reload. Inside the iframe this same script only forwards link clicks and scroll state to the parent page. */
(function () {
  var me = document.currentScript, cur = (me && me.dataset.current) || 'mobile';
  var base = new URL('../', me.src);
  var URLS = { mobile: new URL('mobilegameincubator/', base).href, roblox: new URL('robloxincubator/', base).href };
  function progOf(href) {
    var u; try { u = new URL(href, location.href); } catch (e) { return null; }
    if (u.origin !== location.origin) return null;
    if (/\/mobilegameincubator(\/|\/index\.html)?$/.test(u.pathname)) return 'mobile';
    if (/\/robloxincubator(\/|\/index\.html)?$/.test(u.pathname)) return 'roblox';
    return null;
  }
  function plainClick(e) { return !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button); }

  /* ---------- inside the hidden/overlay iframe: hand over to the parent page ---------- */
  /* only a copy preloaded by our own dock hands over; any other embed (e.g. a preview frame) shows its own dock */
  var inNestFrame = false;
  try { inNestFrame = window.parent !== window && parent.location.origin === location.origin && !!parent.document.getElementById('dock'); } catch (e) {}
  if (inNestFrame) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || !plainClick(e) || (a.target && a.target !== '_self')) return;
      var t = progOf(a.href); if (!t || t === cur) return;
      e.preventDefault(); parent.postMessage({ nest: 'switch', to: t, hash: new URL(a.href).hash }, location.origin);
    });
    var ly = scrollY;
    addEventListener('scroll', function () {
      var y = scrollY, down = y > ly + 4, up = y < ly - 4;
      if (down && y > 300) parent.postMessage({ nest: 'mini', v: true }, location.origin);
      if (up || y < 120) parent.postMessage({ nest: 'mini', v: false }, location.origin);
      ly = y;
    }, { passive: true });
    return;
  }

  /* ---------- top page: the glass dock ---------- */
  var css = '@property --nd-top{syntax:"<color>";inherits:false;initial-value:rgba(255,255,255,.72)}@property --nd-bot{syntax:"<color>";inherits:false;initial-value:rgba(255,255,255,.5)}' +
  '.nest-dock{--nd-top:rgba(255,255,255,.72);--nd-bot:rgba(255,255,255,.5);--spring:cubic-bezier(.34,1.45,.5,1);--gold:#f5b82e;--ink:#160b2e;position:fixed;left:50%;bottom:22px;z-index:2147483001;transform:translateX(-50%);display:flex;gap:2px;padding:6px;border-radius:999px;background:linear-gradient(180deg,var(--nd-top),var(--nd-bot));-webkit-backdrop-filter:blur(18px) saturate(180%);backdrop-filter:blur(18px) saturate(180%);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 0 0 1px rgba(255,255,255,.55),0 18px 44px -20px rgba(22,11,46,.35),0 1px 3px rgba(22,11,46,.06);transition:padding .45s var(--spring),box-shadow .45s,--nd-top .45s,--nd-bot .45s}' +
  '@supports (backdrop-filter:url(#nest-lg)){.nest-dock{backdrop-filter:url(#nest-lg) blur(10px) saturate(190%) brightness(1.05)}}' +
  '.nest-dock a{position:relative;z-index:1;display:flex;align-items:center;gap:9px;height:48px;padding:0 20px;border-radius:999px;font:700 15px "Plus Jakarta Sans",Manrope,Inter,system-ui,sans-serif;color:var(--ink);text-decoration:none;transition:padding .45s var(--spring),color .45s}' +
  '.nest-dock a svg{width:20px;height:20px;flex:none}' +
  '.nest-dock .lbl{display:inline-block;max-width:120px;overflow:hidden;white-space:nowrap;transition:max-width .45s var(--spring),opacity .3s}' +
  '.nest-dock .gd{width:8px;height:8px;border-radius:50%;background:var(--gold);box-shadow:0 0 0 3px rgba(245,184,46,.3);transition:opacity .3s}' +
  '.nest-dock .thumb{position:absolute;top:6px;bottom:6px;left:0;border-radius:999px;background:linear-gradient(180deg,#fff,rgba(255,255,255,.75));box-shadow:inset 0 1px 0 #fff,inset 0 -2px 6px rgba(109,40,217,.12),0 6px 18px -6px rgba(74,31,176,.45)}' +
  '.nest-dock.ready .thumb{transition:transform .6s var(--spring),width .6s var(--spring)}' +
  '.nest-dock.mini{padding:5px}.nest-dock.mini a{padding:0 14px}.nest-dock.mini .lbl{max-width:0;opacity:0}.nest-dock.mini .gd{opacity:0}' +
  /* dark glass while the Roblox page is showing: colours fade while the thumb slides */
  '.nest-dock .thumb::after{content:"";position:absolute;inset:0;border-radius:inherit;opacity:0;transition:opacity .45s;pointer-events:none}' +
  '.nest-dock .thumb::after{background:linear-gradient(135deg,#8864ee,#5a48dc)}' +
  '.nest-dock.dark .thumb::after{opacity:1}' +
  '.nest-dock.dark{--nd-top:rgba(20,12,40,.66);--nd-bot:rgba(20,12,40,.66);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),inset 0 0 0 1px rgba(255,255,255,.1),0 18px 44px -20px rgba(0,0,0,.7),0 1px 3px rgba(0,0,0,.3)}' +
  '.nest-dock.dark a{color:#f5f2ff}' +
  '.nest-dock.dark .gd{transition:opacity .3s,margin .45s var(--spring)}.nest-dock.dark.mini .gd{margin-left:-17px}.nest-dock.dark.mini .lbl{margin-left:-9px}.nest-dock.dark .lbl{transition:max-width .45s var(--spring),opacity .3s,margin .45s var(--spring)}' +
  '.nest-dock.dark .thumb{box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 6px 18px -6px rgba(0,0,0,.6)}' +
  '.nest-dock a:focus-visible{outline:3px solid #ffbe2e;outline-offset:2px}' +
  '@media(prefers-reduced-motion:reduce){.nest-dock,.nest-dock *,.nest-dock .thumb::after{transition:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var phone = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18h2"/></svg>';
  var cube = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8 20 7v10l-8 4.2L4 17V7z"/><path d="M4 7l8 4.2L20 7M12 11.2v10"/></svg>';
  var nav = document.createElement('nav'); nav.className = 'nest-dock'; nav.id = 'dock'; nav.setAttribute('aria-label', 'Nest programs');
  nav.innerHTML = '<span class="thumb" aria-hidden="true"></span>' +
    '<a href="' + URLS.mobile + '" data-p="mobile"' + (cur === 'mobile' ? ' aria-current="page"' : '') + '>' + phone + '<span class="lbl">Mobile</span></a>' +
    '<a href="' + URLS.roblox + '" data-p="roblox"' + (cur === 'roblox' ? ' aria-current="page"' : '') + '>' + cube + '<span class="lbl">Roblox</span><span class="gd" title="Applications open"></span></a>';
  var f = document.createElement('div'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:absolute;width:0;height:0';
  f.innerHTML = '<svg width="0" height="0"><defs><filter id="nest-lg" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.008 0.02" numOctaves="2" seed="3" result="n"/><feGaussianBlur in="n" stdDeviation="2" result="nb"/><feDisplacementMap in="SourceGraphic" in2="nb" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg>';
  document.body.appendChild(f); document.body.appendChild(nav);
  var th = nav.querySelector('.thumb');
  nav.classList.toggle('dark', cur === 'roblox');
  /* the Roblox page scales itself with zoom on <html>: undo it here so the dock and the other page keep their real size */
  function unzoom() {
    var z = +document.documentElement.style.zoom || 1, v = z === 1 ? '' : String(1 / z);
    nav.style.zoom = v; if (frame) frame.style.zoom = v;
  }
  function place() { var on = nav.querySelector('[aria-current=page]'); th.style.width = on.offsetWidth + 'px'; th.style.transform = 'translateX(' + on.offsetLeft + 'px)'; }
  if (window.ResizeObserver) new ResizeObserver(place).observe(nav); unzoom(); place();
  addEventListener('resize', function () { unzoom(); place(); });
  function ready() { requestAnimationFrame(function () { nav.classList.add('ready'); }); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(); ready(); }); else ready();

  /* ---------- the other program, preloaded in a hidden iframe ---------- */
  var other = cur === 'mobile' ? 'roblox' : 'mobile', shown = cur, frame = null, loaded = false, ownTitle = document.title, html = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function preload() {
    if (frame) return;
    frame = document.createElement('iframe'); frame.src = URLS[other];
    frame.title = other === 'roblox' ? 'Nest Roblox Incubator' : 'Nest Mobile Game Incubator';
    frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1;
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483000;background:' + (other === 'roblox' ? '#07050f' : '#fff') + ';opacity:0;visibility:hidden;pointer-events:none;transition:opacity ' + (reduce ? 0 : .38) + 's ease';
    frame.addEventListener('load', function () { loaded = true; setTimeout(park, 2000); });
    document.body.appendChild(frame);
    unzoom();
  }
  /* once it has loaded, stop it drawing while nobody sees it (saves battery); it keeps its place and state */
  function park() { if (shown !== other && frame) frame.style.display = 'none'; }
  function startPreload() { setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(preload, { timeout: 1500 }); else preload(); }, 400); }
  if (document.readyState === 'complete') startPreload(); else addEventListener('load', startPreload);
  var kids = function () { return Array.prototype.filter.call(document.body.children, function (el) { return el !== nav && el !== frame; }); };

  function setCurrent(p) {
    nav.querySelectorAll('a').forEach(function (a) { if (a.dataset.p === p) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    nav.classList.toggle('dark', p === 'roblox');
    place(); nav.classList.remove('mini');
  }
  /* tell a page it is being shown or covered (the Roblox page restarts its tower and pauses video) */
  function tell(win, type, hash) {
    try { win.dispatchEvent(new win.CustomEvent(type, { detail: { hash: hash || '' } })); } catch (e) {}
  }
  function switchTo(to, push, hash) {
    if (to === shown) return;
    if (!loaded) { location.href = URLS[to] + (hash || ''); return; }   /* not ready yet: normal page change */
    shown = to; setCurrent(to);
    if (to === other) {
      frame.style.display = 'block';
      try { frame.contentWindow.dispatchEvent(new Event('resize')); } catch (e) {}
      tell(window, 'nest:hide');
      tell(frame.contentWindow, 'nest:show', hash);
      void frame.offsetWidth;
      frame.style.visibility = 'visible'; frame.style.pointerEvents = 'auto'; frame.style.opacity = '1';
      frame.setAttribute('aria-hidden', 'false'); frame.tabIndex = 0;
      html.style.overflow = 'hidden'; kids().forEach(function (el) { el.inert = true; });
      try { document.title = frame.contentDocument.title || document.title; if (hash) { var t = frame.contentDocument.querySelector(hash); t && t.scrollIntoView(); } } catch (e) {}
    } else {
      frame.style.opacity = '0'; frame.style.pointerEvents = 'none'; frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1;
      html.style.overflow = ''; kids().forEach(function (el) { el.inert = false; });
      document.title = ownTitle;
      tell(frame.contentWindow, 'nest:hide');
      tell(window, 'nest:show', hash);
      if (hash) { var h = hash && document.querySelector(hash); h && h.scrollIntoView(); }
      setTimeout(function () { if (shown !== other) { frame.style.visibility = 'hidden'; park(); } }, reduce ? 0 : 420);
    }
    if (push) history.pushState({ nest: to }, '', URLS[to] + (hash || ''));
    if (window.gtag) { try { gtag('event', 'page_view', { page_location: URLS[to], page_title: document.title }); } catch (e) {} }
  }
  /* any link to the other program (the dock, banners, nav links) switches in place */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || !plainClick(e) || (a.target && a.target !== '_self')) return;
    var t = progOf(a.href); if (!t) return;
    var hash = new URL(a.href).hash;
    if (t === shown && !hash) { e.preventDefault(); return; }
    if (t !== shown) { e.preventDefault(); switchTo(t, true, hash); }
  });
  addEventListener('message', function (e) {
    if (e.origin !== location.origin || !frame || e.source !== frame.contentWindow) return;
    var d = e.data || {};
    if (d.nest === 'switch' && (d.to === 'mobile' || d.to === 'roblox')) switchTo(d.to, true, d.hash);
    if (d.nest === 'mini' && shown === other) nav.classList.toggle('mini', !!d.v);
  });
  addEventListener('popstate', function () { switchTo(progOf(location.href) || cur, false); });
  addEventListener('pageshow', function (e) { if (e.persisted) switchTo(progOf(location.href) || cur, false); });

  var lastY = scrollY;
  addEventListener('scroll', function () {
    if (shown !== cur) return;
    var y = scrollY, down = y > lastY + 4, up = y < lastY - 4;
    if (down && y > 300) nav.classList.add('mini');
    if (up || y < 120) nav.classList.remove('mini');
    lastY = y;
  }, { passive: true });
})();
