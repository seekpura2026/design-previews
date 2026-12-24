/* ITPURA Commerce — storefront views (home, product configurator, cart, checkout, payment result) · v3 */
(function () {
  const IT = window.IT;
  const V = (window.IT_VIEWS = window.IT_VIEWS || {});
  const { esc, money, moneyShort, icon, stageArt } = IT;
  const D = IT.D;

  function statusChip(text, tone) {
    return `<span class="status-chip is-${tone || 'neutral'}"><span class="dot" aria-hidden="true"></span>${esc(text)}</span>`;
  }
  // Keep each "·"-separated meta segment unbroken (so "1 个月" or a date range never splits mid-token on narrow screens).
  function metaSegs(text) {
    return String(text).split(' · ').map(seg => `<span class="nowrap">${esc(seg)}</span>`).join(' · ');
  }
  IT.metaSegs = metaSegs;
  // "下次续费 … / N 个月" must only claim a single cycle length when every selected group shares it.
  function renewalPlanLabel(groups) {
    const plans = Array.from(new Set(groups.map(g => g.plan)));
    if (!plans.length) return '1 个月';
    return plans.length === 1 ? `${plans[0]} 个月` : '按各组周期';
  }
  function slashLabel(label) { return String(label || '').replace(/\s*·\s*/g, ' / '); }

  /* ---------------- P01 首页 ---------------- */
  V.home = function () {
    const m4 = D.products['mac-mini-m4'];
    const pro = D.products['mac-mini-pro'];
    const cards = [m4, pro].map((p, i) => {
      const first = p.skus[0];
      const stock = p.stock[p.regions[0]];
      return `
      <article class="product-card">
        <div class="product-card-media">
          ${stageArt('card')}
          <div class="card-media-top">
            <span class="mono card-code">${i === 0 ? 'M4' : 'M4 PRO'}</span>
            <span class="stage-chip"><span class="dot" aria-hidden="true"></span>${IT.regionOf(p.regions[0]).short}现货 ${stock} 台</span>
          </div>
        </div>
        <div class="product-card-body">
          <div class="product-card-head">
            <h3>${esc(p.name)}</h3>
            <p class="price-inline"><span class="from">起</span><strong>${moneyShort(first.price)}</strong><span>/ 月</span></p>
          </div>
          <p class="product-card-sub">${esc(p.sub)}</p>
          <ul class="spec-dots">
            ${p.skus.map(s => `<li>${esc(s.label)}</li>`).join('')}
          </ul>
          <div class="product-card-foot">
            <span class="card-meta">${esc(p.regions.map(r => IT.regionOf(r).short).join(' / '))} · 1 · 3 · 12 个月 · 人工交付</span>
            <a class="card-link" href="#/products/${p.id}" aria-label="配置 ${esc(p.name)}">配置 ${icon('arrowRight')}</a>
          </div>
        </div>
      </article>`;
    }).join('');

    const extras = D.extraServices.map(s => `
      <li class="extra-item">
        <div class="extra-main">
          <h3>${esc(s.name)}</h3>
          <p>${esc(s.note)}</p>
        </div>
        <p class="extra-price"><strong>${moneyShort(s.from)}</strong><span>/ ${esc(s.unit)}${s.id === 'software-seat' ? '起' : ''}</span></p>
      </li>`).join('');

    return `
    <section class="view view-home">
      <div class="home-hero">
        <div class="hero-copy">
          <p class="eyebrow hero-kicker"><span class="led" aria-hidden="true"></span>专属计算与数字服务</p>
          <h1>一台只属于你的<br>Mac, 始终在线.</h1>
          <p class="lead">独享 Mac mini，从美西或美东机房交付。选好规格、租期与需要的网络和软件服务，付款后远程连接即可开始工作。</p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-hero" href="#/products/mac-mini-m4">配置 Mac mini ${icon('arrowRight')}</a>
            <button type="button" class="text-action" data-action="scroll-to" data-target="#steps">先看怎么买 ${icon('down')}</button>
          </div>
          <ul class="hero-facts" aria-label="购买方式">
            <li><span class="only-d">美西 / 美东机房</span><span class="only-m">美西 / 美东</span></li>
            <li><span class="only-d">1 · 3 · 12 个月租期</span><span class="only-m">1 · 3 · 12 个月</span></li>
            <li><span class="only-d">CNY 结算 · 支持 USDT</span><span class="only-m">CNY 结算 · 支持 USDT</span></li>
          </ul>
        </div>
        <div class="hero-stage" role="group" aria-label="Mac mini M4 常亮机位 · 设备示意图（非实拍）">
          <div class="stage-bg stage-bg-d">${stageArt('home-d', { etch: 'MAC MINI M4' })}</div>
          <div class="stage-bg stage-bg-m">${stageArt('home-m')}</div>
          <div class="stage-overlay">
            <div class="stage-top">
              <span class="mono stage-id">ITPURA / 01</span>
              <span class="stage-chip"><span class="dot" aria-hidden="true"></span>美西现货 3 台</span>
            </div>
            <div class="stage-callouts mono">
              <span class="stage-code">US-WEST-2</span>
              <span>16 GB · 256 GB</span>
            </div>
            <div class="stage-spacer"></div>
            <div class="stage-foot">
              <div class="stage-name">
                <strong>Mac mini M4</strong>
                <span>16 GB · 256 GB · 设备示意图</span>
              </div>
              <p class="stage-price"><strong>¥699</strong><span>/ 月</span></p>
            </div>
          </div>
        </div>
        <p class="home-scroll-hint only-m mono">向下了解配置 <span aria-hidden="true">↓</span></p>
      </div>

      <section class="home-section home-products" aria-labelledby="home-products-title">
        <div class="section-head">
          <p class="eyebrow">01 / 计算设备</p>
          <h2 id="home-products-title">选择你的 Mac mini</h2>
          <p>两台都是独享设备：选定机房与规格后，由人工完成交付，连接地址与凭据只属于你。</p>
        </div>
        <div class="product-grid">${cards}</div>
      </section>

      <section class="home-section home-extras" aria-labelledby="home-extras-title">
        <div class="section-head">
          <p class="eyebrow">02 / 可随设备选配</p>
          <h2 id="home-extras-title">网络、软件与一次性配置</h2>
          <p>在配置页与主设备一起选择；独享 IP 与软件席位按月计费，开发环境配置为一次性服务。</p>
        </div>
        <ul class="extra-list">${extras}</ul>
      </section>

      <section class="home-band" aria-labelledby="home-things-title">
        <div class="band-head">
          <p class="eyebrow band-kicker"><span class="led" aria-hidden="true"></span>ALWAYS-ON</p>
          <h2 id="home-things-title">常亮的四件事</h2>
        </div>
        <ol class="band-grid">
          <li><span class="band-n mono">01</span><h3>独享设备</h3><p>每台机器只属于你，连接地址与凭据仅本人可见。</p></li>
          <li><span class="band-n mono">02</span><h3>可关联独享 IP 与软件席位</h3><p>按台添加、独立周期，可随时不选。</p></li>
          <li><span class="band-n mono">03</span><h3>凭据二次验证后可见</h3><p>初始凭据验证身份后显示，60 秒自动隐藏。</p></li>
          <li><span class="band-n mono">04</span><h3>手动续费，不自动扣款</h3><p>每期开始前 3 天生成账单，续费从已付到期日顺延。</p></li>
        </ol>
      </section>

      <section class="home-section home-steps" id="steps" aria-labelledby="home-steps-title">
        <div class="section-head">
          <p class="eyebrow">03 / 怎么买</p>
          <h2 id="home-steps-title">三步开始使用</h2>
        </div>
        <ol class="step-list">
          ${D.steps.map(s => `<li class="step-item"><span class="step-n mono">${s.n}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}
        </ol>
      </section>

      <section class="home-section home-faq" aria-labelledby="home-faq-title">
        <div class="section-head">
          <p class="eyebrow">04 / 常见问题</p>
          <h2 id="home-faq-title">付款前后，你可能想知道</h2>
        </div>
        <div class="faq-list">
          ${D.faqs.map((f, i) => `<details class="faq-item"${i === 0 ? ' open' : ''}><summary>${esc(f.q)}${icon('plus', 'faq-icon')}</summary><p>${esc(f.a)}</p></details>`).join('')}
        </div>
      </section>
    </section>`;
  };

  /* ---------------- P04 商品详情与配置 ---------------- */
  function ensureCfg(p) {
    const s = IT.state;
    if (!s.productCfg || s.productCfg.productId !== p.id) {
      s.productCfg = { productId: p.id, sku: p.skus[0].sku, region: p.regions[0], plan: 1, qty: 1, addons: { ip: false, seat: 'none', setup: false } };
    }
    const c = s.productCfg;
    if (!p.regions.includes(c.region)) c.region = p.regions[0];
    if (!p.skus.some(x => x.sku === c.sku)) c.sku = p.skus[0].sku;
    if (!p.plans.includes(c.plan)) c.plan = p.plans[0];
    const max = p.stock[c.region] || 1;
    c.qty = Math.min(Math.max(1, c.qty || 1), max);
    if (!c.addons) c.addons = { ip: false, seat: 'none', setup: false };
    if (!IT.regionOf(c.region).ip) c.addons.ip = false;
    if (!['none', 'std', 'pro'].includes(c.addons.seat)) c.addons.seat = 'none';
    return c;
  }

  V.product = function (route) {
    const p = D.products[route.id];
    if (!p) return V.notFound();
    // An edit session only applies to the product of the group being edited.
    if (IT.state.editingGroupId) {
      const eg = IT.state.cart.find(g => g.id === IT.state.editingGroupId);
      if (!eg || eg.productId !== p.id) IT.state.editingGroupId = null;
    }
    const cfg = ensureCfg(p);
    const q = IT.quoteGroup(cfg);
    const region = IT.regionOf(cfg.region);
    const maxQty = p.stock[cfg.region] || 1;
    const editing = !!(IT.state.editingGroupId && IT.state.cart.some(g => g.id === IT.state.editingGroupId));
    const ipDisabled = !region.ip;
    const addons = p.addons;
    const isPro = p.art === 'pro';
    const code = region.id === 'us-west' ? 'US-WEST-2' : 'US-EAST-1';
    const skuNote = slashLabel(q.sku.label);

    const skuTiles = p.skus.map(s => `
      <label class="opt-tile">
        <input class="sr-radio" type="radio" name="sku" value="${s.sku}" ${cfg.sku === s.sku ? 'checked' : ''}>
        <span class="tile-led" aria-hidden="true"></span>
        <span class="opt-title">${esc(s.label)}</span>
        <span class="opt-meta">${moneyShort(s.price)} / 月</span>
        <span class="opt-note">${esc(s.note)}</span>
      </label>`).join('');

    const regionTiles = p.regions.map(rid => {
      const r = IT.regionOf(rid);
      return `
      <label class="opt-tile opt-tile-sm">
        <input class="sr-radio" type="radio" name="region" value="${rid}" ${cfg.region === rid ? 'checked' : ''}>
        <span class="tile-led" aria-hidden="true"></span>
        <span class="opt-title">${esc(r.label)}</span>
        <span class="opt-note">现货 ${p.stock[rid]} 台</span>
      </label>`;
    }).join('');

    const planTiles = p.plans.map(m => `
      <label class="opt-tile opt-tile-sm opt-center">
        <input class="sr-radio" type="radio" name="plan" value="${m}" ${cfg.plan === m ? 'checked' : ''}>
        <span class="tile-led" aria-hidden="true"></span>
        <span class="opt-title">${m} 个月</span>
      </label>`).join('');

    const seatOpts = addons.seat.options.map(o => `<option value="${o.id}" ${cfg.addons.seat === o.id ? 'selected' : ''}>${o.id === 'none' ? '不添加' : `${o.label} · +${moneyShort(o.price)} / 月`}</option>`).join('');

    return `
    <section class="view view-product">
      <nav class="crumbs" aria-label="面包屑">
        <a href="#/">首页</a><span aria-hidden="true">/</span><span>${esc(p.catLabel)}</span><span aria-hidden="true">/</span><span aria-current="page">${esc(p.name)}</span>
      </nav>
      <div class="product-layout">
        <div class="product-media">
          <div class="media-stage" role="group" aria-label="${esc(p.name)} 配置机位 · 设备示意图（非实拍）">
            <div class="stage-bg stage-bg-d">${stageArt('config-d', { etch: isPro ? 'MAC MINI M4 PRO' : 'MAC MINI M4' })}</div>
            <div class="stage-bg stage-bg-m">${stageArt('config-m')}</div>
            <div class="stage-overlay">
              <div class="stage-top">
                <span class="mono stage-id"><span class="only-d">CONFIGURATOR / ${isPro ? 'MAC MINI M4 PRO' : 'MAC MINI M4'}</span><span class="only-m">CONFIGURATOR / ${isPro ? 'M4 PRO' : 'M4'}</span></span>
                <span class="stage-chip"><span class="dot" aria-hidden="true"></span>${region.short}现货 ${p.stock[cfg.region]} 台</span>
              </div>
              <div class="stage-spacer"></div>
              <div class="stage-note mono">
                <span class="only-d">${code} · ${esc(skuNote)} · 设备示意图 · 非实拍</span>
                <span class="only-m">${esc(skuNote)} · 设备示意图 · 非实拍</span>
              </div>
            </div>
          </div>
          <div class="product-intro">
            <p class="eyebrow">${esc(p.catLabel)}</p>
            <h1>${esc(p.name)}</h1>
            <p class="lead">${esc(p.sub)}</p>
            <div class="deliver-block">
              <h2 class="mini-label">交付后你会收到</h2>
              <ul class="tick-list tick-grid">
                <li>${icon('check')}<span>连接地址与 SSH 用户名，仅本人可见</span></li>
                <li>${icon('check')}<span>初始凭据：二次验证后查看，60 秒隐藏</span></li>
                <li>${icon('check')}<span>连接与配置指南</span></li>
                <li>${icon('check')}<span>随服务续费与人工售后</span></li>
              </ul>
            </div>
            <div class="scenario-block">
              <h2 class="mini-label">适合场景</h2>
              <ul class="scenario-tags"><li>开发与 AI 工作流</li><li>持续集成</li><li>远程办公</li></ul>
            </div>
          </div>
        </div>

        <form class="config-card" id="configForm" novalidate>
          <div class="cfg-head">
            <div>
              <p class="eyebrow">${editing ? '修改配置' : '配置你的设备'}</p>
              <p class="cfg-price"><strong>${moneyShort(q.unit)}</strong><span>/ 月</span><span class="cfg-price-note">${esc(q.sku.label)} · ${q.months} 个月</span></p>
            </div>
            ${statusChip(`${region.short}现货 ${p.stock[cfg.region]} 台`, 'ok')}
          </div>

          <fieldset class="cfg-field">
            <legend>规格</legend>
            <div class="opt-grid opt-grid-2">${skuTiles}</div>
          </fieldset>

          <fieldset class="cfg-field">
            <legend>机房</legend>
            <div class="opt-grid opt-grid-2">${regionTiles}</div>
            <p class="field-hint" id="regionHint">${region.ip ? '美西机房可绑定独享静态 IP；美东暂不支持。' : '美东机房暂不支持独享静态 IP；其他关联服务不受影响。'}</p>
          </fieldset>

          <fieldset class="cfg-field">
            <legend>租期 <span class="legend-note">一次付清所选周期</span></legend>
            <div class="opt-grid opt-grid-3">${planTiles}</div>
          </fieldset>

          <div class="cfg-field cfg-qty-row">
            <div>
              <p class="cfg-label" id="qtyLabel">数量</p>
              <p class="field-hint">本轮最多 ${maxQty} 台${cfg.addons.ip ? '；每台各配 1 个 IP' : ''}</p>
            </div>
            <div class="stepper" role="group" aria-labelledby="qtyLabel">
              <button type="button" class="stepper-btn" data-action="qty-dec" aria-label="减少数量" ${cfg.qty <= 1 ? 'disabled' : ''}>${icon('minus')}</button>
              <output id="cfgQty" aria-live="polite">${cfg.qty}</output>
              <button type="button" class="stepper-btn" data-action="qty-inc" aria-label="增加数量" ${cfg.qty >= maxQty ? 'disabled' : ''}>${icon('plus')}</button>
            </div>
          </div>

          <fieldset class="cfg-field cfg-addons">
            <legend>关联服务 <span class="legend-note">按台添加 · 可随时不选</span></legend>
            <label class="addon-row addon-check${ipDisabled ? ' is-disabled' : ''}">
              <input type="checkbox" name="addon-ip" ${cfg.addons.ip ? 'checked' : ''} ${ipDisabled ? 'disabled' : ''}>
              <span class="addon-main">
                <span class="addon-title">${esc(addons.ip.name)}</span>
                <span class="addon-note">${ipDisabled ? '美东机房暂不可选' : esc(addons.ip.note)}</span>
              </span>
              <span class="addon-price">+${moneyShort(addons.ip.price)} / 月<span>每台</span></span>
            </label>
            <div class="addon-row addon-select">
              <div class="addon-main">
                <label class="addon-title" for="seatSelect">${esc(addons.seat.name)} · 独立周期</label>
                <span class="addon-note">${addons.seat.options.filter(o => o.id !== 'none').map(o => `${esc(o.label)} +${moneyShort(o.price)}/月`).join(' · ')}</span>
              </div>
              <span class="select-wrap"><select id="seatSelect" name="addon-seat" aria-label="授权软件席位">${seatOpts}</select></span>
            </div>
            <label class="addon-row addon-check">
              <input type="checkbox" name="addon-setup" ${cfg.addons.setup ? 'checked' : ''}>
              <span class="addon-main">
                <span class="addon-title">${esc(addons.setup.name)}</span>
                <span class="addon-note">${esc(addons.setup.note)}</span>
              </span>
              <span class="addon-price">+${moneyShort(addons.setup.price)} / 次<span>每台</span></span>
            </label>
          </fieldset>

          <div class="quote-box" aria-live="polite">
            <div class="quote-main">
              <span class="quote-label">首次应付</span>
              <strong class="quote-total" id="cfgFirst">${money(q.first)}</strong>
            </div>
            <p class="quote-break" id="cfgBreak">
              ${q.setupTotal ? `含周期服务 ${money(q.recurring)} + 一次性配置 ${money(q.setupTotal)}` : `含 ${money(q.recurring / q.months)} × ${q.months} 个月${q.qty > 1 ? `（${q.qty} 台）` : ''}`}
            </p>
            <p class="quote-renew"><span class="led led-sm" aria-hidden="true"></span>下次续费 <strong id="cfgRenew">${money(q.recurring)}</strong> / ${q.months} 个月（${q.setupOn ? '不含一次性配置' : '手动支付'}）</p>
          </div>

          <div class="cfg-actions">
            <button type="submit" class="btn btn-primary btn-block" id="addToCartBtn">${editing ? '保存修改' : '加入购物车'}</button>
            ${editing
              ? `<a class="btn btn-secondary btn-block" href="#/cart" data-action="cancel-edit">取消，返回购物车</a>`
              : `<button type="button" class="buy-link" data-action="buy-now">立即购买 ${icon('arrowRight')}</button>`}
          </div>
          <p class="fine-print">${editing ? '保存后会更新购物车里的这一组配置。' : '加入购物车后仍可修改；条款与退款政策在结算页确认。'}</p>
        </form>
      </div>
    </section>`;
  };

  /* ---------------- P13 购物车 ---------------- */
  V.cart = function () {
    const ITstate = IT.state;
    if (!ITstate.cart.length) {
      return `
      <section class="view view-cart">
        <div class="page-head">
          <p class="eyebrow">购物车</p>
          <h1>购物车</h1>
        </div>
        <div class="empty-card">
          <h2>购物车还是空的</h2>
          <p>先配置一台 Mac mini，或加上需要的网络与软件服务。</p>
          <a class="btn btn-primary" href="#/products/mac-mini-m4">配置 Mac mini ${icon('arrowRight')}</a>
        </div>
      </section>`;
    }
    const totals = IT.cartTotals();
    const selectedNow = ITstate.cart.filter(g => g.selected);
    const groups = ITstate.cart.map(g => {
      const p = IT.productOf(g.productId);
      const q = IT.quoteGroup(g);
      const rows = q.lines.map(line => `
        <li class="cart-line">
          <div>
            <strong>${esc(line.name)}</strong>
            <span>${metaSegs(line.meta)}</span>
          </div>
          <span class="cart-line-price">${money(line.total)}${line.recurring ? '<em>/ 期</em>' : '<em>一次性</em>'}</span>
        </li>`).join('');
      return `
      <article class="cart-group" data-group="${g.id}">
        <div class="cart-group-head">
          <label class="check-inline">
            <input type="checkbox" data-group-select="${g.id}" ${g.selected ? 'checked' : ''}>
            <span>选择结算</span>
          </label>
          <div class="cart-group-title">
            <h2>${esc(p.name)}</h2>
            <p>${esc(q.sku.label)} · ${esc(IT.regionOf(g.region).label)} · <span class="nowrap">${g.plan} 个月 × ${g.qty}</span></p>
          </div>
          <div class="cart-group-actions">
            <button type="button" class="linklike" data-action="edit-group" data-id="${g.id}">修改配置</button>
            <button type="button" class="linklike linklike-danger" data-action="remove-group" data-id="${g.id}">移除</button>
          </div>
        </div>
        <ul class="cart-lines">${rows}</ul>
        <div class="cart-group-foot">
          <span>本组小计</span>
          <strong>${money(q.first)}</strong>
        </div>
      </article>`;
    }).join('');

    return `
    <section class="view view-cart">
      <div class="page-head">
        <p class="eyebrow">购物车</p>
        <h1>购物车</h1>
        <p class="sub">共 ${IT.cartCount()} 台设备。每台主设备与它的关联服务作为一组结算，可单独选择。</p>
      </div>
      <div class="cart-layout">
        <div class="cart-main">
          ${groups}
          <form class="coupon-row" id="couponForm" novalidate>
            <label for="couponInput">优惠码</label>
            <div class="coupon-controls">
              <input type="text" id="couponInput" name="coupon" value="${esc(ITstate.couponInput != null ? ITstate.couponInput : (ITstate.coupon || ''))}" placeholder="输入优惠码，例如 SAVE100" autocomplete="off" aria-describedby="couponHelp${ITstate.couponError ? ' couponError' : ''}">
              <button type="submit" class="btn btn-secondary">${ITstate.coupon ? '更换' : '应用'}</button>
            </div>
            ${ITstate.coupon && D.coupons[ITstate.coupon] ? `<p class="coupon-applied" id="couponHelp">${icon('check')}<span><strong>${esc(ITstate.coupon)}</strong> 已应用 · ${esc(D.coupons[ITstate.coupon].desc)}</span><button type="button" class="linklike" data-action="remove-coupon">移除</button></p>` : `<p class="field-hint" id="couponHelp">演示优惠码：<code>SAVE100</code>（立减 ¥100.00）。</p>`}
            ${ITstate.couponError ? `<p class="field-error" id="couponError" role="alert">${esc(ITstate.couponError)}</p>` : ''}
          </form>
        </div>
        <aside class="summary-card" aria-label="订单摘要">
          <h2>订单摘要</h2>
          <dl class="summary-rows">
            <div><dt>已选 ${totals.deviceCount} 台 · 商品小计</dt><dd>${money(totals.first)}</dd></div>
            <div class="${totals.discount ? '' : 'is-muted'}"><dt>优惠${ITstate.coupon && totals.discount ? `（${esc(ITstate.coupon)}）` : ''}</dt><dd>${totals.discount ? '-' + money(totals.discount) : '—'}</dd></div>
          </dl>
          <div class="summary-total">
            <span>首次应付</span>
            <strong>${money(totals.total)}</strong>
          </div>
          <p class="summary-note">下次续费 <strong>${money(totals.recurring)}</strong> / ${renewalPlanLabel(selectedNow)}（手动支付，不自动扣款）</p>
          ${totals.selectedCount
            ? `<button type="button" class="btn btn-primary btn-block" data-action="to-checkout">去结算 ${icon('arrowRight')}</button>`
            : `<button type="button" class="btn btn-primary btn-block" disabled>请选择要结算的商品</button>`}
          <a class="btn btn-quiet btn-block" href="#/products/mac-mini-m4">继续挑选</a>
          <p class="fine-print">结算时会再次核对库存与报价。</p>
        </aside>
      </div>
    </section>`;
  };

  /* ---------------- P14 结算 ---------------- */
  V.checkout = function () {
    const s = IT.state;
    if (!s.checkoutDraft) {
      s.checkoutDraft = { name: D.user.name, email: D.user.email, country: '中国', city: '上海市', address: '浦东新区张江路 88 号 3 栋 502', postal: '201203', pay: 'stripe', terms: false };
    }
    const f = s.checkoutDraft;
    const selected = s.cart.filter(g => g.selected);
    if (!selected.length) {
      return `
      <section class="view view-checkout">
        <div class="page-head"><p class="eyebrow">结算</p><h1>结算与订单确认</h1></div>
        <div class="empty-card">
          <h2>没有可结算的商品</h2>
          <p>回到购物车勾选至少一组配置，或先配置一台 Mac mini。</p>
          <a class="btn btn-primary" href="#/cart">返回购物车</a>
        </div>
      </section>`;
    }
    const totals = IT.cartTotals();
    const items = [];
    selected.forEach(g => {
      const q = IT.quoteGroup(g);
      const p = IT.productOf(g.productId);
      items.push(`<li class="mini-line"><div><strong>${esc(p.name)} × ${g.qty}</strong><span>${esc(q.sku.label)} · ${esc(IT.regionOf(g.region).label)} · ${g.plan} 个月</span></div><span>${money(q.first)}</span></li>`);
      q.lines.filter(l => l.key !== 'device').forEach(l => items.push(`<li class="mini-line mini-line-sub"><div><strong>${esc(l.name)}</strong><span>${metaSegs(l.meta)}</span></div><span>${money(l.total)}</span></li>`));
    });
    const payMethods = [
      { id: 'stripe', icon: 'card', title: '银行卡', sub: 'Stripe · Visa / Mastercard', note: '跳转收银台完成付款' },
      { id: 'waffo', icon: 'wallet', title: '电子钱包', sub: 'Waffo · 支付宝 / 微信等', note: '以渠道实际支持为准' },
      { id: 'usdt', icon: 'coin', title: 'USDT', sub: 'TRC20 · 链上转账', note: '需自行承担网络手续费' }
    ];
    const payCards = payMethods.map(m => `
      <label class="pay-tile">
        <input class="sr-radio" type="radio" name="pay" value="${m.id}" ${f.pay === m.id ? 'checked' : ''}>
        <span class="pay-icon">${icon(m.icon)}</span>
        <span class="pay-body"><span class="pay-title">${m.title}</span><span class="pay-sub">${m.sub}</span><span class="pay-note">${m.note}</span></span>
      </label>`).join('');

    return `
    <section class="view view-checkout">
      <div class="page-head">
        <p class="eyebrow">结算</p>
        <h1>确认订单并支付</h1>
        <p class="sub">填写账单信息并核对金额。确认后将冻结本次成交快照与条款版本。</p>
      </div>
      <div class="checkout-layout">
        <form class="checkout-form" id="checkoutForm" novalidate>
          <section class="form-card" aria-labelledby="ck-bill">
            <div class="form-card-head"><span class="step-num">1</span><h2 id="ck-bill">账单信息</h2></div>
            <div class="field-grid">
              <div class="field">
                <label for="ck-name">姓名 <span class="req" aria-hidden="true">*</span></label>
                <input id="ck-name" name="name" type="text" value="${esc(f.name)}" autocomplete="name" aria-required="true" aria-describedby="err-name">
                <p class="field-error" id="err-name" role="alert" hidden></p>
              </div>
              <div class="field">
                <label for="ck-email">邮箱 <span class="req" aria-hidden="true">*</span></label>
                <input id="ck-email" name="email" type="email" value="${esc(f.email)}" autocomplete="email" aria-required="true" aria-describedby="err-email">
                <p class="field-error" id="err-email" role="alert" hidden></p>
              </div>
              <div class="field">
                <label for="ck-country">国家 / 地区</label>
                <input id="ck-country" name="country" type="text" value="${esc(f.country)}" autocomplete="country-name">
              </div>
              <div class="field">
                <label for="ck-city">城市</label>
                <input id="ck-city" name="city" type="text" value="${esc(f.city)}" autocomplete="address-level2">
              </div>
              <div class="field field-full">
                <label for="ck-address">街道地址 <span class="req" aria-hidden="true">*</span></label>
                <input id="ck-address" name="address" type="text" value="${esc(f.address)}" autocomplete="street-address" aria-required="true" aria-describedby="err-address">
                <p class="field-error" id="err-address" role="alert" hidden></p>
              </div>
              <div class="field">
                <label for="ck-postal">邮政编码</label>
                <input id="ck-postal" name="postal" type="text" value="${esc(f.postal)}" autocomplete="postal-code" inputmode="numeric">
              </div>
            </div>
          </section>

          <section class="form-card" aria-labelledby="ck-pay">
            <div class="form-card-head"><span class="step-num">2</span><h2 id="ck-pay">支付方式</h2></div>
            <fieldset class="pay-grid">
              <legend class="sr-only">选择支付方式</legend>
              ${payCards}
            </fieldset>
            <p class="field-hint">演示环境不会打开真实收银台；点击确认后直接模拟支付成功。</p>
          </section>

          <section class="form-card" aria-labelledby="ck-terms-title">
            <div class="form-card-head"><span class="step-num">3</span><h2 id="ck-terms-title">条款确认</h2></div>
            <label class="check-line">
              <input type="checkbox" id="ck-terms" name="terms" ${f.terms ? 'checked' : ''} aria-describedby="err-terms">
              <span>我已阅读并同意《服务条款》与《退款政策》（v2.3），并确认以上账单信息。</span>
            </label>
            <p class="field-error" id="err-terms" role="alert" hidden></p>
            <p class="field-hint">周期服务默认手动续费：每期开始前 3 天生成账单；未开始的续费期可按原净额全额退回。</p>
          </section>
        </form>

        <aside class="summary-card" aria-label="订单摘要">
          <h2>订单摘要</h2>
          <ul class="mini-lines">${items.join('')}</ul>
          <dl class="summary-rows">
            <div><dt>商品小计</dt><dd>${money(totals.first)}</dd></div>
            <div class="${totals.discount ? '' : 'is-muted'}"><dt>优惠${s.coupon && totals.discount ? `（${esc(s.coupon)}）` : ''}</dt><dd>${totals.discount ? '-' + money(totals.discount) : '—'}</dd></div>
          </dl>
          <div class="summary-total">
            <span>首次应付</span>
            <strong>${money(totals.total)}</strong>
          </div>
          <p class="summary-note">下次续费 <strong>${money(totals.recurring)}</strong> / ${renewalPlanLabel(selected)}（手动支付）</p>
          <button type="submit" form="checkoutForm" class="btn btn-primary btn-block" id="payBtn">确认订单并支付 ${money(totals.total)}</button>
          <a class="btn btn-quiet btn-block" href="#/cart">${icon('arrowLeft')}返回购物车</a>
          <p class="fine-print">点击后模拟创建订单并支付，不会产生真实扣款。</p>
        </aside>
      </div>
    </section>`;
  };

  /* ---------------- P16 支付结果 ---------------- */
  V.pay = function (route) {
    const order = IT.findOrder(route.id);
    if (!order) {
      return `
      <section class="view view-pay">
        <div class="empty-card">
          <p class="eyebrow">支付结果</p>
          <h1>没有找到这笔订单</h1>
          <p>订单可能已被重置。刷新或重置演示可回到初始示例数据。</p>
          <a class="btn btn-primary" href="#/account/orders">查看我的订单</a>
        </div>
      </section>`;
    }
    return `
    <section class="view view-pay">
      <div class="pay-card">
        <div class="pay-badge" aria-hidden="true">${icon('check')}</div>
        <p class="eyebrow">支付成功</p>
        <h1>订单已支付，等待交付</h1>
        <p class="lead">已收到 <strong>${money(order.total)}</strong>。交付人员会开始准备你的服务；交付完成后可在「我的服务」查看连接地址与凭据。</p>
        <ol class="pay-steps" aria-label="订单进度">
          <li class="is-done"><span class="dot"></span>支付成功</li>
          <li class="is-current"><span class="dot"></span>人工交付</li>
          <li><span class="dot"></span>可以连接</li>
        </ol>
        <dl class="pay-meta">
          <div><dt>订单号</dt><dd class="mono">${esc(order.id)}</dd></div>
          <div><dt>支付方式</dt><dd>${esc(order.payMethod)}</dd></div>
          <div><dt>实付金额</dt><dd class="mono">${money(order.total)}</dd></div>
          <div><dt>下单时间</dt><dd class="mono">${esc(order.createdAt)}</dd></div>
        </dl>
        <div class="pay-actions">
          <a class="btn btn-primary" href="#/account">查看我的服务 ${icon('arrowRight')}</a>
          <a class="btn btn-secondary" href="#/account/orders">查看订单</a>
        </div>
        <p class="fine-print">成交快照与条款版本 v2.3 已冻结；本页面为原型模拟，不会产生真实扣款或交付。</p>
      </div>
    </section>`;
  };

  V.notFound = function () {
    return `
    <section class="view">
      <div class="empty-card">
        <p class="eyebrow">404</p>
        <h1>页面不存在</h1>
        <p>这个地址没有对应的页面。可以回到首页重新开始，或直接配置 Mac mini。</p>
        <a class="btn btn-primary" href="#/">回到首页</a>
      </div>
    </section>`;
  };

  V.titleFor = function (route) {
    const map = { home: 'ITPURA Commerce · 专属计算与服务', product: 'Mac mini 配置', cart: '购物车', checkout: '结算', pay: '支付结果', account: '客户中心', service: '服务详情', orders: '订单与账单', admin: '经营工作台', 'admin-refunds': '退款与售后', notfound: '页面不存在' };
    return map[route.name] || 'ITPURA Commerce';
  };
})();
