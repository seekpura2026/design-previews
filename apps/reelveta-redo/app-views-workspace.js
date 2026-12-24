/* Reelveta · 白页 Blank Studio · 视图：U10 原创视频工作台 / U21 制作计划与预算 */
(function () {
  'use strict';
  const D = window.RV_DATA;

  window.renderWorkspaceView = function (state) {
    const dir = D.directions.find((d) => d.id === state.direction) || D.directions[0];
    const shot = D.shots.find((s) => s.id === state.shot) || D.shots[0];
    const draftLabel = state.draft.derivedFrom ? 'D-042b' : D.project.draft;
    const banner = state.draft.derivedFrom
      ? '<div class="derived-banner" role="status">衍生草稿 D-042b · 基于 ' + window.RV.esc(state.draft.derivedFrom) + '，可继续修改 Brief、创意方向与分镜。</div>'
      : '';
    const dirHtml = D.directions.map((d) => {
      const selected = d.id === state.direction;
      return '<label class="dir-option' + (selected ? ' is-selected' : '') + '">' +
        '<input type="radio" name="direction" value="' + d.id + '"' + (selected ? ' checked' : '') + '>' +
        '<span class="dir-body">' +
          '<span class="dir-radio" aria-hidden="true"></span>' +
          '<span class="dir-content">' +
            '<span class="dir-top"><span class="dir-name">' + d.id + ' · ' + window.RV.esc(d.name) + '</span>' +
              '<span class="dir-tag">' + window.RV.esc(d.tag) + '</span>' +
              '<span class="dir-tone">' + window.RV.esc(d.tone) + '</span></span>' +
            '<span class="dir-premise">' + window.RV.esc(d.premise) + '</span>' +
          '</span>' +
        '</span>' +
      '</label>';
    }).join('');

    const shotHtml = D.shots.map((s) => {
      const selected = s.id === state.shot;
      return '<li><button type="button" class="shot-row" data-shot="' + s.id + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
        '<span class="shot-top"><span class="shot-id mono">' + s.id + '</span>' +
          '<span class="shot-time mono">' + s.time + '</span>' +
          '<span class="shot-title">' + window.RV.esc(s.title) + '</span></span>' +
        '<span class="shot-visual">' + window.RV.esc(s.visual) + '</span>' +
      '</button></li>';
    }).join('');

    return (
      '<section class="view view-workspace" aria-labelledby="wsTitle">' +
        '<div class="page-head">' +
          '<div>' +
            '<p class="breadcrumb">首页 <span aria-hidden="true">/</span> 草稿 <span class="mono" id="wsDraft">' + draftLabel + '</span></p>' +
            '<h1 id="wsTitle" tabindex="-1">' + D.project.name + '</h1>' +
            '<p class="meta-line">' +
              '<span>' + window.RV.esc(D.product.shortName) + ' · ' + D.product.price + '</span><span class="sep" aria-hidden="true">·</span>' +
              '<span>' + D.market.name + ' · 马来语</span><span class="sep" aria-hidden="true">·</span>' +
              '<span>15s · 9:16</span><span class="sep" aria-hidden="true">·</span>' +
              '<span class="save-state js-save" role="status">' + (state.saveStatus === 'saving' ? '正在保存…' : '已保存 ' + state.savedAt) + '</span>' +
            '</p>' +
          '</div>' +
          '<a class="back-link" href="#/home">← 返回首页</a>' +
        '</div>' +
        banner +
        '<div class="ws-layout">' +
          '<div class="ws-main editorial-sheet">' +
            '<section class="sheet" aria-labelledby="briefLabel">' +
              '<div class="sheet-head"><h2 id="briefLabel">Brief · 这次要拍什么</h2><span class="count" id="briefCount">' + state.brief.length + ' / 220</span></div>' +
              '<label class="sr-only" for="briefInput">Brief</label>' +
              '<textarea id="briefInput" class="brief-input" rows="4" maxlength="220" aria-describedby="briefError">' + window.RV.esc(state.brief) + '</textarea>' +
              '<p class="field-error" id="briefError" role="alert" hidden></p>' +
            '</section>' +
            '<section class="sheet" aria-labelledby="dirLabel">' +
              '<div class="sheet-head"><h2 id="dirLabel">创意方向</h2><span class="sheet-hint">选一个方向，预览会跟着换</span></div>' +
              '<fieldset class="dir-fieldset" id="dirFieldset"><legend class="sr-only">创意方向</legend><div class="dir-list">' + dirHtml + '</div></fieldset>' +
            '</section>' +
            '<section class="sheet" aria-labelledby="shotLabel">' +
              '<div class="sheet-head"><h2 id="shotLabel">分镜脚本</h2><span class="sheet-hint">4 镜 · 15.0s</span></div>' +
              '<ol class="shot-list" id="shotList">' + shotHtml + '</ol>' +
            '</section>' +
          '</div>' +
          '<aside class="ws-side" aria-label="预览与预算">' +
            '<div class="preview-card">' +
              '<div class="preview-stage" role="img" aria-label="示意画面：' + shot.id + ' ' + window.RV.esc(shot.title) + '，方向 ' + dir.id + '">' +
                window.RV.artSvg(shot.art) +
                '<span class="stage-tag tl">' + shot.id + ' · ' + shot.time + '</span>' +
                '<span class="stage-tag tr">9:16</span>' +
                '<span class="stage-sub">' + window.RV.esc(shot.vo) + '</span>' +
              '</div>' +
              '<p class="preview-note">示意画面 · 非真实生成 · <span id="previewDir">方向 ' + dir.id + '</span></p>' +
              '<dl class="spec-list">' +
                '<div><dt>交付规格</dt><dd>9:16 · 1080×1920 · 15.0s</dd></div>' +
                '<div><dt>预算 / 最高授权</dt><dd><span class="num">2,700</span> / <span class="num">3,240</span> Token</dd></div>' +
              '</dl>' +
              '<button type="button" class="btn btn-primary btn-block" id="toBudgetBtn">查看制作预算 <span class="arr" aria-hidden="true">→</span></button>' +
            '</div>' +
          '</aside>' +
        '</div>' +
      '</section>'
    );
  };

  window.renderBudgetView = function (state) {
    const B = D.budget;
    const done = state.task.status === 'done';
    const submitting = !!state.budget.submitting;
    if (done) {
      return (
        '<section class="view view-budget view-flow" aria-labelledby="budgetTitle">' +
          '<p class="breadcrumb"><a href="#/workspace">工作台</a> <span aria-hidden="true">/</span> 制作计划与预算</p>' +
          '<h1 id="budgetTitle" tabindex="-1">本次制作已完成</h1>' +
          '<p class="lead">v2 已交付，实际消费 2,700 Token，预占 540 Token 已释放。再次制作的新预算授权将在方向确认后的全量阶段展开。</p>' +
          '<div class="flow-card">' +
            '<div class="balance-box" style="margin-top:0">可用余额 <b>9,780</b> Token · 当前预占 <b>1,200</b> Token（另一项目）</div>' +
            '<div class="flow-actions">' +
              '<a class="btn btn-primary" href="#/work">查看作品 v2</a>' +
              '<a class="btn btn-secondary" href="#/workspace">返回工作台</a>' +
            '</div>' +
          '</div>' +
        '</section>'
      );
    }
    const rows = B.items.map((it, i) =>
      '<tr>' +
        '<td class="mono" style="color:var(--rv-muted)">' + String(i + 1).padStart(2, '0') + '</td>' +
        '<td><span class="item-name">' + window.RV.esc(it.name) + '</span><span class="item-desc">' + window.RV.esc(it.desc) + '</span></td>' +
        '<td class="qty">' + window.RV.esc(it.qty) + '</td>' +
        '<td class="num">' + window.RV.money(it.tokens) + '</td>' +
      '</tr>'
    ).join('');
    return (
      '<section class="view view-budget view-flow" aria-labelledby="budgetTitle">' +
        '<p class="breadcrumb"><a href="#/workspace">工作台</a> <span aria-hidden="true">/</span> 制作计划与预算</p>' +
        '<h1 id="budgetTitle" tabindex="-1">制作计划与预算</h1>' +
        '<p class="flow-lead">草稿 D-042 · 计划 ' + B.plan + ' · 报价有效至 ' + B.validUntil + '</p>' +
        '<div class="flow-card">' +
          '<table class="cost-table">' +
            '<caption class="sr-only">制作计划费用明细</caption>' +
            '<thead><tr><th scope="col">#</th><th scope="col">项目</th><th scope="col">数量</th><th scope="col">预计 Token</th></tr></thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table>' +
          '<div class="cost-summary"><span class="label">预计合计（5 项）</span><span><span class="value">' + window.RV.money(B.estimated) + '</span><span class="unit">Token</span></span></div>' +
          '<div class="limit-row"><span>最高授权（含 20% 重试缓冲）</span><span><b>' + window.RV.money(B.max) + '</b> Token</span></div>' +
          '<div class="balance-box">可用 <b>' + window.RV.money(state.tokens.available) + '</b> · 当前预占 <b>' + window.RV.money(state.tokens.reserved) + '</b>' +
            '<span class="arrow" aria-hidden="true">→</span>授权后可用 <b>' + window.RV.money(B.afterAvailable) + '</b> / 预占 <b>' + window.RV.money(B.afterReserved) + '</b></div>' +
          '<div class="flow-actions">' +
            '<button type="button" class="btn btn-primary" id="confirmBudgetBtn"' + (submitting ? ' disabled' : '') + '>' + (submitting ? '提交中…' : '确认授权并开始制作') + '</button>' +
            '<a class="btn btn-secondary" href="#/workspace">返回工作台</a>' +
          '</div>' +
          '<p class="fine flow-fine">授权上限 3,240 Token，按实际消费结算并释放剩余预占。示例数据，不产生真实扣费。</p>' +
        '</div>' +
      '</section>'
    );
  };
})();
