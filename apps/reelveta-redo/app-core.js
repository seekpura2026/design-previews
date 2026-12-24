/* Reelveta · 白页 Blank Studio · 核心：状态、路由、壳层、通用工具 */
(function () {
  'use strict';

  const D = window.RV_DATA;
  const INITIAL_STATE = () => ({
    view: 'home',
    intent: D.intent,
    draft: { id: 'D-042', derivedFrom: null },
    brief: D.brief,
    direction: 'C1',
    shot: 'S01',
    saveStatus: 'saved',
    savedAt: D.project.savedAt,
    tokens: { available: D.tokens.available, reserved: D.tokens.reserved },
    budget: { submitting: false },
    task: { status: 'not_started' }, // not_started | failed | retrying | compositing | done
    work: {
      version: 'v2',
      exportState: 'idle', // idle | preparing | ready
      selected: { mp4: true, srt: true, wav: true, jpg: true },
      downloaded: false
    }
  });

  const timers = new Set();
  let saveTimer = null;
  let toastTimer = null;
  let firstRender = true;
  let lastHash = null;
  let state = INITIAL_STATE();

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function money(n) { return Number(n).toLocaleString('en-US'); }
  function later(fn, ms) {
    const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id);
    return id;
  }
  function clearTimers() {
    timers.forEach((id) => window.clearTimeout(id));
    timers.clear();
    if (saveTimer) { window.clearTimeout(saveTimer); saveTimer = null; }
  }

  /* ---------- 图标 ---------- */
  const ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10.5 12 4l7.5 6.5"/><path d="M6.5 9.5V19h11V9.5"/><path d="M10 19v-4.5h4V19"/></svg>',
    apps: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.4"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.4"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.4"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.4"/></svg>',
    assets: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.2 12 4l8 4.2v7.6L12 20l-8-4.2Z"/><path d="M4 8.2 12 12l8-3.8"/><path d="M12 12v8"/></svg>',
    works: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.2"/><path d="M10 9.3v5.4l4.6-2.7Z" fill="currentColor" stroke="none"/></svg>',
    me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.2" r="3.4"/><path d="M5.2 19.2c.8-3.2 3.4-5 6.8-5s6 1.8 6.8 5"/></svg>',
    product: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8.5 12 5l7 3.5v7L12 19l-7-3.5Z"/><path d="M5 8.5 12 12l7-3.5M12 12v7"/></svg>',
    market: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.2 2.3 3.3 5 3.3 8s-1.1 5.7-3.3 8c-2.2-2.3-3.3-5-3.3-8S9.8 6.3 12 4Z"/></svg>'
  };
  const BRAND_MARK = '<svg class="brand-mark" viewBox="0 0 26 26" aria-hidden="true"><rect width="26" height="26" rx="7" fill="currentColor"/><path d="M10.2 8.2v9.6l7.8-4.8Z" fill="#fff"/></svg>';
  const NAV = [
    { key: 'home', label: '首页', href: '#/home', icon: 'home' },
    { key: 'apps', label: '应用', href: '#/apps', icon: 'apps' },
    { key: 'assets', label: '资产', href: '#/assets', icon: 'assets' },
    { key: 'works', label: '作品', href: '#/work', icon: 'works' },
    { key: 'me', label: '我的', href: '#/me', icon: 'me' }
  ];

  /* ---------- 壳层 ---------- */
  function renderChrome(activeKey) {
    const header = $('#siteHeader');
    header.innerHTML =
      '<div class="topbar-inner">' +
        '<a class="brand" href="#/home" aria-label="Reelveta 首页">' + BRAND_MARK +
          '<span class="brand-name">Reelveta</span><span class="brand-sub">STUDIO</span></a>' +
        '<nav class="mainnav" aria-label="主导航">' +
          NAV.map((n) => '<a href="' + n.href + '"' + (n.key === activeKey ? ' aria-current="page"' : '') + '>' + n.label + '</a>').join('') +
        '</nav>' +
        '<div class="topbar-right">' +
          '<span class="token-chip" title="可用 Token">Token <b class="js-token">' + money(state.tokens.available) + '</b></span>' +
          '<span class="user-chip"><span class="avatar" aria-hidden="true">' + esc(D.user.initial) + '</span><span class="user-name">' + esc(D.user.name) + '</span></span>' +
        '</div>' +
      '</div>';

    const tabbar = $('#tabbar');
    tabbar.innerHTML = NAV.map((n) =>
      '<a href="' + n.href + '"' + (n.key === activeKey ? ' aria-current="page"' : '') + '>' +
        ICONS[n.icon] + '<span>' + n.label + '</span></a>'
    ).join('');

    const footer = $('#siteFooter');
    footer.innerHTML =
      '<div class="foot-left"><span>示例数据 · 原型演示 —— 授权、进度与导出均为前端模拟，刷新或重置演示回到初始。</span>' +
      '<button type="button" class="foot-reset" data-action="reset">重置演示</button></div>' +
      '<span class="foot-right">Reelveta · 白页 Blank Studio</span>';
  }

  function setActiveChrome(activeKey) {
    renderChrome(activeKey);
  }

  /* ---------- 画框内示意 SVG（虚构示意，非真实生成） ---------- */
  function artSvg(kind) {
    const isStill = kind === 'still';
    const reeds = isStill ? '' :
      '<g stroke-linecap="round">' +
        '<path d="M168 330 L132 162" stroke="#D9B37B" stroke-width="3.2"/>' +
        '<path d="M176 330 L166 138" stroke="#B7834B" stroke-width="3"/>' +
        '<path d="M184 330 L205 152" stroke="#E3C28E" stroke-width="3.2"/>' +
        '<path d="M192 330 L236 186" stroke="#C79859" stroke-width="2.8"/>' +
        '<path d="M160 330 L102 206" stroke="#C79859" stroke-width="2.6"/>' +
      '</g>';
    const windowLight =
      '<g opacity="' + (isStill ? '.22' : '.42') + '">' +
        '<rect x="238" y="66" width="72" height="182" rx="3" fill="#E9B36C"/>' +
        '<rect x="249" y="78" width="20" height="158" fill="#1B1713" opacity=".6"/>' +
        '<rect x="279" y="78" width="20" height="158" fill="#1B1713" opacity=".6"/>' +
      '</g>';
    const glow = '<rect width="360" height="640" fill="url(#artGlow)"/>';
    const defs =
      '<defs>' +
        '<linearGradient id="artBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2B231B"/><stop offset=".6" stop-color="#181411"/><stop offset="1" stop-color="#0D1016"/></linearGradient>' +
        '<radialGradient id="artGlow" cx=".7" cy=".2" r=".72"><stop offset="0" stop-color="#E6AE67" stop-opacity="' + (isStill ? '.3' : '.58') + '"/><stop offset=".55" stop-color="#B86A3B" stop-opacity=".16"/><stop offset="1" stop-color="#0D1016" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="artBottle" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E0A75B"/><stop offset="1" stop-color="#B26730"/></linearGradient>' +
      '</defs>';
    const floor = '<ellipse cx="180" cy="560" rx="132" ry="26" fill="#07090C" opacity=".55"/>';
    const bottle =
      '<g>' +
        '<rect x="160" y="326" width="40" height="40" rx="7" fill="#7D4F28"/>' +
        '<rect x="126" y="358" width="108" height="172" rx="24" fill="url(#artBottle)"/>' +
        '<rect x="148" y="408" width="64" height="66" rx="6" fill="#F4EAD8"/>' +
        '<text x="180" y="440" text-anchor="middle" font-size="20" font-weight="700" fill="#2A2218" font-family="serif">屿雾</text>' +
        '<text x="180" y="458" text-anchor="middle" font-size="9" letter-spacing="1.5" fill="#5B4A36" font-family="monospace">LANYU</text>' +
        '<rect x="144" y="372" width="72" height="4" rx="2" fill="#F0C58B" opacity=".45"/>' +
      '</g>';

    if (kind === 'room') {
      return '<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + defs +
        '<rect width="360" height="640" fill="url(#artBg)"/>' + glow + windowLight +
        '<rect x="34" y="430" width="228" height="96" rx="28" fill="#33271E"/>' +
        '<rect x="52" y="452" width="84" height="58" rx="14" fill="#4A3728"/>' +
        '<rect x="152" y="452" width="84" height="58" rx="14" fill="#413022"/>' +
        '<rect x="254" y="486" width="74" height="50" rx="6" fill="#271F18"/>' +
        '<rect x="278" y="444" width="26" height="42" rx="5" fill="#B96F32"/>' +
        '<rect x="284" y="430" width="3" height="18" fill="#E3C28E"/><rect x="292" y="426" width="3" height="20" fill="#D9B37B"/>' +
        floor + '<rect x="0" y="530" width="360" height="110" fill="#0C0C0E" opacity=".55"/>' +
      '</svg>';
    }
    if (kind === 'product') {
      return '<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + defs +
        '<rect width="360" height="640" fill="url(#artBg)"/>' + glow +
        '<circle cx="180" cy="400" r="128" fill="none" stroke="#E5B66E" stroke-opacity=".28" stroke-width="1.5"/>' +
        '<circle cx="180" cy="400" r="164" fill="none" stroke="#E5B66E" stroke-opacity=".14" stroke-width="1.5"/>' +
        floor + bottle +
        '<rect x="74" y="238" width="212" height="36" rx="18" fill="#0B0D10" opacity=".55"/>' +
        '<text x="180" y="261" text-anchor="middle" font-size="13" letter-spacing="1.2" fill="#F2D5A3" font-family="monospace">Garam laut &amp; kayu cedar</text>' +
      '</svg>';
    }
    if (kind === 'gift') {
      return '<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + defs +
        '<rect width="360" height="640" fill="url(#artBg)"/>' + glow + windowLight +
        floor +
        '<rect x="94" y="368" width="172" height="142" rx="10" fill="#D7A863"/>' +
        '<rect x="84" y="344" width="192" height="38" rx="8" fill="#E6BD7C"/>' +
        '<rect x="170" y="344" width="20" height="166" fill="#8C4A2A"/>' +
        '<rect x="94" y="368" width="172" height="8" fill="#F2D5A3" opacity=".35"/>' +
        '<text x="180" y="450" text-anchor="middle" font-size="18" font-weight="700" letter-spacing="3" fill="#2A2218" font-family="serif">LANYU</text>' +
        '<rect x="128" y="470" width="104" height="26" rx="13" fill="#0B0D10" opacity=".55"/>' +
        '<text x="180" y="488" text-anchor="middle" font-size="12" fill="#F6E7CE" font-family="monospace">RM 79</text>' +
      '</svg>';
    }
    return '<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + defs +
      '<rect width="360" height="640" fill="url(#artBg)"/>' + glow + windowLight + floor +
      (isStill ? '' : '<rect x="140" y="520" width="80" height="10" rx="5" fill="#0B0C0E" opacity=".5"/>') +
      reeds + bottle +
    '</svg>';
  }

  /* ---------- 通用动作 ---------- */
  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { el.hidden = true; }, 2600);
  }
  function announce(msg) {
    const live = $('#live');
    if (!live) return;
    live.textContent = '';
    window.setTimeout(() => { live.textContent = msg; }, 20);
  }
  function markSaving() {
    state.saveStatus = 'saving';
    state.savedAt = '14:33';
    const el = $('.js-save');
    if (el) el.textContent = '正在保存…';
    if (saveTimer) window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      state.saveStatus = 'saved';
      const e2 = $('.js-save');
      if (e2) e2.textContent = '已保存 ' + state.savedAt;
      saveTimer = null;
    }, 260);
  }
  function updateTokenEls() {
    $$('.js-token').forEach((el) => { el.textContent = money(state.tokens.available); });
  }
  function currentRoute() {
    const h = location.hash || '#/home';
    if (h === '#/workspace' || h === '#/budget' || h === '#/task' || h === '#/work' || h === '#/apps' || h === '#/assets' || h === '#/me') return h;
    return '#/home';
  }
  function routeKey(hash) {
    if (hash === '#/home') return 'home';
    if (hash === '#/work') return 'works';
    if (hash === '#/apps') return 'apps';
    if (hash === '#/assets') return 'assets';
    if (hash === '#/me') return 'me';
    return 'home'; // workspace / budget / task 属于从首页进入的创作流程
  }
  function go(hash) {
    const toast = document.getElementById('toast');
    if (toast) toast.hidden = true;
    if (location.hash === hash) { renderRoute(); return; }
    location.hash = hash;
  }
  function resetDemo(silent) {
    clearTimers();
    const toast = document.getElementById('toast');
    if (toast) toast.hidden = true;
    state = INITIAL_STATE();
    if (location.hash !== '#/home') {
      try { history.replaceState(null, '', '#/home'); } catch (e) { location.hash = '#/home'; }
    }
    renderRoute(true);
    window.scrollTo(0, 0);
    if (!silent) announce('演示已重置，回到初始状态。');
  }

  /* ---------- 路由渲染 ---------- */
  function renderRoute(keepFocus) {
    const hash = currentRoute();
    const key = routeKey(hash);
    renderChrome(key);
    const app = $('#app');
    let focusTarget = null;
    const hasV2 = state.task.status === 'done';

    if (hash === '#/home') {
      app.innerHTML = window.renderHomeView(state);
    } else if (hash === '#/workspace') {
      app.innerHTML = window.renderWorkspaceView(state);
    } else if (hash === '#/budget') {
      app.innerHTML = window.renderBudgetView(state);
    } else if (hash === '#/task') {
      app.innerHTML = window.renderTaskView(state);
    } else if (hash === '#/work') {
      app.innerHTML = window.renderWorkView(state, hasV2);
    } else {
      app.innerHTML = window.renderPlaceholderView(hash);
    }
    focusTarget = app.querySelector('h1[tabindex="-1"]');
    if (lastHash !== hash) {
      lastHash = hash;
      window.scrollTo(0, 0);
    }
    if (firstRender) {
      firstRender = false;
      return;
    }
    if (focusTarget && !keepFocus) {
      try { focusTarget.focus({ preventScroll: true }); } catch (e) { focusTarget.focus(); }
    }
  }

  window.RV = {
    D, state: () => state,
    $, $$, esc, money, later, clearTimers, artSvg, ICONS,
    showToast, announce, markSaving, updateTokenEls, go, resetDemo, renderRoute, renderChrome,
    setState(patch) { Object.assign(state, patch); }
  };

  window.addEventListener('hashchange', () => renderRoute(false));
  document.addEventListener('click', (e) => {
    const resetBtn = e.target.closest('[data-action="reset"]');
    if (resetBtn) { e.preventDefault(); resetDemo(false); }
  });
})();
