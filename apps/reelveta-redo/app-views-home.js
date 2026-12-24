/* Reelveta · 白页 Blank Studio · 视图：U01 首页 / 范围占位 */
(function () {
  'use strict';
  const D = window.RV_DATA;

  window.renderHomeView = function (state) {
    const draftLabel = state.draft.derivedFrom ? 'D-042b' : D.project.draft;
    const I = window.RV.ICONS;
    return (
      '<section class="view view-home" aria-labelledby="homeTitle">' +
        '<div class="home-inner">' +
          '<p class="eyebrow">AI 商业影像创作</p>' +
          '<h1 id="homeTitle" tabindex="-1">从一句话，<br>到可投放的商业影像。</h1>' +
          '<p class="home-lead">写清商品、市场和用途，Reelveta 会把 Brief、创意、脚本、分镜和成片准备好。</p>' +
          '<form class="composer" id="intentForm" novalidate>' +
            '<label class="sr-only" for="intentInput">创作意图</label>' +
            '<textarea id="intentInput" name="intent" rows="3" maxlength="200" aria-describedby="intentError" placeholder="例如：为马来西亚市场做一条 15 秒竖屏广告…">' + window.RV.esc(state.intent) + '</textarea>' +
            '<div class="composer-foot">' +
              '<div class="composer-meta">' +
                '<span class="meta-chip">' + I.product + D.product.shortName + '</span>' +
                '<span class="meta-chip">' + I.market + D.market.name + ' · 马来语</span>' +
              '</div>' +
              '<button type="submit" class="btn btn-primary" id="startBtn">开始创作 <span class="arr" aria-hidden="true">→</span></button>' +
            '</div>' +
            '<p class="field-error" id="intentError" role="alert" hidden></p>' +
          '</form>' +
          '<div class="home-subrow">' +
            '<span class="recognized">已识别：原创视频 · 商品广告 · 15s · 9:16</span>' +
            '<a class="resume-link" href="#/workspace">继续最近草稿 · ' + draftLabel + ' ' + D.product.shortName + ' <span class="arr" aria-hidden="true">→</span></a>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  };

  window.renderPlaceholderView = function (hash) {
    const map = {
      '#/apps': '应用',
      '#/assets': '资产',
      '#/me': '我的'
    };
    const name = map[hash] || '该';
    return (
      '<section class="view view-placeholder" aria-labelledby="phTitle">' +
        '<p class="eyebrow">关键屏演示 · 范围说明</p>' +
        '<h1 id="phTitle" tabindex="-1">' + name + '页面不在本阶段三屏内</h1>' +
        '<p>本阶段只交付首页、原创视频工作台、任务失败重试到作品交付三个关键屏；完整的 U01–U50 与运营后台会在方向确认后按同一套设计语言展开。</p>' +
        '<a class="btn btn-primary placeholder-back" href="#/home">回到首页</a>' +
      '</section>'
    );
  };
})();
