/* ==========================================================================
   DELLA Meta Ads: 4-Layer Structural Funnel + Custom Audience Package Audit
   Dual-Account Ad Set Targeting & Exclusion Hygiene Diagnostics
   ========================================================================== */
window.DellaMetaFunnelAud = (() => {
  let ui = {
    acc: 'ALL',           // ALL | meta:1164376341297861 | meta:1128730393650152
    funnelLayer: 'ALL',   // ALL | TOF_REACH | TOF_PURE_SALES | MOF_MIXED | BOF_RTG
    funnelGran: 'adset',  // adset | campaign
    funnelAlertOnly: false,
    funnelQ: '',
    audTab: 'included',   // included | excluded | adsets | interests_geo
    audFilter: 'ALL',     // ALL | no_buyer_exc | rtg_adv_on | naming_mismatch | has_rtg | has_lal | has_int
    audLayer: 'ALL',
    audQ: '',
    audSort: 'spend',
    chgTab: 'budget',     // budget | log | targeting | alerts
    chgWin: '3d',         // 3d | 7d
    chgDir: 'ALL',        // ALL | up | down | drop
    chgCat: 'ALL',
    chgQ: '',
  };

  function filterByAcc(arr) {
    if (ui.acc === 'ALL') return arr;
    return arr.filter(x => x.account_key === ui.acc);
  }

  function renderAccBar(state) {
    const accs = state.data?.meta?.accounts || [];
    return `
      <div class="seg-tabs">
        <button class="seg-tab ${ui.acc === 'ALL' ? 'active' : ''}" data-mfacc="ALL">全部双户 (${accs.length})</button>
        ${accs.map(a => `<button class="seg-tab ${ui.acc === a.account_key ? 'active' : ''}" data-mfacc="${a.account_key}">${DellaApp.esc(a.label)}</button>`).join('')}
      </div>
    `;
  }

  function layerTone(layerKey) {
    if (layerKey === 'BOF_RTG') return 'pill-pos';
    if (layerKey === 'TOF_PURE_SALES') return 'pill-info';
    if (layerKey === 'TOF_REACH') return 'pill-warn';
    return 'pill-neutral';
  }

  function pkgTypeTone(tp) {
    if (tp === '高意向加购/结账 RTG') return 'pill-pos';
    if (tp === '已购老客包') return 'pill-info';
    if (tp === 'LAL 类似受众') return 'pill-warn';
    return 'pill-neutral';
  }

  function accShort(lbl) {
    if (!lbl) return '—';
    return lbl.includes('7861') ? '主户 7861' : lbl.includes('0152') ? '二户 0152' : lbl;
  }

  /* ==========================================================================
     MODAL 1: Single Ad Set Complete Targeting & Audience Package Inspector
     ========================================================================== */
  function openAdsetModal(a) {
    const A = DellaApp;
    const alertHtml = (a.alerts || []).length
      ? `<div class="callout ${a.alerts.some(x => x.tone === 'neg') ? 'neg' : 'warn'}" style="margin-bottom:14px">
          <strong>受众配置诊断：</strong>
          ${a.alerts.map(al => `<span class="pill pill-${al.tone}" style="margin-right:6px">${A.esc(al.label)}</span>`).join('')}
          ${a.mismatch_reason ? `<div style="margin-top:6px">• <b>命名/定向偏差：</b>${A.esc(a.mismatch_reason)}</div>` : ''}
          ${!a.has_buyer_exc ? `<div style="margin-top:4px">• <b>排重建议：</b>立即补充排除近 180 天已购客户包（如 Purchase 180d + Shopify 已购客户 LTV 包），避免向已购买高客单价空调的买家重复消耗预算。</div>` : ''}
          ${a.has_rtg && a.adv_on ? `<div style="margin-top:4px">• <b>Adv+ 外溢提示：</b>当前开启了 Advantage+ Audience，自定义人群包仅作为“受众建议信号”而非硬锁定；若希望严格控频再营销，请切换至“原有受众选项（手动锁定）”。</div>` : ''}
        </div>`
      : `<div class="callout pos" style="margin-bottom:14px"><strong>受众配置健康：</strong>该受众组已完成已购老客排除且定向与漏斗定位一致。</div>`;

    const body = `
      ${alertHtml}
      <div class="grid-4" style="margin-bottom:14px">
        <div class="kpi-card">
          <div class="kpi-label">12月花费 / 活跃天</div>
          <div class="kpi-val">${A.fmtUsd(a.spend)}</div>
          <div class="kpi-sub">${a.active_days} 天 · ${a.ad_cnt} 条广告</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平台 ROAS / 转化</div>
          <div class="kpi-val ${(a.roas || 0) >= 8 ? 'pos' : (a.roas || 0) < 3 && a.spend >= 200 ? 'neg' : ''}">${A.fmtRoas(a.roas)}</div>
          <div class="kpi-sub">${A.fmtNum(a.conv, 0)} 单 · 收入 ${A.fmtUsd(a.val)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">CPA / CPM / CTR</div>
          <div class="kpi-val">${a.cpa != null ? A.fmtUsd(a.cpa) : '—'}</div>
          <div class="kpi-sub">CPM ${A.fmtUsd(a.cpm, 2)} · CTR ${A.fmtPct(a.ctr, 2)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">真实漏斗 / Adv+ 开关</div>
          <div class="kpi-val" style="font-size:15px">${A.esc(a.true_layer_short)}</div>
          <div class="kpi-sub">Adv+ 受众：<b>${a.adv_on ? '开启 (信号拓量)' : '关闭 (严格手动)'}</b></div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:14px">
        <div class="panel">
          <div class="panel-head"><h3 class="panel-title">包含人群包 Included (${(a.inc_audiences || []).length})</h3></div>
          <div class="panel-body">
            ${(a.inc_audiences || []).length ? (a.inc_audiences || []).map(x => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border)">
                <div style="min-width:0">
                  <div style="font-weight:600;font-size:12px">${A.esc(x.name)}</div>
                  <div class="muted mono" style="font-size:10.5px">ID: ${A.esc(x.id)}</div>
                </div>
                <span class="pill ${pkgTypeTone(x.type)}" style="flex-shrink:0">${A.esc(x.type)}</span>
              </div>
            `).join('') : '<div class="muted" style="font-size:12px">未绑定自定义包含人群包（泛投 Broad 或纯兴趣/职业定向）</div>'}
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><h3 class="panel-title">排除人群包 Excluded (${(a.exc_audiences || []).length})</h3></div>
          <div class="panel-body">
            ${(a.exc_audiences || []).length ? (a.exc_audiences || []).map(x => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border)">
                <div style="min-width:0">
                  <div style="font-weight:600;font-size:12px">${A.esc(x.name)}</div>
                  <div class="muted mono" style="font-size:10.5px">ID: ${A.esc(x.id)}</div>
                </div>
                <span class="pill ${pkgTypeTone(x.type)}" style="flex-shrink:0">${A.esc(x.type)}</span>
              </div>
            `).join('') : '<div class="neg" style="font-size:12px;font-weight:600">⚠ 未配置任何排除人群包（既未排已购老客，也未排站内访客）</div>'}
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h3 class="panel-title">兴趣/职业标签与投放规格</h3></div>
        <div class="panel-body" style="font-size:12px;line-height:1.7">
          <div><b>定向模式：</b>${A.esc(a.targeting_mode)} &nbsp;·&nbsp; <b>排重卫生度：</b>${A.esc(a.exc_hygiene)}</div>
          <div><b>优化目标：</b>${A.esc(a.opt_goal || '—')} &nbsp;·&nbsp; <b>系列目标：</b>${A.esc(a.objective || '—')} &nbsp;·&nbsp; <b>归因窗：</b><span class="mono">${A.esc(a.attribution)}</span></div>
          <div><b>年龄/版位/地域排除：</b>${A.esc(a.age_range)} 岁 &nbsp;·&nbsp; ${(a.platforms || []).join(', ') || '自动全版位'} &nbsp;·&nbsp; 州级排除：${a.has_geo_exc ? '已配置' : '无'}</div>
          <div><b>命名漏斗 vs 真实漏斗：</b><span class="pill pill-neutral">${A.esc(a.named_layer)} (${A.esc(a.named_src)})</span> → <span class="pill ${layerTone(a.true_layer)}">${A.esc(a.true_layer_short)}</span></div>
          ${(a.interests || []).length ? `<div style="margin-top:8px"><b>兴趣 / 职业定向标签 (${a.interests.length})：</b><div class="tag-chips" style="margin-top:4px">${a.interests.map(it => `<span class="tag-chip accent">${A.esc(it)}</span>`).join('')}</div></div>` : ''}
        </div>
      </div>
    `;
    A.openModal(
      `Ad Set 定向与人群包剖析 · ${a.name}`,
      `${a.account_label} · 系列：${a.campaign_name} · 状态：${a.status}`,
      body
    );
  }

  /* ==========================================================================
     MODAL 2: Single Custom Audience Package Usage & Overlap Inspector
     ========================================================================== */
  function openPackageModal(pkg, isExcluded) {
    const A = DellaApp;
    const rows = pkg.adsets || [];
    const body = `
      <div class="grid-4" style="margin-bottom:14px">
        <div class="kpi-card">
          <div class="kpi-label">人群包类型 / 账户</div>
          <div class="kpi-val" style="font-size:15px">${A.esc(pkg.type)}</div>
          <div class="kpi-sub">${A.esc(pkg.account_label)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${isExcluded ? '保护关联花费' : '关联受众组花费'}</div>
          <div class="kpi-val">${A.fmtUsd(isExcluded ? pkg.protected_spend : pkg.spend)}</div>
          <div class="kpi-sub">跨 ${pkg.adset_cnt} 个受众组（在投 ${pkg.active_cnt} 个）</div>
        </div>
        ${isExcluded ? `
          <div class="kpi-card">
            <div class="kpi-label">防护作用</div>
            <div class="kpi-val pos" style="font-size:15px">硬排除生效</div>
            <div class="kpi-sub">Meta 对排除包始终执行硬性拦截</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">人群包 ID</div>
            <div class="kpi-val mono" style="font-size:13px">${A.esc(pkg.id)}</div>
            <div class="kpi-sub">来自 Meta Ad Settings 快照</div>
          </div>
        ` : `
          <div class="kpi-card">
            <div class="kpi-label">关联组平台 ROAS / CPA</div>
            <div class="kpi-val pos">${A.fmtRoas(pkg.roas)}</div>
            <div class="kpi-sub">CPA ${pkg.cpa != null ? A.fmtUsd(pkg.cpa) : '—'} · CTR ${A.fmtPct(pkg.ctr, 2)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">重叠与配置风险</div>
            <div class="kpi-val ${pkg.no_buyer_exc_cnt > 0 || pkg.is_stale ? 'neg' : pkg.adv_on_cnt > 0 ? 'warn' : 'pos'}" style="font-size:15px">${A.esc(pkg.overlap_risk)}</div>
            <div class="kpi-sub">开 Adv+ ${pkg.adv_on_cnt} 组 · 漏排已购 ${pkg.no_buyer_exc_cnt} 组</div>
          </div>
        `}
      </div>

      ${!isExcluded && (pkg.adset_cnt >= 6 || pkg.no_buyer_exc_cnt > 0 || pkg.is_stale) ? `
        <div class="callout warn" style="margin-bottom:14px">
          <strong>投手优化建议：</strong>
          ${pkg.adset_cnt >= 6 ? `该人群包同时被 <b>${pkg.adset_cnt} 个受众组</b>调用，易在账户内触发受众重叠与自竞价推高 CPM，建议合并同类 RTG 组。` : ''}
          ${pkg.no_buyer_exc_cnt > 0 ? `其中 <b>${pkg.no_buyer_exc_cnt} 个调用组未排除已购老客</b>，请立刻补加 Purchase 180d + Shopify 已购客户排除包。` : ''}
          ${pkg.is_stale ? `该包基于 <b>2024 年黑五历史种子</b>，建议替换为 2026-12 最新已购客户 LTV 种子重建 1% LAL。` : ''}
        </div>
      ` : ''}

      <div class="panel">
        <div class="panel-head"><h3 class="panel-title">${isExcluded ? '配置了该排除包的受众组明细' : '调用该包含人群包的全部受众组明细'}（共 ${rows.length} 组）</h3></div>
        <div class="table-wrap">
          <table class="dt compact">
            <thead>
              <tr>
                <th>受众组 / 所属系列</th>
                <th>状态</th>
                <th class="num">12月花费</th>
                <th class="num">ROAS</th>
                ${isExcluded ? '<th>真实漏斗层</th>' : '<th>Adv+ 受众</th><th>已购排除</th>'}
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `<tr>
                <td style="max-width:290px;white-space:normal">
                  <div style="font-weight:600;line-height:1.3">${A.esc(r.name)}</div>
                  <div class="muted" style="font-size:10.5px">${A.esc(r.campaign)}</div>
                </td>
                <td><span class="pill ${r.status === 'ACTIVE' ? 'pill-pos' : 'pill-neutral'}" style="font-size:10px">${A.esc(r.status)}</span></td>
                <td class="num"><strong>${A.fmtUsd(r.spend)}</strong></td>
                <td class="num">${A.fmtRoas(r.roas)}</td>
                ${isExcluded
                  ? `<td><span class="pill pill-neutral" style="font-size:10px">${A.esc(r.true_layer_short || '—')}</span></td>`
                  : `<td><span class="pill ${r.adv_on ? 'pill-warn' : 'pill-pos'}" style="font-size:10px">${r.adv_on ? 'Adv+开启(信号)' : '手动严格锁定'}</span></td>
                     <td><span class="pill ${r.has_buyer_exc ? 'pill-pos' : 'pill-neg'}" style="font-size:10px">${r.has_buyer_exc ? '已排老客' : '漏排老客'}</span></td>`
                }
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    A.openModal(
      `${isExcluded ? '排除人群包' : '包含人群包'} · ${pkg.name}`,
      `${pkg.account_label} · ID ${pkg.id} · ${pkg.type}`,
      body
    );
  }

  /* ==========================================================================
     VIEW 1: 03 Meta 全漏斗结构 (TOF / MOF / BOF)
     ========================================================================== */
  function renderFunnel(root, state) {
    const A = DellaApp;
    const F = state.data?.meta?.funnel;
    const AP = state.data?.meta?.audience_packages;
    if (!F || !AP) {
      root.innerHTML = `<div class="callout warn">当前数据包尚未包含 Meta 漏斗结构数据。</div>`;
      return;
    }

    const adsets = filterByAcc(AP.adset_audit || []);
    const camps = filterByAcc(F.campaigns || []);
    const totSpend = adsets.reduce((s, a) => s + (a.spend || 0), 0) || 1;
    const layerMeta = F.layer_meta || [];

    // Compute 4 structural layer rollups for active account filter
    const layerStats = layerMeta.map(m => {
      const arr = adsets.filter(a => a.true_layer === m.key);
      const sp = arr.reduce((s, a) => s + (a.spend || 0), 0);
      const val = arr.reduce((s, a) => s + (a.val || 0), 0);
      const conv = arr.reduce((s, a) => s + (a.conv || 0), 0);
      const imp = arr.reduce((s, a) => s + (a.imp || 0), 0);
      const clk = arr.reduce((s, a) => s + (a.clk || 0), 0);
      const activeCnt = arr.filter(a => a.status === 'ACTIVE').length;
      const noExcCnt = arr.filter(a => !a.has_buyer_exc).length;
      return {
        ...m,
        spend: sp,
        share_pct: (sp / totSpend) * 100,
        val, conv, imp, clk,
        roas: sp > 0 ? val / sp : 0,
        cpa: conv > 0 ? sp / conv : null,
        cpm: imp > 0 ? (sp / imp) * 1000 : 0,
        ctr: imp > 0 ? (clk / imp) * 100 : 0,
        adset_cnt: arr.length,
        active_cnt: activeCnt,
        no_exc_cnt: noExcCnt,
      };
    });

    // Named funnel comparison (Account naming vs True Targeting)
    const namedOrder = ['TOF', 'MOF', 'BOF'];
    const namedStats = namedOrder.map(nl => {
      const arr = adsets.filter(a => a.named_layer === nl);
      const sp = arr.reduce((s, a) => s + (a.spend || 0), 0);
      const val = arr.reduce((s, a) => s + (a.val || 0), 0);
      return { nl, sp, share: (sp / totSpend) * 100, roas: sp > 0 ? val / sp : 0, cnt: arr.length };
    });

    // Dual-account x layer matrix (always show both accounts when ui.acc === 'ALL', or selected account)
    const accKeys = ui.acc === 'ALL'
      ? [{ k: 'meta:1164376341297861', lbl: 'Della 主户 (7861)' }, { k: 'meta:1128730393650152', lbl: '国内二户 (0152)' }]
      : [{ k: ui.acc, lbl: ui.acc.includes('7861') ? 'Della 主户 (7861)' : '国内二户 (0152)' }];

    const crossRows = [];
    for (const acc of accKeys) {
      const aAll = (AP.adset_audit || []).filter(x => x.account_key === acc.k);
      const aTot = aAll.reduce((s, x) => s + (x.spend || 0), 0) || 1;
      for (const m of layerMeta) {
        const sub = aAll.filter(x => x.true_layer === m.key);
        const sp = sub.reduce((s, x) => s + (x.spend || 0), 0);
        const val = sub.reduce((s, x) => s + (x.val || 0), 0);
        const conv = sub.reduce((s, x) => s + (x.conv || 0), 0);
        crossRows.push({
          acc: acc.lbl, layerKey: m.key, layerShort: m.short,
          cnt: sub.length, sp, pct: (sp / aTot) * 100,
          roas: sp > 0 ? val / sp : 0, cpa: conv > 0 ? sp / conv : null,
        });
      }
    }

    // Dynamic diagnosis bullets
    const sReach = layerStats.find(x => x.key === 'TOF_REACH') || {};
    const sPure = layerStats.find(x => x.key === 'TOF_PURE_SALES') || {};
    const sBof = layerStats.find(x => x.key === 'BOF_RTG') || {};
    const mismArr = adsets.filter(a => a.mismatch_reason);
    const mismSp = mismArr.reduce((s, a) => s + a.spend, 0);
    const noExcArr = adsets.filter(a => !a.has_buyer_exc);
    const noExcSp = noExcArr.reduce((s, a) => s + a.spend, 0);
    const cnReachSp = (AP.adset_audit || []).filter(a => a.account_key === 'meta:1128730393650152' && a.true_layer === 'TOF_REACH').reduce((s, a) => s + a.spend, 0);

    // Filtered detail rows (adset or campaign)
    const q = ui.funnelQ.toLowerCase();
    const fAdsets = adsets.filter(a => {
      if (ui.funnelLayer !== 'ALL' && a.true_layer !== ui.funnelLayer) return false;
      if (ui.funnelAlertOnly && !(a.alerts && a.alerts.length)) return false;
      if (q && !(a.name + ' ' + a.campaign_name + ' ' + a.targeting_mode + ' ' + (a.mismatch_reason || '')).toLowerCase().includes(q)) return false;
      return true;
    });
    const fCamps = camps.filter(c => {
      if (ui.funnelLayer !== 'ALL' && c.true_layer !== ui.funnelLayer) return false;
      if (ui.funnelAlertOnly && !(c.no_buyer_exc_cnt > 0 || c.rtg_adv_cnt > 0)) return false;
      if (q && !(c.name + ' ' + c.true_layer_short + ' ' + c.named_layer).toLowerCase().includes(q)) return false;
      return true;
    });

    root.innerHTML = `
      <div class="stack">
        <!-- Account Switcher & Quick Link to Audience Packages -->
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          ${renderAccBar(state)}
          <div style="display:flex;gap:8px;align-items:center">
            <span class="muted" style="font-size:11.5px">${A.esc(F.window_label)}</span>
            <button class="btn btn-sm btn-primary" onclick="DellaApp.nav('meta','m_audience')">进入人群包使用与定向诊断 →</button>
          </div>
        </div>

        <!-- 4 Structural Funnel Layer Cards (Click to filter table) -->
        <div class="grid-4">
          ${layerStats.map(st => {
            const active = ui.funnelLayer === st.key;
            return `<div class="kpi-card" style="cursor:pointer;${active ? 'border-color:var(--brand);box-shadow:0 0 0 2px var(--brand-soft)' : ''}" data-mflayer="${st.key}">
              <div class="kpi-label">
                <span style="font-weight:700;color:var(--ink-1)">${A.esc(st.short)}</span>
                <span class="pill ${layerTone(st.key)}">占 ${st.share_pct.toFixed(1)}%</span>
              </div>
              <div style="height:5px;border-radius:99px;background:var(--bg-subtle);margin:6px 0 8px;overflow:hidden">
                <div style="height:100%;width:${Math.min(100, Math.max(2, st.share_pct))}%;background:${st.color};border-radius:99px"></div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px">
                <div class="kpi-val" style="font-size:21px">${A.fmtUsd(st.spend)}</div>
                <div class="${st.roas >= 10 ? 'pos' : st.roas === 0 ? 'muted' : ''}" style="font-size:14px;font-weight:700">${st.roas > 0 ? 'ROAS ' + A.fmtRoas(st.roas) : '纯引流/曝光'}</div>
              </div>
              <div style="font-size:11px;color:var(--ink-3);margin:4px 0 8px;line-height:1.45">${A.esc(st.desc)}</div>
              <div style="font-size:11px;line-height:1.7;border-top:1px solid var(--border);padding-top:6px">
                <div style="display:flex;justify-content:space-between"><span class="muted">转化 / CPA</span><b>${A.fmtNum(st.conv, 0)} 单 · ${st.cpa != null ? A.fmtUsd(st.cpa) : '—'}</b></div>
                <div style="display:flex;justify-content:space-between"><span class="muted">CPM / CTR</span><b>${A.fmtUsd(st.cpm, 2)} · ${A.fmtPct(st.ctr, 2)}</b></div>
                <div style="display:flex;justify-content:space-between"><span class="muted">组数 / 当前在投</span><b>${st.adset_cnt} 组（启用 ${st.active_cnt}）</b></div>
              </div>
            </div>`;
          }).join('')}
        </div>

        <!-- Funnel Health Diagnosis Callout -->
        <div class="callout warn">
          <strong>Meta 漏斗结构核心诊断：</strong>
          ① <b>顶层蓄水断档风险：</b>纯曝光/引流种草（TOF）仅占 <b>${(sReach.share_pct || 0).toFixed(1)}%</b>（${A.fmtUsd(sReach.spend)}，CPM 仅 ${A.fmtUsd(sReach.cpm, 2)}），且截至 12-30 当前启用数为 <b>${sReach.active_cnt || 0} 组</b>${ui.acc === 'ALL' ? `（国内二户 0152 曝光种草为 <b>${A.fmtUsd(cnReachSp)}</b>）` : ''}，若 1 月不恢复 TOF 种草将导致 BOF 再营销池萎缩。
          ② <b>命名 vs 真实受众错位：</b>有 <b>${mismArr.length} 个受众组（${A.fmtUsd(mismSp)}）</b>命名与实际定向不符——账户命名里 BOF 占 <b>${(namedStats.find(n => n.nl === 'BOF')?.share || 0).toFixed(1)}%</b>，但拆解真实定向后，<b>${(sPure.share_pct || 0).toFixed(1)}%（${A.fmtUsd(sPure.spend)}，ROAS ${A.fmtRoas(sPure.roas)}）</b>其实是排除了全站访客与已购的<b>纯净冷拉新转化</b>，真实定向 RTG 人群包的 BOF 占 <b>${(sBof.share_pct || 0).toFixed(1)}%（ROAS ${A.fmtRoas(sBof.roas)}，CPA ${A.fmtUsd(sBof.cpa)}）</b>。
          ③ <b>排重漏洞：</b>有 <b>${noExcArr.length} 组（${A.fmtUsd(noExcSp)}）</b>未排除已购老客，建议前往「人群包使用」逐一补齐。
        </div>

        <!-- Middle 2-Column: 28-Day Stacked Trend + Account x Layer & Naming vs Reality -->
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">12 月每日 4 层漏斗花费堆叠趋势（精确对账）</h2>
                <div class="panel-sub">监控 TOF 曝光蓄水、纯净冷拉新、泛投混投、真实 RTG 收割的逐日预算配比变化</div>
              </div>
            </div>
            <div class="panel-body"><div id="mFunnelTrendChart" class="chart-box" style="height:290px"></div></div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">双户 × 漏斗结构交叉对比 &amp; 命名口径对照</h2>
                <div class="panel-sub">对比美国主户 (7861) 与国内二户 (0152) 的真实漏斗结构差异</div>
              </div>
            </div>
            <div class="table-wrap">
              <table class="dt compact">
                <thead>
                  <tr><th>广告账户</th><th>真实受众漏斗层</th><th class="num">组数</th><th class="num">12月花费</th><th class="num">占该户</th><th class="num">ROAS</th><th class="num">CPA</th></tr>
                </thead>
                <tbody>
                  ${crossRows.map(r => `<tr>
                    <td><span class="pill pill-neutral" style="font-size:10px">${A.esc(accShort(r.acc))}</span></td>
                    <td><span class="pill ${layerTone(r.layerKey)}" style="font-size:10.5px">${A.esc(r.layerShort)}</span></td>
                    <td class="num">${r.cnt}</td>
                    <td class="num"><strong>${A.fmtUsd(r.sp)}</strong></td>
                    <td class="num">${r.pct.toFixed(1)}%</td>
                    <td class="num ${r.roas >= 12 ? 'pos' : ''}"><strong>${r.roas > 0 ? A.fmtRoas(r.roas) : '—'}</strong></td>
                    <td class="num">${r.cpa != null ? A.fmtUsd(r.cpa) : '—'}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
            <div style="padding:10px 14px;border-top:1px solid var(--border);background:var(--bg-subtle);font-size:11.5px">
              <div style="font-weight:700;margin-bottom:4px">命名/全渠道口径 vs 真实定向对照（为何不能只看系列名判漏斗）：</div>
              <div style="display:flex;gap:14px;flex-wrap:wrap;color:var(--ink-2)">
                ${namedStats.map(n => `<span>命名 <b>${n.nl}</b>：${A.fmtUsd(n.sp)}（${n.share.toFixed(1)}%，${n.cnt} 组）</span>`).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- Bottom Detail Table: Ad Set (79) or Campaign (34) Funnel Breakdown -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">全漏斗明细与定向偏差表（点击受众组行看完整包含/排除人群包）</h2>
              <div class="panel-sub">支持按漏斗层与配置异常一键排查，精准定位「假 BOF / 漏排老客 / RTG 开 Adv+」</div>
            </div>
            <div class="panel-tools">
              <div class="seg-tabs">
                <button class="seg-tab ${ui.funnelGran === 'adset' ? 'active' : ''}" data-mfgran="adset">受众组 Ad Set (${fAdsets.length})</button>
                <button class="seg-tab ${ui.funnelGran === 'campaign' ? 'active' : ''}" data-mfgran="campaign">系列 Campaign (${fCamps.length})</button>
              </div>
              <input id="mfQ" class="input input-xs" style="width:165px" placeholder="搜索系列/受众组..." value="${A.esc(ui.funnelQ)}" />
              <select id="mfLayerSel" class="input input-xs">
                <option value="ALL" ${ui.funnelLayer === 'ALL' ? 'selected' : ''}>全部真实漏斗层</option>
                ${layerMeta.map(m => `<option value="${m.key}" ${ui.funnelLayer === m.key ? 'selected' : ''}>${m.short}</option>`).join('')}
              </select>
              <label style="display:flex;align-items:center;gap:4px;font-size:11.5px;cursor:pointer">
                <input id="mfAlertChk" type="checkbox" ${ui.funnelAlertOnly ? 'checked' : ''} /> 仅看异常组
              </label>
            </div>
          </div>

          <div class="table-wrap">
            ${ui.funnelGran === 'adset' ? `
              <table class="dt compact">
                <thead>
                  <tr>
                    <th>真实漏斗 / 命名</th>
                    <th>受众组 / 所属系列 / 账户</th>
                    <th>定向模式 &amp; 排重</th>
                    <th class="num">12月花费</th>
                    <th class="num">ROAS / CPA</th>
                    <th class="num">CPM / CTR</th>
                    <th>诊断告警</th>
                  </tr>
                </thead>
                <tbody>
                  ${fAdsets.map(a => `<tr class="clickable" data-open-mas="${A.esc(a.id)}">
                    <td style="white-space:nowrap">
                      <span class="pill ${layerTone(a.true_layer)}" style="font-size:10.5px">${A.esc(a.true_layer_short)}</span>
                      <div class="muted" style="font-size:10px;margin-top:2px">命名:${A.esc(a.named_layer)}</div>
                    </td>
                    <td style="max-width:270px;white-space:normal">
                      <div style="font-weight:700;font-size:11.5px;line-height:1.3">${A.esc(a.name)}</div>
                      <div class="muted" style="font-size:10px">${A.esc(accShort(a.account_label))} · ${A.esc(a.campaign_name)}</div>
                    </td>
                    <td style="max-width:190px;white-space:normal">
                      <div style="font-size:11px;font-weight:600">${A.esc(a.targeting_mode)}</div>
                      <div style="font-size:10px;color:${a.has_buyer_exc ? 'var(--pos)' : 'var(--neg)'}">包含 ${a.inc_audiences.length} 包 · 排除 ${a.exc_audiences.length} 包</div>
                    </td>
                    <td class="num"><strong>${A.fmtUsd(a.spend)}</strong><div class="muted" style="font-size:10px">${a.status === 'ACTIVE' ? '在投' : '暂停'} · ${a.active_days}天</div></td>
                    <td class="num"><strong>${A.fmtRoas(a.roas)}</strong><div class="muted" style="font-size:10px">${a.cpa != null ? 'CPA ' + A.fmtUsd(a.cpa) : '0单'}</div></td>
                    <td class="num">${A.fmtUsd(a.cpm, 2)}<div class="muted" style="font-size:10px">CTR ${A.fmtPct(a.ctr, 2)}</div></td>
                    <td style="max-width:210px;white-space:normal">
                      ${a.alerts.length
                        ? a.alerts.map(al => `<span class="pill pill-${al.tone}" style="font-size:9.5px;padding:1px 5px;margin:1px 2px 1px 0">${A.esc(al.label)}</span>`).join('')
                        : '<span class="pill pill-pos" style="font-size:9.5px;padding:1px 5px">配置健康</span>'}
                    </td>
                  </tr>`).join('')}
                </tbody>
              </table>
            ` : `
              <table class="dt compact">
                <thead>
                  <tr>
                    <th>主真实漏斗 / 命名</th>
                    <th>广告系列 / 账户</th>
                    <th>目标 / 状态</th>
                    <th class="num">12月花费</th>
                    <th class="num">ROAS / CPA</th>
                    <th class="num">包含 / 排除包</th>
                    <th>风险统计</th>
                  </tr>
                </thead>
                <tbody>
                  ${fCamps.map(c => `<tr>
                    <td style="white-space:nowrap">
                      <span class="pill ${layerTone(c.true_layer)}" style="font-size:10.5px">${A.esc(c.true_layer_short)}</span>
                      <div class="muted" style="font-size:10px;margin-top:2px">命名:${A.esc(c.named_layer)}${c.is_mixed_layers ? ' · 混合层' : ''}</div>
                    </td>
                    <td style="max-width:280px;white-space:normal">
                      <div style="font-weight:700;font-size:11.5px;line-height:1.3">${A.esc(c.name)}</div>
                      <div class="muted" style="font-size:10px">${A.esc(accShort(c.account_label))} · ${c.adset_cnt} 个受众组</div>
                    </td>
                    <td><span class="pill pill-neutral" style="font-size:10px">${A.esc((c.objective || '').replace('OUTCOME_', ''))}</span> <span class="muted" style="font-size:10px">${A.esc(c.status)}</span></td>
                    <td class="num"><strong>${A.fmtUsd(c.spend)}</strong></td>
                    <td class="num"><strong>${A.fmtRoas(c.roas)}</strong><div class="muted" style="font-size:10px">${c.cpa != null ? 'CPA ' + A.fmtUsd(c.cpa) : '0单'}</div></td>
                    <td class="num mono">${c.inc_pkg_cnt} / ${c.exc_pkg_cnt}</td>
                    <td>
                      ${c.no_buyer_exc_cnt > 0 ? `<span class="pill pill-neg" style="font-size:10px;margin-right:3px">${c.no_buyer_exc_cnt}组漏排已购</span>` : ''}
                      ${c.rtg_adv_cnt > 0 ? `<span class="pill pill-warn" style="font-size:10px">${c.rtg_adv_cnt}组RTG开Adv+</span>` : ''}
                      ${c.no_buyer_exc_cnt === 0 && c.rtg_adv_cnt === 0 ? '<span class="pill pill-pos" style="font-size:10px">排重健康</span>' : ''}
                    </td>
                  </tr>`).join('')}
                </tbody>
              </table>
            `}
          </div>
        </div>
      </div>
    `;

    // Render 28-day stacked funnel trend chart
    const trendData = F.daily_trend?.[ui.acc] || F.daily_trend?.ALL || [];
    DellaCharts.renderMetaFunnelTrend('mFunnelTrendChart', trendData);

    // Events
    root.querySelectorAll('[data-mfacc]').forEach(b => b.addEventListener('click', () => { ui.acc = b.dataset.mfacc; renderFunnel(root, state); }));
    root.querySelectorAll('[data-mflayer]').forEach(el => el.addEventListener('click', () => {
      ui.funnelLayer = ui.funnelLayer === el.dataset.mflayer ? 'ALL' : el.dataset.mflayer;
      renderFunnel(root, state);
    }));
    root.querySelectorAll('[data-mfgran]').forEach(b => b.addEventListener('click', () => { ui.funnelGran = b.dataset.mfgran; renderFunnel(root, state); }));
    root.querySelector('#mfQ')?.addEventListener('input', e => { ui.funnelQ = e.target.value; renderFunnel(root, state); });
    root.querySelector('#mfLayerSel')?.addEventListener('change', e => { ui.funnelLayer = e.target.value; renderFunnel(root, state); });
    root.querySelector('#mfAlertChk')?.addEventListener('change', e => { ui.funnelAlertOnly = e.target.checked; renderFunnel(root, state); });

    const asMap = {};
    for (const a of adsets) asMap[a.id] = a;
    root.querySelectorAll('[data-open-mas]').forEach(tr => tr.addEventListener('click', () => {
      const obj = asMap[tr.dataset.openMas];
      if (obj) openAdsetModal(obj);
    }));
  }

  /* ==========================================================================
     VIEW 2: 08 人群包使用与定向诊断 (Included / Excluded / Ad Set Audit / Interests+Geo)
     ========================================================================== */
  function renderAudiencePackages(root, state) {
    const A = DellaApp;
    const AP = state.data?.meta?.audience_packages;
    const legacyAud = state.data?.meta?.audiences || {};
    if (!AP) {
      root.innerHTML = `<div class="callout warn">当前数据包尚未包含 Meta 人群包使用明细。</div>`;
      return;
    }

    const adsets = filterByAcc(AP.adset_audit || []);
    const incPkgs = filterByAcc(AP.included_packages || []);
    const excPkgs = filterByAcc(AP.excluded_packages || []);
    const interests = AP.interests || [];
    const geoSt = legacyAud.geo_states || [];
    const totSpend = adsets.reduce((s, a) => s + (a.spend || 0), 0) || 1;

    // Audit KPIs
    const noBuyerExc = adsets.filter(a => !a.has_buyer_exc);
    const noBuyerExcSp = noBuyerExc.reduce((s, a) => s + a.spend, 0);
    const rtgAdvOn = adsets.filter(a => a.has_rtg && a.adv_on);
    const rtgAdvOnSp = rtgAdvOn.reduce((s, a) => s + a.spend, 0);
    const mismatch = adsets.filter(a => a.mismatch_reason);
    const mismatchSp = mismatch.reduce((s, a) => s + a.spend, 0);

    // Targeting mode rollup
    const modeMap = {};
    const hygMap = {};
    for (const a of adsets) {
      const m = modeMap[a.targeting_mode] || (modeMap[a.targeting_mode] = { label: a.targeting_mode, spend: 0, val: 0, conv: 0, cnt: 0 });
      m.spend += a.spend; m.val += a.val; m.conv += a.conv; m.cnt += 1;
      const h = hygMap[a.exc_hygiene] || (hygMap[a.exc_hygiene] = { label: a.exc_hygiene, spend: 0, val: 0, conv: 0, cnt: 0 });
      h.spend += a.spend; h.val += a.val; h.conv += a.conv; h.cnt += 1;
    }
    const modeRows = Object.values(modeMap).map(x => ({
      ...x, pct: (x.spend / totSpend) * 100, roas: x.spend > 0 ? x.val / x.spend : 0, cpa: x.conv > 0 ? x.spend / x.conv : null,
    })).sort((a, b) => b.spend - a.spend);
    const hygRows = Object.values(hygMap).map(x => ({
      ...x, pct: (x.spend / totSpend) * 100, roas: x.spend > 0 ? x.val / x.spend : 0,
    })).sort((a, b) => b.spend - a.spend);

    // Filter tables
    const q = ui.audQ.toLowerCase();
    const fInc = incPkgs.filter(p => !q || (p.name + ' ' + p.type + ' ' + p.account_label + ' ' + p.id).toLowerCase().includes(q));
    const fExc = excPkgs.filter(p => !q || (p.name + ' ' + p.type + ' ' + p.account_label + ' ' + p.id).toLowerCase().includes(q));
    const fAdsets = adsets.filter(a => {
      if (ui.audLayer !== 'ALL' && a.true_layer !== ui.audLayer) return false;
      if (ui.audFilter === 'no_buyer_exc' && a.has_buyer_exc) return false;
      if (ui.audFilter === 'rtg_adv_on' && !(a.has_rtg && a.adv_on)) return false;
      if (ui.audFilter === 'naming_mismatch' && !a.mismatch_reason) return false;
      if (ui.audFilter === 'has_rtg' && !a.has_rtg) return false;
      if (ui.audFilter === 'has_lal' && !a.has_lal) return false;
      if (ui.audFilter === 'has_int' && !(a.interests && a.interests.length)) return false;
      if (q) {
        const hay = `${a.name} ${a.campaign_name} ${a.targeting_mode} ${a.inc_audiences.map(x => x.name).join(' ')} ${a.exc_audiences.map(x => x.name).join(' ')} ${a.interests.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (ui.audSort === 'roas') return (b.roas || 0) - (a.roas || 0);
      if (ui.audSort === 'alerts') return (b.alerts.length - a.alerts.length) || (b.spend - a.spend);
      return b.spend - a.spend;
    });

    root.innerHTML = `
      <div class="stack">
        <!-- Top Account Toolbar + Funnel Shortcut -->
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          ${renderAccBar(state)}
          <div style="display:flex;gap:8px;align-items:center">
            <span class="muted" style="font-size:11.5px">快照 ${A.esc(AP.snapshot_date)} · ${adsets.length} 个受众组</span>
            <button class="btn btn-sm" onclick="DellaApp.nav('meta','m_funnel')">返回全漏斗结构 →</button>
          </div>
        </div>

        <!-- 4 Clickable Audience Audit KPI Cards -->
        <div class="grid-4">
          <div class="kpi-card" style="cursor:pointer" data-audquick="included">
            <div class="kpi-label"><span>在用自定义人群包</span><span class="pill pill-info">${excPkgs.length} 个排除包</span></div>
            <div class="kpi-val">${incPkgs.length} <span class="muted" style="font-size:13px;font-weight:500">个定向包含包</span></div>
            <div class="kpi-sub">覆盖加购/结账 RTG · 访客互动 · 1% LAL</div>
          </div>
          <div class="kpi-card" style="cursor:pointer;${noBuyerExc.length ? 'border-color:var(--neg-border)' : ''}" data-audquick="no_buyer_exc">
            <div class="kpi-label"><span>未排除已购老客</span><span class="pill ${noBuyerExc.length ? 'pill-neg' : 'pill-pos'}">${noBuyerExc.length} 组高风险</span></div>
            <div class="kpi-val ${noBuyerExc.length ? 'neg' : 'pos'}">${A.fmtUsd(noBuyerExcSp)}</div>
            <div class="kpi-sub">占所选花费 <b>${((noBuyerExcSp / totSpend) * 100).toFixed(1)}%</b> · 点击筛选排雷</div>
          </div>
          <div class="kpi-card" style="cursor:pointer" data-audquick="rtg_adv_on">
            <div class="kpi-label"><span>RTG 开 Adv+ 拓量</span><span class="pill pill-warn">${rtgAdvOn.length} 组降级信号</span></div>
            <div class="kpi-val warn">${A.fmtUsd(rtgAdvOnSp)}</div>
            <div class="kpi-sub">再营销包非硬锁定，算法可外溢至泛受众</div>
          </div>
          <div class="kpi-card" style="cursor:pointer" data-audquick="naming_mismatch">
            <div class="kpi-label"><span>命名与定向错位</span><span class="pill pill-info">${mismatch.length} 组待规范</span></div>
            <div class="kpi-val">${A.fmtUsd(mismatchSp)}</div>
            <div class="kpi-sub">如 Retargeting 组 0 包 / 假 BOF 实为拉新</div>
          </div>
        </div>

        <div class="callout">
          <strong>口径说明：</strong>${A.esc(AP.api_note)}
        </div>

        <!-- 2-Column Mode Spend Chart + Mode & Exclusion Hygiene Matrix -->
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">7 种受众定向模式花费分布（100% 覆盖）</h2>
                <div class="panel-sub">拆解 Broad 泛投、手动严格 RTG、RTG+Adv+ 信号、兴趣定向与 LAL 预算配比</div>
              </div>
            </div>
            <div class="panel-body">
              <div id="mAudModeChart" class="chart-box" style="height:275px"></div>
              <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border)">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:11.5px">
                  <strong>排除人群包卫生度结构（占花费 100%）</strong>
                  <span class="muted">绿色越长代表冷热隔离越干净</span>
                </div>
                <div style="display:flex;height:10px;border-radius:99px;overflow:hidden;background:var(--bg-subtle);gap:2px">
                  ${hygRows.map(h => {
                    const bg = h.label.includes('高风险') ? '#dc2626' : h.label.includes('完整') ? '#059669' : '#2563eb';
                    return `<div style="width:${h.pct.toFixed(1)}%;background:${bg}" title="${A.esc(h.label)}: ${h.pct.toFixed(1)}%"></div>`;
                  }).join('')}
                </div>
                <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:6px;font-size:11px;color:var(--ink-2)">
                  ${hygRows.map(h => {
                    const c = h.label.includes('高风险') ? '#dc2626' : h.label.includes('完整') ? '#059669' : '#2563eb';
                    return `<span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${c};margin-right:4px"></span>${A.esc(h.label)} <b>${h.pct.toFixed(1)}%</b></span>`;
                  }).join('')}
                </div>
              </div>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">定向模式效率 &amp; 排除卫生度对账</h2>
                <div class="panel-sub">一眼对比各定向策略的平台 ROAS、CPA 与老客排重完整度</div>
              </div>
            </div>
            <div class="table-wrap">
              <table class="dt compact">
                <thead><tr><th>定向模式 / 排重层级</th><th class="num">组数</th><th class="num">12月花费</th><th class="num">占比</th><th class="num">ROAS</th><th class="num">CPA</th></tr></thead>
                <tbody>
                  ${modeRows.map(m => `<tr>
                    <td><strong>${A.esc(m.label)}</strong></td>
                    <td class="num">${m.cnt}</td>
                    <td class="num"><strong>${A.fmtUsd(m.spend)}</strong></td>
                    <td class="num">${m.pct.toFixed(1)}%</td>
                    <td class="num ${m.roas >= 15 ? 'pos' : m.roas < 7 ? 'neg' : ''}"><strong>${A.fmtRoas(m.roas)}</strong></td>
                    <td class="num">${m.cpa != null ? A.fmtUsd(m.cpa) : '—'}</td>
                  </tr>`).join('')}
                  <tr style="background:var(--bg-subtle)"><td colspan="6" style="font-size:11px;font-weight:700;color:var(--ink-2)">排除人群包卫生度汇总（按受众组互斥汇总 = 100%）</td></tr>
                  ${hygRows.map(h => `<tr>
                    <td><span class="pill ${h.label.includes('高风险') ? 'pill-neg' : h.label.includes('完整') ? 'pill-pos' : 'pill-info'}" style="font-size:10.5px">${A.esc(h.label)}</span></td>
                    <td class="num">${h.cnt}</td>
                    <td class="num"><strong>${A.fmtUsd(h.spend)}</strong></td>
                    <td class="num">${h.pct.toFixed(1)}%</td>
                    <td class="num"><strong>${A.fmtRoas(h.roas)}</strong></td>
                    <td class="num muted">—</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Main Segmented Audit Panel -->
        <div class="panel">
          <div class="panel-head">
            <div class="seg-tabs">
              <button class="seg-tab ${ui.audTab === 'included' ? 'active' : ''}" data-audtab="included">包含人群包台账 (${incPkgs.length})</button>
              <button class="seg-tab ${ui.audTab === 'excluded' ? 'active' : ''}" data-audtab="excluded">排除人群包台账 (${excPkgs.length})</button>
              <button class="seg-tab ${ui.audTab === 'adsets' ? 'active' : ''}" data-audtab="adsets">Ad Set 逐组审计 (${adsets.length})</button>
              <button class="seg-tab ${ui.audTab === 'interests_geo' ? 'active' : ''}" data-audtab="interests_geo">兴趣标签 &amp; 分州触达</button>
            </div>
            <div class="panel-tools">
              ${ui.audTab !== 'interests_geo' ? `<input id="mAudQ" class="input input-xs" style="width:170px" placeholder="搜索人群包/受众组..." value="${A.esc(ui.audQ)}" />` : ''}
              ${ui.audTab === 'adsets' ? `
                <select id="mAudFilter" class="input input-xs">
                  <option value="ALL" ${ui.audFilter === 'ALL' ? 'selected' : ''}>全部受众组</option>
                  <option value="no_buyer_exc" ${ui.audFilter === 'no_buyer_exc' ? 'selected' : ''}>无排除已购老客 (高风险)</option>
                  <option value="rtg_adv_on" ${ui.audFilter === 'rtg_adv_on' ? 'selected' : ''}>RTG 开 Adv+ 信号外溢</option>
                  <option value="naming_mismatch" ${ui.audFilter === 'naming_mismatch' ? 'selected' : ''}>命名与定向错位</option>
                  <option value="has_rtg" ${ui.audFilter === 'has_rtg' ? 'selected' : ''}>含 RTG 再营销人群包</option>
                  <option value="has_lal" ${ui.audFilter === 'has_lal' ? 'selected' : ''}>含 LAL 类似受众包</option>
                  <option value="has_int" ${ui.audFilter === 'has_int' ? 'selected' : ''}>含兴趣/职业定向</option>
                </select>
                <select id="mAudSort" class="input input-xs">
                  <option value="spend" ${ui.audSort === 'spend' ? 'selected' : ''}>按花费降序</option>
                  <option value="alerts" ${ui.audSort === 'alerts' ? 'selected' : ''}>按告警数降序(排雷)</option>
                  <option value="roas" ${ui.audSort === 'roas' ? 'selected' : ''}>按 ROAS 降序</option>
                </select>
              ` : ''}
            </div>
          </div>

          ${ui.audTab === 'included' ? `
            <div class="table-wrap">
              <table class="dt compact">
                <thead>
                  <tr>
                    <th>自定义 / LAL 人群包名称</th>
                    <th>账户 / 分类</th>
                    <th class="num">调用组数 (重叠)</th>
                    <th class="num">关联组花费</th>
                    <th class="num">ROAS / CPA</th>
                    <th class="num">开Adv+ / 漏排老客</th>
                    <th>使用诊断（点击看调用明细）</th>
                  </tr>
                </thead>
                <tbody>
                  ${fInc.map(p => `<tr class="clickable" data-open-inc="${A.esc(p.id)}">
                    <td style="max-width:290px;white-space:normal">
                      <div style="font-weight:700;font-size:12px;line-height:1.3">${A.esc(p.name)}</div>
                      <div class="muted mono" style="font-size:10px">ID: ${A.esc(p.id)}</div>
                    </td>
                    <td style="white-space:nowrap">
                      <span class="pill ${pkgTypeTone(p.type)}" style="font-size:10px">${A.esc(p.type)}</span>
                      <div class="muted" style="font-size:10px;margin-top:2px">${A.esc(accShort(p.account_label))}</div>
                    </td>
                    <td class="num">
                      <strong>${p.adset_cnt} 组</strong>
                      ${p.adset_cnt >= 6 ? '<div><span class="pill pill-neg" style="font-size:9.5px;padding:0 5px">高重叠</span></div>' : p.adset_cnt >= 3 ? '<div><span class="pill pill-warn" style="font-size:9.5px;padding:0 5px">中重叠</span></div>' : `<div class="muted" style="font-size:10px">在投 ${p.active_cnt}</div>`}
                    </td>
                    <td class="num"><strong>${A.fmtUsd(p.spend)}</strong><div class="muted" style="font-size:10px">CTR ${A.fmtPct(p.ctr, 2)}</div></td>
                    <td class="num ${p.roas >= 15 ? 'pos' : p.roas < 5 ? 'neg' : ''}"><strong>${A.fmtRoas(p.roas)}</strong><div class="muted" style="font-size:10px">${p.cpa != null ? 'CPA ' + A.fmtUsd(p.cpa) : '—'}</div></td>
                    <td class="num mono">
                      <span class="${p.adv_on_cnt > 0 ? 'warn' : 'muted'}">Adv+ ${p.adv_on_cnt}</span> / <span class="${p.no_buyer_exc_cnt > 0 ? 'neg' : 'pos'}"><b>漏排 ${p.no_buyer_exc_cnt}</b></span>
                    </td>
                    <td style="max-width:210px;white-space:normal">
                      ${p.is_stale ? '<span class="pill pill-neg" style="font-size:10px;margin:1px 2px">2024老旧种子</span>' : ''}
                      ${p.no_buyer_exc_cnt > 0 ? `<span class="pill pill-neg" style="font-size:10px;margin:1px 2px">${p.no_buyer_exc_cnt}组漏排已购</span>` : ''}
                      ${p.adv_on_cnt > 0 ? `<span class="pill pill-warn" style="font-size:10px;margin:1px 2px">${p.adv_on_cnt}组开Adv+外溢</span>` : ''}
                      ${!p.is_stale && p.no_buyer_exc_cnt === 0 && p.adv_on_cnt === 0 ? '<span class="pill pill-pos" style="font-size:10px">严格排重标杆</span>' : ''}
                    </td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          ` : ui.audTab === 'excluded' ? `
            <div class="table-wrap">
              <table class="dt compact">
                <thead>
                  <tr>
                    <th>排除人群包名称 (Excluded Custom Audience)</th>
                    <th>账户 / 分类</th>
                    <th class="num">防护受众组数</th>
                    <th class="num">当前在投防护</th>
                    <th class="num">防护花费覆盖</th>
                    <th>防护角色（点击看受保护受众组）</th>
                  </tr>
                </thead>
                <tbody>
                  ${fExc.map(p => `<tr class="clickable" data-open-exc="${A.esc(p.id)}">
                    <td style="max-width:310px;white-space:normal">
                      <div style="font-weight:700;font-size:12px;line-height:1.3">${A.esc(p.name)}</div>
                      <div class="muted mono" style="font-size:10px">ID: ${A.esc(p.id)}</div>
                    </td>
                    <td style="white-space:nowrap">
                      <span class="pill ${pkgTypeTone(p.type)}" style="font-size:10px">${A.esc(p.type)}</span>
                      <div class="muted" style="font-size:10px;margin-top:2px">${A.esc(accShort(p.account_label))}</div>
                    </td>
                    <td class="num"><strong>${p.adset_cnt} 组</strong></td>
                    <td class="num">${p.active_cnt} 组</td>
                    <td class="num"><strong>${A.fmtUsd(p.protected_spend)}</strong></td>
                    <td><span class="muted" style="font-size:11.5px">${p.type === '已购老客包' ? '防止向近180天已购空调买家重复打广告' : '隔离暖访客/加购池，确保拉新组纯净获客'} →</span></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          ` : ui.audTab === 'adsets' ? `
            <div class="table-wrap">
              <table class="dt compact">
                <thead>
                  <tr>
                    <th>受众组 / 所属系列</th>
                    <th>漏斗 / Adv+</th>
                    <th>包含人群包 (Included)</th>
                    <th>排除人群包 (Excluded)</th>
                    <th class="num">12月花费 / ROAS</th>
                    <th>配置审计告警</th>
                  </tr>
                </thead>
                <tbody>
                  ${fAdsets.map(a => `<tr class="clickable" data-open-mas="${A.esc(a.id)}">
                    <td style="max-width:230px;white-space:normal">
                      <div style="font-weight:700;font-size:11.5px;line-height:1.3">${A.esc(a.name)}</div>
                      <div class="muted" style="font-size:10px">${A.esc(accShort(a.account_label))} · ${A.esc(a.campaign_name)}</div>
                    </td>
                    <td style="white-space:nowrap">
                      <span class="pill ${layerTone(a.true_layer)}" style="font-size:10px">${A.esc(a.true_layer_short)}</span>
                      <div style="margin-top:3px"><span class="pill ${a.adv_on ? 'pill-warn' : 'pill-neutral'}" style="font-size:9.5px;padding:0 5px">${a.adv_on ? 'Adv+开' : '手动锁'}</span></div>
                    </td>
                    <td style="max-width:210px;white-space:normal">
                      ${a.inc_audiences.length
                        ? a.inc_audiences.slice(0, 3).map(x => `<span class="tag-chip accent" style="font-size:10px">${A.esc(x.name.slice(0, 26))}</span>`).join(' ') + (a.inc_audiences.length > 3 ? ` <span class="muted" style="font-size:10px">+${a.inc_audiences.length - 3}</span>` : '')
                        : (a.interests.length ? `<span class="tag-chip" style="font-size:10px">兴趣:${A.esc(a.interests.slice(0, 2).join('/'))}</span>` : '<span class="muted" style="font-size:10.5px">Broad 泛投</span>')}
                    </td>
                    <td style="max-width:210px;white-space:normal">
                      ${a.exc_audiences.length
                        ? a.exc_audiences.slice(0, 2).map(x => `<span class="tag-chip" style="font-size:10px">${A.esc(x.name.slice(0, 26))}</span>`).join(' ') + (a.exc_audiences.length > 2 ? ` <span class="muted" style="font-size:10px">+${a.exc_audiences.length - 2}包</span>` : '')
                        : '<span class="neg" style="font-size:11px;font-weight:700">无任何排除</span>'}
                    </td>
                    <td class="num"><strong>${A.fmtUsd(a.spend)}</strong><div class="muted" style="font-size:10px">ROAS ${A.fmtRoas(a.roas)}</div></td>
                    <td style="max-width:170px;white-space:normal">
                      ${a.alerts.length
                        ? a.alerts.map(al => `<span class="pill pill-${al.tone}" style="font-size:9.5px;padding:1px 5px;margin:1px 2px 1px 0">${A.esc(al.label)}</span>`).join('')
                        : '<span class="pill pill-pos" style="font-size:9.5px;padding:1px 5px">健康</span>'}
                    </td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          ` : `
            <div class="panel-body">
              <div class="grid-2">
                <div>
                  <h3 style="font-size:13px;font-weight:700;margin:0 0 8px">兴趣 / 职业定向标签表现 Top 25（57 个标签）</h3>
                  <div class="table-wrap" style="max-height:460px;overflow:auto;border:1px solid var(--border);border-radius:8px">
                    <table class="dt compact">
                      <thead><tr><th>兴趣 / 职业标签</th><th class="num">组数</th><th class="num">关联花费</th><th class="num">ROAS</th><th class="num">CPA</th></tr></thead>
                      <tbody>
                        ${interests.slice(0, 25).map(it => `<tr>
                          <td><strong>${A.esc(it.name)}</strong> <span class="muted" style="font-size:10px">${A.esc(it.group === 'work_employers' ? '职业' : '兴趣')}</span></td>
                          <td class="num">${it.adset_cnt}</td>
                          <td class="num"><strong>${A.fmtUsd(it.spend)}</strong></td>
                          <td class="num ${it.roas >= 10 ? 'pos' : it.roas < 4 ? 'neg' : ''}"><strong>${A.fmtRoas(it.roas)}</strong></td>
                          <td class="num">${it.cpa != null ? A.fmtUsd(it.cpa) : '—'}</td>
                        </tr>`).join('')}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div>
                  <h3 style="font-size:13px;font-weight:700;margin:0 0 8px">Meta 分州去重触达、频次与 CPM Top 20</h3>
                  <div class="table-wrap" style="max-height:460px;overflow:auto;border:1px solid var(--border);border-radius:8px">
                    <table class="dt compact">
                      <thead><tr><th>美国州</th><th class="num">花费</th><th class="num">触达人数</th><th class="num">频次</th><th class="num">CPM</th><th class="num">CTR</th></tr></thead>
                      <tbody>
                        ${geoSt.slice(0, 20).map(s => `<tr>
                          <td><strong>${A.esc(s.state)}</strong> <span class="muted">${A.esc(s.name)}</span></td>
                          <td class="num"><strong>${A.fmtUsd(s.spend)}</strong></td>
                          <td class="num">${A.fmtNum(s.reach)}</td>
                          <td class="num ${(s.freq || 0) >= 3.0 ? 'warn' : ''}">${s.freq != null ? s.freq.toFixed(2) : '—'}</td>
                          <td class="num">${A.fmtUsd(s.cpm, 2)}</td>
                          <td class="num">${A.fmtPct(s.ctr, 2)}</td>
                        </tr>`).join('')}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          `}
        </div>
      </div>
    `;

    // Render Mode horizontal bar chart
    DellaCharts.renderHBar('mAudModeChart', {
      labels: modeRows.map(m => m.label),
      values: modeRows.map(m => Number(m.spend.toFixed(0))),
      color: '#0866ff',
      unit: '$',
    });

    // Events
    root.querySelectorAll('[data-mfacc]').forEach(b => b.addEventListener('click', () => { ui.acc = b.dataset.mfacc; renderAudiencePackages(root, state); }));
    root.querySelectorAll('[data-audtab]').forEach(b => b.addEventListener('click', () => { ui.audTab = b.dataset.audtab; renderAudiencePackages(root, state); }));
    root.querySelectorAll('[data-audquick]').forEach(el => el.addEventListener('click', () => {
      const k = el.dataset.audquick;
      if (k === 'included') {
        ui.audTab = 'included';
      } else {
        ui.audTab = 'adsets';
        ui.audFilter = k;
      }
      renderAudiencePackages(root, state);
    }));
    root.querySelector('#mAudQ')?.addEventListener('input', e => { ui.audQ = e.target.value; renderAudiencePackages(root, state); });
    root.querySelector('#mAudFilter')?.addEventListener('change', e => { ui.audFilter = e.target.value; renderAudiencePackages(root, state); });
    root.querySelector('#mAudSort')?.addEventListener('change', e => { ui.audSort = e.target.value; renderAudiencePackages(root, state); });

    const incMap = {};
    for (const p of incPkgs) incMap[p.id] = p;
    const excMap = {};
    for (const p of excPkgs) excMap[p.id] = p;
    const asMap = {};
    for (const a of adsets) asMap[a.id] = a;

    root.querySelectorAll('[data-open-inc]').forEach(tr => tr.addEventListener('click', () => {
      const p = incMap[tr.dataset.openInc];
      if (p) openPackageModal(p, false);
    }));
    root.querySelectorAll('[data-open-exc]').forEach(tr => tr.addEventListener('click', () => {
      const p = excMap[tr.dataset.openExc];
      if (p) openPackageModal(p, true);
    }));
    root.querySelectorAll('[data-open-mas]').forEach(tr => tr.addEventListener('click', () => {
      const a = asMap[tr.dataset.openMas];
      if (a) openAdsetModal(a);
    }));
  }

  /* ==========================================================================
     VIEW 3: 11 Meta 投放变更记录（双户预算调整前后效果 / 定向人群包修改 / 拒登告警）
     ========================================================================== */
  function renderChanges(root, state) {
    const A = DellaApp;
    const C = state.data?.meta?.changes;
    if (!C) {
      root.innerHTML = `<div class="callout warn">当前数据包尚未包含 Meta 投放变更记录。</div>`;
      return;
    }

    const bdiffs = filterByAcc(C.budget_diffs || []);
    const events = filterByAcc(C.events || []);
    const daily = C.daily_series?.[ui.acc] || C.daily_series?.ALL || [];
    const impField = ui.chgWin === '7d' ? 'impact_7d' : 'impact';
    const winLabel = ui.chgWin === '7d' ? '7日' : '3日';

    const isRealDrop = im => im && (im.roas_delta || 0) <= -2.0 && (im.after_roas || 0) < 10 && (im.after_roas || 0) < (im.before_roas || 0) * 0.78;
    const isRealUp = im => im && (im.roas_delta || 0) >= 1.0;

    const withImp = bdiffs.filter(b => b[impField]);
    const roasUpCnt = withImp.filter(b => isRealUp(b[impField])).length;
    const roasDropCnt = withImp.filter(b => isRealDrop(b[impField])).length;
    const budUpCnt = bdiffs.filter(b => b.direction === '加预算').length;
    const budDnCnt = bdiffs.filter(b => b.direction === '降预算').length;
    const disappCnt = events.filter(e => e.category === '广告拒登').length;
    const tgtEvents = events.filter(e => e.category === '定向与人群包' || e.category === '出价与目标');
    const alertEvents = events.filter(e => e.category === '广告拒登' || e.category === '命名规范化');

    const q = ui.chgQ.toLowerCase();
    const fBud = bdiffs.filter(b => {
      if (ui.chgDir === 'up' && b.direction !== '加预算') return false;
      if (ui.chgDir === 'down' && b.direction !== '降预算') return false;
      if (ui.chgDir === 'drop' && !isRealDrop(b[impField])) return false;
      if (q && !(b.campaign + ' ' + b.object_name + ' ' + b.level + ' ' + b.date).toLowerCase().includes(q)) return false;
      return true;
    });

    const fLog = events.filter(e => {
      if (ui.chgCat !== 'ALL' && e.category !== ui.chgCat) return false;
      if (q && !(e.campaign + ' ' + e.object_name + ' ' + e.summary + ' ' + e.op + ' ' + e.date).toLowerCase().includes(q)) return false;
      return true;
    });

    const fTgt = tgtEvents.filter(e => !q || (e.campaign + ' ' + e.object_name + ' ' + e.summary + ' ' + e.date).toLowerCase().includes(q));
    const fAlerts = alertEvents.filter(e => !q || (e.campaign + ' ' + e.object_name + ' ' + e.summary + ' ' + e.date).toLowerCase().includes(q));

    const cats = ['预算调整', '定向与人群包', '状态启停', '出价与目标', '命名规范化', '新建与重构', '广告拒登'];

    root.innerHTML = `
      <div class="stack">
        <!-- Top Account Toolbar -->
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          ${renderAccBar(state)}
          <div style="display:flex;gap:8px;align-items:center">
            <span class="muted" style="font-size:11.5px">${A.esc(C.window_label)}</span>
          </div>
        </div>

        <!-- 4 Clickable Change Audit KPI Cards -->
        <div class="grid-4">
          <div class="kpi-card" style="cursor:pointer" data-chgquick="log">
            <div class="kpi-label"><span>有效人为变更</span><span class="pill pill-info">12月双户</span></div>
            <div class="kpi-val">${events.length} <span class="muted" style="font-size:13px;font-weight:500">次操作</span></div>
            <div class="kpi-sub">定向/人群包 ${tgtEvents.length} · 启停 ${events.filter(e => e.category === '状态启停').length} · 预算 ${bdiffs.length}</div>
          </div>
          <div class="kpi-card" style="cursor:pointer" data-chgquick="budget">
            <div class="kpi-label"><span>预算调整复盘</span><span class="pill pill-pos">+${budUpCnt} / -${budDnCnt}</span></div>
            <div class="kpi-val">${bdiffs.length} <span class="muted" style="font-size:13px;font-weight:500">次调预算</span></div>
            <div class="kpi-sub">其中 <b>${withImp.length}</b> 次已具前后 ${winLabel} ROAS 对比</div>
          </div>
          <div class="kpi-card" style="cursor:pointer" data-chgquick="drop">
            <div class="kpi-label"><span>调预算后效率</span><span class="pill pill-pos">${roasUpCnt} 提升</span></div>
            <div class="kpi-val ${roasDropCnt > roasUpCnt ? 'warn' : 'pos'}">${roasDropCnt} <span class="muted" style="font-size:13px;font-weight:500">次明显下滑</span></div>
            <div class="kpi-sub">前 ${winLabel} vs 后 ${winLabel} 跌破 10x 且降幅 &gt;22%</div>
          </div>
          <div class="kpi-card" style="cursor:pointer;${disappCnt ? 'border-color:var(--neg-border)' : ''}" data-chgquick="disapp">
            <div class="kpi-label"><span>广告拒登告警</span><span class="pill ${disappCnt ? 'pill-neg' : 'pill-pos'}">${disappCnt ? '待排查' : '清零'}</span></div>
            <div class="kpi-val ${disappCnt ? 'neg' : 'pos'}">${disappCnt} <span class="muted" style="font-size:13px;font-weight:500">次未获批</span></div>
            <div class="kpi-sub">点击快速定位被 Meta 拒审广告及系列</div>
          </div>
        </div>

        <!-- Daily Change Rhythm x Meta Platform ROAS Correlation Chart -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">12 月每日操作变更节奏 × Meta 平台 ROAS 联动趋势</h2>
              <div class="panel-sub">柱状为每日有效变更次数（加预算 / 降预算 / 定向与启停），折线为当日 Meta 平台 ROAS，快速定位大改日对投放效率的影响</div>
            </div>
          </div>
          <div class="panel-body"><div id="mChgTrendChart" class="chart-box" style="height:255px"></div></div>
        </div>

        <!-- Main Tabbed Change Audit Panel -->
        <div class="panel">
          <div class="panel-head">
            <div class="seg-tabs">
              <button class="seg-tab ${ui.chgTab === 'budget' ? 'active' : ''}" data-mchgtab="budget">预算调整效果复盘 (${bdiffs.length})</button>
              <button class="seg-tab ${ui.chgTab === 'log' ? 'active' : ''}" data-mchgtab="log">全量有效操作日志 (${events.length})</button>
              <button class="seg-tab ${ui.chgTab === 'targeting' ? 'active' : ''}" data-mchgtab="targeting">定向与人群包变更 (${tgtEvents.length})</button>
              <button class="seg-tab ${ui.chgTab === 'alerts' ? 'active' : ''}" data-mchgtab="alerts">拒登告警 &amp; 命名重构 (${alertEvents.length})</button>
            </div>
            <div class="panel-tools">
              <input id="mChgQ" class="input input-xs" style="width:165px" placeholder="搜索系列/受众组/日期..." value="${A.esc(ui.chgQ)}" />
              ${ui.chgTab === 'budget' ? `
                <select id="mChgWin" class="input input-xs">
                  <option value="3d" ${ui.chgWin === '3d' ? 'selected' : ''}>对比窗口：前后 3 日</option>
                  <option value="7d" ${ui.chgWin === '7d' ? 'selected' : ''}>对比窗口：前后 7 日</option>
                </select>
                <select id="mChgDir" class="input input-xs">
                  <option value="ALL" ${ui.chgDir === 'ALL' ? 'selected' : ''}>全部预算调整</option>
                  <option value="up" ${ui.chgDir === 'up' ? 'selected' : ''}>仅加预算 (+)</option>
                  <option value="down" ${ui.chgDir === 'down' ? 'selected' : ''}>仅降预算 (-)</option>
                  <option value="drop" ${ui.chgDir === 'drop' ? 'selected' : ''}>仅调后明显下滑</option>
                </select>
              ` : ui.chgTab === 'log' ? `
                <select id="mChgCat" class="input input-xs">
                  <option value="ALL" ${ui.chgCat === 'ALL' ? 'selected' : ''}>全部变更分类</option>
                  ${cats.map(c => `<option value="${c}" ${ui.chgCat === c ? 'selected' : ''}>${c}</option>`).join('')}
                </select>
              ` : ''}
            </div>
          </div>

          <div class="table-wrap">
            ${ui.chgTab === 'budget' ? `
              <table class="dt compact">
                <thead>
                  <tr>
                    <th>变更时间 (PT)</th>
                    <th>账户 / 层级</th>
                    <th>调整对象 / 所属系列</th>
                    <th class="num">调整前 → 调整后日预算</th>
                    <th class="num">幅度</th>
                    <th class="num">前${winLabel}均花 → 后${winLabel}均花</th>
                    <th class="num">前${winLabel} ROAS → 后${winLabel} ROAS</th>
                    <th>效果判定</th>
                  </tr>
                </thead>
                <tbody>
                  ${fBud.map(b => {
                    const im = b[impField];
                    const verdict = !im
                      ? '<span class="pill pill-neutral">观察期不足</span>'
                      : isRealUp(im)
                        ? '<span class="pill pill-pos">ROAS 提升</span>'
                        : isRealDrop(im)
                          ? '<span class="pill pill-neg">效率下滑</span>'
                          : (im.after_roas || 0) >= 12
                            ? '<span class="pill pill-pos">高回报稳健</span>'
                            : '<span class="pill pill-info">基本持平</span>';
                    return `<tr>
                      <td class="mono" style="white-space:nowrap">${A.esc(b.time)}</td>
                      <td style="white-space:nowrap">
                        <span class="pill pill-neutral" style="font-size:10px">${A.esc(accShort(b.account_label))}</span>
                        <div class="muted" style="font-size:10px;margin-top:2px">${A.esc(b.level)}</div>
                      </td>
                      <td style="max-width:255px;white-space:normal">
                        <div style="font-weight:700;font-size:11.5px;line-height:1.3">${A.esc(b.object_name)}</div>
                        ${b.campaign && b.campaign !== b.object_name ? `<div class="muted" style="font-size:10px">${A.esc(b.campaign)}</div>` : ''}
                      </td>
                      <td class="num mono">${A.fmtUsd(b.before_usd)} → <strong>${A.fmtUsd(b.after_usd)}</strong></td>
                      <td class="num">${b.delta_pct != null ? `<span class="delta ${b.delta_pct >= 0 ? 'up' : 'down'}">${b.delta_pct > 0 ? '+' : ''}${b.delta_pct.toFixed(0)}%</span>` : '—'}</td>
                      <td class="num mono">${im ? `${A.fmtUsd(im.before_daily_spend)} → <b>${A.fmtUsd(im.after_daily_spend)}</b>` : '<span class="muted">—</span>'}</td>
                      <td class="num mono">${im ? `${A.fmtRoas(im.before_roas)} → <b class="${isRealUp(im) || (im.after_roas || 0) >= 12 ? 'pos' : isRealDrop(im) ? 'neg' : ''}">${A.fmtRoas(im.after_roas)}</b>` : '<span class="muted">—</span>'}</td>
                      <td>${verdict}</td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            ` : `
              <table class="dt compact">
                <thead>
                  <tr>
                    <th>操作时间 (PT)</th>
                    <th>账户</th>
                    <th>变更分类</th>
                    <th>层级 / 动作</th>
                    <th>变更对象 / 所属系列</th>
                    <th>变更前后详情</th>
                  </tr>
                </thead>
                <tbody>
                  ${(ui.chgTab === 'log' ? fLog : ui.chgTab === 'targeting' ? fTgt : fAlerts).slice(0, 200).map(e => `<tr>
                    <td class="mono" style="white-space:nowrap">${A.esc(e.time)}</td>
                    <td style="white-space:nowrap"><span class="pill pill-neutral" style="font-size:10px">${A.esc(accShort(e.account_label))}</span></td>
                    <td style="white-space:nowrap"><span class="pill pill-${A.esc(e.cat_tone || 'neutral')}" style="font-size:10px">${A.esc(e.category)}</span></td>
                    <td style="white-space:nowrap"><strong>${A.esc(e.op)}</strong><div class="muted" style="font-size:10px">${A.esc(e.level)}</div></td>
                    <td style="max-width:255px;white-space:normal">
                      <div style="font-weight:600;font-size:11.5px;line-height:1.3">${A.esc(e.object_name)}</div>
                      ${e.campaign && e.campaign !== e.object_name ? `<div class="muted" style="font-size:10px">${A.esc(e.campaign)}</div>` : ''}
                    </td>
                    <td style="max-width:270px;white-space:normal;font-size:11.5px;color:var(--ink-2)">${A.esc(e.summary)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            `}
          </div>
        </div>
      </div>
    `;

    // Render daily change ops x platform ROAS chart
    DellaCharts.renderTrend('mChgTrendChart', {
      dates: daily.map(r => r.d),
      bars: [
        { name: '加预算次数', stack: 'ops', data: daily.map(r => r.bud_up), color: '#059669' },
        { name: '降预算次数', stack: 'ops', data: daily.map(r => r.bud_down), color: '#dc2626' },
        { name: '定向/启停/出价变更', stack: 'ops', data: daily.map(r => (r.target_bid || 0) + (r.status || 0)), color: '#2563eb' },
      ],
      lines: [
        { name: 'Meta 平台 ROAS', data: daily.map(r => r.roas), color: '#d97706', yAxisIndex: 1 },
      ],
      leftFmt: 'n',
      rightFmt: 'x',
    });

    // Events
    root.querySelectorAll('[data-mfacc]').forEach(b => b.addEventListener('click', () => { ui.acc = b.dataset.mfacc; renderChanges(root, state); }));
    root.querySelectorAll('[data-mchgtab]').forEach(b => b.addEventListener('click', () => { ui.chgTab = b.dataset.mchgtab; renderChanges(root, state); }));
    root.querySelectorAll('[data-chgquick]').forEach(el => el.addEventListener('click', () => {
      const k = el.dataset.chgquick;
      if (k === 'log') { ui.chgTab = 'log'; ui.chgCat = 'ALL'; }
      else if (k === 'budget') { ui.chgTab = 'budget'; ui.chgDir = 'ALL'; }
      else if (k === 'drop') { ui.chgTab = 'budget'; ui.chgDir = 'drop'; }
      else if (k === 'disapp') { ui.chgTab = 'log'; ui.chgCat = '广告拒登'; }
      renderChanges(root, state);
    }));
    root.querySelector('#mChgQ')?.addEventListener('input', e => { ui.chgQ = e.target.value; renderChanges(root, state); });
    root.querySelector('#mChgWin')?.addEventListener('change', e => { ui.chgWin = e.target.value; renderChanges(root, state); });
    root.querySelector('#mChgDir')?.addEventListener('change', e => { ui.chgDir = e.target.value; renderChanges(root, state); });
    root.querySelector('#mChgCat')?.addEventListener('change', e => { ui.chgCat = e.target.value; renderChanges(root, state); });
  }

  return { renderFunnel, renderAudiencePackages, renderChanges };
})();
