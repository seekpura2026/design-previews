/* ITPURA Commerce — admin views (overview, refund queue + detail) · v3 */
(function () {
  const IT = window.IT;
  const V = (window.IT_VIEWS = window.IT_VIEWS || {});
  const { esc, money, icon } = IT;
  const D = IT.D;

  const PRIORITY = { blocked: 0, unknown: 1, requested: 2, processing: 3, converted: 4, support: 5, refunded: 6, rejected: 7, withdrawn: 8 };
  const OPEN_STATES = ['requested', 'processing', 'blocked', 'unknown'];
  const TODO_STATES = ['requested', 'processing', 'blocked', 'unknown'];
  const DONE_STATES = ['refunded', 'rejected', 'withdrawn', 'support'];

  function adminShell(active, content) {
    const s = IT.state;
    const todo = s.refunds.filter(r => ['requested', 'blocked', 'unknown'].includes(r.state)).length;
    return `
    <div class="admin-shell">
      <aside class="admin-rail" aria-label="后台导航与操作员">
        <div class="rail-top">
          ${IT.wordmark(true)}
          <p class="rail-sub">Commerce · 经营后台</p>
        </div>
        <nav class="rail-nav" aria-label="后台导航">
          <a class="rail-link${active === 'overview' ? ' is-active' : ''}" href="#/admin"${active === 'overview' ? ' aria-current="page"' : ''}><span>经营工作台</span></a>
          <a class="rail-link${active === 'refunds' ? ' is-active' : ''}" href="#/admin/refunds"${active === 'refunds' ? ' aria-current="page"' : ''}><span>退款与售后</span>${todo ? `<span class="rail-count" title="${todo} 项需处理">${todo}</span>` : ''}</a>
        </nav>
        <div class="rail-foot">
          <div class="operator">
            <span class="avatar avatar-dark" aria-hidden="true">${esc(D.operator.initial)}</span>
            <div><strong>${esc(D.operator.name)}</strong><span><span class="operator-role">${esc(D.operator.role)}</span><span class="operator-scope"> · 全部范围</span></span></div>
          </div>
          <div class="rail-links">
            <a href="#/">返回官网</a>
            <button type="button" class="linklike linklike-dark" data-action="reset">重置演示</button>
          </div>
        </div>
        ${IT.mobileNav('admin', IT.cartCount(), 'mnav-admin')}
      </aside>
      <div class="admin-main">
        <div class="admin-content">${content}</div>
      </div>
    </div>`;
  }

  function refundRowLink(r) {
    return `#/admin/refunds/${esc(r.id)}`;
  }

  /* 资金守恒方程：订单实收 − 已退 = 净实收（全部由 state 实时派生；主订单 ORD-261128-042） */
  function conservationData(s) {
    const order = s.orders.find(o => o.id === 'ORD-261128-042') || s.orders.find(o => s.refunds.some(r => r.orderId === o.id)) || s.orders[0];
    if (!order) return null;
    const refunded = s.refunds.filter(x => x.orderId === order.id && x.state === 'refunded').reduce((n, x) => n + x.amount, 0);
    return { order, paid: order.total, refunded, net: order.total - refunded };
  }
  function conservationPanel(s) {
    const c = conservationData(s);
    if (!c) return `
      <section class="panel cons-panel" aria-labelledby="cons-title">
        <div class="panel-head"><h2 id="cons-title">资金守恒速览</h2></div>
        <p class="cons-note">暂无订单数据。</p>
      </section>`;
    return `
      <section class="panel cons-panel" aria-labelledby="cons-title">
        <div class="panel-head"><h2 id="cons-title">资金守恒速览</h2><span class="panel-meta mono">订单 ${esc(c.order.id)}</span></div>
        <p class="conservation-eq mono"><span class="ce-pay">${money(c.paid)}</span><span class="op" aria-hidden="true">−</span><span class="ce-refunded">${money(c.refunded)}</span><span class="op" aria-hidden="true">=</span><span class="ce-net">${money(c.net)}</span></p>
        <p class="cons-note">订单实收 − 已退 = 净实收 · 退款确认后实时重算</p>
      </section>`;
  }
  function rulesPanel() {
    const rules = [
      '未开始的续费期，按原净额全额退回',
      '原购退款受阻时，先改退续费期或转关联售后',
      '回执未知保持退款锁与原期限，不重复发起'
    ];
    return `
      <section class="panel rules-panel" aria-labelledby="rules-title">
        <div class="panel-head"><h2 id="rules-title">处理规则</h2></div>
        <ol class="rule-list">
          ${rules.map((t, i) => `<li><span class="rule-n mono">${String(i + 1).padStart(2, '0')}</span><span>${t}</span></li>`).join('')}
        </ol>
      </section>`;
  }

  /* ---------------- B01 经营工作台 ---------------- */
  V.admin = function () {
    const s = IT.state;
    const actionable = s.refunds.filter(r => ['requested', 'blocked', 'unknown'].includes(r.state));
    const waiting = s.refunds.filter(r => r.state === 'processing');
    const list = s.refunds.filter(r => OPEN_STATES.includes(r.state)).sort((a, b) => (PRIORITY[a.state] - PRIORITY[b.state]) || (a.createdAt < b.createdAt ? 1 : -1));
    const allOrders = s.orders;
    const total30 = allOrders.reduce((n, o) => n + o.total, 0);
    const todayTotal = allOrders.filter(o => o.createdAt.startsWith(D.today)).reduce((n, o) => n + o.total, 0);
    const pendingCount = s.services.filter(x => x.status === 'pending').length;

    const hasBlocked = actionable.some(r => r.state === 'blocked');
    const hasUnknown = actionable.some(r => r.state === 'unknown');
    const headLead = !actionable.length
      ? '队列已清空。新的退款申请、待交付与支付异常会出现在这里。'
      : (hasBlocked && hasUnknown
        ? '队列里同时有回执未知与原购退款受阻的申请；先处理能推进的，再跟进等待回执的。'
        : '每笔按状态给出明确下一步；先处理能推进的，再跟进等待回执的。');
    const queue = list.map(r => {
      const m = IT.refundStatusMeta(r);
      return `
      <li class="queue-row" data-refund-id="${esc(r.id)}">
        <span class="q-app"><span class="q-ref mono">${esc(r.id)}</span><span class="q-time mono">${esc(r.createdAt)}</span></span>
        <span class="q-cust">${esc(r.customer)}</span>
        <span class="q-target"><strong>${esc(r.target.label)}</strong><span class="q-meta">订单 ${esc(r.orderId)} · <span class="nowrap">${esc(r.target.period)}</span></span></span>
        <span class="q-amount mono">${money(r.amount)}</span>
        <span class="q-status">${IT.chip(m.label, m.tone)}</span>
        <span class="q-action"><a class="linklike row-action" href="${refundRowLink(r)}" data-action="open-refund-drawer" data-id="${esc(r.id)}" aria-label="核对 ${esc(r.id)}">核对<span class="q-go" aria-hidden="true">→</span></a></span>
      </li>`;
    }).join('');

    const content = `
      <div class="admin-head">
        <div>
          <p class="eyebrow">经营工作台 · ${esc(D.today)}</p>
          <h1>${actionable.length ? `今天有 ${actionable.length} 项退款需要核对` : '今天没有待核对的退款'}</h1>
          <p class="lead">${headLead}</p>
        </div>
        <a class="btn btn-primary" href="#/admin/refunds">进入退款队列 ${icon('arrowRight')}</a>
      </div>

      <section class="admin-ledger" aria-label="经营账本条">
        <div class="ledger-cell">
          <p class="ledger-value mono"><strong>${actionable.length}</strong><span>项</span></p>
          <p class="ledger-label"><span class="led" aria-hidden="true"></span>待处理退款</p>
        </div>
        <div class="ledger-cell">
          <p class="ledger-value mono"><strong>${money(todayTotal)}</strong></p>
          <p class="ledger-label"><span class="led" aria-hidden="true"></span>今日实收</p>
        </div>
        <div class="ledger-cell">
          <p class="ledger-value mono"><strong>${money(total30)}</strong></p>
          <p class="ledger-label"><span class="led" aria-hidden="true"></span>近 30 天实收</p>
        </div>
        <div class="ledger-cell">
          <p class="ledger-value mono"><strong>${pendingCount}</strong><span>项</span></p>
          <p class="ledger-label"><span class="led" aria-hidden="true"></span>待交付</p>
        </div>
      </section>

      <section class="panel queue-panel" aria-labelledby="queue-title">
        <div class="panel-head">
          <h2 id="queue-title">待处理队列</h2>
          <span class="panel-meta">${list.length} 项 · 按优先级排序${waiting.length ? ` · 其中 ${waiting.length} 项等待渠道回执` : ''}</span>
        </div>
        <div class="queue-head" aria-hidden="true">
          <span>申请</span><span>客户</span><span>对象 / 期次</span><span class="num">金额</span><span>状态</span><span class="num">操作</span>
        </div>
        ${list.length ? `<ul class="queue-list">${queue}</ul>` : '<p class="panel-empty">目前没有进行中的退款申请。</p>'}
        <div class="panel-foot"><a class="text-link" href="#/admin/refunds">查看全部退款记录 ${icon('arrowRight')}</a></div>
      </section>

      <div class="admin-bottom">
        ${conservationPanel(s)}
        ${rulesPanel()}
      </div>
      <p class="admin-footnote">示例数据 · 原型演示 —— 支付、交付、退款与凭据均为前端模拟。</p>`;
    return adminShell('overview', content);
  };

  /* ---------------- 退款队列筛选 ---------------- */
  function filteredRefunds(tab) {
    const s = IT.state;
    let list = s.refunds.slice();
    if (tab === 'todo') list = list.filter(r => TODO_STATES.includes(r.state));
    else if (tab === 'done') list = list.filter(r => DONE_STATES.includes(r.state));
    return list.sort((a, b) => (PRIORITY[a.state] - PRIORITY[b.state]) || (a.createdAt < b.createdAt ? 1 : -1));
  }
  IT.filteredRefunds = filteredRefunds;
  IT.conservationData = conservationData;

  /* ---------------- 退款与售后（列表 + 详情由 app.js 以抽屉打开） ---------------- */
  V.adminRefunds = function () {
    const s = IT.state;
    const tab = s.refundTab || 'todo';
    if (!s.refundTab) s.refundTab = tab;
    const rows = filteredRefunds(tab);
    const todoCount = s.refunds.filter(r => TODO_STATES.includes(r.state)).length;
    const tabs = [
      { id: 'todo', label: '需处理', count: todoCount },
      { id: 'all', label: '全部', count: s.refunds.length },
      { id: 'done', label: '已完成', count: s.refunds.filter(r => DONE_STATES.includes(r.state)).length }
    ];
    const tabHtml = tabs.map(t => `<button type="button" class="tab-btn${tab === t.id ? ' is-active' : ''}" role="tab" id="rtab-${t.id}" aria-selected="${tab === t.id}" aria-controls="refundPanel" tabindex="${tab === t.id ? '0' : '-1'}" data-action="refund-tab" data-tab="${t.id}">${t.label}<span class="tab-count">${t.count}</span></button>`).join('');

    const body = rows.map(r => {
      const m = IT.refundStatusMeta(r);
      const done = !TODO_STATES.includes(r.state);
      return `
      <tr data-refund-id="${esc(r.id)}" class="${done ? 'is-done-row' : ''}">
        <td data-label="申请"><span class="mono refund-id">${esc(r.id)}</span><span class="cell-sub mono">${esc(r.createdAt)}</span></td>
        <td data-label="客户"><strong>${esc(r.customer)}</strong></td>
        <td data-label="对象 / 期次"><strong>${esc(r.target.label)}</strong><span class="cell-sub">订单 ${esc(r.orderId)} · <span class="nowrap">${esc(r.target.period)}</span></span></td>
        <td data-label="金额" class="num"><strong>${money(r.amount)}</strong></td>
        <td data-label="状态">${IT.chip(m.label, m.tone)}</td>
        <td class="cell-action"><button type="button" class="linklike row-action" data-action="open-refund-drawer" data-id="${esc(r.id)}">${done ? '查看' : '核对'} ${icon('chevron')}</button></td>
      </tr>`;
    }).join('');

    const content = `
      <div class="admin-head">
        <div>
          <p class="eyebrow">财务与售后</p>
          <h1>退款与售后</h1>
          <p class="lead">按订单单位与期次核对退款。原购期存在未开始续费期时阻断单次原购退款；回执未知时保持退款锁与资金暂挂。</p>
        </div>
      </div>
      <div class="refund-toolbar">
        <div class="tabs" role="tablist" aria-label="退款申请筛选">${tabHtml}</div>
        <p class="toolbar-note">${tab === 'todo' ? `按优先级排列：受阻 / 未知 / 待审核 / 等待回执` : (tab === 'done' ? '已完成或已撤回的申请' : '全部退款申请记录')}</p>
      </div>
      <div class="panel table-panel" id="refundPanel" role="tabpanel" aria-labelledby="rtab-${tab}">
        <table class="data-table refund-table">
          <caption class="sr-only">退款申请列表</caption>
          <thead>
            <tr><th scope="col">申请</th><th scope="col">客户</th><th scope="col">对象 / 期次</th><th scope="col" class="num">金额</th><th scope="col">状态</th><th scope="col"><span class="sr-only">操作</span></th></tr>
          </thead>
          <tbody>
            ${body || `<tr class="empty-tr"><td colspan="6"><div class="table-empty"><strong>这个筛选下没有退款申请</strong><span>切换到「全部」可以查看历史记录。</span></div></td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="admin-bottom admin-bottom-refunds">
        ${conservationPanel(s)}
        ${rulesPanel()}
      </div>
      <p class="admin-footnote">示例数据 · 原型演示 —— 支付、交付、退款与凭据均为前端模拟。</p>`;
    return adminShell('refunds', content);
  };

  /* ---------------- 退款详情（抽屉内容） ---------------- */
  IT.buildRefundDetail = function (r) {
    const s = IT.state;
    const svc = IT.findService(r.serviceId);
    const order = IT.findOrder(r.orderId);
    const m = IT.refundStatusMeta(r);
    const alloc = order && order.allocations ? order.allocations.find(a => a.serviceId === r.serviceId) : null;
    const unitNet = alloc ? alloc.net : (svc ? svc.net : null);
    const otherRefunded = s.refunds.filter(x => x.id !== r.id && x.serviceId === r.serviceId && x.orderId === r.orderId && x.state === 'refunded').reduce((n, x) => n + x.amount, 0);
    const orderNetNow = order ? order.total - s.refunds.filter(x => x.orderId === order.id && x.state === 'refunded').reduce((n, x) => n + x.amount, 0) : 0;
    const alreadyRefunded = r.state === 'refunded';
    const inbound = ['requested', 'processing', 'unknown'].includes(r.state);
    const netAfter = order ? orderNetNow - (inbound ? r.amount : 0) : 0;
    const opt = r.renewalOption || { amount: 0, period: '' };

    let conclusion = '';
    let equity = '';
    let tone = 'strong';
    if (r.state === 'support') {
      conclusion = '已转关联售后核对；原购期退款待售后结论。';
      equity = '核对期间设备与续费权益保持现状，不会自动扣款或回收。';
      tone = 'neutral';
    } else if (r.state === 'blocked') {
      conclusion = `暂不可退：先处理未开始续费期 ${money(opt.amount)}${opt.period ? `（${opt.period}）` : ''}。`;
      equity = '原购期保留；改退续费期或转关联售后核对后再推进。';
      tone = 'error';
    } else if (r.state === 'unknown') {
      conclusion = `结果未知：退款锁保持，${money(r.amount)} 资金暂挂，服务期限不变。`;
      equity = '不重复发起退款；重新查询渠道回执并确认后再更新权益。';
      tone = 'error';
    } else if (r.target.kind === 'renewal') {
      if (r.state === 'refunded') {
        conclusion = '已退款完成；该续费期已取消，当前期保留。';
        equity = `${svc ? svc.name : '服务'} 续费期 ${r.target.period} 已取消；当前期保留至 ${svc && svc.period ? svc.period.end : '—'}。`;
        tone = 'ok';
      } else if (r.state === 'rejected' || r.state === 'withdrawn') {
        conclusion = r.state === 'rejected' ? '已拒绝，未产生资金变动；续费期保留。' : '客户已撤回，续费期保留。';
        equity = `续费期 ${r.target.period} 继续有效。`;
        tone = 'neutral';
      } else if (r.state === 'processing') {
        conclusion = '已批准，等待渠道回执；确认后取消该续费期。';
        equity = `续费期 ${r.target.period} 暂停交付与变更；当前期保留至 ${svc && svc.period ? svc.period.end : '—'}。`;
      } else {
        conclusion = '续费期尚未开始：按原净额全额退回，不触碰当前期。';
        equity = `审核/退款期间该续费期暂停交付与变更；确认后取消该期，当前期保留至 ${svc && svc.period ? svc.period.end : '—'}。`;
      }
    } else if (svc && svc.kind === 'ip') {
      if (r.state === 'refunded') {
        conclusion = `已退款完成；订单净实收 ${money(orderNetNow)}，主设备服务继续。`;
        equity = '独享静态 IP 进入退款回收（模拟），停止转发并等待容量释放；主设备服务不受影响。';
        tone = 'ok';
      } else if (r.state === 'rejected' || r.state === 'withdrawn') {
        conclusion = r.state === 'rejected' ? '已拒绝，未产生资金变动。' : '客户已撤回，服务继续。';
        equity = '独享静态 IP 保持有效。';
        tone = 'neutral';
      } else if (r.state === 'processing') {
        conclusion = '已批准，等待渠道回执；主设备服务继续。';
        equity = '确认后独享静态 IP 进入退款回收（模拟）；独立设备服务继续有效。';
      } else {
        conclusion = '该单位实付清晰、无其他处理中退款：可全额退回；主设备服务继续。';
        equity = '退款确认后进入回收（模拟）；独立设备服务继续有效。';
      }
    } else {
      conclusion = '按该单位实际成交净额核对。';
      equity = '确认后按合同终止并进入回收（模拟）。';
    }

    let notice = '';
    if (r.state === 'blocked') {
      notice = `
        <div class="notice-bar is-error" role="status">
          ${icon('warn')}
          <div>
            <strong>原购退款受阻 · 先处理未开始续费期</strong>
            <span>${esc(r.blockReason || '')}</span>
          </div>
        </div>`;
    } else if (r.state === 'unknown') {
      notice = `
        <div class="notice-bar is-error" role="status">
          ${icon('warn')}
          <div>
            <strong>渠道回执未知 · 退款锁保持</strong>
            <span>${money(r.amount)} 资金暂挂，服务期限不变，不重复发起退款。重新查询到明确回执后再推进。</span>
          </div>
        </div>`;
    }

    const actions = [];
    if (r.state === 'requested') {
      actions.push(`<button type="button" class="btn btn-primary btn-block" data-action="refund-approve" data-id="${esc(r.id)}">批准退款 ${money(r.amount)}</button>`);
      actions.push(`<button type="button" class="btn btn-secondary btn-block" data-action="refund-reject" data-id="${esc(r.id)}">拒绝申请</button>`);
    } else if (r.state === 'processing') {
      actions.push(`<button type="button" class="btn btn-primary btn-block" data-action="refund-confirm" data-id="${esc(r.id)}">确认渠道已退款 ${money(r.amount)}</button>`);
    } else if (r.state === 'blocked') {
      actions.push(`<button type="button" class="btn btn-primary btn-block" data-action="refund-convert" data-id="${esc(r.id)}">改为退还未开始续费期 ${money(opt.amount)}</button>`);
      actions.push(`<button type="button" class="btn btn-secondary btn-block" data-action="refund-support" data-id="${esc(r.id)}">转关联售后核对</button>`);
    } else if (r.state === 'unknown') {
      actions.push(`<button type="button" class="btn btn-primary btn-block" data-action="refund-query" data-id="${esc(r.id)}">重新查询渠道回执</button>`);
    } else {
      actions.push(`<button type="button" class="btn btn-secondary btn-block" data-action="close-sheet">关闭</button>`);
    }

    const lineRows = order ? order.lines.map(l => `<li><span>${esc(l.name)} × ${l.qty}<em>${esc(l.meta)}</em></span><strong>${money(l.total)}</strong></li>`).join('') : '';
    const allocRows = order && order.allocations ? order.allocations.map(a => `<li class="${a.serviceId === r.serviceId ? 'is-target' : ''}"><span>${esc(a.label)}</span><strong>${money(a.net)}</strong></li>`).join('') : '';

    return `
      <div class="refund-detail">
        ${notice}
        <div class="refund-amount-box">
          <div class="ra-main">
            <p class="ra-label mono">申请金额</p>
            <strong class="refund-big mono">${money(r.amount)}</strong>
          </div>
          <div class="refund-target">
            <strong>${esc(r.target.label)}</strong>
            <span class="mono">${esc(r.target.period)} · ${r.target.started ? '已开始' : '未开始'}</span>
            <span>${IT.chip(m.label, m.tone)}</span>
          </div>
        </div>
        <p class="refund-reason"><strong>客户原因</strong>${esc(r.reason)}</p>

        <section class="detail-section" aria-labelledby="rd-check">
          <h3 id="rd-check">资金与权益核对</h3>
          <dl class="kv-list kv-bordered">
            <div><dt>客户</dt><dd>${esc(r.customer)}</dd></div>
            <div><dt>目标订单</dt><dd><span class="mono">${esc(r.orderId)}</span></dd></div>
            <div><dt>目标期次</dt><dd>${esc(r.target.period)} · ${r.target.started ? '已开始' : '未开始'}</dd></div>
            <div><dt>该单位成交净额</dt><dd class="mono">${unitNet == null ? '—' : money(unitNet)}</dd></div>
            <div><dt>已退款（其他申请）</dt><dd class="mono">${otherRefunded ? money(otherRefunded) : '¥0.00'}</dd></div>
            <div><dt>订单实付 / 当前净实收</dt><dd class="mono">${order ? `${money(order.total)} / ${money(orderNetNow)}` : '—'}</dd></div>
            ${alreadyRefunded ? `<div><dt>本次已退</dt><dd class="mono">${money(r.amount)}</dd></div>` : (inbound ? `<div><dt>若本次退回后净实收</dt><dd><strong class="mono">${money(netAfter)}</strong></dd></div>` : '')}
            <div class="row-conclusion"><dt>核对结论</dt><dd class="dd-strong dd-${tone}">${conclusion}</dd></div>
            <div><dt>关联权益</dt><dd>${equity}</dd></div>
          </dl>
        </section>

        ${order ? `
        <details class="snapshot">
          <summary>订单与分项快照 <span class="mono">${esc(order.id)}</span> ${icon('down')}</summary>
          <div class="snapshot-body">
            <ul class="snap-lines">${lineRows}</ul>
            <dl class="snap-totals">
              <div><dt>小计</dt><dd>${money(order.subtotal)}</dd></div>
              ${order.coupon ? `<div><dt>优惠 ${esc(order.coupon.code)}</dt><dd>-${money(order.coupon.amount)}</dd></div>` : ''}
              <div><dt>实付</dt><dd>${money(order.total)}</dd></div>
            </dl>
            ${allocRows ? `<p class="snap-label">分项净额（资金分摊）</p><ul class="snap-alloc">${allocRows}</ul>` : ''}
          </div>
        </details>` : ''}

        <section class="detail-section" aria-labelledby="rd-history">
          <h3 id="rd-history">处理记录</h3>
          <ol class="timeline">
            ${r.history.map(h => `<li><span class="timeline-dot" aria-hidden="true"></span><div><strong>${esc(h.label)}</strong><span><span class="mono">${esc(h.at)}</span> · ${esc(h.note)}</span></div></li>`).join('')}
          </ol>
        </section>

        <p class="fine-print">所有审批、退款与回执确认均为原型模拟，不会产生真实资金变动；状态变化会同步到客户中心与经营快照。</p>
        <div class="drawer-actions">${actions.join('')}</div>
      </div>`;
  };
})();
