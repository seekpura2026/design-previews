/* ITPURA Commerce · 长明 Always-On — core: state, helpers, icons, stage art, chrome, router (v3) */
(function () {
  const D = window.ITPURA_DATA;
  const state = D.initialState();
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  let timers = [];
  let toastTimer = null;
  let lastHash = null;
  let firstRender = true;
  let artSeq = 0;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function money(cents) {
    const n = (Number(cents) || 0) / 100;
    return '¥' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function moneyShort(cents) {
    const n = (Number(cents) || 0) / 100;
    return '¥' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2));
  }
  function later(fn, ms) {
    const id = setTimeout(() => { timers = timers.filter(t => t !== id); fn(); }, ms);
    timers.push(id);
    return id;
  }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function toastToBody() {
    const el = $('#toast');
    if (el && el.parentElement !== document.body) document.body.appendChild(el);
  }
  function hostToast(el) {
    // A native modal dialog lives in the top layer, so a toast outside it would render behind the dialog/backdrop.
    if (!el) return;
    const dlg = $('#sheet');
    if (dlg && dlg.open) { if (el.parentElement !== dlg) dlg.appendChild(el); }
    else if (el.parentElement !== document.body) document.body.appendChild(el);
  }
  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    hostToast(el);
    el.hidden = false;
    el.classList.remove('is-out');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.classList.add('is-out'); setTimeout(() => { el.hidden = true; hostToast(el); }, 220); }, 2800);
  }
  function hideToast() {
    const el = $('#toast');
    if (el) { el.hidden = true; clearTimeout(toastTimer); hostToast(el); }
  }
  function announce(msg) { const el = $('#live'); if (el) el.textContent = msg; }

  /* ---------- icons (stroke, currentColor) ---------- */
  const ICONS = {
    cart: '<path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 1.9-1.4L21 8H6.2"/><circle cx="10" cy="20" r="1.2"/><circle cx="17.5" cy="20" r="1.2"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="M4.5 12.5l5 5L20 6.5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M5.5 15.5h-.5a1.5 1.5 0 0 1-1.5-1.5V5.5A1.5 1.5 0 0 1 5 4h8.5A1.5 1.5 0 0 1 15 5.5v.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    shield: '<path d="M12 3l7.5 3v6c0 4.6-3 7.6-7.5 9-4.5-1.4-7.5-4.4-7.5-9V6L12 3z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/>',
    warn: '<path d="M12 4l9 15.5H3L12 4z"/><path d="M12 10v4.2M12 17.2v.2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4"/>',
    external: '<path d="M14 5h5v5M19 5l-8 8"/><path d="M10 6H5v13h13v-5"/>',
    user: '<circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c.8-3.3 3.6-5.2 7.2-5.2s6.4 1.9 7.2 5.2"/>',
    receipt: '<path d="M6 3.5h12v17l-2.4-1.5-2.4 1.5-2.4-1.5L8.4 20.5 6 19V3.5z"/><path d="M9.2 8.2h5.6M9.2 12h5.6M9.2 15.4h3.4"/>',
    server: '<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/><path d="M7.5 7.5h.2M7.5 16.5h.2M11 7.5h5M11 16.5h5"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h3.5"/>',
    wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3.5"/><rect x="4" y="7.5" width="16.5" height="11.5" rx="2.5"/><path d="M16.5 13.2h.2"/>',
    coin: '<circle cx="12" cy="12" r="8.5"/><path d="M9.2 7.6l2.8 3.6 2.8-3.6M12 11.2v6M9.4 12.6h5.2M9.4 15h5.2"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    spark: '<path d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6L12 3z"/>',
    key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l8.5-8.5M16 6l2.5 2.5M13.5 8.5l2 2"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
  };
  function icon(name, cls) {
    const p = ICONS[name] || '';
    return `<svg class="icon ${cls || ''}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`;
  }

  /* ---------- 深墨机位与 Mac mini 设备示意（原创 SVG，非实拍；文字层在 HTML 中） ---------- */
  function stageDefs(uid) {
    return `<defs>
      <radialGradient id="${uid}w" cx="0.5" cy="0.34" r="0.62"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.13"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
      <radialGradient id="${uid}g" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#63D6A5" stop-opacity="0.24"/><stop offset="1" stop-color="#63D6A5" stop-opacity="0"/></radialGradient>
      <linearGradient id="${uid}t" x1="0.06" y1="0" x2="0.94" y2="1"><stop offset="0" stop-color="#FDFEFE"/><stop offset="0.42" stop-color="#E9ECEF"/><stop offset="0.8" stop-color="#CDD2D8"/><stop offset="1" stop-color="#B3BAC1"/></linearGradient>
      <linearGradient id="${uid}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3E6E9"/><stop offset="0.42" stop-color="#BEC4CA"/><stop offset="1" stop-color="#7B828A"/></linearGradient>
      <linearGradient id="${uid}e" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.95"/><stop offset="0.45" stop-color="#FFFFFF" stop-opacity="0.35"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0.72"/></linearGradient>
      <radialGradient id="${uid}l" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#63D6A5" stop-opacity="0.95"/><stop offset="0.45" stop-color="#63D6A5" stop-opacity="0.3"/><stop offset="1" stop-color="#63D6A5" stop-opacity="0"/></radialGradient>
    </defs>`;
  }
  function device1440(uid, etch) {
    return `<ellipse cx="250" cy="418" rx="196" ry="22" fill="#000000" opacity="0.58"/>
      <ellipse cx="250" cy="415" rx="146" ry="13" fill="#000000" opacity="0.5"/>
      <ellipse cx="382" cy="414" rx="26" ry="4.5" fill="#63D6A5" opacity="0.06"/>
      <path d="M66 350 L436 334 L436 360 C436 378 424 390 406 393 L98 412 C78 414 64 400 60 382 L58 360 Z" fill="url(#${uid}f)"/>
      <path d="M60 382 C64 400 78 414 98 412 L406 393 C424 390 436 378 436 360" stroke="#585F65" stroke-opacity="0.45" stroke-width="1.4"/>
      <rect x="142" y="368" width="38" height="10" rx="5" fill="#1A1E22"/>
      <rect x="190" y="366" width="38" height="10" rx="5" fill="#1A1E22"/>
      <circle cx="254" cy="372" r="6" fill="#1A1E22"/>
      <path d="M122 228 L378 219 Q398 218 403 234 L434 314 Q440 332 422 335 L86 350 Q66 351 64 334 L86 240 Q90 226 122 228 Z" fill="url(#${uid}t)"/>
      <path d="M134 232 L370 224" stroke="#FFFFFF" stroke-opacity="0.8" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M88 349 L420 334" stroke="url(#${uid}e)" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M68 341 L428 326" stroke="#000000" stroke-opacity="0.08" stroke-width="1"/>
      ${etch ? `<text x="120" y="258" font-family="'Noto Sans Mono','DejaVu Sans Mono',monospace" font-size="12" letter-spacing="2.2" fill="#6B7278">${esc(etch)}</text>` : ''}
      <circle cx="382" cy="364" r="22" fill="url(#${uid}l)"/>
      <circle cx="382" cy="364" r="4.5" fill="#63D6A5"/>
      <circle cx="382" cy="364" r="1.6" fill="#EAFFF6" opacity="0.9"/>`;
  }
  function device390(uid) {
    return `<ellipse cx="176" cy="266" rx="134" ry="15" fill="#000000" opacity="0.58"/>
      <ellipse cx="176" cy="264" rx="100" ry="9" fill="#000000" opacity="0.5"/>
      <ellipse cx="265" cy="263" rx="18" ry="3" fill="#63D6A5" opacity="0.06"/>
      <path d="M50 219 L302 208 L302 226 C302 238 294 246 282 248 L72 261 C59 263 49 253 46 241 L46 226 Z" fill="url(#${uid}f)"/>
      <path d="M46 241 C49 253 59 263 72 261 L282 248 C294 246 302 238 302 226" stroke="#585F65" stroke-opacity="0.45" stroke-width="1"/>
      <rect x="102" y="231" width="26" height="7" rx="3.5" fill="#1A1E22"/>
      <rect x="134" y="230" width="26" height="7" rx="3.5" fill="#1A1E22"/>
      <circle cx="178" cy="234" r="4.1" fill="#1A1E22"/>
      <path d="M89 136 L263 130 Q276 129 280 140 L301 195 Q305 207 293 209 L64 219 Q50 220 49 208 L64 144 Q67 135 89 136 Z" fill="url(#${uid}t)"/>
      <path d="M96 139 L256 133" stroke="#FFFFFF" stroke-opacity="0.8" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M65 218 L293 208" stroke="url(#${uid}e)" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M50 213 L298 203" stroke="#000000" stroke-opacity="0.08" stroke-width="1"/>
      <circle cx="265" cy="229" r="15" fill="url(#${uid}l)"/>
      <circle cx="265" cy="229" r="3.1" fill="#63D6A5"/>
      <circle cx="265" cy="229" r="1.1" fill="#EAFFF6" opacity="0.9"/>`;
  }
  function deviceConfig390(uid) {
    return `<ellipse cx="176" cy="185" rx="124" ry="14" fill="#000000" opacity="0.58"/>
      <ellipse cx="176" cy="183" rx="92" ry="8" fill="#000000" opacity="0.5"/>
      <ellipse cx="259" cy="184" rx="16" ry="3" fill="#63D6A5" opacity="0.06"/>
      <path d="M55 149 L293 132 L293 149 C293 160 286 167 274 170 L80 182 C68 183 59 175 56 163 L55 149 Z" fill="url(#${uid}f)"/>
      <path d="M56 163 C59 175 68 183 80 182 L274 170 C286 167 293 160 293 149" stroke="#585F65" stroke-opacity="0.45" stroke-width="1"/>
      <rect x="108" y="154" width="24" height="6" rx="3" fill="#1A1E22"/>
      <rect x="138" y="153" width="24" height="6" rx="3" fill="#1A1E22"/>
      <circle cx="178" cy="156" r="3.8" fill="#1A1E22"/>
      <path d="M95 66 L257 60 Q269 59 272 69 L292 120 Q296 131 284 133 L73 142 Q60 143 59 132 L73 73 Q75 64 95 66 Z" fill="url(#${uid}t)"/>
      <path d="M101 69 L252 63" stroke="#FFFFFF" stroke-opacity="0.8" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M73 141 L284 132" stroke="url(#${uid}e)" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M60 136 L290 127" stroke="#000000" stroke-opacity="0.08" stroke-width="1"/>
      <circle cx="259" cy="151" r="14" fill="url(#${uid}l)"/>
      <circle cx="259" cy="151" r="2.9" fill="#63D6A5"/>
      <circle cx="259" cy="151" r="1" fill="#EAFFF6" opacity="0.9"/>`;
  }
  /**
   * stageArt(kind, opts) — 深墨机位 + 铝金属设备示意（SVG 仅背景/设备/光/影；所有文字由 HTML 覆盖层实现）。
   * kinds: home-d (500x584) / home-m (350x366) / config-d (700x420) / config-m (350x264) / card (350x176 crop)
   */
  function stageArt(kind, opts) {
    opts = opts || {};
    const uid = 'st' + (++artSeq);
    const defs = stageDefs(uid);
    const svgOpen = (vb, cls, par) => `<svg class="stage-svg ${cls || ''}" viewBox="${vb}" preserveAspectRatio="${par || 'xMidYMid meet'}" aria-hidden="true" focusable="false">`;
    if (kind === 'home-d') {
      return `${svgOpen('0 0 500 584')}${defs}<rect width="500" height="584" fill="#0C1412"/><rect width="500" height="584" fill="url(#${uid}w)"/><rect width="500" height="584" fill="url(#${uid}g)"/><path d="M0 128H500 M0 256H500 M0 384H500 M0 512H500 M100 0V584 M200 0V584 M300 0V584 M400 0V584" stroke="#ECEDEE" stroke-opacity="0.045" stroke-width="1"/><g>${device1440(uid, opts.etch || 'MAC MINI M4')}</g></svg>`;
    }
    if (kind === 'home-m') {
      return `${svgOpen('0 0 350 366')}${defs}<rect width="350" height="366" fill="#0C1412"/><rect width="350" height="366" fill="url(#${uid}w)"/><rect width="350" height="366" fill="url(#${uid}g)"/><path d="M0 76H350 M0 152H350 M0 228H350 M70 0V366 M140 0V366 M210 0V366 M280 0V366" stroke="#ECEDEE" stroke-opacity="0.045" stroke-width="1"/>${device390(uid)}</svg>`;
    }
    if (kind === 'config-d') {
      return `${svgOpen('0 0 700 420', '', 'xMidYMid slice')}${defs}<rect width="700" height="420" fill="#0C1412"/><rect width="700" height="420" fill="url(#${uid}w)"/><rect width="700" height="420" fill="url(#${uid}g)"/><path d="M0 105H700 M0 210H700 M0 315H700 M140 0V420 M280 0V420 M420 0V420 M560 0V420" stroke="#ECEDEE" stroke-opacity="0.045" stroke-width="1"/><g transform="translate(17 -151) scale(1.22)"><g>${device1440(uid, opts.etch || 'MAC MINI M4')}</g></g></svg>`;
    }
    if (kind === 'config-m') {
      return `${svgOpen('0 0 350 264')}${defs}<rect width="350" height="264" fill="#0C1412"/><rect width="350" height="264" fill="url(#${uid}w)"/><rect width="350" height="264" fill="url(#${uid}g)"/><path d="M0 66H350 M0 132H350 M0 198H350 M70 0V264 M140 0V264 M210 0V264 M280 0V264" stroke="#ECEDEE" stroke-opacity="0.045" stroke-width="1"/>${deviceConfig390(uid)}</svg>`;
    }
    // card crop (for product cards on home): config-390 art cropped to its device band
    return `${svgOpen('0 36 350 176', 'stage-svg-card', 'xMidYMid slice')}${defs}<rect x="0" y="36" width="350" height="176" fill="#0C1412"/><rect x="0" y="36" width="350" height="176" fill="url(#${uid}w)"/><rect x="0" y="36" width="350" height="176" fill="url(#${uid}g)"/><path d="M0 66H350 M0 132H350 M0 198H350 M70 0V264 M140 0V264 M210 0V264 M280 0V264" stroke="#ECEDEE" stroke-opacity="0.045" stroke-width="1"/>${deviceConfig390(uid)}</svg>`;
  }

  function wordmark(dark) {
    return `<a class="brand${dark ? ' brand-dark' : ''}" href="${dark ? '#/admin' : '#/'}" aria-label="${dark ? 'ITPURA 经营后台' : 'ITPURA 首页'}"><span class="brand-word">ITPURA</span><span class="brand-led" aria-hidden="true"></span></a>`;
  }

  /* ---------- totals helpers ---------- */
  function skuOf(pid, sku) { const p = D.products[pid]; return p && p.skus.find(s => s.sku === sku); }
  function productOf(pid) { return D.products[pid]; }
  function regionOf(id) { return D.regions[id]; }

  function quoteGroup(g) {
    const p = productOf(g.productId);
    const sku = skuOf(g.productId, g.sku) || (p && p.skus[0]);
    const unit = sku ? sku.price : 0;
    const qty = g.qty || 1;
    const months = g.plan || 1;
    const deviceTotal = unit * qty * months;
    const ipOn = !!(g.addons && g.addons.ip) && regionOf(g.region).ip;
    const ipUnit = ipOn ? D.products['mac-mini-m4'].addons.ip.price : 0;
    const ipTotal = ipUnit * qty * months;
    const seatId = (g.addons && g.addons.seat) || 'none';
    const seatOpt = D.products['mac-mini-m4'].addons.seat.options.find(o => o.id === seatId) || { price: 0 };
    const seatTotal = seatOpt.price * qty * months;
    const setupOn = !!(g.addons && g.addons.setup);
    const setupTotal = setupOn ? D.products['mac-mini-m4'].addons.setup.price * qty : 0;
    const recurring = deviceTotal + ipTotal + seatTotal;
    const first = recurring + setupTotal;
    const lines = [
      { key: 'device', name: p.name, meta: `${sku.label} · ${regionOf(g.region).label} · ${months} 个月`, qty, unit: unit * months, total: deviceTotal, recurring: true }
    ];
    if (ipOn) lines.push({ key: 'ip', name: '独享静态 IP', meta: `绑定主设备 · ${months} 个月`, qty, unit: ipUnit * months, total: ipTotal, recurring: true });
    if (seatOpt.price) lines.push({ key: 'seat', name: `授权软件席位 · ${seatOpt.label}`, meta: `独立周期 · ${months} 个月`, qty, unit: seatOpt.price * months, total: seatTotal, recurring: true });
    if (setupOn) lines.push({ key: 'setup', name: '开发环境配置', meta: `一次性 · 主设备验收后交付`, qty, unit: 9900, total: setupTotal, recurring: false });
    return { lines, recurring, first, setupTotal, deviceTotal, ipTotal, seatTotal, months, qty, sku, unit, seatOpt, ipOn, setupOn };
  }
  function cartTotals() {
    let first = 0, recurring = 0, count = 0;
    const selected = state.cart.filter(g => g.selected);
    selected.forEach(g => { const q = quoteGroup(g); first += q.first; recurring += q.recurring; count += q.qty; });
    let discount = 0;
    if (state.coupon && D.coupons[state.coupon]) discount = Math.min(D.coupons[state.coupon].amount, first);
    return { first, recurring, discount, total: Math.max(0, first - discount), selectedCount: selected.length, deviceCount: count };
  }
  function orderTotal(o) { return o.total; }
  function findOrder(id) { return state.orders.find(o => o.id === id); }
  function findService(id) { return state.services.find(s => s.id === id); }
  function findRefund(id) { return state.refunds.find(r => r.id === id); }
  function servicesByCustomer(name) { return state.services.filter(s => s.customer === name); }
  function ordersByCustomer(name) { return state.orders.filter(o => o.customer === name); }
  function refundsByService(id) { return state.refunds.filter(r => r.serviceId === id); }

  /* ---------- routing ---------- */
  function parseRoute() {
    const raw = (location.hash || '#/').replace(/^#/, '') || '/';
    const clean = raw.split('?')[0];
    const parts = clean.split('/').filter(Boolean);
    if (!parts.length) return { name: 'home', surface: 'store', clean: '/' };
    if (parts[0] === 'products') {
      const pid = parts[1] || 'mac-mini-m4';
      if (D.products[pid] && parts.length <= 2) return { name: 'product', id: pid, surface: 'store', clean };
      return { name: 'notfound', surface: 'store', clean };
    }
    if (parts[0] === 'cart') return { name: 'cart', surface: 'store', clean };
    if (parts[0] === 'checkout') return { name: 'checkout', surface: 'store', clean };
    if (parts[0] === 'pay') return { name: 'pay', id: parts[1] || '', surface: 'store', clean };
    if (parts[0] === 'account') {
      if (parts[1] === 'services' && parts[2] && parts.length === 3) return { name: 'service', id: parts[2], surface: 'account', tab: 'services', clean };
      if (parts[1] === 'orders' && parts.length === 2) return { name: 'orders', surface: 'account', tab: 'orders', clean };
      if (parts.length === 1) return { name: 'account', surface: 'account', tab: 'overview', clean: '/account' };
      return { name: 'notfound', surface: 'store', clean };
    }
    if (parts[0] === 'admin') {
      if (parts[1] === 'refunds' && (parts.length === 2 || parts.length === 3)) return { name: 'admin-refunds', id: parts[2] || null, surface: 'admin', clean: '/admin/refunds' + (parts[2] ? '/' + parts[2] : '') };
      if (parts.length === 1) return { name: 'admin', surface: 'admin', clean: '/admin' };
      return { name: 'notfound', surface: 'store', clean };
    }
    return { name: 'notfound', surface: 'store', clean };
  }

  function navLink(href, label, active) {
    return `<a class="topnav-link${active ? ' is-active' : ''}" href="${href}"${active ? ' aria-current="page"' : ''}>${label}</a>`;
  }

  function cartCount() { return state.cart.reduce((n, g) => n + (g.qty || 0), 0); }

  function cartBtn(cartBadge, active) {
    return `<a class="cart-btn${active ? ' is-active' : ''}" href="#/cart" aria-label="购物车，${cartBadge} 件">${icon('cart', 'cart-ico')}<span class="cart-label">购物车</span>${cartBadge ? `<span class="cart-count">${cartBadge}</span>` : ''}</a>`;
  }

  /* 移动端主导航（≤820 显示；桌面隐藏）。<details>/<summary> 原生可开合，无 JS 时仍可用；
     activeKey: product | account | admin | cart（其余为空 = 无 active）。 */
  function mobileNav(activeKey, cartBadge, extraClass) {
    const items = [
      { key: 'product', href: '#/products/mac-mini-m4', label: '配置 Mac mini' },
      { key: 'account', href: '#/account', label: '客户中心' },
      { key: 'admin', href: '#/admin', label: '经营后台' },
      { key: 'cart', href: '#/cart', label: '购物车' }
    ];
    return `<details class="mnav${extraClass ? ' ' + extraClass : ''}" id="mobileNav">
      <summary class="mnav-btn" aria-label="打开导航菜单" aria-controls="mnavPanel" aria-expanded="false">${icon('menu')}<span class="mnav-btn-text">菜单</span></summary>
      <nav class="mnav-panel" id="mnavPanel" aria-label="移动端主导航">
        ${items.map(it => {
          const on = activeKey === it.key;
          return `<a class="mnav-link${on ? ' is-active' : ''}" href="${it.href}"${on ? ' aria-current="page"' : ''}><span class="mnav-label">${it.label}</span>${it.key === 'cart' && cartBadge ? `<span class="cart-count">${cartBadge}</span>` : ''}</a>`;
        }).join('')}
      </nav>
    </details>`;
  }

  function renderChrome(route) {
    const header = $('#siteHeader');
    const footer = $('#siteFooter');
    const cartBadge = cartCount();
    if (route.surface === 'admin') {
      header.hidden = true;
      footer.hidden = true;
      header.innerHTML = '';
      footer.innerHTML = '';
      return;
    }
    header.hidden = false;
    footer.hidden = false;
    const activeStore = route.name === 'product' ? 'product' : (route.name === 'cart' ? 'cart' : '');
    const mobileActive = route.surface === 'account' ? 'account' : activeStore;
    if (route.surface === 'store') {
      header.innerHTML = `
        <div class="topbar">
          <div class="topbar-inner">
            ${wordmark(false)}
            <nav class="topnav" aria-label="主导航">
              ${navLink('#/products/mac-mini-m4', '配置 Mac mini', activeStore === 'product')}
              ${navLink('#/account', '客户中心', false)}
              ${navLink('#/admin', '经营后台', false)}
            </nav>
            <div class="topbar-actions">
              <a class="mobile-link" href="#/account">客户中心</a>
              ${cartBtn(cartBadge, activeStore === 'cart')}
              ${mobileNav(activeStore, cartBadge)}
            </div>
          </div>
        </div>`;
      footer.innerHTML = `
        <div class="footer-inner">
          <div class="footer-brand">
            <a class="footer-wordmark" href="#/" aria-label="ITPURA 首页"><span class="brand-word">ITPURA</span><span class="brand-led" aria-hidden="true"></span></a>
            <p>专属计算资源与数字服务。<br>Mac mini、网络、软件席位与技术服务，在同一处选购和续费。</p>
          </div>
          <div class="footer-col">
            <h2 class="footer-title">选购</h2>
            <a href="#/">首页</a>
            <a href="#/products/mac-mini-m4">配置 Mac mini</a>
            <a href="#/cart">购物车</a>
          </div>
          <div class="footer-col">
            <h2 class="footer-title">演示入口</h2>
            <a href="#/account">客户中心</a>
            <a href="#/admin">经营后台</a>
            <button type="button" class="linklike linklike-dark" data-action="reset">重置演示</button>
          </div>
          <div class="footer-note">
            <p><strong>示例数据 · 原型演示</strong></p>
            <p>所有价格、订单、凭据与经营数据均为虚构示例；支付、交付、退款与凭据查看均为前端模拟，不会产生真实交易或文件。</p>
            <p>刷新页面或点击「重置演示」回到初始状态。</p>
          </div>
        </div>`;
    } else {
      const tab = route.tab || 'overview';
      header.innerHTML = `
        <div class="topbar">
          <div class="topbar-inner">
            ${wordmark(false)}
            <nav class="topnav" aria-label="主导航">
              ${navLink('#/products/mac-mini-m4', '配置 Mac mini', false)}
              ${navLink('#/account', '客户中心', true)}
              ${navLink('#/admin', '经营后台', false)}
            </nav>
            <div class="topbar-actions">
              ${cartBtn(cartBadge, false)}
              <span class="user-chip"><span class="avatar" aria-hidden="true">${esc(D.user.name.slice(0, 1))}</span><span class="user-name">${esc(D.user.name)}</span></span>
              ${mobileNav(mobileActive, cartBadge)}
            </div>
          </div>
        </div>
        <div class="subnav-bar">
          <div class="subnav-inner">
            <nav class="subnav" aria-label="客户中心导航">
              <a class="subnav-link${tab === 'overview' ? ' is-active' : ''}" href="#/account"${tab === 'overview' ? ' aria-current="page"' : ''}>概览</a>
              <a class="subnav-link${tab === 'services' ? ' is-active' : ''}" href="#/account/services/SVC-M4-02"${tab === 'services' ? ' aria-current="page"' : ''}>我的服务</a>
              <a class="subnav-link${tab === 'orders' ? ' is-active' : ''}" href="#/account/orders"${tab === 'orders' ? ' aria-current="page"' : ''}>订单与账单</a>
            </nav>
            <span class="subnav-meta">客户中心 · ${esc(D.user.email)}</span>
          </div>
        </div>`;
      footer.innerHTML = `
        <div class="footer-slim">
          <div class="footer-slim-inner">
            <span>示例数据 · 原型演示 —— 支付、交付、退款与凭据均为前端模拟。</span>
            <span class="footer-slim-actions">
              <button type="button" class="linklike linklike-dark" data-action="reset">重置演示</button>
              <a href="#/">返回官网</a>
            </span>
          </div>
        </div>`;
    }
  }

  /* ---------- router ---------- */
  function renderRoute(keepFocus) {
    const route = parseRoute();
    renderChrome(route);
    const app = $('#app');
    const views = window.IT_VIEWS || {};
    let html = '';
    if (route.name === 'home' && views.home) html = views.home(route);
    else if (route.name === 'product' && views.product) html = views.product(route);
    else if (route.name === 'cart' && views.cart) html = views.cart(route);
    else if (route.name === 'checkout' && views.checkout) html = views.checkout(route);
    else if (route.name === 'pay' && views.pay) html = views.pay(route);
    else if (route.name === 'account' && views.account) html = views.account(route);
    else if (route.name === 'service' && views.service) html = views.service(route);
    else if (route.name === 'orders' && views.orders) html = views.orders(route);
    else if (route.name === 'admin' && views.admin) html = views.admin(route);
    else if (route.name === 'admin-refunds' && views.adminRefunds) html = views.adminRefunds(route);
    else html = views.notFound ? views.notFound(route) : '<section class="view"><h1>页面不存在</h1></section>';
    app.innerHTML = html;
    app.className = 'surface-' + route.surface;
    const pageTitle = views.titleFor ? views.titleFor(route) : 'ITPURA Commerce';
    document.title = route.name === 'home' ? pageTitle : pageTitle + ' · ITPURA';
    const changed = lastHash !== null && lastHash !== location.hash;
    lastHash = location.hash;
    if (changed) window.scrollTo(0, 0);
    if (!firstRender && !keepFocus) {
      const h1 = $('#app h1');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    }
    firstRender = false;
  }

  function go(hash) {
    if (location.hash === hash) { renderRoute(true); return; }
    location.hash = hash;
  }
  function resetDemo() {
    clearTimers();
    const fresh = D.initialState();
    Object.keys(state).forEach(k => delete state[k]);
    Object.assign(state, fresh);
    closeSheet();
    hideToast();
    go('#/');
  }

  /* ---------- native dialog sheet ---------- */
  let lastFocus = null;
  function openSheet({ title, eyebrow, body, size, drawer }) {
    const dlg = $('#sheet');
    const wasOpen = dlg.open;
    if (!wasOpen) lastFocus = document.activeElement;
    toastToBody(); // keep the toast alive while the dialog content is replaced
    dlg.className = 'sheet' + (size === 'wide' ? ' sheet-wide' : '') + (drawer ? ' sheet-drawer' : '');
    dlg.innerHTML = `
      <div class="sheet-head">
        <div>
          ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}
          <h2 id="sheetTitle">${esc(title)}</h2>
        </div>
        <button type="button" class="icon-btn" data-action="close-sheet" aria-label="关闭">${icon('x')}</button>
      </div>
      <div class="sheet-body">${body}</div>`;
    if (!wasOpen) {
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else dlg.setAttribute('open', '');
    }
    return dlg;
  }
  function closeSheet() {
    const dlg = $('#sheet');
    if (!dlg) return;
    toastToBody(); // move the toast out of the dialog before clearing it
    if (dlg.open && typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
    dlg.innerHTML = '';
    if (lastFocus && document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* noop */ } }
    lastFocus = null;
  }
  // Called from the dialog's own `close` event (Esc / native close): cleans up state closeSheet() may not have seen.
  function handleSheetClose() {
    const dlg = $('#sheet');
    toastToBody(); // move the toast out of the dialog before clearing it
    if (dlg && dlg.innerHTML) dlg.innerHTML = '';
    if (lastFocus) {
      if (document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* noop */ } }
      lastFocus = null;
    }
  }
  function setSheetBody(body) {
    const dlg = $('#sheet');
    const el = dlg && $('.sheet-body', dlg);
    if (el) el.innerHTML = body;
  }

  window.IT = {
    D, state, $, $$, esc, money, moneyShort, later, clearTimers, showToast, hideToast, announce,
    icon, stageArt, wordmark, mobileNav, quoteGroup, cartTotals, cartCount, skuOf, productOf, regionOf,
    findOrder, findService, findRefund, servicesByCustomer, ordersByCustomer, refundsByService,
    parseRoute, renderChrome, renderRoute, go, resetDemo, openSheet, closeSheet, setSheetBody,
    handleSheetClose
  };
})();
