/* ============================================================================
   ITPURA Pitch Deck · deck.js
   交互：翻页 / 深链 #pN / 键盘 / 点击左右翻页区 / 触屏左右滑 / 焦点与 inert /
        #live 播报 / 10 段进度 / 演讲者视图（?view=presenter + 同源同步 + 计时）/
        ?print=1 全部页 + 屏幕备注附页 / 演示入口占位提示 / 舞台等比缩放
   零依赖、零外部请求；无 JS 时 index.html 依 CSS 顺序展示 10 页静态内容。
   ============================================================================ */
(function () {
  'use strict';
  var D = window.SLIDES_DATA;
  if (!D || !D.slides || !D.slides.length) return;
  var slides = D.slides;
  var N = slides.length;
  var TOTAL_MS = (D.meta.totalSec || 427) * 1000;
  var LIMIT_MS = (D.meta.limitSec || 432) * 1000;
  var WIN_ID = 'w' + Math.random().toString(36).slice(2, 10);
  var STORE_KEY = 'itpura-deck-slide';

  var params = new URLSearchParams(location.search);
  var presenterMode = params.get('view') === 'presenter';
  var printMode = params.has('print');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(n) { n = parseInt(n, 10); if (isNaN(n)) return 1; return Math.min(N, Math.max(1, n)); }

  var frames = $$('.frame');
  var slideEls = $$('.slide');
  var stage = $('#stage');
  var viewport = $('#viewport');
  var controls = $('#controls');
  var prevBtn = $('#prevBtn');
  var nextBtn = $('#nextBtn');
  var pageIndicator = $('#pageIndicator');
  var dotsWrap = $('#dots');
  var dots = $$('.dot');
  var liveEl = $('#live');
  var presenterLink = $('#presenterLink');
  var popupNotice = $('#popupNotice');
  var demoToast = $('#demoToast');
  var printNotes = $('#printNotes');
  var presenterEl = $('#presenter');

  var cur = 1;
  var ready = false;

  /* ------------------------------------------------------------------ scale */
  function fit() {
    if (presenterMode || printMode) return;
    var vw = document.documentElement.clientWidth || window.innerWidth;
    var vh = window.innerHeight;
    var narrow = vw < 700;
    document.body.classList.toggle('is-narrow', narrow);
    var k = narrow ? vw / 1280 : Math.min(vw / 1280, vh / 720);
    document.documentElement.style.setProperty('--fit', String(Math.max(0.05, k)));
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);

  /* ------------------------------------------------------------ hash / state */
  function parseHash() {
    var raw = '';
    try { raw = decodeURIComponent(location.hash || ''); } catch (e) { raw = location.hash || ''; }
    raw = raw.replace(/^#/, '');
    if (!raw) return null;
    var m = /^p(\d+)$/i.exec(raw);
    if (!m) return null;
    return clamp(parseInt(m[1], 10));
  }
  function hashFor(n) { return '#p' + n; }
  function setHashReplace(n) {
    if (location.hash !== hashFor(n)) {
      try { history.replaceState(null, '', location.pathname + location.search + hashFor(n)); } catch (e) { /* file:// fallback */ }
    }
  }
  function setHashPush(n) {
    if (location.hash !== hashFor(n)) {
      try { history.pushState(null, '', location.pathname + location.search + hashFor(n)); } catch (e) { location.hash = hashFor(n); }
    }
  }
  function readStored() {
    try {
      var d = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (d && typeof d.n === 'number') return clamp(d.n);
    } catch (e) { /* ignore */ }
    return null;
  }

  /* --------------------------------------------------------------- broadcast */
  var bc = null;
  try { if ('BroadcastChannel' in window) bc = new BroadcastChannel('itpura-deck'); } catch (e) { bc = null; }
  function broadcast(n) {
    if (!ready) return;
    var msg = { type: 'slide', n: n, from: WIN_ID, ts: Date.now() };
    if (bc) { try { bc.postMessage(msg); } catch (e) { /* ignore */ } }
    try { localStorage.setItem(STORE_KEY, JSON.stringify(msg)); } catch (e) { /* ignore */ }
  }
  function onRemote(msg) {
    if (!msg || msg.type !== 'slide' || msg.from === WIN_ID) return;
    var n = clamp(msg.n);
    if (n === cur) return;
    if (presenterMode) {
      render(n, { focus: false, announce: true, push: false, remote: true });
      setHashReplace(n);
    } else if (!printMode) {
      render(n, { focus: false, announce: true, push: false, remote: true });
      setHashReplace(n);
    }
  }
  if (bc) { bc.onmessage = function (e) { onRemote(e.data); }; }
  window.addEventListener('storage', function (e) {
    if (e.key !== STORE_KEY || !e.newValue) return;
    try { onRemote(JSON.parse(e.newValue)); } catch (err) { /* ignore */ }
  });

  /* ----------------------------------------------------------------- render */
  function setLive(n) {
    if (!liveEl) return;
    liveEl.textContent = '第 ' + n + ' 页，共 ' + N + ' 页：' + slides[n - 1].title;
  }
  function updateControls() {
    if (pageIndicator) pageIndicator.textContent = pad2(cur) + ' / ' + pad2(N);
    if (prevBtn) prevBtn.disabled = cur === 1;
    if (nextBtn) nextBtn.disabled = cur === N;
    for (var i = 0; i < dots.length; i++) {
      dots[i].setAttribute('aria-current', (i + 1 === cur) ? 'step' : 'false');
    }
  }
  function contentOverflows(sec) {
    var c = sec.querySelector('.s-content');
    if (!c) return false;
    if (c.scrollHeight > c.clientHeight + 1) return true;
    var cr = c.getBoundingClientRect();
    var k = (sec.getBoundingClientRect().width || 1280) / 1280;
    var tol = Math.max(1.5, 1.5 * k);
    var kids = c.querySelectorAll('*');
    for (var i = 0; i < kids.length; i++) {
      var r = kids[i].getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && (r.bottom > cr.bottom + tol || r.right > cr.right + tol || r.top < cr.top - tol || r.left < cr.left - tol)) return true;
    }
    return false;
  }
  function applyTight() {
    if (presenterMode || printMode) return;
    var sec = $('#p' + cur);
    if (!sec) return;
    sec.classList.remove('is-tight');
    if (contentOverflows(sec)) sec.classList.add('is-tight');
  }
  function focusActiveTitle() {
    var sec = $('#p' + cur);
    if (!sec) return;
    var h = sec.querySelector('.slide-title');
    if (h) { try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); } }
  }
  function render(n, opts) {
    opts = opts || {};
    n = clamp(n);
    var changed = n !== cur;
    cur = n;
    if (!presenterMode && !printMode) {
      for (var i = 0; i < frames.length; i++) {
        var on = (i + 1 === n);
        var sec = slideEls[i];
        frames[i].classList.toggle('is-active', on);
        sec.classList.toggle('is-active', on);
        if (on) {
          sec.removeAttribute('inert');
          sec.removeAttribute('aria-hidden');
        } else {
          sec.setAttribute('inert', '');
          sec.setAttribute('aria-hidden', 'true');
        }
      }
    }
    updateControls();
    if (!presenterMode && !printMode) applyTight();
    if (presenterMode) renderPresenter(n);
    if (opts.announce || (changed && ready)) setLive(n);
    if (opts.push) setHashPush(n);
    if (opts.focus && !presenterMode && !printMode) focusActiveTitle();
    if (changed && !opts.remote && ready) broadcast(n);
  }
  function navigate(target, opts) {
    opts = opts || {};
    var n = clamp(target);
    var focus = (opts.focus !== false);
    var push = (opts.push !== false);
    if (n === cur) {
      if (push && !presenterMode && !printMode) setHashPush(n);
      return;
    }
    if (presenterMode) {
      render(n, { focus: false, announce: true, push: false, remote: false });
      setHashReplace(n);
    } else if (!printMode) {
      render(n, { focus: focus, announce: true, push: push, remote: false });
    }
  }

  /* ------------------------------------------------------------------ dots */
  if (dotsWrap) {
    dotsWrap.innerHTML = '';
    slides.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dot';
      b.setAttribute('data-n', String(s.n));
      b.setAttribute('aria-label', '第 ' + s.n + ' 页：' + s.title);
      b.setAttribute('aria-current', 'false');
      b.addEventListener('click', function () { navigate(s.n, { focus: true, push: true }); });
      dotsWrap.appendChild(b);
    });
  }
  dots = $$('.dot');
  if (prevBtn) prevBtn.addEventListener('click', function () { navigate(cur - 1, { focus: true, push: true }); });
  if (nextBtn) nextBtn.addEventListener('click', function () { navigate(cur + 1, { focus: true, push: true }); });

  /* -------------------------------------------------------- stage click zones */
  if (stage) {
    stage.addEventListener('click', function (e) {
      if (presenterMode || printMode) return;
      if (e.defaultPrevented || e.button !== 0) return;
      var t = e.target;
      if (t && t.closest && t.closest('a, button, input, select, textarea, [contenteditable], [role="button"], [data-no-nav]')) return;
      var sel = '';
      try { sel = (window.getSelection && window.getSelection().toString()) || ''; } catch (err) { sel = ''; }
      if (sel.trim().length > 0) return;
      var rect = stage.getBoundingClientRect();
      if (!rect.width) return;
      var rel = (e.clientX - rect.left) / rect.width;
      if (rel <= 0.12) navigate(cur - 1, { focus: true, push: true });
      else if (rel >= 0.88) navigate(cur + 1, { focus: true, push: true });
    });
  }

  /* -------------------------------------------------------------- touch swipe */
  var touchStart = null;
  if (stage) {
    stage.addEventListener('touchstart', function (e) {
      if (presenterMode || printMode) return;
      if (!e.touches || e.touches.length !== 1) { touchStart = null; return; }
      touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (presenterMode || printMode || !touchStart) { touchStart = null; return; }
      var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
      if (!t) { touchStart = null; return; }
      var dx = t.clientX - touchStart.x;
      var dy = t.clientY - touchStart.y;
      var dt = Date.now() - touchStart.t;
      touchStart = null;
      if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && dt < 1200) {
        if (dx < 0) navigate(cur + 1, { focus: true, push: true });
        else navigate(cur - 1, { focus: true, push: true });
      }
    }, { passive: true });
    stage.addEventListener('touchcancel', function () { touchStart = null; }, { passive: true });
  }

  /* -------------------------------------------------------------- keyboard */
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (printMode) return;
    var onButtonLike = !!(t && t.closest && t.closest('button, a, summary, [role="button"]'));
    var k = e.key;
    if (presenterMode) {
      if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); navigate(cur + 1, { focus: false, push: false }); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); navigate(cur - 1, { focus: false, push: false }); }
      else if (k === 'Home') { e.preventDefault(); navigate(1, { focus: false, push: false }); }
      else if (k === 'End') { e.preventDefault(); navigate(N, { focus: false, push: false }); }
      else if (k === ' ') { if (onButtonLike) return; e.preventDefault(); navigate(cur + 1, { focus: false, push: false }); }
      return;
    }
    if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); navigate(cur + 1, { focus: true, push: true }); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); navigate(cur - 1, { focus: true, push: true }); }
    else if (k === 'Home') { e.preventDefault(); navigate(1, { focus: true, push: true }); }
    else if (k === 'End') { e.preventDefault(); navigate(N, { focus: true, push: true }); }
    else if (k === ' ' || k === 'Spacebar') {
      if (onButtonLike) return; /* let focused buttons/links activate natively */
      e.preventDefault();
      navigate(cur + 1, { focus: true, push: true });
    }
  });

  /* ------------------------------------------------------- history / hash */
  function onHashEvent() {
    if (printMode) return;
    var n = parseHash();
    if (presenterMode) {
      var target = (n === null) ? cur : n;
      if (n === null) setHashReplace(cur);
      if (target !== cur) navigate(target, { focus: false, push: false });
      return;
    }
    var want = (n === null) ? 1 : n;
    if (location.hash !== hashFor(want)) setHashReplace(want);
    if (want !== cur) render(want, { focus: true, announce: true, push: false, remote: false });
  }
  window.addEventListener('popstate', onHashEvent);
  window.addEventListener('hashchange', onHashEvent);

  /* ----------------------------------------------------- skip links (no hash) */
  $$('[data-skip]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var el = document.getElementById(a.getAttribute('data-skip'));
      if (el) { try { el.focus({ preventScroll: false }); } catch (err) { el.focus(); } }
    });
  });

  /* ----------------------------------------------------- presenter link/popup */
  if (presenterLink) {
    presenterLink.addEventListener('click', function () {
      var url = location.pathname + '?view=presenter' + hashFor(cur);
      var w = null;
      try { w = window.open(url, 'itpura_presenter', 'width=1280,height=860'); } catch (err) { w = null; }
      if (!w) {
        if (popupNotice) popupNotice.hidden = false;
        if (liveEl) liveEl.textContent = '新窗口被拦截，无法打开演讲者视图。可打开打印版查看全部页与备注附页。';
      } else {
        if (popupNotice) popupNotice.hidden = true;
        try { w.focus(); } catch (err) { /* ignore */ }
      }
    });
  }

  /* -------------------------------------------------- demo placeholder toast */
  var toastTimer = null;
  function showToast(html) {
    if (!demoToast) return;
    demoToast.innerHTML = html;
    demoToast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { demoToast.hidden = true; }, 6000);
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var btn = t.closest('[data-action]');
    if (!btn) return;
    var act = btn.getAttribute('data-action');
    if (act === 'next') {
      e.preventDefault();
      navigate(cur + 1, { focus: true, push: true });
    } else if (act === 'demo-config') {
      e.preventDefault();
      showToast('<strong>演示占位</strong>：正式发布时此处打开 ITPURA 配置器；本原型不收集任何信息，也没有真实电话 / 邮箱 / 微信。');
    }
  });

  /* ====================================================================
     PRESENTER VIEW
     ==================================================================== */
  var elPresTitle, elPresKicker, elPresHook, elPresScript, elPresTransition, elPresNextTitle;
  var elPresPage, elPresPageNum, elPresPrev, elPresNext, elClock, elPageTime, elTotalTime;
  var elProgress, elProgressFill, timerStart, timerPause, timerReset;
  if (presenterMode) {
    elPresTitle = $('#presTitle'); elPresKicker = $('#presKicker');
    elPresHook = $('#presHook'); elPresScript = $('#presScript'); elPresTransition = $('#presTransition');
    elPresNextTitle = $('#presNextTitle'); elPresPage = $('#presPage'); elPresPageNum = $('#presPageNum');
    elPresPrev = $('#presPrev'); elPresNext = $('#presNext');
    elClock = $('#presClock'); elPageTime = $('#presPageTime'); elTotalTime = $('#presTotalTime');
    elProgress = $('#presProgress'); elProgressFill = $('#presProgressFill');
    timerStart = $('#timerStart'); timerPause = $('#timerPause'); timerReset = $('#timerReset');
  }
  var running = false, timerId = null, lastTick = 0, pageElapsed = 0, totalElapsed = 0, presShown = 0;

  function fmt(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function densityLabel(d) { return d === 'low' ? '低' : (d === 'mid' ? '中' : '高'); }

  function renderPresenter(n) {
    if (!elPresTitle) return;
    var s = slides[n - 1];
    if (n !== presShown) {
      pageElapsed = 0;
      presShown = n;
      lastTick = Date.now();
    }
    var tlines = (window.innerWidth < 520 && s.titleLinesM) ? s.titleLinesM : (s.titleLines || [s.title]);
    elPresTitle.textContent = '';
    for (var ti = 0; ti < tlines.length; ti++) {
      if (ti) elPresTitle.appendChild(document.createElement('br'));
      elPresTitle.appendChild(document.createTextNode(tlines[ti]));
    }
    elPresKicker.textContent = '第 ' + n + ' 页 · ' + s.typeLabel + ' · ' + densityLabel(s.density) + '密度 · 本页预算 ' + s.sec + ' 秒 · 累计预算 ' + s.cum + ' 秒';
    elPresHook.textContent = s.notes.hook;
    elPresScript.textContent = s.notes.script;
    elPresTransition.textContent = s.notes.transition;
    var next = slides[n];
    elPresNextTitle.textContent = next ? (pad2(next.n) + ' / ' + pad2(N) + ' · ' + next.title) : '（已是最后一页）';
    elPresPage.textContent = pad2(n) + ' / ' + pad2(N);
    elPresPageNum.textContent = pad2(n) + ' / ' + pad2(N);
    if (elPresPrev) elPresPrev.disabled = (n === 1);
    if (elPresNext) elPresNext.disabled = (n === N);
    updateTimerUI();
  }
  function updateTimerUI() {
    if (!elClock) return;
    var s = slides[cur - 1];
    elClock.textContent = fmt(totalElapsed);
    elPageTime.textContent = fmt(pageElapsed) + ' / ' + fmt(s.sec * 1000);
    elTotalTime.textContent = fmt(totalElapsed) + ' / ' + fmt(TOTAL_MS);
    elPageTime.classList.toggle('is-over', pageElapsed > s.sec * 1000);
    elTotalTime.classList.toggle('is-over', totalElapsed > LIMIT_MS);
    elTotalTime.classList.toggle('is-warn', totalElapsed > TOTAL_MS && totalElapsed <= LIMIT_MS);
    elProgress.classList.toggle('is-over', totalElapsed > LIMIT_MS);
    var pct = Math.min(100, totalElapsed / LIMIT_MS * 100);
    elProgressFill.style.width = pct.toFixed(2) + '%';
    elProgress.setAttribute('aria-valuenow', String(Math.round(totalElapsed / 1000)));
    elProgress.setAttribute('aria-valuetext', fmt(totalElapsed) + '，硬上限 ' + fmt(LIMIT_MS));
  }
  function tick() {
    var now = Date.now();
    var dt = now - lastTick;
    lastTick = now;
    if (dt < 0) dt = 0;
    pageElapsed += dt;
    totalElapsed += dt;
    updateTimerUI();
  }
  function startTimer() {
    if (running || !timerStart) return;
    running = true;
    lastTick = Date.now();
    timerId = setInterval(tick, 200);
    timerStart.disabled = true;
    timerPause.disabled = false;
  }
  function pauseTimer() {
    if (!running) return;
    tick();
    running = false;
    if (timerId) { clearInterval(timerId); timerId = null; }
    timerStart.disabled = false;
    timerPause.disabled = true;
  }
  function resetTimer() {
    if (running) {
      running = false;
      if (timerId) { clearInterval(timerId); timerId = null; }
    }
    pageElapsed = 0;
    totalElapsed = 0;
    lastTick = Date.now();
    timerStart.disabled = false;
    timerPause.disabled = true;
    updateTimerUI();
  }
  if (presenterMode) {
    timerStart.addEventListener('click', startTimer);
    timerPause.addEventListener('click', pauseTimer);
    timerReset.addEventListener('click', resetTimer);
    elPresPrev.addEventListener('click', function () { navigate(cur - 1, { focus: false, push: false }); });
    elPresNext.addEventListener('click', function () { navigate(cur + 1, { focus: false, push: false }); });
    window.addEventListener('resize', function () { if (presenterMode) renderPresenter(cur); });
  }

  /* ====================================================================
     PRINT MODE (?print=1)
     ==================================================================== */
  function enterPrintMode() {
    document.body.classList.add('print-mode');
    if (viewport) viewport.removeAttribute('hidden');
    if (presenterEl) presenterEl.hidden = true;
    slideEls.forEach(function (sec) {
      sec.classList.add('is-active');
      sec.removeAttribute('inert');
      sec.removeAttribute('aria-hidden');
    });
    if (printNotes) printNotes.hidden = false;
    var controlsEl = $('#controls');
    if (controlsEl) controlsEl.hidden = true;
  }

  /* ====================================================================
     INIT
     ==================================================================== */
  if (printMode) {
    enterPrintMode();
    cur = parseHash() || 1;
    ready = true;
    document.documentElement.setAttribute('data-deck-ready', '1');
    return;
  }

  if (presenterMode) {
    document.body.classList.add('presenter-mode');
    if (viewport) viewport.hidden = true;
    if (presenterEl) presenterEl.hidden = false;
    var p0 = parseHash();
    var pstart = p0 !== null ? p0 : (readStored() || 1);
    if (location.hash !== hashFor(pstart)) setHashReplace(pstart);
    cur = pstart;
    updateControls();
    renderPresenter(pstart);
    setLive(pstart);
    ready = true;
    document.documentElement.setAttribute('data-deck-ready', '1');
    return;
  }

  /* normal deck */
  fit();
  var rawHash = '';
  try { rawHash = decodeURIComponent(location.hash || '').replace(/^#/, ''); } catch (e) { rawHash = (location.hash || '').replace(/^#/, ''); }
  var initial = parseHash();
  var start = (initial === null) ? 1 : initial;
  /* 无 hash 时保持干净 URL（浏览器顺序焦点从文档顶部开始，首 Tab 可达 skip link）；有 hash 时归一化（非法夹取到 1..10） */
  if (rawHash !== '') setHashReplace(start);
  render(start, { focus: false, announce: false, push: false, remote: true });
  setLive(start);
  ready = true;
  document.documentElement.setAttribute('data-deck-ready', '1');
})();
