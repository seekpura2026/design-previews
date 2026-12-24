/* Reelveta · 白页 Blank Studio · 视图：U22 任务详情 / U37 作品交付 */
(function () {
  'use strict';
  const D = window.RV_DATA;

  function detailRows(state) {
    const status = state.task.status;
    return D.task.items.map((it) => {
      let st = it.status;
      if (it.id === 'S03') {
        if (status === 'retrying') st = 'retrying';
        else if (status === 'compositing' || status === 'done') st = 'done';
      }
      if (it.id === 'render' && (status === 'compositing' || status === 'done')) st = status === 'done' ? 'done' : 'compositing';
      let label = '已完成', cls = 'is-done';
      if (st === 'failed') { label = '失败 · 未扣费'; cls = 'is-failed'; }
      else if (st === 'retrying') { label = '重试中…'; cls = 'is-active'; }
      else if (st === 'waiting') { label = '等待 S03'; cls = 'is-waiting'; }
      else if (st === 'compositing') { label = '合成中…'; cls = 'is-active'; }
      return '<div class="row">' +
        '<div><span class="d-name">' + window.RV.esc(it.name + (it.id === 'S03' && st === 'failed' ? ' · 失败' : '')) + '</span>' +
          '<span class="d-desc">' + window.RV.esc(it.desc) + '</span></div>' +
        '<span class="d-state ' + cls + '">' + label + '</span>' +
        '<span class="d-token">' + window.RV.money(it.tokens) + ' Token</span>' +
      '</div>';
    }).join('');
  }

  window.renderTaskView = function (state) {
    const status = state.task.status;
    const details = '<div class="detail-panel" id="taskDetails" hidden><div class="detail-table" aria-label="任务工作项">' + detailRows(state) + '</div></div>';
    const detailToggle = '<button type="button" class="btn-quiet" id="toggleDetails" aria-expanded="false" aria-controls="taskDetails">查看明细</button>';
    if (status === 'not_started') {
      return (
        '<section class="view view-task" aria-labelledby="taskTitle">' +
          '<p class="breadcrumb">工作台 <span aria-hidden="true">/</span> 任务</p>' +
          '<h1 id="taskTitle" tabindex="-1">还没有进行中的任务</h1>' +
          '<p class="lead">先在工作台查看制作预算并确认授权，任务会出现在这里。</p>' +
          '<div class="flow-actions"><a class="btn btn-primary" href="#/workspace">回到工作台</a></div>' +
        '</section>'
      );
    }
    if (status === 'retrying') {
      return (
        '<section class="view view-task" aria-labelledby="taskTitle">' +
          '<p class="breadcrumb">工作台 <span aria-hidden="true">/</span> 任务 <span class="mono">' + D.task.id + '</span></p>' +
          '<h1 id="taskTitle" tabindex="-1">正在重试第 3 镜…</h1>' +
          '<p class="task-meta">' + D.task.id + ' · ' + D.project.name + ' · 最高授权 3,240 Token · 预计 2,700 Token</p>' +
          '<div class="state-card" role="status"><span class="state-dot is-busy" aria-hidden="true"></span><div><p class="state-title">重试 S03 · 产品香调</p><p class="state-text">正在重新生成 S03 画面，约 1 秒后进入合成。</p></div></div>' +
          '<p class="fine flow-fine" style="margin-top:14px">重试不新增授权，仍按最高 3,240 Token 结算。</p>' +
        '</section>'
      );
    }
    if (status === 'compositing') {
      return (
        '<section class="view view-task" aria-labelledby="taskTitle">' +
          '<p class="breadcrumb">工作台 <span aria-hidden="true">/</span> 任务 <span class="mono">' + D.task.id + '</span></p>' +
          '<h1 id="taskTitle" tabindex="-1">正在合成成片…</h1>' +
          '<p class="task-meta">' + D.task.id + ' · ' + D.project.name + ' · 最高授权 3,240 Token · 预计 2,700 Token</p>' +
          '<div class="state-card" role="status"><span class="state-dot is-busy" aria-hidden="true"></span><div><p class="state-title">S03 已补齐，正在合成</p><p class="state-text">4 镜画面、配音与字幕已就绪，正在渲染 1080×1920 · 15s 成片。</p></div></div>' +
          '<p class="fine flow-fine" style="margin-top:14px">合成完成后生成作品 v2。</p>' +
        '</section>'
      );
    }
    if (status === 'done') {
      return (
        '<section class="view view-task" aria-labelledby="taskTitle">' +
          '<p class="breadcrumb">工作台 <span aria-hidden="true">/</span> 任务 <span class="mono">' + D.task.id + '</span></p>' +
          '<h1 id="taskTitle" tabindex="-1">成片已就绪</h1>' +
          '<p class="task-meta">' + D.task.id + ' · 已完成 · 实际消费 2,700 Token · 释放预占 540 Token</p>' +
          '<div class="success-card">' +
            '<div class="success-head"><span class="success-mark" aria-hidden="true">✓</span><div>' +
              '<p class="success-title">v2 已交付 · ' + D.task.id + ' 已完成</p>' +
              '<p class="success-text">S03 已免费重试并补齐；实际消费 2,700 Token，可用余额 9,780 Token。</p>' +
            '</div></div>' +
            '<div class="flow-actions"><a class="btn btn-primary" id="viewWorkBtn" href="#/work">查看作品 v2</a></div>' +
          '</div>' +
          '<div class="task-summary-row"><span>8 / 8 项全部完成</span>' + detailToggle + '</div>' + details +
        '</section>'
      );
    }
    // failed（部分完成 · 待处理）
    return (
      '<section class="view view-task" aria-labelledby="taskTitle">' +
        '<p class="breadcrumb">工作台 <span aria-hidden="true">/</span> 任务 <span class="mono">' + D.task.id + '</span></p>' +
        '<h1 id="taskTitle" tabindex="-1">第 3 镜生成超时，其余已完成</h1>' +
        '<p class="task-meta">' + D.task.id + ' · ' + D.project.name + ' · 最高授权 3,240 Token · 预计 2,700 Token</p>' +
        '<div class="failure-card" role="group" aria-labelledby="failTitle">' +
          '<span class="failure-icon" aria-hidden="true">!</span>' +
          '<div class="failure-body">' +
            '<h2 class="failure-title" id="failTitle">S03 画面生成 · 产品香调</h2>' +
            '<p class="failure-text">生成服务响应超时，未扣费，可免费重试 1 次。</p>' +
            '<button type="button" class="btn btn-primary" id="retryBtn">免费重试 S03</button>' +
          '</div>' +
        '</div>' +
        '<div class="task-summary-row"><span>已完成 6 / 8 项 · 合成渲染等待 S03</span>' + detailToggle + '</div>' + details +
        '<p class="fine flow-fine" style="margin-top:14px">S03 重试不新增授权，仍按最高 3,240 Token 结算。</p>' +
      '</section>'
    );
  };

  window.renderWorkView = function (state, hasV2) {
    const resolveId = hasV2 ? (state.work.version === 'v1' ? 'v1' : 'v2') : 'v1';
    const ver = D.versions[resolveId];
    const wm = state.work;
    const selCount = ver.files.filter((f) => wm.selected[f.key] !== false).length;
    const isPreparing = wm.exportState === 'preparing';
    const isReady = wm.exportState === 'ready';
    const allSelected = selCount === ver.files.length;

    const versionButtons = hasV2
      ? '<button type="button" class="version-btn" data-version="v2" aria-pressed="' + (resolveId === 'v2' ? 'true' : 'false') + '">v2 当前交付</button>' +
        '<button type="button" class="version-btn" data-version="v1" aria-pressed="' + (resolveId === 'v1' ? 'true' : 'false') + '">v1 初版交付</button>'
      : '<button type="button" class="version-btn" data-version="v1" aria-pressed="true">v1 初版交付</button>' +
        '<button type="button" class="version-btn" data-version="v2" disabled title="完成 TASK-LY-042 后生成 v2">v2 待任务完成</button>';

    const filesHtml = ver.files.map((f) => {
      const checked = wm.selected[f.key] !== false;
      return '<li><label class="file-item">' +
        '<input type="checkbox" data-file="' + f.key + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="file-main"><span class="file-name">' + window.RV.esc(f.name) + '</span>' +
        '<span class="file-meta">' + window.RV.esc(f.meta) + '</span></span>' +
      '</label></li>';
    }).join('');

    let exportStatusHtml = '';
    if (isReady) {
      const doneText = wm.downloaded
        ? '已模拟下载 ' + selCount + ' 个文件（原型不产生真实文件）。'
        : '导出已就绪（模拟）· ' + selCount + ' 个文件。';
      exportStatusHtml = '<p class="export-status" id="exportStatus" role="status">' + doneText +
        (wm.downloaded ? '' : '<button type="button" class="btn-quiet" id="downloadBtn">模拟下载全部</button>') + '</p>';
    }

    const exportLabel = isPreparing ? '正在生成导出…' : (isReady ? '导出已就绪' : (selCount === 0 ? '请选择要导出的文件' : '导出所选（' + selCount + ' 项）'));
    const exportDisabled = isPreparing || isReady || selCount === 0;

    const diffTitle = resolveId === 'v1' ? 'v1 与 v2 的 3 处差异' : '与 v1 的 3 处差异';
    const diffHtml = hasV2
      ? '<section class="work-section" aria-labelledby="diffTitle"><h2 id="diffTitle">' + diffTitle + '</h2><ul class="diff-list">' +
          D.versions.diffs.map((d) => '<li>' + window.RV.esc(d) + '</li>').join('') +
        '</ul></section>'
      : '<section class="work-section" aria-labelledby="diffTitle"><h2 id="diffTitle">当前版本</h2><p class="fine">这是最近一次已交付的作品 v1；完成 TASK-LY-042 后会生成 v2 并出现在这里。</p></section>';

    const timecode = resolveId === 'v2' ? '00:15.0' : '00:14.8';

    return (
      '<section class="view view-work" aria-labelledby="workTitle">' +
        '<div class="work-layout">' +
          '<div class="work-stage-col">' +
            '<div class="player-stage" role="img" aria-label="示意画面：' + ver.label + '，' + window.RV.esc(ver.title) + '">' +
              window.RV.artSvg(ver.art) +
              '<span class="stage-tag tl">' + ver.id + ' · 00:00:00:00 / ' + timecode + '</span>' +
              '<span class="stage-tag tr">9:16</span>' +
              '<span class="stage-sub">' + window.RV.esc(ver.subtitle) + '</span>' +
            '</div>' +
            '<p class="preview-note">示意画面 · 非真实生成 · ' + ver.duration + ' · 9:16</p>' +
          '</div>' +
          '<div class="work-info">' +
            '<p class="breadcrumb">作品 <span aria-hidden="true">/</span> ' + D.project.name + '</p>' +
            '<h1 id="workTitle" tabindex="-1">' + window.RV.esc(ver.title) + '</h1>' +
            '<p class="meta-line">' + ver.label + '<span class="sep" aria-hidden="true">·</span>' + ver.date + '<span class="sep" aria-hidden="true">·</span>来源 ' + ver.source + '</p>' +
            '<div class="version-switch" role="group" aria-label="切换版本">' + versionButtons + '</div>' +
            diffHtml +
            '<section class="work-section" aria-labelledby="filesTitle">' +
              '<div class="sec-head"><h2 id="filesTitle">交付物</h2><span class="sheet-hint" id="fileCount">已选 ' + selCount + ' / ' + ver.files.length + '</span></div>' +
              '<ul class="file-list" id="fileList">' + filesHtml + '</ul>' +
              '<div class="work-actions">' +
                '<button type="button" class="btn btn-primary" id="exportBtn"' + (exportDisabled ? ' disabled' : '') + '>' + exportLabel + '</button>' +
                '<button type="button" class="btn btn-secondary" id="continueBtn">继续创作</button>' +
              '</div>' +
              exportStatusHtml +
              '<p class="fine work-fine">' + (hasV2
                ? '费用：实际消费 2,700 Token · 已结算 · 释放预占 540 Token'
                : '当前为 v1 历史交付 · 本阶段示例仅展示已交付文件') + '</p>' +
            '</section>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  };
})();
