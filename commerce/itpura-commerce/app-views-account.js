/* ITPURA Commerce — customer center views (overview, service detail, orders & bills) */
(function () {
  const IT = window.IT;
  const V = (window.IT_VIEWS = window.IT_VIEWS || {});
  const { esc, money, icon } = IT;
  const D = IT.D;

  function daysBetween(a, b) {
    return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
  }
  function daysLeft(service) {
    if (!service.period) return null;
    return Math.max(0, daysBetween(D.today, service.period.end));
  }
  function paidThrough(service) {
    if (!service.period) return null;
    const last = (service.renewals || []).slice().sort((a, b) => a.end < b.end ? 1 : -1)[0];
    return last ? last.end : service.period.end;
  }
  function serviceStatusMeta(service) {
    const map = {
      active: { label: '有效', tone: 'ok' },
      pending: { label: '待交付', tone: 'neutral' },
      reclaiming: { label: '退款回收中', tone: 'neutral' },
      released: { label: '已释放', tone: 'neutral' }
    };
    return map[service.status] || { label: service.status, tone: 'neutral' };
  }
  function refundStatusMeta(refund) {
    const map = {
      requested: { label: '待审核', tone: 'neutral' },
      processing: { label: '退款中', tone: 'neutral' },
      refunded: { label: '已退款', tone: 'ok' },
      rejected: { label: '已拒绝', tone: 'neutral' },
      blocked: { label: '原购退款受阻', tone: 'error' },
      unknown: { label: '回执未知', tone: 'error' },
      withdrawn: { label: '已撤回', tone: 'neutral' },
      support: { label: '关联售后核对中', tone: 'neutral' }
    };
    return map[refund.state] || { label: D.stateLabels[refund.state] || refund.state, tone: 'neutral' };
  }
  function chip(text, tone) {
    return `<span class="status-chip is-${tone || 'neutral'}"><span class="dot" aria-hidden="true"></span>${esc(text)}</span>`;
  }
  IT.serviceStatusMeta = serviceStatusMeta;
  IT.refundStatusMeta = refundStatusMeta;
  IT.daysLeft = daysLeft;
  IT.paidThrough = paidThrough;
  IT.chip = chip;

  function serviceTitle(s) {
    if (s.kind === 'device') return `${s.name} · ${s.unitLabel}`;
    return s.name;
  }
  function serviceSub(s) {
    if (s.kind === 'device') return `${s.spec} · ${s.region} · ${s.plan}`;
    return s.parentId ? `${s.unitLabel} · ${s.plan}` : `${s.region} · ${s.plan}`;
  }

  const OPEN_PRIORITY = { requested: 0, processing: 1, unknown: 2, blocked: 3 };

  // All open refunds for a service, most-actionable first: requested/processing (newest first),
  // then unknown/blocked (newest first). A service can hold several (e.g. a blocked original-period
  // request and a fresh renewal-period request), so the banner must not blindly take the first one.
  function openRefundsFor(s) {
    return (IT.state.refunds || [])
      .filter(r => r.serviceId === s.id && r.customer === s.customer && OPEN_PRIORITY[r.state] !== undefined)
      .sort((a, b) => (OPEN_PRIORITY[a.state] - OPEN_PRIORITY[b.state]) || (a.createdAt < b.createdAt ? 1 : -1));
  }
  function openRefundFor(s) { return openRefundsFor(s)[0] || null; }

  // Customer-facing copy for a blocked original-period request (no back-office wording).
  function blockedCustomerNote(r) {
    const opt = r.renewalOption;
    if (opt && opt.amount) {
      return `原购期暂不能直接退款：订单还有未开始的已付续费期（${opt.period} · ${money(opt.amount)}），终止原购期会一并回收设备并影响该续费权益。你可以改为申请退还未开始的续费期，或转交人工售后核对。`;
    }
    return r.blockReason || '原购期暂不能直接退款；可改选未开始的续费期，或转交人工售后核对。';
  }
  function refundBannerCopy(r) {
    const m = refundStatusMeta(r);
    if (r.state === 'requested' || r.state === 'processing') {
      return {
        label: m.label,
        tone: 'neutral',
        text: r.target.kind === 'renewal'
          ? '审核期间该续费期暂停交付与变更；你可以撤回申请。当前期使用不受影响。'
          : '退款处理中，请等待结果；如有疑问可联系人工售后。'
      };
    }
    if (r.state === 'unknown') {
      return { label: m.label, tone: 'error', text: '渠道回执尚未确认，退款处理暂挂、服务期限不变；我们会继续跟进，无需重复提交。' };
    }
    return { label: m.label, tone: m.tone, text: blockedCustomerNote(r) };
  }

  /* ---------------- P22 客户概览 ---------------- */
  V.account = function () {
    const me = D.user.name;
    const services = IT.servicesByCustomer(me);
    const orders = IT.ordersByCustomer(me);
    const refunds = IT.state.refunds.filter(r => r.customer === me && ['requested', 'processing', 'blocked', 'unknown'].includes(r.state))
      .sort((a, b) => (OPEN_PRIORITY[a.state] - OPEN_PRIORITY[b.state]) || (a.createdAt < b.createdAt ? 1 : -1));
    const pending = services.filter(s => s.status === 'pending');
    const attention = [];
    refunds.forEach(r => {
      const s = IT.findService(r.serviceId);
      const m = refundStatusMeta(r);
      attention.push(`
        <li class="attention-row">
          <div class="attention-main">
            ${chip(m.label, m.tone)}
            <div><strong>${esc(r.target.label)}</strong><span><span class="nowrap">${esc(r.target.period)}</span> · 申请金额 ${money(r.amount)}</span></div>
          </div>
          <a class="text-link" href="#/account/services/${esc(r.serviceId)}">查看服务 ${icon('arrowRight')}</a>
        </li>`);
    });
    pending.forEach(s => {
      attention.push(`
        <li class="attention-row">
          <div class="attention-main">
            ${chip('待交付', 'neutral')}
            <div><strong>${esc(serviceTitle(s))}</strong><span>已支付，等待人工交付 · 通常 2 小时内完成</span></div>
          </div>
          <a class="text-link" href="#/account/services/${esc(s.id)}">查看服务 ${icon('arrowRight')}</a>
        </li>`);
    });

    const cards = services.map(s => {
      const m = serviceStatusMeta(s);
      const dl = daysLeft(s);
      let term = '等待人工交付';
      let termSub = '交付后显示连接信息';
      if (s.status === 'reclaiming') { term = '退款已确认'; termSub = '资源回收中'; }
      else if (s.status === 'active' && s.period) {
        const pt = paidThrough(s);
        if (s.renewals && s.renewals.length) {
          term = `当前期至 ${s.period.end}`;
          termSub = `已预付续费至 ${pt}`;
        } else if (dl <= 7) {
          term = `当前期至 ${s.period.end}`;
          termSub = `还剩 ${dl} 天 · 到期前可续费`;
        } else {
          term = `当前期至 ${s.period.end}`;
          termSub = `还剩 ${dl} 天`;
        }
      }
      return `
      <a class="service-card" href="#/account/services/${esc(s.id)}">
        <span class="service-ico" aria-hidden="true">${icon(s.kind === 'device' ? 'server' : 'spark')}</span>
        <span class="service-main">
          <span class="service-title-line"><strong>${esc(serviceTitle(s))}</strong>${chip(m.label, m.tone)}</span>
          <span class="service-meta">${esc(serviceSub(s))} · <span class="nowrap">订单 ${esc(s.orderId)}</span></span>
        </span>
        <span class="service-term"><strong>${term}</strong><span>${termSub}</span></span>
        <span class="service-arrow" aria-hidden="true">${icon('chevron')}</span>
      </a>`;
    }).join('');

    const recentOrder = orders.slice().sort((a, b) => a.createdAt < b.createdAt ? 1 : -1)[0];
    return `
    <section class="view view-account">
      <div class="page-head">
        <p class="eyebrow">客户中心</p>
        <h1>下午好，${esc(me)}</h1>
        <p class="sub">${services.length} 项服务在账户中：${services.filter(s => s.status === 'active').length} 项有效${pending.length ? `，${pending.length} 项等待交付` : ''}。</p>
      </div>
      <div class="account-layout">
        <div class="account-main">
          <section class="panel" aria-labelledby="att-title">
            <div class="panel-head"><h2 id="att-title">需要关注</h2><span class="panel-count">${attention.length} 项</span></div>
            ${attention.length ? `<ul class="attention-list">${attention.join('')}</ul>` : '<p class="panel-empty">目前没有需要处理的事项。</p>'}
          </section>
          <section class="panel" aria-labelledby="svc-title">
            <div class="panel-head">
              <h2 id="svc-title">我的服务</h2>
              <a class="text-link" href="#/account/services/SVC-M4-02">全部服务 ${icon('arrowRight')}</a>
            </div>
            <div class="service-list">${cards}</div>
          </section>
        </div>
        <aside class="account-side">
          <section class="panel side-panel">
            <div class="panel-head"><h2>账户</h2></div>
            <div class="account-ident">
              <span class="avatar avatar-lg" aria-hidden="true">${esc(me.slice(0, 1))}</span>
              <div><strong>${esc(me)}</strong><span>${esc(D.user.email)}</span></div>
            </div>
            <dl class="kv-list">
              <div><dt>订单</dt><dd>${orders.length} 笔</dd></div>
              <div><dt>最近订单</dt><dd class="mono">${recentOrder ? esc(recentOrder.id) : '—'}</dd></div>
              <div><dt>最近实付</dt><dd class="mono">${recentOrder ? money(recentOrder.total) : '—'}</dd></div>
            </dl>
            <a class="btn btn-secondary btn-block" href="#/account/orders">订单与账单</a>
          </section>
          <section class="panel side-panel side-note">
            <p><strong>有疑问？</strong>已开始的期次退款或配置变更需要人工核对。你可以在服务详情里发起售后。</p>
          </section>
        </aside>
      </div>
    </section>`;
  };

  /* ---------------- P24 服务详情 ---------------- */
  V.service = function (route) {
    const s = IT.findService(route.id);
    const me = D.user.name;
    if (!s || s.customer !== me) {
      return `
      <section class="view view-service">
        <div class="empty-card">
          <p class="eyebrow">服务详情</p>
          <h1>无法查看这项服务</h1>
          <p>服务不存在，或不属于当前登录账户（演示账户：${esc(me)}）。跨账户服务不会显示任何信息。</p>
          <a class="btn btn-primary" href="#/account">返回客户中心</a>
        </div>
      </section>`;
    }
    const m = serviceStatusMeta(s);
    const dl = daysLeft(s);
    const openList = openRefundsFor(s);
    const pendingRefund = openList[0] || null;
    const secondaryBlocked = openList.find(r => r.state === 'blocked' && r !== pendingRefund) || null;
    const allRefunds = IT.refundsByService(s.id).filter(r => r.customer === me).sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
    const tickets = IT.state.tickets.filter(t => t.serviceId === s.id);
    const renewals = (s.renewals || []).slice().sort((a, b) => a.start < b.start ? -1 : 1);
    const parent = s.parentId ? IT.findService(s.parentId) : null;
    const revealed = IT.state.revealed && IT.state.revealed.id === s.id;
    const canRenew = s.status === 'active';
    const canRefund = s.status === 'active';

    /* periods panel */
    let periodsHtml = '';
    if (s.status === 'pending') {
      periodsHtml = `
        <div class="pending-box">
          <div class="pending-head"><span class="pulse-dot" aria-hidden="true"></span><strong>正在等待人工交付</strong></div>
          <p>订单已支付，交付人员会准备设备并完成初始化。通常 2 小时内完成；交付后这里会显示连接地址与凭据查看入口。</p>
          <ol class="mini-steps">
            <li class="is-done">${icon('check')}支付成功</li>
            <li class="is-current">人工交付</li>
            <li>可以连接</li>
          </ol>
        </div>`;
    } else if (s.period) {
      const cur = s.period;
      const remain = dl;
      periodsHtml = `
        <ol class="period-list">
          <li class="period-item is-current${s.status === 'reclaiming' ? ' is-ended' : ''}">
            <div class="period-top">
              <span class="period-tag">当前期</span>
              <strong class="nowrap">${esc(cur.start)} → ${esc(cur.end)}</strong>
              ${s.status === 'reclaiming' ? chip('退款已确认 · 回收中', 'neutral') : (renewals.length ? chip('已衔接续费期', 'ok') : (remain <= 7 ? chip(`还剩 ${remain} 天`, 'neutral') : chip(`还剩 ${remain} 天`, 'ok')))}
            </div>
            <p class="period-sub">${s.status === 'reclaiming' ? '当前期按合同提前结束，资源正在撤权与回收（模拟）；确认回收后才会释放容量。' : `已使用 ${cur.usedDays} / ${cur.totalDays} 天 · 本期实付 ${money(s.net || s.price)}${s.kind === 'ip' ? '（订单分项净额）' : ''}`}</p>
          </li>
          ${renewals.map(r => {
            const held = allRefunds.find(x => x.target.kind === 'renewal' && x.periodId === r.id && ['requested', 'processing'].includes(x.state));
            return `
          <li class="period-item is-future${held ? ' is-held' : ''}">
            <div class="period-top">
              <span class="period-tag">续费期</span>
              <strong class="nowrap">${esc(r.start)} → ${esc(r.end)}</strong>
              ${held ? chip('退款审核中 · 暂停', 'neutral') : chip(`已支付 ${money(r.amount)}`, 'ok')}
            </div>
            <p class="period-sub">尚未开始 · 订单 ${esc(r.orderId)} · 支付于 ${esc(r.paidAt)}。${held ? '该期正在退款审核中，暂停交付与变更；如需继续使用可在上方撤回申请。' : '开始前可按原净额全额退回；开始后进入当前期规则。'}</p>
          </li>`;
          }).join('')}
        </ol>
        ${(!renewals.length && s.status === 'active') ? `<p class="panel-note">当前没有已预付的续费期。到期前续费会按当前到期日顺延；到期未续费将停止服务并保留数据 7 天（示例政策）。</p>` : ''}`;
    }

    /* delivery panel */
    let deliveryHtml = '';
    if (s.status === 'pending') {
      deliveryHtml = `
        <div class="locked-rows">
          <div class="kv-row"><span>连接地址</span><span class="muted">交付后显示</span></div>
          <div class="kv-row"><span>SSH 用户名</span><span class="muted">交付后显示</span></div>
          <div class="kv-row"><span>初始凭据</span><span class="muted">交付后需要二次验证</span></div>
        </div>
        <p class="panel-note">交付完成后会发送站内通知；凭据不会通过普通邮件发送。</p>`;
    } else if (s.status === 'reclaiming') {
      deliveryHtml = `<p class="panel-note">退款已确认，连接信息已停止使用。资源回收完成后服务将标记为已释放。</p>`;
    } else if (s.kind === 'device' && s.delivery) {
      deliveryHtml = `
        <div class="kv-rows">
          <div class="kv-row"><span>连接地址</span><code>${esc(s.delivery.host)}</code></div>
          <div class="kv-row"><span>SSH 用户名</span><code>${esc(s.delivery.user)}</code></div>
          <div class="kv-row"><span>初始凭据</span>
            ${revealed
              ? `<span class="secret-inline"><code id="secretValue">${esc(s.delivery.secret)}</code><button type="button" class="linklike" data-action="copy-secret" data-value="${esc(s.delivery.secret)}">${icon('copy')}复制</button></span>`
              : `<span class="secret-masked"><code aria-hidden="true">••••-••••-••••</code><button type="button" class="btn btn-secondary btn-sm" data-action="open-verify" data-id="${esc(s.id)}">${icon('lock')}验证身份查看</button></span>`}
          </div>
        </div>
        <p class="panel-note">${esc(s.delivery.note)}${revealed ? ' 凭据将在 60 秒后自动隐藏。' : ''}</p>`;
    } else if (s.kind === 'ip' && s.delivery) {
      deliveryHtml = `
        <div class="kv-rows">
          <div class="kv-row"><span>IP 地址</span><code>${esc(s.delivery.ip)}</code></div>
          <div class="kv-row"><span>网关</span><code>${esc(s.delivery.gateway)}</code></div>
          ${parent ? `<div class="kv-row"><span>绑定主设备</span><a class="text-link" href="#/account/services/${esc(parent.id)}">${esc(serviceTitle(parent))} ${icon('arrowRight')}</a></div>` : ''}
        </div>
        <p class="panel-note">${esc(s.delivery.note)}</p>`;
    }

    /* after-sales panel */
    let afterHtml = '';
    if (allRefunds.length || tickets.length) {
      afterHtml = `
      <section class="panel" aria-labelledby="after-title">
        <div class="panel-head"><h2 id="after-title">售后记录</h2></div>
        <ul class="after-list">
          ${allRefunds.map(r => {
            const rm = refundStatusMeta(r);
            return `<li class="after-row">
              <div><strong>${esc(r.target.label)}</strong><span><span class="nowrap">${esc(r.target.period)}</span> · ${money(r.amount)} · <span class="nowrap">${esc(r.id)}</span></span></div>
              ${chip(rm.label, rm.tone)}
            </li>`;
          }).join('')}
          ${tickets.map(t => `<li class="after-row"><div><strong>${esc(t.subject)}</strong><span>${esc(t.id)} · ${esc(t.createdAt)} · 人工售后核对</span></div>${chip('已转售后', 'neutral')}</li>`).join('')}
        </ul>
      </section>`;
    }

    /* refund banner */
    let banner = '';
    if (pendingRefund) {
      const copy = refundBannerCopy(pendingRefund);
      const withdrawable = pendingRefund.state === 'requested' && pendingRefund.target.kind === 'renewal';
      banner = `
      <div class="notice-bar${copy.tone === 'error' ? ' is-error' : ''}" role="status">
        <div class="notice-main">
          ${icon(copy.tone === 'error' ? 'warn' : 'clock')}
          <div>
            <strong>${esc(pendingRefund.target.label)} · ${money(pendingRefund.amount)} · ${esc(copy.label)}</strong>
            <span>${esc(copy.text)}</span>
          </div>
        </div>
        ${withdrawable ? `<button type="button" class="btn btn-secondary btn-sm" data-action="withdraw-refund" data-id="${esc(pendingRefund.id)}">撤回申请</button>` : ''}
      </div>`;
      if (secondaryBlocked) {
        banner += `
      <div class="notice-bar is-muted" role="note">
        <div class="notice-main">
          ${icon('warn')}
          <div>
            <strong>${esc(secondaryBlocked.target.label)} · ${money(secondaryBlocked.amount)} · 原购期退款暂不可直接办理</strong>
            <span>${esc(blockedCustomerNote(secondaryBlocked))}</span>
          </div>
        </div>
      </div>`;
      }
    }

    /* actions card */
    let actionsHtml = '';
    if (s.status === 'active') {
      const pt = paidThrough(s);
      actionsHtml = `
      <aside class="action-card" aria-label="续费与售后">
        <h2>续费与售后</h2>
        <div class="action-price">
          <strong>${money(s.price)}</strong><span>/ 月 · 每次续 1 期起</span>
        </div>
        <p class="action-note">当前期至 <strong class="nowrap">${esc(s.period.end)}</strong>${s.renewals && s.renewals.length ? `，已预付至 <strong class="nowrap">${esc(pt)}</strong>` : `（还剩 ${dl} 天）`}。新续费期从已付到期日顺延。</p>
        <button type="button" class="btn btn-primary btn-block" data-action="open-renew" data-id="${esc(s.id)}">续费下一期</button>
        <button type="button" class="btn btn-secondary btn-block" data-action="open-refund" data-id="${esc(s.id)}" ${pendingRefund && ['requested', 'processing'].includes(pendingRefund.state) && pendingRefund.target.kind === 'renewal' ? 'disabled' : ''}>申请退款</button>
        <p class="fine-print">${pendingRefund && pendingRefund.target.kind === 'renewal' && ['requested', 'processing'].includes(pendingRefund.state) ? '已有续费期退款申请处理中；可先撤回再更换目标。' : '退还未开始续费期：按原净额全额退回；已开始的期次转入人工售后核对。'}</p>
      </aside>`;
    } else if (s.status === 'pending') {
      actionsHtml = `
      <aside class="action-card">
        <h2>接下来</h2>
        <p class="action-note">人工交付完成后，连接地址、凭据查看与续费入口都会出现在这里。</p>
        <a class="btn btn-secondary btn-block" href="#/account/orders">查看订单与账单</a>
      </aside>`;
    } else {
      actionsHtml = `
      <aside class="action-card">
        <h2>服务已结束</h2>
        <p class="action-note">退款已确认，资源正在回收（模拟）。如需再次使用，可以重新配置一台设备。</p>
        <a class="btn btn-primary btn-block" href="#/products/mac-mini-m4">配置 Mac mini</a>
      </aside>`;
    }

    return `
    <section class="view view-service">
      <nav class="crumbs" aria-label="面包屑">
        <a href="#/account">客户中心</a><span aria-hidden="true">/</span><a href="#/account">我的服务</a><span aria-hidden="true">/</span><span aria-current="page">${esc(serviceTitle(s))}</span>
      </nav>
      <div class="page-head page-head-row">
        <div>
          <p class="eyebrow">服务 ${esc(s.id)}</p>
          <h1>${esc(serviceTitle(s))}</h1>
          <p class="sub">${esc(serviceSub(s))} · 订单 <a class="text-link" href="#/account/orders">${esc(s.orderId)}</a></p>
        </div>
        <div class="page-head-status">${chip(m.label, m.tone)}</div>
      </div>
      ${banner}
      <div class="service-layout">
        <div class="service-main">
          <section class="panel" aria-labelledby="period-title">
            <div class="panel-head"><h2 id="period-title">期限与续费</h2>${s.period ? `<span class="panel-meta mono">已付至 ${esc(paidThrough(s))}</span>` : ''}</div>
            ${periodsHtml}
          </section>
          <section class="panel" aria-labelledby="delivery-title">
            <div class="panel-head"><h2 id="delivery-title">连接与交付</h2>${s.delivery ? `<span class="panel-meta">${esc(s.delivery.region || (s.kind === 'ip' ? '美西机房' : ''))}</span>` : ''}</div>
            ${deliveryHtml}
          </section>
          ${afterHtml}
        </div>
        ${actionsHtml}
      </div>
    </section>`;
  };

  /* ---------------- P26 订单与账单 ---------------- */
  V.orders = function () {
    const me = D.user.name;
    const orders = IT.ordersByCustomer(me).slice().sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
    const cards = orders.map(o => {
      const svcLinks = (o.serviceIds || []).map(id => {
        const s = IT.findService(id);
        if (!s) return '';
        return `<a class="svc-chip" href="#/account/services/${esc(s.id)}">${esc(serviceTitle(s))}</a>`;
      }).join('');
      return `
      <article class="order-card">
        <header class="order-head">
          <div>
            <p class="mono order-id">${esc(o.id)}</p>
            <h2>${esc(o.title)}</h2>
          </div>
          <div class="order-head-right">
            ${chip(o.statusLabel || '已支付', 'ok')}
            <span class="order-date">${esc(o.createdAt)}</span>
          </div>
        </header>
        <div class="order-body">
          <ul class="order-lines">
            ${o.lines.map(l => `<li><div><strong>${esc(l.name)} × ${l.qty}</strong><span>${IT.metaSegs(l.meta)}</span></div><span>${money(l.total)}</span></li>`).join('')}
            ${o.coupon ? `<li class="order-discount"><div><strong>优惠码 ${esc(o.coupon.code)}</strong></div><span>-${money(o.coupon.amount)}</span></li>` : ''}
          </ul>
          <div class="order-side">
            <span class="order-side-label">实付金额</span>
            <strong class="order-total">${money(o.total)}</strong>
            <span class="order-pay">${esc(o.payMethod)}</span>
            <div class="order-svc-links"><span>关联服务</span>${svcLinks || '<span class="muted">交付后生成</span>'}</div>
          </div>
        </div>
      </article>`;
    }).join('');
    return `
    <section class="view view-orders">
      <div class="page-head">
        <p class="eyebrow">客户中心</p>
        <h1>订单与账单</h1>
        <p class="sub">共 ${orders.length} 笔订单，金额为 CNY 含税。周期服务默认手动续费，不自动扣款。</p>
      </div>
      <div class="orders-list">${cards || '<div class="empty-card"><h2>还没有订单</h2><p>完成第一笔购买后，订单会出现在这里。</p><a class="btn btn-primary" href="#/products/mac-mini-m4">配置 Mac mini</a></div>'}</div>
    </section>`;
  };
})();
