/* Reelveta · 白页 Blank Studio · 启动与交互 */
(function () {
  'use strict';
  const RV = window.RV;
  const D = window.RV_DATA;
  const $ = RV.$;
  const $$ = RV.$$;
  const state = () => RV.state();

  /* ---------- 首页：意图输入 ---------- */
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (!t) return;
    if (t.id === 'intentInput') {
      state().intent = t.value;
      const err = $('#intentError');
      if (err && !err.hidden && t.value.trim()) {
        err.hidden = true;
        t.removeAttribute('aria-invalid');
      }
    }
    if (t.id === 'briefInput') {
      state().brief = t.value;
      const count = $('#briefCount');
      if (count) count.textContent = t.value.length + ' / 220';
      const err = $('#briefError');
      if (err && !err.hidden && t.value.trim()) {
        err.hidden = true;
        t.removeAttribute('aria-invalid');
      }
      RV.markSaving();
    }
  });

  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (!form || form.id !== 'intentForm') return;
    e.preventDefault();
    const input = $('#intentInput');
    const err = $('#intentError');
    const val = (input.value || '').trim();
    if (!val) {
      if (err) {
        err.textContent = '先写一句你想做什么，例如：用我的香薰做一条马来语广告。';
        err.hidden = false;
      }
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'intentError');
      input.focus();
      return;
    }
    state().intent = val;
    if (err) err.hidden = true;
    input.removeAttribute('aria-invalid');
    RV.go('#/workspace');
    RV.announce('草稿 D-042 已就绪，进入原创视频工作台。');
  });

  /* ---------- 工作台：方向与分镜 ---------- */
  function updateDirectionUi(value) {
    const dir = D.directions.find((d) => d.id === value) || D.directions[0];
    $$('.dir-option').forEach((label) => {
      const input = label.querySelector('input[name="direction"]');
      const selected = input && input.value === value;
      label.classList.toggle('is-selected', selected);
      if (input) input.checked = selected;
    });
    const pvDir = $('#previewDir');
    if (pvDir) pvDir.textContent = '方向 ' + dir.id;
    updatePreviewA11y();
  }
  function updatePreviewA11y() {
    const st = state();
    const shot = D.shots.find((s) => s.id === st.shot) || D.shots[0];
    const dir = D.directions.find((d) => d.id === st.direction) || D.directions[0];
    const stage = $('.preview-stage');
    if (stage) stage.setAttribute('aria-label', '示意画面：' + shot.id + ' ' + shot.title + '，方向 ' + dir.id + '，暂未生成真实视频。');
  }
  function selectShot(id) {
    const shot = D.shots.find((s) => s.id === id);
    if (!shot) return;
    state().shot = id;
    $$('.shot-row').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.shot === id ? 'true' : 'false');
    });
    const stage = $('.preview-stage');
    if (stage) {
      const dir = D.directions.find((d) => d.id === state().direction) || D.directions[0];
      stage.innerHTML = RV.artSvg(shot.art) +
        '<span class="stage-tag tl">' + shot.id + ' · ' + shot.time + '</span>' +
        '<span class="stage-tag tr">9:16</span>' +
        '<span class="stage-sub">' + RV.esc(shot.vo) + '</span>';
      stage.setAttribute('aria-label', '示意画面：' + shot.id + ' ' + shot.title + '，方向 ' + dir.id + '，暂未生成真实视频。');
    }
    RV.markSaving();
    RV.announce('已选择分镜 ' + shot.id + '：' + shot.title);
  }
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t) return;
    if (t.name === 'direction' && t.type === 'radio') {
      state().direction = t.value;
      updateDirectionUi(t.value);
      RV.markSaving();
      RV.announce('已切换创意方向 ' + t.value);
      return;
    }
    if (t.matches('input[data-file]')) {
      const key = t.dataset.file;
      const wm = state().work;
      wm.selected[key] = t.checked;
      wm.exportState = 'idle';
      wm.downloaded = false;
      RV.renderRoute(true);
      const again = document.querySelector('input[data-file="' + key + '"]');
      if (again) again.focus();
    }
  });

  /* ---------- 工作台 → 预算 ---------- */
  function showBriefError() {
    const input = $('#briefInput');
    const err = $('#briefError');
    if (err) {
      err.textContent = '先写一句这次要拍什么，例如：突出下班后的松弛感与 8 周留香。';
      err.hidden = false;
    }
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'briefError');
      input.focus();
    }
  }

  /* ---------- 预算确认 ---------- */
  function submitBudget() {
    const st = state();
    if (st.budget.submitting || st.task.status === 'done') return;
    st.budget.submitting = true;
    const btn = $('#confirmBudgetBtn');
    if (btn) { btn.disabled = true; btn.textContent = '提交中…'; }
    RV.announce('正在提交授权。');
    RV.later(() => {
      st.budget.submitting = false;
      st.tokens.available = D.budget.afterAvailable;
      st.tokens.reserved = D.budget.afterReserved;
      st.task.status = 'failed';
      if ((location.hash || '#/home') === '#/budget') {
        RV.go('#/task');
      } else {
        RV.renderRoute(true);
      }
      RV.announce('授权完成，任务 TASK-LY-042 已创建；第 3 镜生成超时，可免费重试。');
    }, 600);
  }

  /* ---------- 任务重试 ---------- */
  function retryS03() {
    const st = state();
    if (st.task.status !== 'failed') return;
    st.task.status = 'retrying';
    RV.renderRoute(true);
    const h = document.querySelector('#taskTitle');
    if (h) h.focus({ preventScroll: true });
    RV.announce('正在重试第 3 镜。');
    RV.later(() => {
      st.task.status = 'compositing';
      if ((location.hash || '') === '#/task') RV.renderRoute(true);
      RV.announce('第 3 镜已补齐，正在合成成片。');
      RV.later(() => {
        st.task.status = 'done';
        st.tokens.available = D.budget.settled.available;
        st.tokens.reserved = D.budget.settled.reserved;
        st.work.version = 'v2';
        st.work.exportState = 'idle';
        st.work.selected = { mp4: true, srt: true, wav: true, jpg: true };
        st.work.downloaded = false;
        if ((location.hash || '') === '#/task') RV.renderRoute(true);
        RV.announce('成片 v2 已交付。');
      }, 700);
    }, 900);
  }

  /* ---------- 作品：版本、导出、继续 ---------- */
  function currentVersionId() {
    const st = state();
    const hasV2 = st.task.status === 'done';
    if (!hasV2) return 'v1';
    return st.work.version === 'v1' ? 'v1' : 'v2';
  }
  function exportSelected() {
    const st = state();
    const wm = st.work;
    const ver = D.versions[currentVersionId()];
    const count = ver.files.filter((f) => wm.selected[f.key] !== false).length;
    if (!count || wm.exportState !== 'idle') return;
    wm.exportState = 'preparing';
    RV.renderRoute(true);
    RV.announce('正在生成导出文件。');
    RV.later(() => {
      if (st.work.exportState !== 'preparing') return;
      st.work.exportState = 'ready';
      st.work.downloaded = false;
      if ((location.hash || '') === '#/work') RV.renderRoute(true);
      RV.announce('导出已就绪，共 ' + count + ' 个文件。');
    }, 600);
  }

  /* ---------- 全局点击委派 ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('button, a');
    if (!el) return;
    if (el.classList.contains('skip-link')) {
      e.preventDefault();
      const app = document.getElementById('app');
      if (app) { app.focus(); app.scrollIntoView({ block: 'start' }); }
      return;
    }
    if (el.id === 'toBudgetBtn') {
      const brief = ($('#briefInput') ? $('#briefInput').value : state().brief) || '';
      if (!brief.trim()) { showBriefError(); return; }
      state().brief = brief;
      RV.go('#/budget');
      return;
    }
    if (el.id === 'confirmBudgetBtn') { submitBudget(); return; }
    if (el.id === 'retryBtn') { retryS03(); return; }
    if (el.id === 'toggleDetails') {
      const panel = $('#taskDetails');
      if (!panel) return;
      const open = panel.hidden;
      panel.hidden = !open;
      el.setAttribute('aria-expanded', open ? 'true' : 'false');
      el.textContent = open ? '收起明细' : '查看明细';
      return;
    }
    if (el.matches('.shot-row')) {
      selectShot(el.dataset.shot);
      return;
    }
    if (el.matches('.version-btn')) {
      if (el.disabled) return;
      const target = el.dataset.version;
      if (!target) return;
      const st = state();
      if (st.task.status !== 'done' && target === 'v2') return;
      st.work.version = target;
      st.work.exportState = 'idle';
      st.work.downloaded = false;
      st.work.selected = { mp4: true, srt: true, wav: true, jpg: true };
      RV.renderRoute(true);
      RV.announce('已切换到 ' + (target === 'v2' ? 'v2 当前交付' : 'v1 初版交付'));
      return;
    }
    if (el.id === 'exportBtn') { exportSelected(); return; }
    if (el.id === 'downloadBtn') {
      const st = state();
      if (st.work.exportState !== 'ready') return;
      st.work.downloaded = true;
      if ((location.hash || '') === '#/work') RV.renderRoute(true);
      RV.showToast('已模拟下载（原型不产生真实文件）');
      RV.announce('已模拟下载导出文件；原型不产生真实文件。');
      return;
    }
    if (el.id === 'continueBtn') {
      const vid = currentVersionId();
      const st = state();
      st.draft.derivedFrom = vid;
      st.draft.id = 'D-042b';
      RV.go('#/workspace');
      RV.announce('已基于 ' + vid + ' 创建衍生草稿 D-042b，进入工作台。');
      return;
    }
  });

  /* ---------- 启动 ---------- */
  function boot() {
    try { history.replaceState(null, '', location.pathname + location.search + '#/home'); } catch (e) { location.hash = '#/home'; }
    RV.renderRoute(true);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
