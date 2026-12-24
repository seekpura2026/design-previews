/* ITPURA Commerce — interactions & state transitions (all backend calls simulated) */
(function () {
  const IT = window.IT;
  const D = IT.D;
  const state = IT.state;
  const { esc, money, icon } = IT;
  const $ = IT.$;
  const $$ = IT.$$;
  let drawerRefundId = null;

  /* ================= mobile nav (details/summary, ≤820 / admin ≤980) =================
     Native <details> handles click/Enter/Space and works without JS. JS only keeps
     aria-expanded in sync and adds Esc / click-outside / route-change closing. */
  function mnavSummary(details) { return details ? details.querySelector('summary.mnav-btn') : null; }
  function syncMnav(details) {
    if (!details || !details.matches || !details.matches('details.mnav')) return;
    const s = mnavSummary(details);
    if (s) s.setAttribute('aria-expanded', details.open ? 'true' : 'false');
  }
  function closeMnav(details, focusBtn) {
    if (!details) return;
    details.removeAttribute('open');
    syncMnav(details);
    if (focusBtn) { const s = mnavSummary(details); if (s) s.focus({ preventScroll: true }); }
  }
  function closeOpenMnavs(exceptTarget) {
    document.querySelectorAll('details.mnav[open]').forEach(d => {
      if (!exceptTarget || !d.contains(exceptTarget)) closeMnav(d, false);
    });
  }

  function nowLabel() { return D.today + ' 15:20'; }
  function svcTitle(s) { return s.kind === 'device' ? `${s.name} · ${s.unitLabel}` : s.name; }
  function pad2(n) { return String(n).padStart(2, '0'); }

  function addMonths(dateStr, months) {
    const parts = dateStr.split('-').map(Number);
    const y = parts[0], m = parts[1], d = parts[2];
    const target = (m - 1) + months;
    const ny = y + Math.floor(target / 12);
    const nm = ((target % 12) + 12) % 12;
    const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
    return `${ny}-${pad2(nm + 1)}-${pad2(Math.min(d, last))}`;
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { /* noop */ }
    ta.remove();
  }
  function copyText(text) {
    const done = () => { IT.showToast('已复制凭据'); IT.announce('凭据已复制'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }

  /* ================= routing ================= */
  function onRouteChange() {
    const route = IT.parseRoute();
    const sheet = $('#sheet');
    if (sheet.open) IT.closeSheet();
    if (route.name !== 'product') state.editingGroupId = null;
    else if (state.editingGroupId) {
      const eg = state.cart.find(g => g.id === state.editingGroupId);
      if (!eg || eg.productId !== route.id) state.editingGroupId = null;
    }
    IT.renderRoute();
    if (route.name === 'admin-refunds' && route.id) {
      const r = IT.findRefund(route.id);
      if (r) openRefundDrawer(r.id);
      else { history.replaceState(null, '', '#/admin/refunds'); IT.showToast('没有找到这条退款申请'); }
    }
  }

  /* ================= product configurator ================= */
  function restoreProductFocus(name, value, type) {
    let sel = `#configForm [name="${name}"]`;
    if (type === 'radio') sel += `[value="${value}"]`;
    if (name === 'addon-seat') sel = '#seatSelect';
    const el = document.querySelector(sel);
    if (el) el.focus({ preventScroll: true });
  }

  function commitProductConfig(mode) {
    const cfg = state.productCfg;
    if (!cfg) return;
    const p = IT.productOf(cfg.productId);
    if (!p) return;
    const max = p.stock[cfg.region] || 1;
    const base = {
      productId: cfg.productId, sku: cfg.sku, region: cfg.region, plan: cfg.plan,
      qty: Math.min(Math.max(1, cfg.qty || 1), max),
      addons: { ip: IT.regionOf(cfg.region).ip ? !!cfg.addons.ip : false, seat: cfg.addons.seat || 'none', setup: !!cfg.addons.setup }
    };
    const editingId = state.editingGroupId;
    if (editingId && state.cart.some(g => g.id === editingId)) {
      const idx = state.cart.findIndex(g => g.id === editingId);
      state.cart[idx] = Object.assign({}, state.cart[idx], base);
      state.editingGroupId = null;
      if (mode === 'buy') {
        state.cart.forEach(g => { g.selected = g.id === state.cart[idx].id; });
        state.checkoutDraft = null;
        IT.go('#/checkout');
      } else {
        IT.showToast('已更新购物车');
        IT.go('#/cart');
      }
      return;
    }
    const id = 'G-' + (state.seq++);
    state.cart.push(Object.assign({ id, selected: true }, base));
    if (mode === 'buy') {
      state.cart.forEach(g => { g.selected = g.id === id; });
      state.checkoutDraft = null;
      IT.go('#/checkout');
      return;
    }
    IT.renderRoute(true);
    IT.showToast('已加入购物车');
    IT.announce('已加入购物车');
    const btn = document.querySelector('#addToCartBtn');
    if (btn) btn.focus({ preventScroll: true });
  }

  /* ================= cart ================= */
  function applyCoupon() {
    const inp = $('#couponInput');
    if (!inp) return;
    const typed = inp.value;
    const raw = typed.trim().toUpperCase();
    state.couponInput = typed;
    if (!raw) {
      state.coupon = null;
      state.couponError = '请输入优惠码。';
    } else if (!D.coupons[raw]) {
      state.coupon = null;
      state.couponError = '优惠码无效或已过期，请检查后重试。';
    } else {
      state.coupon = raw;
      state.couponInput = raw;
      state.couponError = '';
    }
    IT.renderRoute(true);
    const next = $('#couponInput');
    if (next) {
      next.focus({ preventScroll: true });
      if (state.couponError) next.setAttribute('aria-invalid', 'true');
    }
    if (state.coupon) {
      IT.showToast(`已应用 ${raw} · ${D.coupons[raw].desc}`);
      IT.announce(`优惠码已应用，立减 ${money(D.coupons[raw].amount)}`);
    } else {
      IT.announce(state.couponError);
    }
  }

  function openRemoveConfirm(id) {
    const g = state.cart.find(x => x.id === id);
    if (!g) return;
    const q = IT.quoteGroup(g);
    const p = IT.productOf(g.productId);
    const listed = q.lines.map(l => `<li><span>${esc(l.name)}</span><span>${esc(l.meta)}</span></li>`).join('');
    IT.openSheet({
      eyebrow: '移除配置组', title: '移除这组配置？',
      body: `
        <p class="sheet-lead">将从购物车移除 <strong>${esc(p.name)} × ${g.qty}</strong> 及以下随主设备交付的关联项：</p>
        <ul class="confirm-list">${listed}</ul>
        <p class="field-hint">只影响这一组；其他组与独立服务保留。移除后需要重新配置才能恢复。</p>
        <div class="sheet-actions">
          <button type="button" class="btn btn-danger btn-block" data-action="confirm-remove-group" data-id="${esc(id)}">确认移除</button>
          <button type="button" class="btn btn-secondary btn-block" data-action="close-sheet">取消</button>
        </div>`
    });
    const cancel = document.querySelector('#sheet [data-action="close-sheet"].btn') || document.querySelector('#sheet .icon-btn');
    if (cancel) cancel.focus();
  }

  /* ================= checkout ================= */
  function payLabel(id) {
    return id === 'waffo' ? '电子钱包 · Waffo（模拟）' : (id === 'usdt' ? 'USDT · TRC20（模拟）' : '银行卡 · Stripe（模拟）');
  }

  function submitCheckout() {
    if (state.submittingOrder) return;
    const d = state.checkoutDraft;
    if (!d) return;
    const errors = {};
    if (!d.name || !d.name.trim()) errors.name = '请填写账单姓名。';
    if (!d.email || !d.email.trim()) errors.email = '请填写邮箱，用于接收交付与账单通知。';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) errors.email = '邮箱格式看起来不正确，请检查后重试。';
    if (!d.address || !d.address.trim()) errors.address = '请填写街道地址。';
    if (!d.terms) errors.terms = '请先阅读并同意服务条款与退款政策。';
    ['name', 'email', 'address', 'terms'].forEach(k => {
      const el = $('#err-' + k);
      if (el) { el.textContent = errors[k] || ''; el.hidden = !errors[k]; }
    });
    ['name', 'email', 'address'].forEach(k => {
      const inp = $('#ck-' + k);
      if (inp) { if (errors[k]) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
    });
    const termsEl = $('#ck-terms');
    if (termsEl) { if (errors.terms) termsEl.setAttribute('aria-invalid', 'true'); else termsEl.removeAttribute('aria-invalid'); }
    const first = ['name', 'email', 'address', 'terms'].find(k => errors[k]);
    if (first) {
      const f = $('#ck-' + first);
      if (f) f.focus();
      IT.announce('请先修正表单中的错误');
      return;
    }
    state.submittingOrder = true;
    const btn = $('#payBtn');
    if (btn) { btn.disabled = true; btn.textContent = '正在创建订单…'; }
    IT.announce('正在创建订单并支付');
    IT.later(() => {
      state.submittingOrder = false;
      const order = createOrderFromCart();
      IT.go('#/pay/' + order.id);
      IT.announce('支付成功，订单已创建');
    }, 700);
  }

  function createOrderFromCart() {
    const selected = state.cart.filter(g => g.selected);
    const totals = IT.cartTotals();
    const seq = state.seq++;
    const oid = 'ORD-261225-' + pad2(seq);
    const lines = [];
    const serviceIds = [];
    const newServices = [];
    let svcIdx = 0;
    selected.forEach(g => {
      const p = IT.productOf(g.productId);
      const q = IT.quoteGroup(g);
      q.lines.forEach(l => lines.push({ name: l.name, meta: l.meta, qty: l.qty, unit: l.unit, total: l.total }));
      const macIds = [];
      for (let i = 0; i < g.qty; i++) {
        svcIdx++;
        const sid = 'SVC-N' + pad2(seq) + '-' + svcIdx;
        newServices.push({
          id: sid, customer: D.user.name, kind: 'device', productId: g.productId, name: p.name,
          unitLabel: `新购 ${pad2(i + 1)} 号机`, spec: q.sku.label, region: IT.regionOf(g.region).label, regionId: g.region,
          plan: `${g.plan} 个月`, price: q.unit, status: 'pending', orderId: oid, net: null,
          period: null, renewals: [], parentId: null, delivery: null
        });
        macIds.push(sid); serviceIds.push(sid);
      }
      const perMac = [
        { on: q.ipOn, kind: 'ip', name: '独享静态 IP', price: 8000 },
        { on: !!q.seatOpt.price, kind: 'seat', name: `授权软件席位 · ${q.seatOpt.label}`, price: q.seatOpt.price },
        { on: q.setupOn, kind: 'setup', name: '开发环境配置', price: 9900 }
      ];
      perMac.forEach(a => {
        if (!a.on) return;
        macIds.forEach((mid, i) => {
          svcIdx++;
          const sid = 'SVC-N' + pad2(seq) + '-' + svcIdx;
          const unitLabel = a.kind === 'ip' ? `IP · 绑定 ${pad2(i + 1)} 号机` : (a.kind === 'seat' ? '独立周期' : `随主设备交付 · ${pad2(i + 1)} 号机`);
          newServices.push({
            id: sid, customer: D.user.name, kind: a.kind, productId: a.kind, name: a.name, unitLabel,
            spec: a.name, region: IT.regionOf(g.region).label, regionId: g.region, plan: `${g.plan} 个月`,
            price: a.price, status: 'pending', orderId: oid, net: null, period: null, renewals: [],
            parentId: a.kind === 'seat' ? null : mid, delivery: null
          });
          serviceIds.push(sid);
        });
      });
    });
    const payMethod = payLabel(state.checkoutDraft ? state.checkoutDraft.pay : 'stripe');
    const deviceCount = selected.reduce((n, g) => n + g.qty, 0);
    const order = {
      id: oid, customer: D.user.name, email: state.checkoutDraft ? state.checkoutDraft.email : D.user.email,
      createdAt: nowLabel(), status: 'paid', statusLabel: '已支付', payMethod,
      title: `${lines[0].name}${lines.length > 1 ? ' 等' : ''} · ${deviceCount} 台设备`,
      lines, subtotal: totals.first,
      coupon: state.coupon ? { code: state.coupon, amount: totals.discount } : null,
      total: totals.total, allocations: [], serviceIds
    };
    state.orders.push(order);
    state.services.push(...newServices);
    state.cart = state.cart.filter(g => !g.selected);
    state.coupon = null; state.couponError = ''; state.couponInput = '';
    state.lastOrderId = oid;
    state.checkoutDraft = null;
    state.editingGroupId = null;
    return order;
  }

  /* ================= secure delivery / renew / refund ================= */
  function openVerifySheet(id) {
    const s = IT.findService(id);
    if (!s || !s.delivery) return;
    IT.openSheet({
      eyebrow: '安全查看凭据', title: '验证身份',
      body: `
        <form id="verifyForm" class="sheet-form" novalidate>
          <p class="sheet-lead">连接凭据属于敏感交付信息。输入 6 位验证码后，可查看 <strong>${esc(svcTitle(s))}</strong> 的初始凭据。</p>
          <div class="field">
            <label for="verifyCode">6 位验证码</label>
            <input id="verifyCode" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="verifyHint err-verify" placeholder="••••••">
            <p class="field-hint" id="verifyHint">演示验证码：<code>482913</code> <button type="button" class="linklike" data-action="fill-code">填入</button></p>
            <p class="field-error" id="err-verify" role="alert" hidden></p>
          </div>
          <div class="sheet-actions">
            <button type="submit" class="btn btn-primary btn-block">验证并查看凭据</button>
            <button type="button" class="btn btn-secondary btn-block" data-action="close-sheet">取消</button>
          </div>
          <p class="fine-print">凭据显示 60 秒后自动隐藏；查看与复制会记入审计（模拟）。</p>
        </form>`
    });
    const inp = $('#verifyCode');
    if (inp) inp.focus();
  }

  function submitVerify() {
    const inp = $('#verifyCode');
    if (!inp) return;
    const code = inp.value.trim();
    const err = $('#err-verify');
    if (code !== '482913') {
      if (err) { err.textContent = '验证码不正确，请输入 6 位演示验证码 482913。'; err.hidden = false; }
      inp.setAttribute('aria-invalid', 'true');
      inp.focus();
      return;
    }
    const route = IT.parseRoute();
    const svcId = route.id;
    state.revealed = { id: svcId };
    IT.closeSheet();
    IT.renderRoute(true);
    IT.showToast('身份验证通过 · 凭据 60 秒后自动隐藏');
    IT.announce('身份验证通过，凭据已显示');
    const copyBtn = document.querySelector('[data-action="copy-secret"]');
    if (copyBtn) copyBtn.focus({ preventScroll: true });
    IT.later(() => {
      if (state.revealed && state.revealed.id === svcId) {
        state.revealed = null;
        const r = IT.parseRoute();
        if (r.name === 'service' && r.id === svcId) IT.renderRoute(true);
        IT.announce('凭据已自动隐藏');
      }
    }, 60000);
  }

  function openRenewSheet(id) {
    const svc = IT.findService(id);
    if (!svc || svc.status !== 'active') return;
    state.renewDraft = { serviceId: id, months: 1 };
    renderRenewSheet();
  }
  function renderRenewSheet() {
    const d = state.renewDraft;
    if (!d) return;
    const svc = IT.findService(d.serviceId);
    if (!svc) return;
    const months = d.months;
    const start = IT.paidThrough(svc);
    const end = addMonths(start, months);
    const total = svc.price * months;
    const tiles = [1, 3, 12].map(m => `
      <label class="opt-tile opt-tile-sm opt-center">
        <input class="sr-radio" type="radio" name="renewMonths" value="${m}" ${months === m ? 'checked' : ''}>
        <span class="opt-title">${m} 个月</span>
        <span class="opt-meta">${money(svc.price * m)}</span>
      </label>`).join('');
    IT.openSheet({
      eyebrow: '续费', title: svcTitle(svc),
      body: `
        <form id="renewForm" class="sheet-form" novalidate>
          <p class="sheet-lead">新续费期从已付到期日 <strong>${esc(start)}</strong> 起顺延，当前期不受影响。</p>
          <fieldset class="cfg-field"><legend>续费时长</legend><div class="opt-grid opt-grid-3">${tiles}</div></fieldset>
          <div class="quote-box">
            <div class="quote-main"><span class="quote-label">本次应付</span><strong class="quote-total" id="renewTotal">${money(total)}</strong></div>
            <p class="quote-break" id="renewBreak">续费期 ${esc(start)} → ${esc(end)} · ${months} 个月</p>
          </div>
          <div class="sheet-actions">
            <button type="submit" class="btn btn-primary btn-block" id="renewSubmit">确认续费并支付 ${money(total)}</button>
            <button type="button" class="btn btn-secondary btn-block" data-action="close-sheet">取消</button>
          </div>
          <p class="fine-print">续费按当前月度价格计算；模拟支付不会产生真实扣款。</p>
        </form>`
    });
    const checked = document.querySelector('#sheet input[name="renewMonths"]:checked');
    if (checked) checked.focus();
  }
  function submitRenew() {
    const d = state.renewDraft;
    if (!d || d.submitting) return;
    const svc = IT.findService(d.serviceId);
    if (!svc) return;
    const checked = document.querySelector('#sheet input[name="renewMonths"]:checked');
    if (checked) d.months = Number(checked.value) || d.months;
    d.submitting = true;
    const btn = $('#renewSubmit');
    if (btn) { btn.disabled = true; btn.textContent = '正在支付…'; }
    IT.announce('正在支付续费');
    IT.later(() => {
      const months = d.months;
      const start = IT.paidThrough(svc);
      const end = addMonths(start, months);
      const amount = svc.price * months;
      const seq = state.seq++;
      const oid = 'ORD-261225-' + pad2(seq);
      const pid = 'PER-' + pad2(seq);
      svc.renewals = svc.renewals || [];
      svc.renewals.push({ id: pid, start, end, amount, orderId: oid, paidAt: D.today });
      state.orders.push({
        id: oid, customer: D.user.name, email: D.user.email, createdAt: nowLabel(),
        status: 'paid', statusLabel: '已支付', payMethod: '银行卡 · Stripe 尾号 4242',
        title: `${svc.name} · ${svc.unitLabel} 续费 ${months} 个月`,
        lines: [{ name: `${svc.name} 续费`, meta: `${svc.unitLabel} · ${start} → ${end}`, qty: 1, unit: amount, total: amount }],
        subtotal: amount, coupon: null, total: amount,
        allocations: [{ serviceId: svc.id, label: `${svc.name} · ${svc.unitLabel} · 续费期`, net: amount }],
        serviceIds: [svc.id]
      });
      const stillOnRenewSheet = state.renewDraft === d;
      if (stillOnRenewSheet) { state.renewDraft = null; IT.closeSheet(); }
      IT.renderRoute(true);
      IT.showToast(`续费成功 · 已延至 ${end}`);
      IT.announce(`续费成功，服务已延至 ${end}`);
      const h1 = document.querySelector('#app h1');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    }, 650);
  }

  function openRefundSheet(id, key, keepFocus) {
    const svc = IT.findService(id);
    if (!svc || !svc.period) return;
    const cur = svc.period;
    const periods = [{ key: 'cur', kind: 'current', periodId: null, period: `${cur.start} → ${cur.end}`, started: true, amount: svc.net != null ? svc.net : svc.price, used: cur.usedDays, total: cur.totalDays }];
    (svc.renewals || []).slice().sort((a, b) => a.start < b.start ? -1 : 1).forEach(r => {
      periods.push({ key: 'ren:' + r.id, kind: 'renewal', periodId: r.id, period: `${r.start} → ${r.end}`, started: false, amount: r.amount, orderId: r.orderId, paidAt: r.paidAt });
    });
    if (!state.refundDraft || state.refundDraft.serviceId !== id || !periods.some(p => p.key === state.refundDraft.key)) {
      state.refundDraft = { serviceId: id, key: (periods.find(p => p.kind === 'renewal') || periods[0]).key };
    }
    if (key && periods.some(p => p.key === key)) state.refundDraft.key = key;
    const sel = periods.find(p => p.key === state.refundDraft.key) || periods[0];
    const options = periods.map(p => {
      const desc = p.kind === 'renewal'
        ? `<span class="period-opt-meta">未开始 · 可全额退回 ${money(p.amount)}</span><span class="period-opt-note">原订单 ${esc(p.orderId)} · 支付于 ${esc(p.paidAt)}</span>`
        : `<span class="period-opt-meta">已开始 · 已使用 ${p.used} / ${p.total} 天</span><span class="period-opt-note">剩余价值需人工售后核对，不能直接在线全额退款</span>`;
      return `
      <label class="period-option">
        <input class="sr-radio" type="radio" name="refundTarget" value="${esc(p.key)}" ${sel.key === p.key ? 'checked' : ''}>
        <span class="period-opt-body">
          <span class="period-opt-title"><strong>${p.kind === 'renewal' ? '续费期' : '当前期'}</strong><span>${esc(p.period)}</span></span>
          ${desc}
        </span>
      </label>`;
    }).join('');
    let tail;
    if (sel.kind === 'renewal') {
      tail = `
        <div class="quote-box">
          <div class="quote-main"><span class="quote-label">预计全额退回</span><strong class="quote-total">${money(sel.amount)}</strong></div>
          <p class="quote-break">未开始 · 原净额全退；当前期保留至 ${esc(cur.end)}</p>
        </div>
        <p class="field-hint">提交后由财务审核；审核期间该续费期暂停交付与变更，你可以在服务详情撤回申请。</p>
        <div class="sheet-actions">
          <button type="submit" class="btn btn-primary btn-block">提交退款申请 ${money(sel.amount)}</button>
          <button type="button" class="btn btn-secondary btn-block" data-action="close-sheet">取消</button>
        </div>`;
    } else {
      const renTotal = (svc.renewals || []).reduce((n, r) => n + r.amount, 0);
      const extra = (svc.kind === 'device' && renTotal)
        ? `本服务还有未开始的续费期（合计 ${money(renTotal)}），可以在上面改选续费期全额退回；原购当前期不能单独直接退。`
        : '当前期剩余价值需要人工售后按政策核对；服务保持有效，不影响已有使用。';
      tail = `
        <div class="notice-bar" role="note">${icon('clock')}<div><strong>已开始的期次需人工核对</strong><span>当前期已使用 ${cur.usedDays} / ${cur.totalDays} 天。${extra}</span></div></div>
        <div class="sheet-actions">
          <button type="submit" class="btn btn-primary btn-block">转交人工售后核对</button>
          <button type="button" class="btn btn-secondary btn-block" data-action="close-sheet">返回</button>
        </div>`;
    }
    IT.openSheet({
      eyebrow: '申请退款', title: svcTitle(svc),
      body: `
        <form id="refundForm" class="sheet-form" novalidate>
          <p class="sheet-lead">选择要退还的期次：未开始的续费期按原净额全额退回；已开始的期次转人工售后核对剩余价值。</p>
          <fieldset class="cfg-field"><legend>退款目标</legend><div class="period-options">${options}</div></fieldset>
          ${tail}
        </form>`
    });
    const r = document.querySelector('#sheet input[name="refundTarget"]:checked');
    if (r) r.focus({ preventScroll: true });
  }

  function submitRefund() {
    const d = state.refundDraft;
    if (!d || d.submitting) return;
    const svc = IT.findService(d.serviceId);
    if (!svc) return;
    const checked = document.querySelector('#sheet input[name="refundTarget"]:checked');
    const key = checked ? checked.value : d.key;
    const seq = state.seq++;
    if (key.indexOf('ren:') === 0) {
      const pid = key.slice(4);
      const r = (svc.renewals || []).find(x => x.id === pid);
      if (!r) return;
      if (state.refunds.some(x => x.serviceId === svc.id && x.periodId === r.id && ['requested', 'processing'].includes(x.state))) {
        IT.showToast('该续费期已有处理中的退款申请');
        return;
      }
      d.submitting = true;
      state.refunds.push({
        id: 'REF-261225-' + pad2(seq), customer: D.user.name, email: D.user.email, orderId: r.orderId, serviceId: svc.id,
        target: { kind: 'renewal', label: `${svc.name} · ${svc.unitLabel} · 续费期`, period: `${r.start} → ${r.end}`, started: false },
        periodId: r.id, amount: r.amount, reason: '客户申请退还未开始续费期', state: 'requested', createdAt: nowLabel(),
        history: [
          { at: nowLabel(), label: '客户提交退款申请', note: `目标：续费期 ${r.start} → ${r.end} · ${money(r.amount)}` },
          { at: nowLabel(), label: '系统核对通过', note: '该续费期尚未开始，可按原净额全额退回；审核期间暂停该期交付与变更。' }
        ]
      });
      state.refundDraft = null;
      IT.closeSheet();
      IT.renderRoute(true);
      IT.showToast(`已提交退款申请 · ${money(r.amount)}`);
      IT.announce('已提交退款申请，审核期间该续费期暂停交付与变更');
      const wd = document.querySelector('[data-action="withdraw-refund"]');
      if (wd) wd.focus({ preventScroll: true });
    } else {
      const cur = svc.period;
      state.refunds.push({
        id: 'REF-261225-' + pad2(seq), customer: D.user.name, email: D.user.email, orderId: svc.orderId, serviceId: svc.id,
        target: { kind: 'current', label: `${svc.name} · ${svc.unitLabel} · 当前期`, period: `${cur.start} → ${cur.end}`, started: true },
        amount: svc.net != null ? svc.net : svc.price, reason: '客户申请核对当前期剩余价值', state: 'support', createdAt: nowLabel(),
        history: [
          { at: nowLabel(), label: '客户提交售后核对', note: '当前期已开始，需人工核对剩余价值。' },
          { at: nowLabel(), label: '已转交关联售后', note: '客服将在 1 个工作日内联系；服务继续有效。' }
        ]
      });
      state.refundDraft = null;
      IT.closeSheet();
      IT.renderRoute(true);
      IT.showToast('已转交人工售后核对');
      IT.announce('已转交人工售后核对，客服将在 1 个工作日内联系');
      const h1 = document.querySelector('#app h1');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    }
  }

  /* ================= admin refunds ================= */
  function focusDrawerAction() {
    const btn = document.querySelector('#sheet .drawer-actions .btn-primary')
      || document.querySelector('#sheet .drawer-actions .btn-secondary')
      || document.querySelector('#sheet .icon-btn');
    if (btn) btn.focus({ preventScroll: true });
  }
  function openRefundDrawer(id) {
    const r = IT.findRefund(id);
    if (!r) return;
    drawerRefundId = id;
    const m = IT.refundStatusMeta(r);
    IT.openSheet({ title: '退款申请 ' + r.id, eyebrow: '退款与售后 · ' + m.label, body: IT.buildRefundDetail(r), drawer: true });
    const closeBtn = document.querySelector('#sheet .icon-btn');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }
  function refreshAfterRefund(id, announceMsg, toastMsg) {
    IT.renderRoute(true);
    if (location.hash.indexOf('#/admin/refunds/') === 0) {
      const r = IT.findRefund(id);
      if (r) {
        drawerRefundId = id;
        const m = IT.refundStatusMeta(r);
        IT.openSheet({ title: '退款申请 ' + r.id, eyebrow: '退款与售后 · ' + m.label, body: IT.buildRefundDetail(r), drawer: true });
        focusDrawerAction();
      }
    }
    if (toastMsg) IT.showToast(toastMsg);
    if (announceMsg) IT.announce(announceMsg);
  }

  let lastRefundActionAt = 0;
  function handleRefundAction(action, id, el) {
    const r = IT.findRefund(id);
    if (!r) return;
    // After an action the drawer re-renders and the next primary button can occupy the same spot;
    // ignore a second click arriving within 350ms so a double-click can never approve + confirm at once.
    const now = Date.now();
    if (now - lastRefundActionAt < 350) return;
    lastRefundActionAt = now;
    const svc = IT.findService(r.serviceId);
    if (action === 'refund-approve') {
      if (r.state !== 'requested') return;
      r.state = 'processing';
      r.history.push({ at: nowLabel(), label: '财务批准退款', note: `批准 ${money(r.amount)}，等待渠道回执` });
      refreshAfterRefund(id, '已批准退款，等待渠道回执', '已批准，等待渠道回执');
    } else if (action === 'refund-reject') {
      if (r.state !== 'requested') return;
      r.state = 'rejected';
      r.history.push({ at: nowLabel(), label: '财务拒绝申请', note: '拒绝原因：演示操作（未产生资金变动）' });
      refreshAfterRefund(id, '已拒绝退款申请', '已拒绝申请');
    } else if (action === 'refund-confirm') {
      if (r.state !== 'processing') return;
      r.state = 'refunded';
      r.history.push({ at: nowLabel(), label: '渠道确认退款', note: `原路退回 ${money(r.amount)}` });
      if (r.target.kind === 'renewal' && r.periodId && svc && svc.renewals) {
        svc.renewals = svc.renewals.filter(p => p.id !== r.periodId);
        r.history.push({ at: nowLabel(), label: '权益已更新', note: `续费期 ${r.target.period} 已取消；当前期保留至 ${svc.period.end}` });
      } else if (svc && ['ip', 'device'].includes(svc.kind)) {
        svc.status = 'reclaiming';
        r.history.push({ at: nowLabel(), label: '权益已更新', note: svc.kind === 'ip' ? '独享静态 IP 停止转发，进入退款回收（模拟）；主设备服务继续' : '服务进入终止回收（模拟）' });
      }
      refreshAfterRefund(id, '已确认退款到账，权益同步更新', '已确认退款到账');
    } else if (action === 'refund-convert') {
      if (r.state !== 'blocked') return;
      const opt = r.renewalOption;
      if (!opt || !svc) return;
      const ren = (svc.renewals || []).find(p => p.id === opt.periodId);
      if (!ren) { IT.showToast('续费期已不存在，无法改退'); IT.announce('续费期已不存在，无法改退'); return; }
      const dup = (IT.state.refunds || []).find(x => x.id !== r.id && x.serviceId === r.serviceId && x.periodId === opt.periodId && ['requested', 'processing', 'unknown'].includes(x.state));
      if (dup) { IT.showToast('该续费期已有处理中的退款申请，无法改退'); IT.announce('该续费期已有处理中的退款申请'); return; }
      r.orderId = ren.orderId;
      r.target = { kind: 'renewal', label: `${svc.name} · ${svc.unitLabel} · 续费期`, period: opt.period, started: false };
      r.amount = opt.amount; r.periodId = opt.periodId; r.state = 'requested';
      delete r.blockReason;
      r.history.push({ at: nowLabel(), label: '管理员改退未开始续费期', note: `原购期保留；新目标：续费期 ${opt.period} · ${money(opt.amount)}，待审核` });
      refreshAfterRefund(id, '已改为退还未开始续费期，待审核', '已改退续费期，待审核');
    } else if (action === 'refund-support') {
      if (r.state !== 'blocked') return;
      r.state = 'support';
      r.history.push({ at: nowLabel(), label: '转关联售后核对', note: '原购期退款转人工售后核对；设备与续费权益保持现状，待核对结果' });
      refreshAfterRefund(id, '已转关联售后核对', '已转关联售后');
    } else if (action === 'refund-query') {
      if (r.state !== 'unknown' || r.querying) return;
      r.querying = true;
      if (el) { el.disabled = true; el.textContent = '查询渠道回执…'; }
      IT.announce('正在查询渠道回执');
      IT.later(() => {
        r.querying = false;
        if (IT.findRefund(r.id) !== r) return; // demo was reset while waiting
        r.state = 'refunded';
        r.history.push({ at: nowLabel(), label: '渠道回执已确认', note: `原路退回 ${money(r.amount)}；退款锁解除` });
        if (svc && svc.kind === 'ip') {
          svc.status = 'reclaiming';
          r.history.push({ at: nowLabel(), label: '权益已更新', note: '独享静态 IP 停止转发，进入退款回收（模拟）' });
        }
        refreshAfterRefund(id, '渠道回执已确认：退款成功，权益已更新', '渠道回执：退款已确认');
      }, 800);
    }
  }

  /* ================= event wiring ================= */
  document.addEventListener('submit', e => {
    const id = e.target.id;
    if (id === 'configForm') { e.preventDefault(); commitProductConfig('cart'); }
    else if (id === 'couponForm') { e.preventDefault(); applyCoupon(); }
    else if (id === 'checkoutForm') { e.preventDefault(); submitCheckout(); }
    else if (id === 'verifyForm') { e.preventDefault(); submitVerify(); }
    else if (id === 'renewForm') { e.preventDefault(); submitRenew(); }
    else if (id === 'refundForm') { e.preventDefault(); submitRefund(); }
  });

  document.addEventListener('input', e => {
    const t = e.target;
    if (t.closest('#couponForm')) {
      state.couponInput = t.value;
      if (state.couponError) {
        state.couponError = '';
        const el = $('#couponError');
        if (el) el.remove();
        t.removeAttribute('aria-invalid');
        t.setAttribute('aria-describedby', 'couponHelp');
      }
      return;
    }
    if (t.closest('#checkoutForm')) {
      const d = state.checkoutDraft;
      if (!d) return;
      const map = { 'ck-name': 'name', 'ck-email': 'email', 'ck-country': 'country', 'ck-city': 'city', 'ck-address': 'address', 'ck-postal': 'postal' };
      if (map[t.id]) {
        d[map[t.id]] = t.value;
        const el = $('#err-' + map[t.id]);
        if (el && !el.hidden) { el.hidden = true; el.textContent = ''; }
        t.removeAttribute('aria-invalid');
      }
      return;
    }
    if (t.id === 'verifyCode') {
      const err = $('#err-verify');
      if (err && !err.hidden) { err.hidden = true; err.textContent = ''; }
      t.removeAttribute('aria-invalid');
    }
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.closest('#configForm')) {
      const cfg = state.productCfg;
      if (!cfg) return;
      const p = IT.productOf(cfg.productId);
      const name = t.name, value = t.value, type = t.type;
      if (name === 'sku') cfg.sku = value;
      else if (name === 'region') {
        cfg.region = value;
        const max = p.stock[cfg.region] || 1;
        if (cfg.qty > max) cfg.qty = max;
        if (!IT.regionOf(cfg.region).ip && cfg.addons.ip) {
          cfg.addons.ip = false;
          IT.showToast('美东暂不支持独享静态 IP，已取消该关联项');
          IT.announce('已取消独享静态 IP');
        }
      } else if (name === 'plan') cfg.plan = Number(value);
      else if (name === 'addon-ip') cfg.addons.ip = t.checked;
      else if (name === 'addon-setup') cfg.addons.setup = t.checked;
      else if (name === 'addon-seat') cfg.addons.seat = value;
      else return;
      const q = IT.quoteGroup(cfg);
      IT.renderRoute(true);
      restoreProductFocus(name, value, type);
      IT.announce(`首次应付 ${money(q.first)}，下次续费 ${money(q.recurring)}`);
      return;
    }
    if (t.matches('[data-group-select]')) {
      const g = state.cart.find(x => x.id === t.dataset.groupSelect);
      if (g) g.selected = t.checked;
      const id = t.dataset.groupSelect;
      IT.renderRoute(true);
      const cb = document.querySelector(`[data-group-select="${id}"]`);
      if (cb) cb.focus({ preventScroll: true });
      const totals = IT.cartTotals();
      IT.announce(`已选 ${totals.selectedCount} 组，首次应付 ${money(totals.total)}`);
      return;
    }
    if (t.closest('#checkoutForm')) {
      const d = state.checkoutDraft;
      if (!d) return;
      if (t.name === 'pay') d.pay = t.value;
      if (t.id === 'ck-terms') {
        d.terms = t.checked;
        const el = $('#err-terms');
        if (el && t.checked) { el.hidden = true; el.textContent = ''; }
        if (t.checked) t.removeAttribute('aria-invalid');
      }
      return;
    }
    if (t.closest('#renewForm') && t.name === 'renewMonths') {
      const d = state.renewDraft;
      const svc = d && IT.findService(d.serviceId);
      if (!d || !svc) return;
      d.months = Number(t.value);
      const start = IT.paidThrough(svc);
      const end = addMonths(start, d.months);
      const total = svc.price * d.months;
      const totalEl = $('#renewTotal'), breakEl = $('#renewBreak'), btn = $('#renewSubmit');
      if (totalEl) totalEl.textContent = money(total);
      if (breakEl) breakEl.textContent = `续费期 ${start} → ${end} · ${d.months} 个月`;
      if (btn) btn.textContent = `确认续费并支付 ${money(total)}`;
      IT.announce(`续费 ${d.months} 个月，应付 ${money(total)}`);
      return;
    }
    if (t.closest('#refundForm') && t.name === 'refundTarget') {
      const d = state.refundDraft;
      if (!d) return;
      openRefundSheet(d.serviceId, t.value, true);
      return;
    }
  });

  const sheet = $('#sheet');
  sheet.addEventListener('click', e => {
    if (e.target === sheet) IT.closeSheet();
  });
  // Explicit Tab wrap inside the modal dialog (Chromium otherwise lets Tab move to browser chrome, activeElement → body).
  sheet.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || !sheet.open) return;
    const f = Array.from(sheet.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'))
      .filter(el => el.getClientRects().length > 0);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    const cur = document.activeElement;
    if (e.shiftKey && (cur === first || !sheet.contains(cur))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (cur === last || !sheet.contains(cur))) { e.preventDefault(); first.focus(); }
  });
  sheet.addEventListener('close', () => {
    if (!state.renewDraft || !state.renewDraft.submitting) state.renewDraft = null;
    state.refundDraft = null;
    // A queued `close` event from a dialog that was immediately re-opened (e.g. drawer → another drawer
    // via hash change, or refreshAfterRefund) must not tear down the new sheet.
    if (sheet.open) return;
    IT.handleSheetClose();
    if (drawerRefundId) {
      const id = drawerRefundId;
      drawerRefundId = null;
      if (location.hash.indexOf('#/admin/refunds/') === 0) {
        history.replaceState(null, '', '#/admin/refunds');
      }
      // Return focus to the row that opened the drawer (the list behind was re-rendered while open);
      // if that row is gone (e.g. it moved out of the current tab), land on the active tab.
      const rowBtn = document.querySelector(`[data-action="open-refund-drawer"][data-id="${id}"]`);
      if (rowBtn && rowBtn.getClientRects().length) rowBtn.focus({ preventScroll: true });
      else {
        const tabBtn = document.querySelector('.tab-btn.is-active');
        if (tabBtn) tabBtn.focus({ preventScroll: true });
      }
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.defaultPrevented) {
      const sheet = $('#sheet');
      if (sheet && sheet.open) return; // native dialog owns Esc when open
      const open = document.querySelector('details.mnav[open]');
      if (open) { e.preventDefault(); closeMnav(open, true); }
      return;
    }
    const tab = e.target.closest && e.target.closest('.tabs [role="tab"]');
    if (!tab) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    const tabs = Array.from(document.querySelectorAll('.tabs [role="tab"]'));
    const idx = tabs.indexOf(tab);
    if (idx < 0) return;
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    e.preventDefault();
    const target = tabs[next];
    state.refundTab = target.dataset.tab;
    IT.renderRoute(true);
    const btn = document.querySelector(`.tab-btn[data-tab="${state.refundTab}"]`);
    if (btn) btn.focus({ preventScroll: true });
  });

  document.addEventListener('toggle', e => {
    const d = e.target;
    if (d && d.matches && d.matches('details.mnav')) syncMnav(d);
  }, true);

  document.addEventListener('click', e => {
    // Mobile nav: summary toggles natively — sync aria-expanded after the default action runs.
    const mnavBtn = e.target.closest && e.target.closest('summary.mnav-btn');
    if (mnavBtn) {
      const d = mnavBtn.closest('details.mnav');
      setTimeout(() => syncMnav(d), 0);
      return;
    }
    const mnavLink = e.target.closest && e.target.closest('.mnav-panel a');
    if (mnavLink) {
      // Close immediately (also covers clicking the link for the current route, where no hashchange fires);
      // the hash default action still navigates.
      closeMnav(mnavLink.closest('details.mnav'), false);
    } else {
      closeOpenMnavs(e.target);
    }
    // Skip link: the router owns the hash, so never let href="#app" become a route (it would 404).
    const skip = e.target.closest && e.target.closest('a.skip-link');
    if (skip) {
      e.preventDefault();
      const appEl = $('#app');
      if (appEl) { appEl.focus(); IT.announce('已跳到主要内容'); }
      return;
    }
    const actEl = e.target.closest('[data-action]');
    if (actEl) {
      const action = actEl.dataset.action;
      const id = actEl.dataset.id;
      if (action === 'reset') {
        IT.resetDemo();
        IT.showToast('已重置演示数据');
        IT.announce('已重置演示数据，回到首页');
        return;
      }
      if (action === 'close-sheet') { IT.closeSheet(); return; }
      if (action === 'scroll-to') {
        const target = document.querySelector(actEl.dataset.target);
        if (target) target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        return;
      }
      if (action === 'qty-dec' || action === 'qty-inc') {
        const cfg = state.productCfg;
        if (!cfg) return;
        const p = IT.productOf(cfg.productId);
        const max = p.stock[cfg.region] || 1;
        cfg.qty = Math.min(max, Math.max(1, (cfg.qty || 1) + (action === 'qty-inc' ? 1 : -1)));
        IT.renderRoute(true);
        const same = document.querySelector(`[data-action="${action}"]`);
        if (same && !same.disabled) same.focus({ preventScroll: true });
        else { const other = document.querySelector(`[data-action="${action === 'qty-inc' ? 'qty-dec' : 'qty-inc'}"]`); if (other) other.focus({ preventScroll: true }); }
        const q = IT.quoteGroup(cfg);
        IT.announce(`数量 ${cfg.qty} 台，首次应付 ${money(q.first)}，下次续费 ${money(q.recurring)}`);
        return;
      }
      if (action === 'buy-now') { commitProductConfig('buy'); return; }
      if (action === 'cancel-edit') { state.editingGroupId = null; state.productCfg = null; return; }
      if (action === 'edit-group') {
        const g = state.cart.find(x => x.id === id);
        if (g) {
          state.editingGroupId = id;
          state.productCfg = { productId: g.productId, sku: g.sku, region: g.region, plan: g.plan, qty: g.qty, addons: { ip: !!g.addons.ip, seat: g.addons.seat || 'none', setup: !!g.addons.setup } };
          IT.go('#/products/' + g.productId);
        }
        return;
      }
      if (action === 'remove-group') { openRemoveConfirm(id); return; }
      if (action === 'confirm-remove-group') {
        state.cart = state.cart.filter(g => g.id !== id);
        if (!state.cart.length) { state.coupon = null; state.couponError = ''; state.couponInput = ''; }
        IT.closeSheet();
        IT.renderRoute(true);
        IT.showToast('已移除该组配置');
        IT.announce('已移除该组配置');
        const h1 = document.querySelector('#app h1');
        if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
        return;
      }
      if (action === 'remove-coupon') {
        state.coupon = null; state.couponError = ''; state.couponInput = '';
        IT.renderRoute(true);
        IT.showToast('已移除优惠码');
        const inp = $('#couponInput');
        if (inp) inp.focus({ preventScroll: true });
        return;
      }
      if (action === 'to-checkout') {
        if (!state.cart.some(g => g.selected)) return;
        IT.go('#/checkout');
        return;
      }
      if (action === 'open-verify') { openVerifySheet(id); return; }
      if (action === 'fill-code') {
        const inp = $('#verifyCode');
        if (inp) { inp.value = '482913'; inp.removeAttribute('aria-invalid'); const err = $('#err-verify'); if (err) { err.hidden = true; err.textContent = ''; } inp.focus(); }
        return;
      }
      if (action === 'copy-secret') { copyText(actEl.dataset.value || ''); return; }
      if (action === 'open-renew') { openRenewSheet(id); return; }
      if (action === 'open-refund') { openRefundSheet(id); return; }
      if (action === 'withdraw-refund') {
        const r = IT.findRefund(id);
        if (r && r.state === 'requested' && r.target.kind === 'renewal') {
          r.state = 'withdrawn';
          r.history.push({ at: nowLabel(), label: '客户撤回申请', note: '续费期恢复交付与变更' });
          IT.renderRoute(true);
          IT.showToast('已撤回退款申请，续费期恢复');
          IT.announce('已撤回退款申请，续费期恢复');
          const h1 = document.querySelector('#app h1');
          if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
        }
        return;
      }
      if (action === 'open-refund-drawer') { IT.go('#/admin/refunds/' + id); return; }
      if (action === 'refund-tab') {
        state.refundTab = actEl.dataset.tab;
        IT.renderRoute(true);
        const tabBtn = document.querySelector(`[data-action="refund-tab"][data-tab="${state.refundTab}"]`);
        if (tabBtn) tabBtn.focus({ preventScroll: true });
        return;
      }
      if (action.indexOf('refund-') === 0 && ['refund-approve', 'refund-reject', 'refund-confirm', 'refund-convert', 'refund-support', 'refund-query'].includes(action)) {
        handleRefundAction(action, id, actEl);
        return;
      }
    }
    const tr = e.target.closest('tr[data-refund-id]');
    if (tr && !e.target.closest('a, button, input, select, label')) {
      IT.go('#/admin/refunds/' + tr.dataset.refundId);
    }
    const qrow = e.target.closest('.queue-row[data-refund-id]');
    if (qrow && !e.target.closest('a, button, input, select, label')) {
      IT.go('#/admin/refunds/' + qrow.dataset.refundId);
    }
  });

  window.addEventListener('hashchange', onRouteChange);

  /* boot */
  IT.renderRoute(true);
  const bootRoute = IT.parseRoute();
  if (bootRoute.name === 'admin-refunds' && bootRoute.id) {
    const bootRefund = IT.findRefund(bootRoute.id);
    if (bootRefund) openRefundDrawer(bootRefund.id);
    else { history.replaceState(null, '', '#/admin/refunds'); IT.showToast('没有找到这条退款申请'); }
  }
  window.IT_BOOTED = true;
})();
