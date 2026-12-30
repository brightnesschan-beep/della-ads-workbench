/* ==========================================================================
   DELLA Daily Action Center — 9 Prioritized Daily Media Buyer Action Queues
   ========================================================================== */
window.DellaActionCenter = (() => {
  const DONE_PREFIX = 'della_daily_actions_done_';

  let ui = {
    role: 'ALL',       // ALL | Google | Meta
    priority: 'ALL',   // ALL | P0 | P1 | P2
    queueId: 'ALL',    // ALL | <queue.id>
    hideDone: false,
    q: '',
  };

  function todayKey(state) {
    const day = state?.data?.action_center?.as_of_pt || new Date().toISOString().slice(0, 10);
    return DONE_PREFIX + day;
  }

  function loadDoneMap(state) {
    try {
      return JSON.parse(localStorage.getItem(todayKey(state)) || '{}') || {};
    } catch {
      return {};
    }
  }

  function toggleDone(state, uid) {
    const map = loadDoneMap(state);
    if (map[uid]) delete map[uid];
    else map[uid] = new Date().toISOString();
    try { localStorage.setItem(todayKey(state), JSON.stringify(map)); } catch {}
    return map;
  }

  function setRoleFilter(role) {
    ui.role = role || 'ALL';
    ui.queueId = 'ALL';
  }

  /* ---------- Contextual Top Alert Banner for Google / Meta / Overview ---------- */
  function renderRoleBanner(channel, state) {
    const A = DellaApp;
    const ac = state.data?.action_center;
    if (!ac || !ac.queues) return '';
    const done = loadDoneMap(state);

    const scoped = ac.queues.map(q => {
      const items = (q.items || []).filter(it => channel === 'ALL' || it.channel === channel);
      const pending = items.filter(it => !done[it.uid]);
      return { ...q, total: items.length, pending: pending.length };
    }).filter(q => q.total > 0);

    const p0Pending = scoped.filter(q => q.priority === 'P0').reduce((s, q) => s + q.pending, 0);
    const totalPending = scoped.reduce((s, q) => s + q.pending, 0);
    const topChips = scoped
      .filter(q => q.pending > 0)
      .sort((a, b) => (a.priority === 'P0' ? 0 : 1) - (b.priority === 'P0' ? 0 : 1) || b.pending - a.pending)
      .slice(0, 4);

    const label = channel === 'Google' ? 'Google 投手今日优先待办' : channel === 'Meta' ? 'Meta 投手今日优先待办' : '今日广告团队优先行动清单';
    return `
      <div class="callout ${p0Pending > 0 ? 'warn' : 'pos'}" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <strong>${A.esc(label)}：</strong>
          <span class="pill ${p0Pending > 0 ? 'pill-neg' : 'pill-pos'}">${p0Pending} 项 P0 紧急止损</span>
          <span class="pill pill-neutral">共 ${totalPending} 项待处理</span>
          ${topChips.map(c => `<span style="font-size:12px;color:var(--ink-2)">· ${A.esc(c.title.replace('今日建议', '').replace('今日需要排查的', ''))} <b>${c.pending}</b></span>`).join('')}
        </div>
        <button class="btn btn-sm btn-primary" onclick="DellaActionCenter.setRoleFilter('${channel}');DellaApp.nav('overview','action_center')">打开每日 9 大行动清单 →</button>
      </div>
    `;
  }

  /* ---------- Main Page Renderer: 9 Prioritized Daily Action Queues ---------- */
  function render(root, state) {
    const A = DellaApp;
    const ac = state.data?.action_center;
    if (!ac || !ac.queues) {
      root.innerHTML = `<div class="callout warn">当前数据包尚未包含「每日行动清单」引擎数据。</div>`;
      return;
    }

    const done = loadDoneMap(state);
    const queues = ac.queues || [];

    // Compute per-queue stats under current role filter
    const queueStats = queues.map(q => {
      const roleItems = (q.items || []).filter(it => ui.role === 'ALL' || it.channel === ui.role);
      const pendingItems = roleItems.filter(it => !done[it.uid]);
      const gCnt = roleItems.filter(it => it.channel === 'Google').length;
      const mCnt = roleItems.filter(it => it.channel === 'Meta').length;
      return {
        ...q,
        roleItems,
        total: roleItems.length,
        pending: pendingItems.length,
        doneCnt: roleItems.length - pendingItems.length,
        gCnt,
        mCnt,
      };
    });

    const grandTotal = queueStats.reduce((s, q) => s + q.total, 0);
    const grandDone = queueStats.reduce((s, q) => s + q.doneCnt, 0);
    const p0Remain = queueStats.filter(q => q.priority === 'P0').reduce((s, q) => s + q.pending, 0);
    const p1Remain = queueStats.filter(q => q.priority === 'P1').reduce((s, q) => s + q.pending, 0);
    const pctDone = grandTotal > 0 ? Math.round((grandDone / grandTotal) * 100) : 0;

    // Filter queues to render below
    const visibleQueues = queueStats.filter(q => {
      if (ui.queueId !== 'ALL' && q.id !== ui.queueId) return false;
      if (ui.priority !== 'ALL' && q.priority !== ui.priority) return false;
      return q.total > 0;
    });

    root.innerHTML = `
      <div class="stack">
        <!-- Executive Morning Standup Progress Header -->
        <div class="panel">
          <div class="panel-body" style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">
            <div style="flex:1;min-width:260px">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <strong style="font-size:15px">每日投放巡检进度（基准闭日 ${A.esc(ac.as_of_pt)} PT）</strong>
                <span class="pill pill-neg">P0 紧急止损待办 ${p0Remain}</span>
                <span class="pill pill-pos">P1 放量与迭代待办 ${p1Remain}</span>
                <span class="pill pill-info">已勾选 ${grandDone} / ${grandTotal} (${pctDone}%)</span>
              </div>
              <div class="progress-track" style="margin-top:10px;max-width:560px">
                <div class="progress-fill ${pctDone >= 80 ? 'pos' : ''}" style="width:${pctDone}%"></div>
              </div>
            </div>
            <div class="panel-tools">
              <div class="seg-tabs">
                <button class="seg-tab ${ui.role === 'ALL' ? 'active' : ''}" data-ac-role="ALL">全部投手</button>
                <button class="seg-tab ${ui.role === 'Google' ? 'active' : ''}" data-ac-role="Google">Google 投手</button>
                <button class="seg-tab ${ui.role === 'Meta' ? 'active' : ''}" data-ac-role="Meta">Meta 投手</button>
              </div>
              <button id="btnCopyStandup" class="btn btn-sm btn-primary">复制今日行动清单 (Markdown)</button>
              ${grandDone > 0 ? `<button id="btnResetDone" class="btn btn-sm">重置勾选</button>` : ''}
            </div>
          </div>
        </div>

        <!-- 9-Tile Interactive Daily Action Matrix -->
        <div class="grid-3">
          ${queueStats.map(q => {
            const active = ui.queueId === q.id;
            const pCls = q.priority === 'P0' ? 'pill-neg' : q.priority === 'P1' ? (q.tone === 'warn' ? 'pill-warn' : 'pill-pos') : 'pill-info';
            const channelHint = [q.gCnt ? `Google ${q.gCnt}` : '', q.mCnt ? `Meta ${q.mCnt}` : ''].filter(Boolean).join(' · ') || '当前筛选无项';
            return `<div class="kpi-card" style="cursor:pointer;display:flex;flex-direction:column;gap:5px;${active ? 'border-color:var(--brand);box-shadow:0 0 0 2px var(--brand-soft);' : ''}${q.total === 0 ? 'opacity:0.55;' : ''}" data-ac-q="${A.esc(q.id)}">
              <div class="kpi-label">
                <span><strong style="color:var(--ink-1)">${q.idx}. ${A.esc(q.title)}</strong></span>
                <span class="pill ${pCls}">${q.priority} ${A.esc(q.priority_label)}</span>
              </div>
              <div style="display:flex;align-items:baseline;justify-content:space-between;margin-top:2px">
                <div class="kpi-val ${q.pending === 0 ? 'pos' : q.priority === 'P0' ? 'neg' : ''}" style="font-size:21px;margin:0">${q.pending} <span class="muted" style="font-size:12px;font-weight:500">项待处理</span></div>
                <span class="muted" style="font-size:11px">${channelHint}</span>
              </div>
              <div style="font-size:11.5px;color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                ${q.roleItems[0] ? `首要：${A.esc(q.roleItems[0].name)}（${A.esc(q.roleItems[0].metric_badge)}）` : '当前角色筛选下无待办项'}
              </div>
            </div>`;
          }).join('')}
        </div>

        <!-- Toolbar for Filtering Action Queues -->
        <div class="filter-bar" style="margin-bottom:0">
          <input id="acSearch" class="input input-xs" style="width:220px" placeholder="搜索系列名、SKU、搜索词或建议..." value="${A.esc(ui.q)}" />
          <div class="seg-tabs">
            <button class="seg-tab ${ui.priority === 'ALL' ? 'active' : ''}" data-ac-pri="ALL">全部优先级</button>
            <button class="seg-tab ${ui.priority === 'P0' ? 'active' : ''}" data-ac-pri="P0">P0 紧急止损</button>
            <button class="seg-tab ${ui.priority === 'P1' ? 'active' : ''}" data-ac-pri="P1">P1 放量与创意</button>
            <button class="seg-tab ${ui.priority === 'P2' ? 'active' : ''}" data-ac-pri="P2">P2 预算节奏</button>
          </div>
          <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--ink-2);cursor:pointer;margin-left:4px">
            <input id="acHideDone" type="checkbox" ${ui.hideDone ? 'checked' : ''} /> 隐藏已勾选完成项
          </label>
          ${ui.queueId !== 'ALL' ? `<button id="btnShowAllQueues" class="btn btn-xs">显示全部 9 类待办 ✕</button>` : ''}
        </div>

        <!-- Detailed Action Lists per Queue -->
        ${visibleQueues.length ? visibleQueues.map(q => {
          const items = q.roleItems.filter(it => {
            if (ui.hideDone && done[it.uid]) return false;
            if (ui.q) {
              const hay = `${it.name} ${it.sub} ${it.metric_badge} ${it.action_text} ${it.channel}`.toLowerCase();
              if (!hay.includes(ui.q.toLowerCase())) return false;
            }
            return true;
          });
          if (!items.length) return '';
          const pCls = q.priority === 'P0' ? 'pill-neg' : q.priority === 'P1' ? (q.tone === 'warn' ? 'pill-warn' : 'pill-pos') : 'pill-info';
          return `
            <div class="panel">
              <div class="panel-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <span class="pill ${pCls}">${q.priority}</span>
                  <h2 class="panel-title">${q.idx}. ${A.esc(q.title)}（待处理 ${q.pending} / 共 ${items.length}）</h2>
                </div>
                <div class="panel-tools">
                  <button class="btn btn-xs" data-ac-jump="${A.esc(items[0].jump_ws)}:${A.esc(items[0].jump_page)}">进入对应专项页 →</button>
                </div>
              </div>
              <div class="table-wrap">
                <table class="dt">
                  <thead>
                    <tr>
                      <th style="width:40px">完成</th>
                      <th style="width:74px">渠道</th>
                      <th>对象与明细</th>
                      <th style="width:210px">触发信号</th>
                      <th>今日可执行动作</th>
                      <th style="width:92px">处理入口</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${items.map(it => {
                      const isDone = Boolean(done[it.uid]);
                      const bCls = it.tone === 'pos' ? 'pill-pos' : it.tone === 'neg' ? 'pill-neg' : 'pill-warn';
                      const chCls = it.channel === 'Google' ? 'pill-info' : 'pill-neutral';
                      return `<tr style="${isDone ? 'opacity:0.48;' : ''}">
                        <td style="text-align:center">
                          <input type="checkbox" data-ac-chk="${A.esc(it.uid)}" ${isDone ? 'checked' : ''} aria-label="标记已完成" style="width:15px;height:15px;cursor:pointer;accent-color:var(--brand)" />
                        </td>
                        <td><span class="pill ${chCls}">${A.esc(it.channel)}</span></td>
                        <td style="max-width:300px">
                          <div style="font-weight:700;${isDone ? 'text-decoration:line-through;' : ''}">${A.esc(it.name)}</div>
                          <div class="muted" style="font-size:11px;margin-top:1px">${A.esc(it.sub)}</div>
                        </td>
                        <td><span class="pill ${bCls}">${A.esc(it.metric_badge)}</span></td>
                        <td style="font-size:12px;color:var(--ink-2);line-height:1.45">${A.esc(it.action_text)}</td>
                        <td>
                          ${it.ad_id
                            ? `<button class="btn btn-xs" data-ac-open-ad="${A.esc(it.ad_id)}">预览素材</button>`
                            : `<button class="btn btn-xs" data-ac-jump="${A.esc(it.jump_ws)}:${A.esc(it.jump_page)}">去处理 →</button>`}
                        </td>
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          `;
        }).join('') : `<div class="callout pos">当前筛选条件下所有行动项均已处理完毕！</div>`}
      </div>
    `;

    // Event bindings
    root.querySelectorAll('[data-ac-role]').forEach(b => b.addEventListener('click', () => {
      ui.role = b.dataset.acRole;
      render(root, state);
    }));
    root.querySelectorAll('[data-ac-pri]').forEach(b => b.addEventListener('click', () => {
      ui.priority = b.dataset.acPri;
      render(root, state);
    }));
    root.querySelectorAll('[data-ac-q]').forEach(c => c.addEventListener('click', () => {
      const qid = c.dataset.acQ;
      ui.queueId = ui.queueId === qid ? 'ALL' : qid;
      render(root, state);
    }));
    root.querySelector('#btnShowAllQueues')?.addEventListener('click', () => {
      ui.queueId = 'ALL';
      render(root, state);
    });
    root.querySelector('#acHideDone')?.addEventListener('change', e => {
      ui.hideDone = e.target.checked;
      render(root, state);
    });
    root.querySelector('#acSearch')?.addEventListener('input', e => {
      ui.q = e.target.value;
      render(root, state);
    });
    root.querySelectorAll('[data-ac-chk]').forEach(cb => cb.addEventListener('change', () => {
      toggleDone(state, cb.dataset.acChk);
      render(root, state);
    }));
    root.querySelectorAll('[data-ac-jump]').forEach(btn => btn.addEventListener('click', () => {
      const [ws, page] = btn.dataset.acJump.split(':');
      A.nav(ws, page);
    }));
    root.querySelectorAll('[data-ac-open-ad]').forEach(btn => btn.addEventListener('click', () => {
      const cr = (state.data.meta.creatives || []).find(x => x.ad_id === btn.dataset.acOpenAd);
      if (cr && window.DellaMetaWb?.openCreativeModal) {
        window.DellaMetaWb.openCreativeModal(cr, state, () => render(root, state));
      } else {
        A.nav('meta', 'm_fatigue');
      }
    }));
    root.querySelector('#btnResetDone')?.addEventListener('click', () => {
      try { localStorage.removeItem(todayKey(state)); } catch {}
      A.toast('已重置今日勾选进度');
      render(root, state);
    });
    root.querySelector('#btnCopyStandup')?.addEventListener('click', () => {
      const lines = [
        `# DELLA 广告每日优先行动清单（${ac.as_of_pt} PT · 视角：${ui.role === 'ALL' ? '全团队' : ui.role + ' 投手'}）`,
        `> P0 紧急止损待办 ${p0Remain} 项 · P1 放量与创意待办 ${p1Remain} 项 · 已完成 ${grandDone}/${grandTotal}`,
        '',
      ];
      for (const q of queueStats) {
        const pend = q.roleItems.filter(it => !done[it.uid]);
        if (!pend.length) continue;
        lines.push(`## ${q.idx}. [${q.priority}] ${q.title}（${pend.length} 项）`);
        for (const it of pend.slice(0, 6)) {
          lines.push(`- [ ] **[${it.channel}] ${it.name}** — ${it.metric_badge}｜动作：${it.action_text}`);
        }
        lines.push('');
      }
      const md = lines.join('\n');
      navigator.clipboard?.writeText(md).then(() => {
        A.toast('已复制 Markdown 今日行动清单，可直接粘贴至工作群');
      }).catch(() => A.toast('复制失败，请手动导出'));
    });
  }

  return { render, renderRoleBanner, setRoleFilter };
})();
