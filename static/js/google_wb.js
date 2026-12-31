/* ==========================================================================
   Workspace 02: DELLA Google Ads 9-Page Media Buyer Workbench
   ========================================================================== */
window.DellaGoogleWb = (() => {
  let ui = {
    campCh: 'ALL', campStatus: 'ALL', campQ: '',
    prodStatus: 'ALL', prodQ: '',
    stType: 'ALL', stTab: 'keywords', stQ: '',
    kwFilter: 'ALL', kwQ: '', kwSort: 'spend',
    rsaFilter: 'ALL', rsaTab: 'ads', rsaQ: '', nbType: 'ALL',
    feedPos: 'ALL',
    lpFilter: 'ALL',
    chgTab: 'budget',
  };

  function render(root, state) {
    const p = state.page;
    const map = {
      g_overview: renderOverview,
      g_campaigns: renderCampaigns,
      g_pmax: renderPMax,
      g_funnel: (r, s) => window.DellaGoogleYtFunnel.renderFunnel(r, s),
      g_products: renderProducts,
      g_search: renderSearchTerms,
      g_rsa: renderRsaDiagnostics,
      g_youtube: (r, s) => window.DellaGoogleYtFunnel.renderYouTube(r, s),
      g_feed: renderFeed,
      g_geo: renderGeoWeather,
      g_landing: renderLandingPages,
      g_changes: renderChanges,
    };
    (map[p] || renderOverview)(root, state);
  }

  /* ---------- 01. Google 投放经营总览 ---------- */
  function renderOverview(root, state) {
    const A = DellaApp;
    const cur = A.aggregateDaily();
    const prv = A.prevPeriodAgg();
    const cfg = state.cfg;
    const G = state.data.google;
    const dailyBud = state.data.sys.daily_budgets.google || 4040;
    const avgDay = cur.days > 0 ? cur.g_sp / cur.days : 0;
    const mtdG = A.aggregateDaily('2026-12-01', state.dateEnd).g_sp;
    const budPace = cfg.googleBudget > 0 ? (mtdG / cfg.googleBudget) * 100 : 0;
    const estProfit = cur.g_val * (cur.pre_ad_margin_pct / 100) - cur.g_sp;

    // Channel type rollup
    const chMap = {};
    for (const c of G.campaigns) {
      const ch = c.channel || 'OTHER';
      if (!chMap[ch]) chMap[ch] = { ch, cnt: 0, spend: 0, val: 0, conv: 0, clicks: 0, imp: 0 };
      chMap[ch].cnt++;
      chMap[ch].spend += c.spend || 0;
      chMap[ch].val += c.conv_value || 0;
      chMap[ch].conv += c.conversions || 0;
      chMap[ch].clicks += c.clicks || 0;
      chMap[ch].imp += c.impressions || 0;
    }
    const chList = Object.values(chMap).sort((a, b) => b.spend - a.spend);

    // 4-Question Decision Strip for Google Media Buyer
    const winners = G.campaigns.filter(c => (c.spend || 0) >= 1500 && (c.roas || 0) >= cfg.googleTargetRoas);
    const wasteSum = (G.search.waste || []).reduce((s, x) => s + (x.spend || 0), 0);
    const riskLpSum = (G.landing.groups || []).filter(x => x.is_risk).reduce((s, x) => s + (x.spend || 0), 0);
    const aboveGmc = (G.feed.position_dist || {}).ABOVE_BENCHMARK || 0;

    root.innerHTML = `
      <div class="stack">
        ${window.DellaActionCenter ? DellaActionCenter.renderRoleBanner('Google', state) : ''}
        ${A.renderDecisionStrip([
          {
            q: '1. 哪些 Google 广告赚钱？',
            tag: '盈利核心', tone: 'profit',
            metric: `${winners.length} 个高 ROAS 主力系列`,
            body: `区间估算广告后贡献利润 <b class="${estProfit >= 0 ? 'pos' : 'neg'}">${A.fmtUsd(estProfit)}</b>。头部主力 <b>${A.esc((winners[0]?.name || '').slice(0, 26))}</b> ROAS 达 <b>${A.fmtRoas(winners[0]?.roas)}</b>。`,
            action: { ws: 'google', page: 'g_campaigns', label: '查看全量 Campaign 盈利' },
          },
          {
            q: '2. 哪些广告可以放量？',
            tag: '放量空间', tone: 'scale',
            metric: `日预算消耗率 ${A.fmtPct((avgDay / Math.max(1, dailyBud)) * 100)}`,
            body: `Multi-Zone PMax 与高毛利 SKU（保本仅 2.8x）当前效率远超保本线，结合寒潮州需求可定向放量。`,
            action: { ws: 'google', page: 'g_pmax', label: '进入 PMax 受众与素材组' },
          },
          {
            q: '3. 哪些广告在浪费预算？',
            tag: '止损项', tone: 'waste',
            metric: `${A.fmtUsd(wasteSum + riskLpSum)} 可立即止损`,
            body: `含 <b>${A.fmtUsd(wasteSum)}</b> 零转化搜索词（${G.search.waste.length}个）+ <b>${A.fmtUsd(riskLpSum)}</b> 非转化/客服/博客跑偏落地页花费。`,
            action: { ws: 'google', page: 'g_search', label: '立即导出否词与止损清单' },
          },
          {
            q: '4. 下一阶段应该测试什么？',
            tag: '测试建议', tone: 'test',
            metric: `${aboveGmc} 款 GMC 价格偏高`,
            body: `排查 GMC 价格高于市场基准的 ${aboveGmc} 款 SKU，优化高跳出/高售前咨询落地页，拆分低毛利 12K 单联机出价。`,
            action: { ws: 'google', page: 'g_feed', label: '查看 Feed 与竞品比价' },
          },
        ])}

        <div class="grid-5">
          <div class="kpi-card">
            <div class="kpi-label"><span>Google 总花费</span>${prv ? A.fmtDelta(cur.g_sp, prv.g_sp) : ''}</div>
            <div class="kpi-val">${A.fmtUsd(cur.g_sp)}</div>
            <div class="kpi-sub">日均 ${A.fmtUsd(avgDay)} · 启用日预算 ${A.fmtUsd(dailyBud)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>平台自报 ROAS</span>${prv ? A.fmtDelta(cur.g_roas, prv.g_roas) : ''}</div>
            <div class="kpi-val ${cur.g_roas >= cfg.googleTargetRoas ? 'pos' : 'warn'}">${A.fmtRoas(cur.g_roas)}</div>
            <div class="kpi-sub">目标 ${A.fmtRoas(cfg.googleTargetRoas)} ${cur.g_align_roas != null ? `· Align 一方 ${A.fmtRoas(cur.g_align_roas)}` : ''}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>单次转化成本 CPA</span>${prv ? A.fmtDelta(cur.g_cpa, prv.g_cpa, { invert: true }) : ''}</div>
            <div class="kpi-val">${A.fmtUsd(cur.g_cpa)}</div>
            <div class="kpi-sub">转化数 ${A.fmtNum(cur.g_conv, 1)} · 价值 ${A.fmtUsd(cur.g_val)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>估算广告后贡献利润</span><span class="pill ${estProfit >= 0 ? 'pill-pos' : 'pill-neg'}">${estProfit >= 0 ? '盈利' : '亏损'}</span></div>
            <div class="kpi-val ${estProfit >= 0 ? 'pos' : 'neg'}">${estProfit >= 0 ? '+' : ''}${A.fmtUsd(estProfit)}</div>
            <div class="kpi-sub">按广告前率 ${A.fmtPct(cur.pre_ad_margin_pct, 1)} 测算</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>Google 月度预算进度</span><span>${A.fmtPct(budPace, 1)}</span></div>
            <div class="kpi-val">${A.fmtUsd(mtdG)}</div>
            <div class="kpi-sub">月度预算目标 ${A.fmtUsd(cfg.googleBudget)}</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div><h2 class="panel-title">Google Ads 逐日花费、转化价值与 ROAS 趋势</h2></div>
            </div>
            <div class="panel-body"><div id="gOvTrend" class="chart-box"></div></div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div><h2 class="panel-title">分广告类型结构对比（12月MTD）</h2><div class="panel-sub">PMax / Search / Shopping / Demand Gen / Video 花费与效率</div></div>
            </div>
            <div class="table-wrap">
              <table class="dt">
                <thead>
                  <tr><th>类型</th><th class="num">系列数</th><th class="num">花费</th><th class="num">占比</th><th class="num">转化</th><th class="num">转化价值</th><th class="num">ROAS</th><th class="num">CPA</th></tr>
                </thead>
                <tbody>
                  ${(() => {
                    const tot = chList.reduce((s, x) => s + x.spend, 0) || 1;
                    return chList.map(c => `<tr>
                      <td><strong>${A.esc(c.ch)}</strong></td>
                      <td class="num">${c.cnt}</td>
                      <td class="num"><strong>${A.fmtUsd(c.spend)}</strong></td>
                      <td class="num">${A.fmtPct((c.spend / tot) * 100, 1)}</td>
                      <td class="num">${A.fmtNum(c.conv, 1)}</td>
                      <td class="num">${A.fmtUsd(c.val)}</td>
                      <td class="num"><strong>${A.fmtRoas(c.spend > 0 ? c.val / c.spend : 0)}</strong></td>
                      <td class="num">${c.conv > 0 ? A.fmtUsd(c.spend / c.conv) : '—'}</td>
                    </tr>`).join('');
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    const rows = cur.rows;
    DellaCharts.renderTrend('gOvTrend', {
      dates: rows.map(r => r.d),
      bars: [
        { name: 'Google 转化价值', data: rows.map(r => r.g_val), color: 'rgba(37, 99, 235, 0.22)' },
        { name: 'Google 花费', data: rows.map(r => r.g_sp), color: '#1a73e8' },
      ],
      lines: [
        { name: 'Google 平台 ROAS', data: rows.map(r => r.g_sp > 0 ? Number((r.g_val / r.g_sp).toFixed(2)) : null), color: '#059669', yAxisIndex: 1 },
        { name: '目标 ROAS', data: rows.map(() => cfg.googleTargetRoas), color: '#d97706', dashed: true, yAxisIndex: 1 },
      ],
      leftFmt: '$', rightFmt: 'x',
    });
  }

  /* ---------- 02. Campaign 管理 ---------- */
  function renderCampaigns(root, state) {
    const A = DellaApp;
    const camps = state.data.google.campaigns || [];
    const channels = ['ALL', ...Array.from(new Set(camps.map(c => c.channel)))];
    const list = camps.filter(c => {
      if (ui.campCh !== 'ALL' && c.channel !== ui.campCh) return false;
      if (ui.campStatus !== 'ALL' && c.status !== ui.campStatus) return false;
      if (ui.campQ && !c.name.toLowerCase().includes(ui.campQ.toLowerCase())) return false;
      return true;
    });

    const totSp = list.reduce((s, c) => s + (c.spend || 0), 0);
    const totVal = list.reduce((s, c) => s + (c.conv_value || 0), 0);
    const totConv = list.reduce((s, c) => s + (c.conversions || 0), 0);

    root.innerHTML = `
      <div class="stack">
        <div class="grid-4">
          <div class="kpi-card"><div class="kpi-label">筛选系列数</div><div class="kpi-val">${list.length}</div><div class="kpi-sub">启用中 ${list.filter(c => c.status === 'ENABLED').length} 个</div></div>
          <div class="kpi-card"><div class="kpi-label">12月MTD 合计花费</div><div class="kpi-val">${A.fmtUsd(totSp)}</div><div class="kpi-sub">平均日花 ${A.fmtUsd(totSp / 28)}</div></div>
          <div class="kpi-card"><div class="kpi-label">12月MTD 转化价值</div><div class="kpi-val">${A.fmtUsd(totVal)}</div><div class="kpi-sub">转化数 ${A.fmtNum(totConv, 1)}</div></div>
          <div class="kpi-card"><div class="kpi-label">加权 ROAS / CPA</div><div class="kpi-val">${A.fmtRoas(totSp > 0 ? totVal / totSp : 0)}</div><div class="kpi-sub">CPA ${totConv > 0 ? A.fmtUsd(totSp / totConv) : '—'}</div></div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div><h2 class="panel-title">Google Ads 全量广告系列管理（点击任意系列查看 12 月逐日趋势）</h2><div class="panel-sub">含 12 月 MTD vs 11 月日均花费增幅、当前日预算、ROAS 变化与近期操作频次</div></div>
            <div class="panel-tools">
              <input id="gCampQ" class="input input-xs" style="width:180px" placeholder="搜索系列名称..." value="${A.esc(ui.campQ)}" />
              <select id="gCampCh" class="input input-xs">${channels.map(ch => `<option value="${ch}" ${ui.campCh === ch ? 'selected' : ''}>${ch === 'ALL' ? '全部类型' : ch}</option>`).join('')}</select>
              <select id="gCampSt" class="input input-xs">
                <option value="ALL" ${ui.campStatus === 'ALL' ? 'selected' : ''}>全部状态</option>
                <option value="ENABLED" ${ui.campStatus === 'ENABLED' ? 'selected' : ''}>仅启用 ENABLED</option>
                <option value="PAUSED" ${ui.campStatus === 'PAUSED' ? 'selected' : ''}>已暂停 PAUSED</option>
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="dt">
              <thead>
                <tr>
                  <th>广告系列</th>
                  <th>类型</th>
                  <th>状态</th>
                  <th class="num">当前日预算</th>
                  <th class="num">12月花费</th>
                  <th class="num">日均环比11月</th>
                  <th class="num">转化价值</th>
                  <th class="num">12月 ROAS</th>
                  <th class="num">11月 ROAS</th>
                  <th class="num">CPA</th>
                  <th class="num">CTR / CPC</th>
                  <th class="num">变更次数</th>
                </tr>
              </thead>
              <tbody>
                ${list.map(c => {
                  const roasCls = c.roas >= state.cfg.googleTargetRoas ? 'pos' : c.roas < 3.0 && c.spend >= 300 ? 'neg' : '';
                  return `<tr class="clickable" data-gcamp="${A.esc(c.id)}">
                    <td style="max-width:300px"><strong class="trunc" style="display:block">${A.esc(c.name)}</strong><div class="muted mono" style="font-size:10.5px">${A.esc(c.bidding)}</div></td>
                    <td><span class="pill pill-neutral">${A.esc(c.channel)}</span></td>
                    <td><span class="pill ${c.status === 'ENABLED' ? 'pill-pos' : 'pill-neutral'}">${A.esc(c.status)}</span></td>
                    <td class="num">${c.daily_budget != null ? A.fmtUsd(c.daily_budget) : '—'}</td>
                    <td class="num"><strong>${A.fmtUsd(c.spend)}</strong></td>
                    <td class="num">${c.spend_mom_pct != null ? `<span class="delta ${c.spend_mom_pct >= 0 ? 'up' : 'down'}">${c.spend_mom_pct > 0 ? '+' : ''}${c.spend_mom_pct.toFixed(0)}%</span>` : '—'}</td>
                    <td class="num">${A.fmtUsd(c.conv_value)}</td>
                    <td class="num ${roasCls}"><strong>${A.fmtRoas(c.roas)}</strong></td>
                    <td class="num muted">${c.nov_roas != null ? A.fmtRoas(c.nov_roas) : '—'}</td>
                    <td class="num">${c.cpa != null ? A.fmtUsd(c.cpa) : '—'}</td>
                    <td class="num">${A.fmtPct(c.ctr, 2)} / ${A.fmtUsd(c.cpc, 2)}</td>
                    <td class="num">${c.changes > 0 ? `<span class="pill pill-info">${c.changes}次</span>` : '0'}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#gCampQ')?.addEventListener('input', e => { ui.campQ = e.target.value; renderCampaigns(root, state); });
    root.querySelector('#gCampCh')?.addEventListener('change', e => { ui.campCh = e.target.value; renderCampaigns(root, state); });
    root.querySelector('#gCampSt')?.addEventListener('change', e => { ui.campStatus = e.target.value; renderCampaigns(root, state); });
    root.querySelectorAll('[data-gcamp]').forEach(tr => tr.addEventListener('click', () => {
      const c = camps.find(x => x.id === tr.dataset.gcamp);
      if (!c) return;
      A.openModal(
        c.name,
        `${c.channel} · ${c.status} · 出价策略 ${c.bidding} · 当前日预算 ${c.daily_budget != null ? A.fmtUsd(c.daily_budget) : '未知'}`,
        `<div class="stack">
          <div class="grid-4">
            <div class="kpi-card"><div class="kpi-label">12月MTD花费</div><div class="kpi-val">${A.fmtUsd(c.spend)}</div></div>
            <div class="kpi-card"><div class="kpi-label">12月MTD ROAS</div><div class="kpi-val">${A.fmtRoas(c.roas)}</div></div>
            <div class="kpi-card"><div class="kpi-label">11月整月花费</div><div class="kpi-val">${A.fmtUsd(c.nov_spend)}</div></div>
            <div class="kpi-card"><div class="kpi-label">11月整月 ROAS</div><div class="kpi-val">${c.nov_roas != null ? A.fmtRoas(c.nov_roas) : '—'}</div></div>
          </div>
          <div id="gCampModalChart" class="chart-box"></div>
        </div>`,
        () => {
          const d = c.daily || [];
          DellaCharts.renderTrend('gCampModalChart', {
            dates: d.map(x => x[0]),
            bars: [{ name: '日花费', data: d.map(x => x[1]), color: '#1a73e8' }],
            lines: [{ name: '日 ROAS', data: d.map(x => x[1] > 0 ? Number((x[2] / x[1]).toFixed(2)) : 0), color: '#059669', yAxisIndex: 1 }],
            leftFmt: '$', rightFmt: 'x',
          });
        }
      );
    }));
  }

  /* ---------- 03. PMax 深度分析 ---------- */
  function renderPMax(root, state) {
    const A = DellaApp;
    const pm = state.data.google.pmax || {};
    const ags = pm.asset_groups || [];
    const auds = pm.audiences || [];
    const themes = pm.search_themes || [];
    const demo = pm.ga4_demo || [];
    const totSp = ags.reduce((s, x) => s + (x.spend || 0), 0);
    const totVal = ags.reduce((s, x) => s + (x.conv_value || 0), 0);

    root.innerHTML = `
      <div class="stack">
        <div class="grid-4">
          <div class="kpi-card"><div class="kpi-label">PMax 素材资源组</div><div class="kpi-val">${ags.length}</div><div class="kpi-sub">100% 与 PMax 系列真实花费对齐</div></div>
          <div class="kpi-card"><div class="kpi-label">PMax 12月总花费</div><div class="kpi-val">${A.fmtUsd(totSp)}</div><div class="kpi-sub">转化价值 ${A.fmtUsd(totVal)}</div></div>
          <div class="kpi-card"><div class="kpi-label">PMax 综合 ROAS</div><div class="kpi-val">${A.fmtRoas(totSp > 0 ? totVal / totSp : 0)}</div><div class="kpi-sub">优秀素材组数 ${ags.filter(x => x.ad_strength === 'EXCELLENT' || x.ad_strength === 'GOOD').length}</div></div>
          <div class="kpi-card"><div class="kpi-label">受众与搜索洞察</div><div class="kpi-val">${auds.length} / ${themes.length}</div><div class="kpi-sub">近28天热门受众 / PMax搜索主题</div></div>
        </div>

        <!-- Asset Groups Table -->
        <div class="panel">
          <div class="panel-head">
            <div><h2 class="panel-title">① PMax 素材资源组表现（Asset Group Summary · 12月MTD）</h2><div class="panel-sub">定位高消耗但广告效力偏弱（POOR/AVERAGE）或 ROAS 偏低的资源组</div></div>
          </div>
          <div class="table-wrap">
            <table class="dt">
              <thead>
                <tr><th>所属 PMax 系列</th><th>素材资源组</th><th>效力评级</th><th class="num">花费</th><th class="num">曝光</th><th class="num">点击 / CTR</th><th class="num">转化</th><th class="num">ROAS</th><th class="num">CPA</th><th>主落地页</th></tr>
              </thead>
              <tbody>
                ${ags.map(g => {
                  const sCls = g.ad_strength === 'EXCELLENT' || g.ad_strength === 'GOOD' ? 'pill-pos' : g.ad_strength === 'POOR' ? 'pill-neg' : 'pill-warn';
                  return `<tr>
                    <td style="max-width:240px"><span class="trunc" style="display:block">${A.esc(g.campaign_name)}</span></td>
                    <td><strong>${A.esc(g.group_name)}</strong></td>
                    <td><span class="pill ${sCls}">${A.esc(g.ad_strength)}</span></td>
                    <td class="num"><strong>${A.fmtUsd(g.spend)}</strong></td>
                    <td class="num">${A.fmtNum(g.impressions)}</td>
                    <td class="num">${A.fmtNum(g.clicks)} (${A.fmtPct(g.ctr, 2)})</td>
                    <td class="num">${A.fmtNum(g.conversions, 1)}</td>
                    <td class="num"><strong>${A.fmtRoas(g.roas)}</strong></td>
                    <td class="num">${g.cpa != null ? A.fmtUsd(g.cpa) : '—'}</td>
                    <td class="mono" style="max-width:190px"><span class="trunc" style="display:block">${A.esc((g.url || '').replace(/^https?:\/\/[^/]+/, '') || '/')}</span></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Audience Insights + Search Themes -->
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div><h2 class="panel-title">② PMax 热门受众洞察（近 28 天点击占比与亲和指数）</h2><div class="panel-sub">Google Ads Insights 原生受众细分 · 高 Index 群体可用于独立再建受众信号</div></div>
            </div>
            <div class="panel-body"><div id="gPmaxAudChart" class="chart-box"></div></div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div><h2 class="panel-title">③ PMax 搜索主题洞察（Search Insights Top 24）</h2><div class="panel-sub">拆解黑盒 PMax 实际吃到的消费者搜索主题与品牌/非品牌结构</div></div>
            </div>
            <div class="table-wrap" style="max-height:360px;overflow-y:auto">
              <table class="dt">
                <thead><tr><th>搜索主题</th><th>词类</th><th class="num">曝光</th><th class="num">点击</th><th class="num">转化</th><th class="num">转化价值</th></tr></thead>
                <tbody>
                  ${themes.map(t => `<tr>
                    <td><strong>${A.esc(t.theme)}</strong></td>
                    <td><span class="pill ${t.intent === '品牌词' ? 'pill-info' : t.intent === '竞品词' ? 'pill-warn' : 'pill-neutral'}">${A.esc(t.intent)}</span></td>
                    <td class="num">${A.fmtNum(t.impressions)}</td>
                    <td class="num">${A.fmtNum(t.clicks)}</td>
                    <td class="num">${A.fmtNum(t.conversions, 1)}</td>
                    <td class="num"><strong>${A.fmtUsd(t.conv_value)}</strong></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        ${demo.length ? `
        <div class="panel">
          <div class="panel-head"><div><h2 class="panel-title">④ GA4 PMax 站内人口画像（Age × Gender · Rolling 30D）</h2></div></div>
          <div class="table-wrap">
            <table class="dt">
              <thead><tr><th>年龄段</th><th>性别</th><th class="num">会话数</th><th class="num">加购</th><th class="num">购买</th><th class="num">收入</th></tr></thead>
              <tbody>
                ${demo.slice(0, 14).map(d => `<tr>
                  <td><strong>${A.esc(d.age)}</strong></td><td>${A.esc(d.gender)}</td>
                  <td class="num">${A.fmtNum(d.sessions)}</td><td class="num">${A.fmtNum(d.atc)}</td>
                  <td class="num">${A.fmtNum(d.purchases)}</td><td class="num"><strong>${A.fmtUsd(d.revenue)}</strong></td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>` : ''}
      </div>
    `;

    const topAud = auds.slice(0, 12);
    DellaCharts.renderHBar('gPmaxAudChart', {
      labels: topAud.map(x => x.segment),
      values: topAud.map(x => x.share_pct),
      color: '#1a73e8',
      unit: '%',
    });
  }

  /* ---------- 04. 商品投放（SKU花费、转化、盈利能力） ---------- */
  function renderProducts(root, state) {
    const A = DellaApp;
    const P = state.data.google.products || {};
    const cats = P.categories || [];
    const items = (P.items || []).filter(x => {
      if (ui.prodStatus !== 'ALL' && x.status !== ui.prodStatus) return false;
      if (ui.prodQ && !(x.sku_id + ' ' + x.title + ' ' + x.category).toLowerCase().includes(ui.prodQ.toLowerCase())) return false;
      return true;
    });
    const statuses = ['ALL', ...Array.from(new Set((P.items || []).map(x => x.status)))];

    root.innerHTML = `
      <div class="stack">
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head"><div><h2 class="panel-title">商品品类花费与转化收入（12月MTD）</h2><div class="panel-sub">Shopping & PMax 商品 Feed 分品类投放结构</div></div></div>
            <div class="panel-body"><div id="gProdCatChart" class="chart-box"></div></div>
          </div>
          <div class="panel">
            <div class="panel-head"><div><h2 class="panel-title">各品类投放效率汇总</h2></div></div>
            <div class="table-wrap">
              <table class="dt">
                <thead><tr><th>品类</th><th class="num">在投SKU数</th><th class="num">花费</th><th class="num">转化收入</th><th class="num">转化数</th><th class="num">ROAS</th></tr></thead>
                <tbody>
                  ${cats.map(c => `<tr>
                    <td><strong>${A.esc(c.category)}</strong></td><td class="num">${c.sku_count}</td>
                    <td class="num"><strong>${A.fmtUsd(c.spend)}</strong></td><td class="num">${A.fmtUsd(c.rev)}</td>
                    <td class="num">${A.fmtNum(c.conv, 1)}</td><td class="num"><strong>${A.fmtRoas(c.roas)}</strong></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div><h2 class="panel-title">SKU 商品级投放盈利明细（已关联 Base44 / 成本表盈亏平衡 ROAS）</h2><div class="panel-sub">含近 7 天实投 Top 60 SKU 及 12 月 MTD 头部盈亏商品，一键跳转四象限看完整成本瀑布</div></div>
            <div class="panel-tools">
              <input id="gProdQ" class="input input-xs" style="width:180px" placeholder="搜索 SKU 或商品名..." value="${A.esc(ui.prodQ)}" />
              <select id="gProdSt" class="input input-xs">${statuses.map(s => `<option value="${A.esc(s)}" ${ui.prodStatus === s ? 'selected' : ''}>${s === 'ALL' ? '全部状态' : A.esc(s)}</option>`).join('')}</select>
              <button class="btn btn-sm btn-primary" onclick="DellaApp.nav('overview','sku_quad')">打开 SKU 四象限矩阵 →</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="dt">
              <thead>
                <tr><th>SKU</th><th>商品名称</th><th>窗口</th><th class="num">花费</th><th class="num">转化收入</th><th class="num">实际 ROAS</th><th class="num">保本 ROAS</th><th class="num">估算广告后利润</th><th>状态诊断</th></tr>
              </thead>
              <tbody>
                ${items.map(x => {
                  const bad = x.status.includes('止损') || x.status.includes('低于');
                  const good = x.status.includes('盈利') || x.status.includes('持续');
                  return `<tr>
                    <td class="mono"><strong>${A.esc(x.sku_id)}</strong></td>
                    <td style="max-width:260px"><span class="trunc" style="display:block">${A.esc(x.title)}</span></td>
                    <td><span class="pill pill-neutral">${A.esc(x.window || '近7天')}</span></td>
                    <td class="num"><strong>${A.fmtUsd(x.spend)}</strong></td>
                    <td class="num">${A.fmtUsd(x.rev)}</td>
                    <td class="num ${bad ? 'neg' : good ? 'pos' : ''}"><strong>${A.fmtRoas(x.roas)}</strong></td>
                    <td class="num muted">${x.break_even_roas ? A.fmtRoas(x.break_even_roas) : '—'}</td>
                    <td class="num ${(x.est_profit || 0) >= 0 ? 'pos' : 'neg'}"><strong>${x.est_profit != null ? (x.est_profit >= 0 ? '+' : '') + A.fmtUsd(x.est_profit) : '—'}</strong></td>
                    <td><span class="pill ${good ? 'pill-pos' : bad ? 'pill-neg' : 'pill-warn'}">${A.esc(x.status)}</span></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    DellaCharts.renderHBar('gProdCatChart', {
      labels: cats.map(c => c.category),
      values: cats.map(c => c.spend),
      color: '#1a73e8',
      unit: '$',
    });

    root.querySelector('#gProdQ')?.addEventListener('input', e => { ui.prodQ = e.target.value; renderProducts(root, state); });
    root.querySelector('#gProdSt')?.addEventListener('change', e => { ui.prodStatus = e.target.value; renderProducts(root, state); });
  }

  /* ---------- Quality Score Sub-Component Badge Helper ---------- */
  function qsSubPill(val) {
    if (!val) return '<span class="muted">—</span>';
    if (val === 'ABOVE_AVERAGE') return '<span class="pill pill-pos" style="font-size:10.5px;padding:1px 6px">高于平均</span>';
    if (val === 'AVERAGE') return '<span class="pill pill-warn" style="font-size:10.5px;padding:1px 6px">一般</span>';
    if (val === 'BELOW_AVERAGE') return '<span class="pill pill-neg" style="font-size:10.5px;padding:1px 6px">低于平均</span>';
    return `<span class="pill pill-neutral">${DellaApp.esc(val)}</span>`;
  }

  /* ---------- 05. 搜索词与关键词（绝对页首% / 预算损失 IS / 质量分三子项拆解） ---------- */
  function renderSearchTerms(root, state) {
    const A = DellaApp;
    const S = state.data.google.search || {};
    const terms = S.terms || [];
    const waste = S.waste || [];
    const kws = S.keywords || [];
    const qsSum = S.qs_summary || {};
    const intents = S.intents || [];
    const rsaCnt = (state.data.google.rsa?.ads || []).length;

    const byType = ['品牌词', '非品牌核心词', '竞品词'].map(tp => {
      const arr = terms.filter(x => x.type === tp);
      const sp = arr.reduce((s, x) => s + (x.spend || 0), 0);
      const val = arr.reduce((s, x) => s + (x.conv_value || 0), 0);
      const conv = arr.reduce((s, x) => s + (x.conversions || 0), 0);
      return { tp, cnt: arr.length, sp, val, conv, roas: sp > 0 ? val / sp : 0 };
    });
    const wasteTotal = waste.reduce((s, x) => s + (x.spend || 0), 0);

    const fTerms = terms.filter(x => (ui.stType === 'ALL' || x.type === ui.stType) && (!ui.stQ || x.term.toLowerCase().includes(ui.stQ.toLowerCase())));

    const fKws = kws.filter(k => {
      if (ui.kwFilter === 'nonbrand' && k.is_brand !== false) return false;
      if (ui.kwFilter === 'low_qs' && !(k.qs != null && k.qs <= 6)) return false;
      if (ui.kwFilter === 'ctr_bad' && k.qs_ctr !== 'BELOW_AVERAGE') return false;
      if (ui.kwFilter === 'rel_bad' && k.qs_rel !== 'BELOW_AVERAGE') return false;
      if (ui.kwFilter === 'lp_weak' && !(k.qs_lp === 'BELOW_AVERAGE' || k.qs_lp === 'AVERAGE')) return false;
      if (ui.kwFilter === 'bud_lost' && !(k.budget_lost_is != null && k.budget_lost_is >= 10)) return false;
      if (ui.kwQ) {
        const hay = `${k.keyword} ${k.campaign} ${k.ad_group} ${k.qs_bottleneck}`.toLowerCase();
        if (!hay.includes(ui.kwQ.toLowerCase())) return false;
      }
      return true;
    }).sort((a, b) => {
      if (ui.kwSort === 'qs') return (a.qs ?? 99) - (b.qs ?? 99) || (b.spend || 0) - (a.spend || 0);
      if (ui.kwSort === 'abs_top') return (a.abs_top_pct ?? 999) - (b.abs_top_pct ?? 999);
      if (ui.kwSort === 'bud_lost') return (b.budget_lost_is ?? -1) - (a.budget_lost_is ?? -1);
      if (ui.kwSort === 'rank_lost') return (b.rank_lost_is ?? -1) - (a.rank_lost_is ?? -1);
      return (b.spend || 0) - (a.spend || 0);
    });
    const nbKwCnt = kws.filter(k => k.is_brand === false).length;

    root.innerHTML = `
      <div class="stack">
        <!-- Quality Score 3-Subcomponent & Impression Share Diagnostic Strip -->
        <div class="grid-4">
          <div class="kpi-card" style="cursor:pointer" data-kwquick="ctr_bad">
            <div class="kpi-label"><span>质量分子项①：预期点击率</span><span class="pill ${(qsSum.ctr_below_cnt || 0) > 0 ? 'pill-neg' : 'pill-pos'}">${qsSum.ctr_below_cnt || 0} 词低于平均</span></div>
            <div class="kpi-val ${(qsSum.ctr_below_cnt || 0) > 0 ? 'neg' : ''}">${A.fmtUsd(qsSum.ctr_below_spend || 0)}</div>
            <div class="kpi-sub">受影响花费 · 需优化 RSA 首行标题吸引力</div>
          </div>
          <div class="kpi-card" style="cursor:pointer" data-kwquick="rel_bad">
            <div class="kpi-label"><span>质量分子项②：广告相关性</span><span class="pill ${(qsSum.rel_below_cnt || 0) > 0 ? 'pill-neg' : 'pill-pos'}">${qsSum.rel_below_cnt || 0} 词低于平均</span></div>
            <div class="kpi-val ${(qsSum.rel_below_cnt || 0) > 0 ? 'neg' : ''}">${A.fmtUsd(qsSum.rel_below_spend || 0)}</div>
            <div class="kpi-sub">受影响花费 · 需拆分主题词组与专属 RSA 文案</div>
          </div>
          <div class="kpi-card" style="cursor:pointer" data-kwquick="lp_weak">
            <div class="kpi-label"><span>质量分子项③：落地页体验</span><span class="pill ${(qsSum.lp_below_cnt || 0) > 0 ? 'pill-neg' : 'pill-pos'}">${qsSum.lp_below_cnt || 0} 差 · ${qsSum.lp_avg_cnt || 0} 一般</span></div>
            <div class="kpi-val pos">${qsSum.lp_below_cnt === 0 ? '非主瓶颈' : A.fmtUsd(qsSum.lp_below_spend)}</div>
            <div class="kpi-sub">仅 ${qsSum.lp_avg_cnt || 0} 词为一般（${A.fmtUsd(qsSum.lp_avg_spend || 0)}），绝大多数高于平均</div>
          </div>
          <div class="kpi-card" style="cursor:pointer" data-kwquick="bud_lost">
            <div class="kpi-label"><span>绝对页首% / 预算损失 IS</span><span class="pill pill-warn">${qsSum.bud_lost_hi_cnt || 0} 词受预算限制</span></div>
            <div class="kpi-val">${qsSum.avg_abs_top_pct != null ? A.fmtPct(qsSum.avg_abs_top_pct, 1) : '—'} <span class="muted" style="font-size:12px;font-weight:500">均 Abs.Top</span></div>
            <div class="kpi-sub">预算损失 IS ≥10% 关联花费 <b>${A.fmtUsd(qsSum.bud_lost_hi_spend || 0)}</b></div>
          </div>
        </div>

        <!-- Sub-tabs: Keywords QS+IS / Search Terms / Waste Audit + RSA Shortcut -->
        <div class="panel">
          <div class="panel-head">
            <div class="seg-tabs">
              <button class="seg-tab ${ui.stTab === 'keywords' ? 'active' : ''}" data-sttab="keywords">关键词质量分三子项 &amp; IS (${kws.length})</button>
              <button class="seg-tab ${ui.stTab === 'terms' ? 'active' : ''}" data-sttab="terms">全部搜索词 (${terms.length})</button>
              <button class="seg-tab ${ui.stTab === 'waste' ? 'active' : ''}" data-sttab="waste">高花费零转化止损 (${waste.length})</button>
            </div>
            <div class="panel-tools">
              ${ui.stTab === 'keywords' ? `
                <input id="gKwQ" class="input input-xs" style="width:155px" placeholder="搜索关键词/系列..." value="${A.esc(ui.kwQ)}" />
                <select id="gKwFilter" class="input input-xs">
                  <option value="ALL" ${ui.kwFilter === 'ALL' ? 'selected' : ''}>全部状态</option>
                  <option value="nonbrand" ${ui.kwFilter === 'nonbrand' ? 'selected' : ''}>仅非品牌关键词 (${nbKwCnt})</option>
                  <option value="ctr_bad" ${ui.kwFilter === 'ctr_bad' ? 'selected' : ''}>预期CTR低于平均</option>
                  <option value="rel_bad" ${ui.kwFilter === 'rel_bad' ? 'selected' : ''}>文案相关性低于平均</option>
                  <option value="lp_weak" ${ui.kwFilter === 'lp_weak' ? 'selected' : ''}>落地页体验待优(一般/差)</option>
                  <option value="bud_lost" ${ui.kwFilter === 'bud_lost' ? 'selected' : ''}>预算损失 IS ≥ 10%</option>
                  <option value="low_qs" ${ui.kwFilter === 'low_qs' ? 'selected' : ''}>低质量分 (≤6)</option>
                </select>
                <select id="gKwSort" class="input input-xs">
                  <option value="spend" ${ui.kwSort === 'spend' ? 'selected' : ''}>按花费降序</option>
                  <option value="qs" ${ui.kwSort === 'qs' ? 'selected' : ''}>按质量分升序(排雷)</option>
                  <option value="bud_lost" ${ui.kwSort === 'bud_lost' ? 'selected' : ''}>按预算损失IS降序</option>
                  <option value="rank_lost" ${ui.kwSort === 'rank_lost' ? 'selected' : ''}>按排名损失IS降序</option>
                  <option value="abs_top" ${ui.kwSort === 'abs_top' ? 'selected' : ''}>按绝对页首%升序</option>
                </select>
              ` : ui.stTab === 'terms' ? `
                <input id="gStQ" class="input input-xs" style="width:170px" placeholder="搜索词..." value="${A.esc(ui.stQ)}" />
                <select id="gStType" class="input input-xs">
                  <option value="ALL" ${ui.stType === 'ALL' ? 'selected' : ''}>全部词类</option>
                  <option value="品牌词" ${ui.stType === '品牌词' ? 'selected' : ''}>品牌词</option>
                  <option value="非品牌核心词" ${ui.stType === '非品牌核心词' ? 'selected' : ''}>非品牌核心词</option>
                  <option value="竞品词" ${ui.stType === '竞品词' ? 'selected' : ''}>竞品词</option>
                </select>
              ` : `
                <button id="btnCopyNeg" class="btn btn-sm btn-primary">复制高浪费词清单（用于否词）</button>
              `}
              <button class="btn btn-sm" onclick="DellaApp.nav('google','g_rsa')">进入 RSA 与非品牌诊断 (${rsaCnt}) →</button>
            </div>
          </div>

          ${ui.stTab === 'keywords' ? `
            <div style="padding:9px 16px;font-size:11.5px;color:var(--ink-2);background:var(--bg-subtle);border-bottom:1px solid var(--border)">
              <strong>口径说明：</strong>「绝对页首%（Abs. Top %）」「Search IS」「排名损失 IS」与「质量分三子项」均为关键词原生粒度；Google Ads 原生 API 仅在系列层披露「预算损失 IS」，本表已自动关联每条关键词所属系列的真实 <b>预算损失 IS（系列级）</b> 以便同屏对照。
            </div>
          ` : ''}

          <div class="table-wrap">
            ${ui.stTab === 'keywords' ? `
              <table class="dt compact">
                <thead>
                  <tr>
                    <th>关键词 / 匹配 / 广告组</th>
                    <th class="num">花费 / ROAS</th>
                    <th class="num">绝对页首%</th>
                    <th class="num">Search IS</th>
                    <th class="num">预算损失 IS<span class="muted" style="font-weight:400">(系列)</span></th>
                    <th class="num">排名损失 IS</th>
                    <th class="num">质量分</th>
                    <th>预期 CTR</th>
                    <th>广告相关性</th>
                    <th>落地页体验</th>
                    <th>核心瓶颈定位</th>
                  </tr>
                </thead>
                <tbody>
                  ${fKws.map(k => {
                    const bBad = k.qs_bottleneck && (k.qs_bottleneck.includes('差') || k.qs_bottleneck.includes('一般'));
                    return `<tr>
                      <td style="max-width:220px;white-space:normal">
                        <strong>${A.esc(k.keyword)}</strong> <span class="pill pill-neutral" style="font-size:9.5px;padding:0 5px">${A.esc(k.match || k.match_type || '')}</span>
                        ${k.is_brand === false ? '<span class="pill pill-warn" style="font-size:9.5px;padding:0 5px">非品牌</span>' : ''}
                        <div class="muted trunc" style="font-size:10px" title="${A.esc(k.campaign)}">${A.esc(k.ad_group || '')} · ${A.esc(k.campaign)}</div>
                      </td>
                      <td class="num"><strong>${A.fmtUsd(k.spend)}</strong><div class="muted" style="font-size:10px">ROAS ${A.fmtRoas(k.roas)}</div></td>
                      <td class="num ${(k.abs_top_pct || 0) < 40 && (k.spend || 0) > 100 ? 'neg' : ''}"><strong>${k.abs_top_pct != null ? A.fmtPct(k.abs_top_pct, 1) : '—'}</strong><div class="muted" style="font-size:10px">页首 ${k.top_pct != null ? A.fmtPct(k.top_pct, 0) : '—'}</div></td>
                      <td class="num">${k.search_is != null ? A.fmtPct(k.search_is, 1) : '—'}</td>
                      <td class="num ${(k.budget_lost_is || 0) >= 10 ? 'neg' : ''}"><strong>${k.budget_lost_is != null ? A.fmtPct(k.budget_lost_is, 1) : '—'}</strong></td>
                      <td class="num ${(k.rank_lost_is || 0) >= 35 ? 'neg' : ''}">${k.rank_lost_is != null ? A.fmtPct(k.rank_lost_is, 1) : '—'}</td>
                      <td class="num">${k.qs != null ? `<span class="pill ${k.qs >= 8 ? 'pill-pos' : k.qs <= 5 ? 'pill-neg' : 'pill-warn'}">${k.qs}/10</span>` : '<span class="muted">—</span>'}</td>
                      <td>${qsSubPill(k.qs_ctr)}</td>
                      <td>${qsSubPill(k.qs_rel)}</td>
                      <td>${qsSubPill(k.qs_lp)}</td>
                      <td><span class="pill ${bBad ? 'pill-neg' : k.qs_bottleneck === '健康高分' ? 'pill-pos' : 'pill-neutral'}" style="font-size:10.5px">${A.esc(k.qs_bottleneck || '—')}</span></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            ` : ui.stTab === 'terms' ? `
              <table class="dt">
                <thead><tr><th>搜索词</th><th>分类</th><th>渠道</th><th class="num">花费</th><th class="num">曝光</th><th class="num">点击 / CTR</th><th class="num">转化</th><th class="num">转化价值</th><th class="num">ROAS</th><th class="num">CPA</th></tr></thead>
                <tbody>
                  ${fTerms.map(t => `<tr>
                    <td><strong>${A.esc(t.term)}</strong></td>
                    <td><span class="pill ${t.type === '品牌词' ? 'pill-info' : t.type === '竞品词' ? 'pill-warn' : 'pill-neutral'}">${A.esc(t.type)}</span></td>
                    <td class="muted">${A.esc(t.channels)}</td>
                    <td class="num"><strong>${A.fmtUsd(t.spend)}</strong></td>
                    <td class="num">${A.fmtNum(t.impressions)}</td>
                    <td class="num">${A.fmtNum(t.clicks)} (${A.fmtPct(t.ctr, 1)})</td>
                    <td class="num">${A.fmtNum(t.conversions, 1)}</td>
                    <td class="num">${A.fmtUsd(t.conv_value)}</td>
                    <td class="num ${t.roas >= 5 ? 'pos' : t.roas < 2 ? 'neg' : ''}"><strong>${A.fmtRoas(t.roas)}</strong></td>
                    <td class="num">${t.cpa != null ? A.fmtUsd(t.cpa) : '—'}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            ` : `
              <table class="dt">
                <thead><tr><th>高花费零转化搜索词</th><th>分类</th><th>触发广告系列</th><th class="num">浪费花费</th><th class="num">点击</th><th class="num">CPC</th><th class="num">曝光</th><th>窗口</th></tr></thead>
                <tbody>
                  ${waste.map(w => `<tr>
                    <td><strong class="neg">${A.esc(w.term)}</strong></td>
                    <td><span class="pill pill-neutral">${A.esc(w.type)}</span></td>
                    <td style="max-width:260px"><span class="trunc" style="display:block">${A.esc(w.campaign)}</span></td>
                    <td class="num neg"><strong>${A.fmtUsd(w.spend)}</strong></td>
                    <td class="num">${A.fmtNum(w.clicks)}</td>
                    <td class="num">${A.fmtUsd(w.cpc, 2)}</td>
                    <td class="num">${A.fmtNum(w.impressions)}</td>
                    <td><span class="pill pill-neg">${A.esc(w.window)}</span></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            `}
          </div>
        </div>

        <!-- Search Term Type Summary + Intent Clusters -->
        <div class="grid-4">
          ${byType.map(b => `
            <div class="kpi-card">
              <div class="kpi-label"><span>${b.tp}</span><span class="pill pill-neutral">${b.cnt} 词</span></div>
              <div class="kpi-val">${A.fmtUsd(b.sp)}</div>
              <div class="kpi-sub">ROAS <b>${A.fmtRoas(b.roas)}</b> · 转化 ${A.fmtNum(b.conv, 1)}</div>
            </div>
          `).join('')}
          <div class="kpi-card" style="border-color:var(--neg-border)">
            <div class="kpi-label"><span class="neg">高花费零转化浪费词</span><span class="pill pill-neg">${waste.length} 词</span></div>
            <div class="kpi-val neg">${A.fmtUsd(wasteTotal)}</div>
            <div class="kpi-sub">建议立即审核并添加否定词</div>
          </div>
        </div>

        ${intents.length ? `
        <div class="panel">
          <div class="panel-head"><div><h2 class="panel-title">消费者搜索需求意图聚类（12月MTD）</h2><div class="panel-sub">看懂 DELLA 消费者带着什么具体诉求进站</div></div></div>
          <div class="panel-body">
            <div class="grid-3">
              ${intents.map(it => `
                <div class="kpi-card">
                  <div class="kpi-label"><strong>${A.esc(it.label)}</strong><span class="pill pill-info">${it.term_cnt} 词</span></div>
                  <div style="display:flex;justify-content:space-between;align-items:baseline;margin:6px 0">
                    <span style="font-size:17px;font-weight:700">${A.fmtUsd(it.spend)}</span>
                    <span class="pos" style="font-weight:700">ROAS ${A.fmtRoas(it.roas)}</span>
                  </div>
                  <div class="muted" style="font-size:11.5px">${A.esc(it.desc)}</div>
                  ${it.examples ? `<div class="mono muted" style="font-size:11px;margin-top:4px">${A.esc(it.examples)}</div>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        </div>` : ''}
      </div>
    `;

    root.querySelectorAll('[data-sttab]').forEach(b => b.addEventListener('click', () => { ui.stTab = b.dataset.sttab; renderSearchTerms(root, state); }));
    root.querySelectorAll('[data-kwquick]').forEach(c => c.addEventListener('click', () => {
      ui.stTab = 'keywords';
      ui.kwFilter = ui.kwFilter === c.dataset.kwquick ? 'ALL' : c.dataset.kwquick;
      renderSearchTerms(root, state);
    }));
    root.querySelector('#gKwQ')?.addEventListener('input', e => { ui.kwQ = e.target.value; renderSearchTerms(root, state); });
    root.querySelector('#gKwFilter')?.addEventListener('change', e => { ui.kwFilter = e.target.value; renderSearchTerms(root, state); });
    root.querySelector('#gKwSort')?.addEventListener('change', e => { ui.kwSort = e.target.value; renderSearchTerms(root, state); });
    root.querySelector('#gStQ')?.addEventListener('input', e => { ui.stQ = e.target.value; renderSearchTerms(root, state); });
    root.querySelector('#gStType')?.addEventListener('change', e => { ui.stType = e.target.value; renderSearchTerms(root, state); });
    root.querySelector('#btnCopyNeg')?.addEventListener('click', () => {
      const txt = waste.map(w => w.term).join('\n');
      navigator.clipboard?.writeText(txt).then(() => A.toast(`已复制 ${waste.length} 个零转化搜索词，可直接粘贴到 Google Ads 否词列表`));
    });
  }

  /* ---------- 06. 专门的 RSA 广告层级诊断表（含品牌词 vs 非品牌词 + AI Max 词×标题拆解） ---------- */
  function renderRsaDiagnostics(root, state) {
    const A = DellaApp;
    const rsa = state.data.google.rsa || {};
    const allAds = rsa.ads || [];
    const nb = rsa.nonbrand_summary || {};
    const kwB = nb.keywords_brand || {};
    const kwNb = nb.keywords_nonbrand || {};
    const stB = nb.search_terms_brand || {};
    const stNb = nb.search_terms_nonbrand || {};
    const stComp = nb.search_terms_competitor || {};
    const aimB = nb.aimax_brand || {};
    const aimNb = nb.aimax_nonbrand || {};
    const nbTermsAll = nb.nonbrand_terms_table || [];
    const aimNbAll = nb.aimax_nonbrand_table || [];

    const hasNbAds = allAds.filter(a => a.has_nonbrand);
    const list = allAds.filter(a => {
      if (ui.rsaFilter === 'has_nb') return a.has_nonbrand;
      if (ui.rsaFilter === 'weak') return a.strength_tone === 'neg' || a.strength_tone === 'warn';
      if (ui.rsaFilter === 'low_cov') return a.h_active < 12 || a.d_active < 4;
      if (ui.rsaFilter === 'strong') return a.strength_tone === 'pos' || a.strength_tone === 'info';
      return true;
    });

    const q = (ui.rsaQ || '').toLowerCase();
    const fNbTerms = nbTermsAll.filter(t => {
      if (ui.nbType !== 'ALL' && t.type !== ui.nbType) return false;
      if (q && !(t.term + ' ' + t.campaign + ' ' + t.type).toLowerCase().includes(q)) return false;
      return true;
    });
    const fAimNb = aimNbAll.filter(r => {
      if (ui.nbType !== 'ALL' && r.type !== ui.nbType) return false;
      if (q && !(r.term + ' ' + r.headline + ' ' + r.lp + ' ' + r.campaign).toLowerCase().includes(q)) return false;
      return true;
    });

    const stNbTotSpend = (stNb.spend || 0) + (stComp.spend || 0);
    const stNbTotCnt = (stNb.cnt || 0) + (stComp.cnt || 0);

    root.innerHTML = `
      <div class="stack">
        <!-- Brand vs Non-Brand Search RSA Performance Strip -->
        <div class="grid-4">
          <div class="kpi-card" style="cursor:pointer" data-rsaquick="all">
            <div class="kpi-label"><span>搜索品牌词表现</span><span class="pill pill-pos">ROAS ${A.fmtRoas(stB.roas || kwB.roas)}</span></div>
            <div class="kpi-val pos">${A.fmtUsd(kwB.spend || 0)}</div>
            <div class="kpi-sub">关键词 ${A.fmtRoas(kwB.roas)} · 披露搜索词 CTR <b>${A.fmtPct(stB.ctr, 1)}</b> / CVR ${A.fmtPct(stB.cvr, 2)}</div>
          </div>
          <div class="kpi-card" style="cursor:pointer;border-color:var(--warn-border)" data-rsaquick="has_nb">
            <div class="kpi-label"><span>非品牌关键词 (全量)</span><span class="pill pill-warn">${kwNb.cnt || 0} 词 · ${hasNbAds.length} RSA</span></div>
            <div class="kpi-val warn">${A.fmtUsd(kwNb.spend || 0)} <span class="muted" style="font-size:13px;font-weight:600">ROAS ${A.fmtRoas(kwNb.roas)}</span></div>
            <div class="kpi-sub">共 ${A.fmtNum(kwNb.conv, 1)} 单 · CTR ${A.fmtPct(kwNb.ctr, 2)} · 点击筛选含非品牌 RSA</div>
          </div>
          <div class="kpi-card" style="cursor:pointer;border-color:var(--neg-border)" data-rsaquick="nb_terms">
            <div class="kpi-label"><span>非品牌搜索字词 (披露)</span><span class="pill pill-neg">0 转化 · ${stNbTotCnt} 词</span></div>
            <div class="kpi-val neg">${A.fmtUsd(stNbTotSpend)}</div>
            <div class="kpi-sub">核心词 ${A.fmtUsd(stNb.spend || 0)} + 竞品词 ${A.fmtUsd(stComp.spend || 0)} · 点击查看明细</div>
          </div>
          <div class="kpi-card" style="cursor:pointer;border-color:var(--neg-border)" data-rsaquick="aimax_nb">
            <div class="kpi-label"><span>AI Max 非品牌词×标题</span><span class="pill pill-neg">${aimNb.cnt || 0} 组 · 0.00x</span></div>
            <div class="kpi-val neg">${A.fmtUsd(aimNb.spend || 0)}</div>
            <div class="kpi-sub">对比 AI Max 品牌词 <b>${A.fmtRoas(aimB.roas)}</b>（${A.fmtUsd(aimB.spend || 0)}）</div>
          </div>
        </div>

        ${(() => {
          const topNbAd = [...hasNbAds].sort((a, b) => (b.brand_split?.kw_nb_spend || 0) - (a.brand_split?.kw_nb_spend || 0))[0];
          const zeroNbAds = hasNbAds.filter(a => (a.brand_split?.kw_nb_spend || 0) >= 100 && (a.brand_split?.kw_nb_conv || 0) === 0);
          const tb = topNbAd?.brand_split || {};
          return `<div class="callout warn">
            <strong>品牌词 vs 非品牌词核心诊断：</strong>
            剔除品牌词后，搜索广告非品牌流量整体承压——全量非品牌关键词花费 <b>${A.fmtUsd(kwNb.spend || 0)}</b>（ROAS <b>${A.fmtRoas(kwNb.roas)}</b>，对比品牌词 <b>${A.fmtRoas(kwB.roas)}</b>）。
            ${topNbAd ? `其中 <b>${A.esc(topNbAd.campaign)}</b> 表面总 ROAS ${A.fmtRoas(topNbAd.roas)}，但拆解后品牌词仅花 <b>${A.fmtUsd(tb.kw_brand_spend)}</b>（${A.fmtRoas(tb.kw_brand_roas)}），真正的非品牌词（<b>${A.fmtUsd(tb.kw_nb_spend)}，占 ${tb.kw_nb_pct}%</b>）实测 ROAS 仅 <b>${A.fmtRoas(tb.kw_nb_roas)}</b>${(tb.aimax_nb_spend || 0) > 0 ? `，且 AI Max 非品牌扩量消耗 <b>${A.fmtUsd(tb.aimax_nb_spend)}</b>（${tb.aimax_nb_cnt} 组，ROAS ${A.fmtRoas(tb.aimax_nb_roas)}）` : ''}。` : ''}
            ${zeroNbAds.length ? `另有 <b>${zeroNbAds.length} 个混投/非品牌 RSA</b>（${zeroNbAds.map(x => A.esc(x.ad_group)).join('、')}）非品牌词零转化，需拆分独立非品牌系列并补全否词。` : ''}
          </div>`;
        })()}

        <div class="callout">
          <strong>口径与 API 边界说明：</strong>${A.esc(nb.disclosure || rsa.api_note || '')}
        </div>

        <div class="panel">
          <div class="panel-head">
            <div class="seg-tabs">
              <button class="seg-tab ${ui.rsaTab === 'ads' ? 'active' : ''}" data-rsatab="ads">RSA 层级诊断 &amp; 品牌/非品牌拆解 (${allAds.length})</button>
              <button class="seg-tab ${ui.rsaTab === 'nb_terms' ? 'active' : ''}" data-rsatab="nb_terms">搜索 RSA 非品牌字词表现 (${nbTermsAll.length})</button>
              <button class="seg-tab ${ui.rsaTab === 'aimax_nb' ? 'active' : ''}" data-rsatab="aimax_nb">AI Max 非品牌词 × 动态标题 (${aimNbAll.length})</button>
            </div>
            <div class="panel-tools">
              ${ui.rsaTab === 'ads' ? `
                <div class="seg-tabs">
                  <button class="seg-tab ${ui.rsaFilter === 'ALL' ? 'active' : ''}" data-rsaf="ALL">全部 (${allAds.length})</button>
                  <button class="seg-tab ${ui.rsaFilter === 'has_nb' ? 'active' : ''}" data-rsaf="has_nb">含非品牌词 (${hasNbAds.length})</button>
                  <button class="seg-tab ${ui.rsaFilter === 'weak' ? 'active' : ''}" data-rsaf="weak">偏弱/待优化</button>
                  <button class="seg-tab ${ui.rsaFilter === 'low_cov' ? 'active' : ''}" data-rsaf="low_cov">槽位未满</button>
                  <button class="seg-tab ${ui.rsaFilter === 'strong' ? 'active' : ''}" data-rsaf="strong">优秀/良好</button>
                </div>
              ` : `
                <input id="gRsaQ" class="input input-xs" style="width:165px" placeholder="搜索非品牌词/标题/系列..." value="${A.esc(ui.rsaQ)}" />
                <select id="gNbType" class="input input-xs">
                  <option value="ALL" ${ui.nbType === 'ALL' ? 'selected' : ''}>全部非品牌 (核心+竞品)</option>
                  <option value="非品牌核心词" ${ui.nbType === '非品牌核心词' ? 'selected' : ''}>仅非品牌核心词</option>
                  <option value="竞品词" ${ui.nbType === '竞品词' ? 'selected' : ''}>仅竞品/错拼词</option>
                </select>
                ${ui.rsaTab === 'nb_terms' ? `<button id="btnCopyNbNeg" class="btn btn-sm btn-primary">复制非品牌零转否词</button>` : ''}
              `}
            </div>
          </div>

          <div class="table-wrap">
            ${ui.rsaTab === 'ads' ? `
              <table class="dt compact">
                <thead>
                  <tr>
                    <th>RSA 广告组 / 所属系列</th>
                    <th>综合效力 / 流量纯度</th>
                    <th class="num">标题·描述</th>
                    <th class="num">CTR / CVR</th>
                    <th class="num">总花费 / 总 ROAS</th>
                    <th class="num">非品牌关键词 (花费·占比·ROAS)</th>
                    <th class="num">非品牌搜索词 (花费·词数)</th>
                    <th>低效文案与优化动作</th>
                  </tr>
                </thead>
                <tbody>
                  ${list.map(a => {
                    const sCls = a.strength_tone === 'pos' ? 'pill-pos' : a.strength_tone === 'info' ? 'pill-info' : a.strength_tone === 'warn' ? 'pill-warn' : 'pill-neg';
                    const pCls = a.purity_tone === 'pos' ? 'pill-pos' : a.purity_tone === 'info' ? 'pill-info' : a.purity_tone === 'warn' ? 'pill-warn' : 'pill-neutral';
                    const bs = a.brand_split || {};
                    const hExtra = a.h_total > 15 ? `<div class="muted" style="font-size:9.5px">含历史${a.h_total}</div>` : '';
                    return `<tr class="clickable" data-open-rsa="${A.esc(a.ad_id)}">
                      <td style="max-width:215px;white-space:normal">
                        <strong>${A.esc(a.ad_group)}</strong> <span class="mono muted" style="font-size:10px">#${A.esc(a.ad_id.slice(-6))}</span>
                        <div class="muted trunc" style="font-size:10px" title="${A.esc(a.campaign)}">${A.esc(a.campaign)}</div>
                      </td>
                      <td style="white-space:nowrap">
                        <span class="pill ${sCls}" style="font-size:10px">${A.esc(a.strength)}</span>
                        <div style="margin-top:3px"><span class="pill ${pCls}" style="font-size:9.5px;padding:0 5px">${A.esc(a.traffic_purity || '纯品牌词')}</span></div>
                      </td>
                      <td class="num">
                        <strong class="${a.h_active < 10 ? 'neg' : a.h_active >= 13 ? 'pos' : ''}">${a.h_active}/15</strong> · <span class="${a.d_active < 4 ? 'warn' : 'pos'}">${a.d_active}/4</span>
                        ${hExtra}
                      </td>
                      <td class="num"><strong>${A.fmtPct(a.ctr, 2)}</strong><div class="muted" style="font-size:10px">CVR ${A.fmtPct(a.cvr, 2)}</div></td>
                      <td class="num"><strong>${A.fmtUsd(a.spend)}</strong><div class="${a.roas >= 5 ? 'pos' : a.roas < 2 && a.spend >= 150 ? 'neg' : 'muted'}" style="font-size:10.5px;font-weight:700">${A.fmtRoas(a.roas)} · ${A.fmtNum(a.conv, 1)}单</div></td>
                      <td class="num">
                        ${(bs.kw_nb_spend || 0) > 0
                          ? `<strong>${A.fmtUsd(bs.kw_nb_spend)}</strong> <span class="muted" style="font-size:10px">(${bs.kw_nb_pct}%)</span>
                             <div class="${(bs.kw_nb_roas || 0) < 3 ? 'neg' : 'pos'}" style="font-size:10.5px;font-weight:700">ROAS ${A.fmtRoas(bs.kw_nb_roas)} · ${A.fmtNum(bs.kw_nb_conv, 1)}单</div>`
                          : '<span class="muted">0% (纯品牌词)</span>'}
                      </td>
                      <td class="num">
                        ${(bs.st_nb_spend || 0) > 0
                          ? `<strong class="neg">${A.fmtUsd(bs.st_nb_spend)}</strong>
                             <div class="muted" style="font-size:10px">${bs.st_nb_cnt} 词 · ${A.fmtRoas(bs.st_nb_roas)}${(bs.aimax_nb_spend || 0) > 0 ? ` · AIMax ${A.fmtUsd(bs.aimax_nb_spend)}` : ''}</div>`
                          : '<span class="muted">—</span>'}
                      </td>
                      <td style="max-width:230px;white-space:normal;font-size:11px;line-height:1.4">
                        ${a.low_copy_cnt > 0 ? `<span class="pill pill-neg" style="font-size:9.5px;padding:0 5px;margin-right:3px">${a.low_copy_cnt} 低效文案</span>` : ''}
                        <span>${A.esc(a.diagnosis)}</span>
                        <div style="color:var(--brand);font-weight:600;margin-top:2px">点开看文案与非品牌词 →</div>
                      </td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            ` : ui.rsaTab === 'nb_terms' ? `
              <table class="dt compact">
                <thead>
                  <tr>
                    <th>非品牌搜索词 (Search 渠道原生)</th>
                    <th>词类</th>
                    <th>触发搜索系列</th>
                    <th class="num">花费</th>
                    <th class="num">曝光 / 点击</th>
                    <th class="num">CTR / CPC</th>
                    <th class="num">转化 / ROAS</th>
                    <th>优化建议</th>
                  </tr>
                </thead>
                <tbody>
                  ${fNbTerms.map(t => {
                    const isBrandCamp = t.campaign.includes('品牌') || t.campaign.includes('Brand');
                    const act = t.type === '竞品词'
                      ? '<span class="pill pill-neg" style="font-size:10px">加否(竞品/错拼)</span>'
                      : isBrandCamp && t.spend >= 10
                        ? '<span class="pill pill-neg" style="font-size:10px">品牌系列泄漏→否词</span>'
                        : t.spend >= 15 && t.conv === 0
                          ? '<span class="pill pill-warn" style="font-size:10px">高花零转→拆专组或否</span>'
                          : '<span class="pill pill-neutral" style="font-size:10px">观察/长尾词</span>';
                    return `<tr>
                      <td><strong>${A.esc(t.term)}</strong></td>
                      <td><span class="pill ${t.type === '竞品词' ? 'pill-warn' : 'pill-info'}" style="font-size:10px">${A.esc(t.type)}</span></td>
                      <td style="max-width:250px;white-space:normal;font-size:11px" class="muted">${A.esc(t.campaign)}</td>
                      <td class="num"><strong class="${t.spend >= 15 && t.conv === 0 ? 'neg' : ''}">${A.fmtUsd(t.spend, 2)}</strong></td>
                      <td class="num">${A.fmtNum(t.imp)}<div class="muted" style="font-size:10px">${A.fmtNum(t.clicks)} 点击</div></td>
                      <td class="num">${A.fmtPct(t.ctr, 1)}<div class="muted" style="font-size:10px">${t.cpc != null ? A.fmtUsd(t.cpc, 2) : '—'}</div></td>
                      <td class="num">${A.fmtNum(t.conv, 1)}<div class="muted" style="font-size:10px">${A.fmtRoas(t.roas)}</div></td>
                      <td>${act}</td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            ` : `
              <table class="dt compact">
                <thead>
                  <tr>
                    <th>非品牌搜索词</th>
                    <th>词类</th>
                    <th>AI Max 动态生成 / 匹配标题</th>
                    <th>落地页路径</th>
                    <th class="num">花费</th>
                    <th class="num">曝光 / 点击</th>
                    <th class="num">转化 / ROAS</th>
                  </tr>
                </thead>
                <tbody>
                  ${fAimNb.map(r => `<tr>
                    <td style="max-width:190px;white-space:normal"><strong>${A.esc(r.term)}</strong><div class="muted" style="font-size:10px">${A.esc(r.campaign.slice(0, 32))}</div></td>
                    <td><span class="pill ${r.type === '竞品词' ? 'pill-warn' : 'pill-info'}" style="font-size:10px">${A.esc(r.type)}</span></td>
                    <td style="max-width:280px;white-space:normal;font-size:11.5px">${A.esc(r.headline)}</td>
                    <td class="mono muted" style="max-width:170px"><span class="trunc" style="display:block" title="${A.esc(r.lp)}">${A.esc(r.lp)}</span></td>
                    <td class="num neg"><strong>${A.fmtUsd(r.spend, 2)}</strong></td>
                    <td class="num">${A.fmtNum(r.imp)} / ${A.fmtNum(r.clicks)}</td>
                    <td class="num">${A.fmtNum(r.conv, 1)}<div class="muted" style="font-size:10px">${A.fmtRoas(r.roas)}</div></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            `}
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-rsatab]').forEach(b => b.addEventListener('click', () => { ui.rsaTab = b.dataset.rsatab; renderRsaDiagnostics(root, state); }));
    root.querySelectorAll('[data-rsaf]').forEach(b => b.addEventListener('click', () => { ui.rsaFilter = b.dataset.rsaf; renderRsaDiagnostics(root, state); }));
    root.querySelectorAll('[data-rsaquick]').forEach(el => el.addEventListener('click', () => {
      const k = el.dataset.rsaquick;
      if (k === 'all') { ui.rsaTab = 'ads'; ui.rsaFilter = 'ALL'; }
      else if (k === 'has_nb') { ui.rsaTab = 'ads'; ui.rsaFilter = 'has_nb'; }
      else if (k === 'nb_terms') { ui.rsaTab = 'nb_terms'; }
      else if (k === 'aimax_nb') { ui.rsaTab = 'aimax_nb'; }
      renderRsaDiagnostics(root, state);
    }));
    root.querySelector('#gRsaQ')?.addEventListener('input', e => { ui.rsaQ = e.target.value; renderRsaDiagnostics(root, state); });
    root.querySelector('#gNbType')?.addEventListener('change', e => { ui.nbType = e.target.value; renderRsaDiagnostics(root, state); });
    root.querySelector('#btnCopyNbNeg')?.addEventListener('click', () => {
      const zero = fNbTerms.filter(t => t.spend > 0 && (t.conv || 0) === 0).map(t => t.term);
      navigator.clipboard?.writeText(zero.join('\n')).then(() => A.toast(`已复制 ${zero.length} 个搜索非品牌零转化词用于添加否词`));
    });
    root.querySelectorAll('[data-open-rsa]').forEach(tr => tr.addEventListener('click', () => {
      const adObj = allAds.find(x => x.ad_id === tr.dataset.openRsa);
      if (adObj) openRsaModal(adObj);
    }));
  }

  function openRsaModal(a) {
    const A = DellaApp;
    const allCopies = [...(a.headlines || []), ...(a.descriptions || [])];
    const lowCopies = allCopies.filter(x => x.verdict && x.verdict.startsWith('低效'));
    const bs = a.brand_split || {};
    const nbKws = bs.top_nb_kws || [];
    const nbTerms = bs.top_nb_terms || [];
    const nbAimax = bs.top_aimax_nb || [];

    const renderCopyTable = (items, title) => `
      <div class="panel">
        <div class="panel-head">
          <div><h3 class="panel-title">${title}（共 ${items.length} 条 · 本广告均值 CTR ${A.fmtPct(a.bench_ctr, 2)}）</h3></div>
        </div>
        <div class="table-wrap" style="max-height:260px;overflow-y:auto">
          <table class="dt compact">
            <thead><tr><th>文案内容</th><th class="num">曝光</th><th class="num">点击</th><th class="num">CTR</th><th class="num">CVR</th><th class="num">关联花费</th><th class="num">ROAS</th><th class="num">活跃天</th><th>诊断</th></tr></thead>
            <tbody>
              ${items.map(it => {
                const vCls = it.verdict.startsWith('低效') ? 'pill-neg' : it.verdict === '高点击标杆' ? 'pill-pos' : 'pill-neutral';
                return `<tr>
                  <td style="max-width:290px;white-space:normal"><strong>${A.esc(it.text)}</strong></td>
                  <td class="num">${A.fmtNum(it.imp)}</td>
                  <td class="num">${A.fmtNum(it.clicks)}</td>
                  <td class="num ${it.verdict.includes('低CTR') ? 'neg' : it.verdict === '高点击标杆' ? 'pos' : ''}"><strong>${A.fmtPct(it.ctr, 2)}</strong></td>
                  <td class="num">${A.fmtPct(it.cvr, 2)}</td>
                  <td class="num">${A.fmtUsd(it.spend)}</td>
                  <td class="num">${A.fmtRoas(it.roas)}</td>
                  <td class="num">${it.days}d</td>
                  <td><span class="pill ${vCls}" style="font-size:10px;padding:1px 5px">${A.esc(it.verdict)}</span></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const nbSection = a.has_nonbrand ? `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h3 class="panel-title">品牌词 vs 非品牌词实测拆解（${A.esc(a.traffic_purity || '')}）</h3>
            <div class="panel-sub">剔除品牌词光环，看清该 RSA 在非品牌关键词与搜索字词上的真实转化效率</div>
          </div>
        </div>
        <div class="panel-body">
          <div class="grid-4" style="margin-bottom:12px">
            <div class="kpi-card"><div class="kpi-label">品牌关键词</div><div class="kpi-val pos" style="font-size:16px">${A.fmtUsd(bs.kw_brand_spend || 0)}</div><div class="kpi-sub">ROAS <b>${A.fmtRoas(bs.kw_brand_roas)}</b> · ${A.fmtNum(bs.kw_brand_conv, 1)} 单</div></div>
            <div class="kpi-card"><div class="kpi-label">非品牌关键词</div><div class="kpi-val ${(bs.kw_nb_roas || 0) < 3 && (bs.kw_nb_spend || 0) > 0 ? 'neg' : ''}" style="font-size:16px">${A.fmtUsd(bs.kw_nb_spend || 0)} (${bs.kw_nb_pct || 0}%)</div><div class="kpi-sub">ROAS <b>${A.fmtRoas(bs.kw_nb_roas)}</b> · ${A.fmtNum(bs.kw_nb_conv, 1)} 单</div></div>
            <div class="kpi-card"><div class="kpi-label">触发非品牌搜索词</div><div class="kpi-val neg" style="font-size:16px">${A.fmtUsd(bs.st_nb_spend || 0)}</div><div class="kpi-sub">${bs.st_nb_cnt || 0} 词 · ROAS ${A.fmtRoas(bs.st_nb_roas)}</div></div>
            <div class="kpi-card"><div class="kpi-label">AI Max 非品牌扩量</div><div class="kpi-val ${(bs.aimax_nb_spend || 0) > 0 ? 'neg' : 'muted'}" style="font-size:16px">${A.fmtUsd(bs.aimax_nb_spend || 0)}</div><div class="kpi-sub">${bs.aimax_nb_cnt || 0} 组词×标题 · ROAS ${A.fmtRoas(bs.aimax_nb_roas)}</div></div>
          </div>
          ${nbKws.length ? `
            <div style="font-size:12px;font-weight:700;margin-bottom:6px">本广告组非品牌关键词 (${nbKws.length})</div>
            <div class="table-wrap" style="margin-bottom:10px;border:1px solid var(--border);border-radius:7px">
              <table class="dt compact">
                <thead><tr><th>非品牌关键词</th><th>匹配</th><th class="num">花费</th><th class="num">点击 / CTR</th><th class="num">转化 / ROAS</th><th>质量分 / 瓶颈</th></tr></thead>
                <tbody>
                  ${nbKws.map(k => `<tr>
                    <td><strong>${A.esc(k.keyword)}</strong></td>
                    <td><span class="pill pill-neutral" style="font-size:10px">${A.esc(k.match)}</span></td>
                    <td class="num"><strong>${A.fmtUsd(k.spend)}</strong></td>
                    <td class="num">${k.clicks} (${A.fmtPct(k.ctr, 1)})</td>
                    <td class="num">${A.fmtNum(k.conv, 1)} / <b>${A.fmtRoas(k.roas)}</b></td>
                    <td>${k.qs != null ? `${k.qs}/10 · ` : ''}${A.esc(k.qs_bottleneck || '—')}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}
          ${nbTerms.length ? `
            <div style="font-size:12px;font-weight:700;margin-bottom:6px">触发的 Top 非品牌/竞品搜索词 (${nbTerms.length})</div>
            <div class="table-wrap" style="border:1px solid var(--border);border-radius:7px">
              <table class="dt compact">
                <thead><tr><th>非品牌搜索词</th><th>词类</th><th class="num">花费</th><th class="num">曝光 / 点击</th><th class="num">转化 / ROAS</th></tr></thead>
                <tbody>
                  ${nbTerms.map(t => `<tr>
                    <td><strong>${A.esc(t.term)}</strong></td>
                    <td><span class="pill ${t.type === '竞品词' ? 'pill-warn' : 'pill-info'}" style="font-size:10px">${A.esc(t.type)}</span></td>
                    <td class="num neg"><strong>${A.fmtUsd(t.spend, 2)}</strong></td>
                    <td class="num">${t.imp} / ${t.clicks}</td>
                    <td class="num">${A.fmtNum(t.conv, 1)} / ${A.fmtRoas(t.roas)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}
          ${nbAimax.length ? `
            <div style="font-size:12px;font-weight:700;margin:10px 0 6px">AI Max 非品牌词 × 动态标题 Top ${nbAimax.length}</div>
            <div class="table-wrap" style="border:1px solid var(--border);border-radius:7px">
              <table class="dt compact">
                <thead><tr><th>非品牌搜索词</th><th>AI Max 匹配标题</th><th class="num">花费</th><th class="num">转化</th></tr></thead>
                <tbody>
                  ${nbAimax.map(r => `<tr>
                    <td><strong>${A.esc(r.term)}</strong></td>
                    <td style="font-size:11px">${A.esc(r.headline)}</td>
                    <td class="num neg"><strong>${A.fmtUsd(r.spend, 2)}</strong></td>
                    <td class="num">${A.fmtNum(r.conv, 1)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}
        </div>
      </div>
    ` : '';

    const body = `
      <div class="stack">
        <div class="callout ${a.strength_tone}">
          <strong>综合效力【${A.esc(a.strength)}】· 流量纯度【${A.esc(a.traffic_purity || '纯品牌词')}】· 诊断结论：</strong>${A.esc(a.diagnosis)}
          ${lowCopies.length ? `<button id="btnCopyWeakRsa" class="btn btn-xs" style="margin-left:10px">复制 ${lowCopies.length} 条低效文案</button>` : ''}
        </div>
        <div class="grid-4">
          <div class="kpi-card"><div class="kpi-label">标题 / 描述覆盖</div><div class="kpi-val" style="font-size:18px">${a.h_active}/15 · ${a.d_active}/4</div><div class="kpi-sub">槽位覆盖度 ${a.cov_pct}%</div></div>
          <div class="kpi-card"><div class="kpi-label">CTR / CVR</div><div class="kpi-val" style="font-size:18px">${A.fmtPct(a.ctr, 2)} / ${A.fmtPct(a.cvr, 2)}</div><div class="kpi-sub">点击 ${A.fmtNum(a.clicks)} · 转化 ${A.fmtNum(a.conv, 1)}</div></div>
          <div class="kpi-card"><div class="kpi-label">总 ROAS / 非品牌 ROAS</div><div class="kpi-val" style="font-size:18px">${A.fmtRoas(a.roas)} / <span class="${(bs.kw_nb_spend || 0) > 0 && (bs.kw_nb_roas || 0) < 3 ? 'neg' : 'muted'}">${(bs.kw_nb_spend || 0) > 0 ? A.fmtRoas(bs.kw_nb_roas) : '—'}</span></div><div class="kpi-sub">非品牌关键词占比 ${bs.kw_nb_pct || 0}%</div></div>
          <div class="kpi-card"><div class="kpi-label">定位低效文案</div><div class="kpi-val ${lowCopies.length ? 'neg' : 'pos'}" style="font-size:18px">${lowCopies.length} 条</div><div class="kpi-sub">对比本广告基准 CTR ${A.fmtPct(a.bench_ctr, 2)}</div></div>
        </div>
        ${nbSection}
        ${renderCopyTable(a.headlines || [], '标题 Headlines 逐条表现')}
        ${renderCopyTable(a.descriptions || [], '描述 Descriptions 逐条表现')}
      </div>
    `;

    A.openModal(
      `RSA 诊断 · ${a.ad_group} (Ad #${a.ad_id})`,
      `系列：${a.campaign}`,
      body,
      el => {
        el.querySelector('#btnCopyWeakRsa')?.addEventListener('click', () => {
          const txt = lowCopies.map(x => `[${x.type}|${x.verdict}|CTR ${x.ctr}%] ${x.text}`).join('\n');
          navigator.clipboard?.writeText(txt).then(() => A.toast(`已复制 ${lowCopies.length} 条低效文案`));
        });
      }
    );
  }

  /* ---------- 06. Feed 与 GMC 价格分析 ---------- */
  function renderFeed(root, state) {
    const A = DellaApp;
    const F = state.data.google.feed || {};
    const dist = F.position_dist || {};
    const items = (F.items || []).filter(it => ui.feedPos === 'ALL' || it.position === ui.feedPos);

    root.innerHTML = `
      <div class="stack">
        <div class="grid-4">
          <div class="kpi-card">
            <div class="kpi-label">Shopify 在售商品 / Feed 覆盖率</div>
            <div class="kpi-val">${A.fmtPct(F.coverage_pct, 1)}</div>
            <div class="kpi-sub">活跃投放 ${F.served_shopping_skus} / Shopify 在售 ${F.shopify_active_products} 款</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">GMC 价格竞争力监控 SKU</div>
            <div class="kpi-val">${F.gmc_priced_skus}</div>
            <div class="kpi-sub">GMC ID: ${A.esc(F.merchant_id)} · ${A.esc(F.report_date)}</div>
          </div>
          <div class="kpi-card" style="border-color:var(--warn-border)">
            <div class="kpi-label"><span class="warn">高于市场基准价（曝光受限风险）</span></div>
            <div class="kpi-val warn">${dist.ABOVE_BENCHMARK || 0} 款</div>
            <div class="kpi-sub">持平 ${dist.AT_BENCHMARK || 0} 款 · 低于基准（优势） ${dist.BELOW_BENCHMARK || 0} 款</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">近期竞品降价事件监控</div>
            <div class="kpi-val">${(F.price_drops || []).length} 起</div>
            <div class="kpi-sub">覆盖 MrCool / Costway / Senville 等</div>
          </div>
        </div>

        <div class="callout warn">
          <strong>Feed 覆盖与曝光不足诊断：</strong>
          Shopify 在售商品共 <b>${F.shopify_active_products}</b> 款（含配件与多变体），当前 Google Shopping/PMax 有实际曝光记录约 <b>${F.served_shopping_skus}</b> 款；GMC <b>${dist.ABOVE_BENCHMARK || 0}</b> 款商品售价高于市场基准价，易导致 Shopping 竞价展示份额下降或「僵尸商品」零曝光。注：实时商品拒登原因明细需在 GMC 后台核对诊断页。
        </div>

        <div class="grid-2">
          <!-- Keyword SERP benchmark -->
          <div class="panel">
            <div class="panel-head"><div><h2 class="panel-title">核心大词 Google Shopping SERP 价格定位</h2><div class="panel-sub">对比 DELLA 最低价与市场中位价、均价及排名</div></div></div>
            <div class="table-wrap">
              <table class="dt">
                <thead><tr><th>核心大词</th><th class="num">DELLA 最佳排名</th><th class="num">DELLA 最低价</th><th class="num">市场中位价</th><th class="num">市场最低价</th><th class="num">降价竞品</th></tr></thead>
                <tbody>
                  ${(F.keyword_serp || []).map(k => `<tr>
                    <td><strong>${A.esc(k.keyword)}</strong></td>
                    <td class="num">${k.own_rank != null ? '#' + k.own_rank : '未进前页'}</td>
                    <td class="num"><strong>${A.fmtUsd(k.own_min)}</strong></td>
                    <td class="num">${A.fmtUsd(k.mkt_med)}</td>
                    <td class="num muted">${A.fmtUsd(k.mkt_min)}</td>
                    <td class="num">${k.price_drops > 0 ? `<span class="pill pill-warn">${k.price_drops}款降价</span>` : '0'}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Recent competitor price drops -->
          <div class="panel">
            <div class="panel-head"><div><h2 class="panel-title">近 24h 竞品 Shopping 降价预警</h2><div class="panel-sub">及时识别竞品促销对 DELLA Shopping CTR/CVR 的冲击</div></div></div>
            <div class="table-wrap">
              <table class="dt">
                <thead><tr><th>竞品</th><th>商品</th><th class="num">原价</th><th class="num">现价</th><th class="num">跌幅</th></tr></thead>
                <tbody>
                  ${(F.price_drops || []).map(d => `<tr>
                    <td><strong>${A.esc(d.competitor || '竞品')}</strong></td>
                    <td style="max-width:220px"><span class="trunc" style="display:block">${A.esc(d.title)}</span></td>
                    <td class="num muted">${A.fmtUsd(d.prev_price)}</td>
                    <td class="num"><strong>${A.fmtUsd(d.price)}</strong></td>
                    <td class="num neg"><strong>${d.drop_pct != null ? d.drop_pct.toFixed(1) + '%' : '—'}</strong></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- GMC Competitiveness Items -->
        <div class="panel">
          <div class="panel-head">
            <div><h2 class="panel-title">GMC 商品价格竞争力明细（${items.length} 款）</h2></div>
            <div class="panel-tools">
              <div class="seg-tabs">
                <button class="seg-tab ${ui.feedPos === 'ALL' ? 'active' : ''}" data-fpos="ALL">全部</button>
                <button class="seg-tab ${ui.feedPos === 'ABOVE_BENCHMARK' ? 'active' : ''}" data-fpos="ABOVE_BENCHMARK">高于基准 (${dist.ABOVE_BENCHMARK || 0})</button>
                <button class="seg-tab ${ui.feedPos === 'AT_BENCHMARK' ? 'active' : ''}" data-fpos="AT_BENCHMARK">持平 (${dist.AT_BENCHMARK || 0})</button>
                <button class="seg-tab ${ui.feedPos === 'BELOW_BENCHMARK' ? 'active' : ''}" data-fpos="BELOW_BENCHMARK">低于基准 (${dist.BELOW_BENCHMARK || 0})</button>
              </div>
            </div>
          </div>
          <div class="table-wrap">
            <table class="dt">
              <thead><tr><th>Offer ID</th><th>商品标题</th><th class="num">DELLA 报价</th><th class="num">GMC 基准价</th><th class="num">价差 %</th><th>价格定位</th></tr></thead>
              <tbody>
                ${items.slice(0, 60).map(it => {
                  const pCls = it.position === 'BELOW_BENCHMARK' ? 'pill-pos' : it.position === 'ABOVE_BENCHMARK' ? 'pill-neg' : 'pill-neutral';
                  return `<tr>
                    <td class="mono">${A.esc(it.offer_id)}</td>
                    <td style="max-width:340px"><span class="trunc" style="display:block">${A.esc(it.title)}</span></td>
                    <td class="num"><strong>${A.fmtUsd(it.price, 2)}</strong></td>
                    <td class="num">${A.fmtUsd(it.benchmark, 2)}</td>
                    <td class="num ${(it.diff_pct || 0) > 5 ? 'neg' : (it.diff_pct || 0) < -3 ? 'pos' : ''}">${it.diff_pct != null ? (it.diff_pct > 0 ? '+' : '') + it.diff_pct.toFixed(1) + '%' : '—'}</td>
                    <td><span class="pill ${pCls}">${A.esc(it.position)}</span></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-fpos]').forEach(b => b.addEventListener('click', () => { ui.feedPos = b.dataset.fpos; renderFeed(root, state); }));
  }

  /* ---------- 07. 地区与天气分析（美国51州 × NOAA气温/HDD/CDD） ---------- */
  function renderGeoWeather(root, state) {
    const A = DellaApp;
    const geo = state.data.google.geo || {};
    const states = geo.states || [];
    const fc = geo.weather_forecast || [];
    const top15 = states.slice(0, 15);

    root.innerHTML = `
      <div class="stack">
        <!-- Forecast Strip -->
        ${fc.length ? `
        <div class="panel">
          <div class="panel-head"><div><h2 class="panel-title">DELLA 订单加权全美气温未来预报（T+0 ~ T+3 · NOAA/Open-Meteo）</h2><div class="panel-sub">冬季重点关注 HDD65 采暖需求走高与寒潮州（Heat Pump 刚需上升）</div></div></div>
          <div class="panel-body">
            <div class="grid-4">
              ${fc.map(d => `
                <div class="kpi-card">
                  <div class="kpi-label"><span>${A.esc(d.day)}</span><span class="pill ${(d.anom_f || 0) < -3 ? 'pill-info' : (d.anom_f || 0) > 3 ? 'pill-warn' : 'pill-neutral'}">距平 ${d.anom_f != null ? (d.anom_f > 0 ? '+' : '') + d.anom_f + '°F' : '—'}</span></div>
                  <div class="kpi-val">${d.tavg_f != null ? d.tavg_f.toFixed(1) + '°F' : '—'}</div>
                  <div class="kpi-sub">HDD65 采暖指数 <b>${d.hdd ?? '—'}</b> · CDD ${d.cdd ?? 0}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>` : ''}

        <div class="grid-2">
          <div class="panel">
            <div class="panel-head"><div><h2 class="panel-title">Top 15 州 Google Ads 花费 vs 独立站净销售额</h2><div class="panel-sub">近 3 周 Google 分州花费与 12 月 MTD Shopify 收货州净销售对照</div></div></div>
            <div class="panel-body"><div id="gGeoBar" class="chart-box tall"></div></div>
          </div>
          <div class="panel">
            <div class="panel-head"><div><h2 class="panel-title">12 月全美加权气温 × 独立站销售额联动走势</h2><div class="panel-sub">验证降温/寒潮对 DELLA 热泵空调需求的滞后拉动效应</div></div></div>
            <div class="panel-body"><div id="gGeoWxTrend" class="chart-box tall"></div></div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div><h2 class="panel-title">美国 50 州 + DC 投放成本、独立站转化与实测天气全景表</h2><div class="panel-sub">广告花费/ROAS 口径为近 3 周闭周（12-07 ~ 12-27），天气为近 7 天 NOAA 实测均温与 HDD65 累计值</div></div>
            <div class="panel-tools"><button class="btn btn-sm btn-primary" onclick="DellaApp.nav('overview','geo_prod')">进入「地区 × BTU产品 × 仓存 × 利润」预算决策矩阵 →</button></div>
          </div>
          <div class="table-wrap">
            <table class="dt">
              <thead>
                <tr>
                  <th>州</th>
                  <th class="num">Google 花费</th>
                  <th class="num">Google 转化价值</th>
                  <th class="num">Google ROAS</th>
                  <th class="num">Google CPA</th>
                  <th class="num">Shopify 12月净销</th>
                  <th class="num">Shopify 订单</th>
                  <th class="num">站内 CVR</th>
                  <th class="num">近7日均温</th>
                  <th class="num">较常年距平</th>
                  <th class="num">7日 HDD65</th>
                  <th>冷暖信号</th>
                </tr>
              </thead>
              <tbody>
                ${states.map(s => {
                  const sig = s.cold_streak >= 2 || (s.delta_normal_f != null && s.delta_normal_f <= -5)
                    ? '<span class="pill pill-info">寒潮偏冷 · 制热刚需</span>'
                    : (s.heat_streak >= 2 || (s.tavg_f != null && s.tavg_f >= 70))
                      ? '<span class="pill pill-warn">温暖偏热 · 制冷需求</span>'
                      : '<span class="pill pill-neutral">常态气温</span>';
                  return `<tr>
                    <td><strong>${A.esc(s.state)}</strong> <span class="muted">${A.esc(s.name)}</span></td>
                    <td class="num"><strong>${A.fmtUsd(s.ad_spend)}</strong></td>
                    <td class="num">${A.fmtUsd(s.ad_val)}</td>
                    <td class="num ${s.ad_roas >= 5 ? 'pos' : s.ad_roas < 2.5 && s.ad_spend > 500 ? 'neg' : ''}"><strong>${A.fmtRoas(s.ad_roas)}</strong></td>
                    <td class="num">${s.ad_cpa != null ? A.fmtUsd(s.ad_cpa) : '—'}</td>
                    <td class="num"><strong>${A.fmtUsd(s.shop_sales)}</strong></td>
                    <td class="num">${s.shop_orders}</td>
                    <td class="num">${A.fmtPct(s.shop_cvr, 2)}</td>
                    <td class="num">${s.tavg_f != null ? s.tavg_f.toFixed(1) + '°F' : '—'}</td>
                    <td class="num ${(s.delta_normal_f || 0) < -3 ? 'pos' : ''}">${s.delta_normal_f != null ? (s.delta_normal_f > 0 ? '+' : '') + s.delta_normal_f.toFixed(1) + '°F' : '—'}</td>
                    <td class="num">${s.hdd_7d != null ? Math.round(s.hdd_7d) : '—'}</td>
                    <td>${sig}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    DellaCharts.renderHBar('gGeoBar', {
      labels: top15.map(s => `${s.state} ${s.name}`),
      values: top15.map(s => s.ad_spend),
      secondValues: top15.map(s => s.shop_sales),
      secondName: 'Shopify 净销',
      color: '#1a73e8',
      secondColor: '#059669',
      unit: '$',
    });

    const decRows = (state.data.daily || []).filter(r => r.d >= '2026-12-01' && r.wx_tavg != null);
    DellaCharts.renderTrend('gGeoWxTrend', {
      dates: decRows.map(r => r.d),
      bars: [{ name: '独立站净销', data: decRows.map(r => r.net_sales), color: 'rgba(37, 99, 235, 0.28)' }],
      lines: [
        { name: '全美订单加权均温 (°F)', data: decRows.map(r => r.wx_tavg), color: '#d97706', yAxisIndex: 1 },
        { name: 'HDD65 采暖需求', data: decRows.map(r => r.wx_hdd), color: '#0284c7', dashed: true, yAxisIndex: 1 },
      ],
      leftFmt: '$', rightFmt: 'n',
    });
  }

  /* ---------- 08. 落地页站内行为分析 ---------- */
  function renderLandingPages(root, state) {
    const A = DellaApp;
    const L = state.data.google.landing || {};
    const groups = L.groups || [];
    const pages = (L.pages || []).filter(p => {
      if (ui.lpFilter === 'risk') return p.is_risk || (p.spend >= 300 && p.roas < 2.0);
      if (ui.lpFilter === 'pdp') return p.path.includes('/products/');
      return true;
    });
    const riskSpend = groups.filter(g => g.is_risk).reduce((s, g) => s + (g.spend || 0), 0);

    root.innerHTML = `
      <div class="stack">
        <div class="grid-4">
          ${groups.slice(0, 3).map(g => `
            <div class="kpi-card">
              <div class="kpi-label"><span>${A.esc(g.role)}</span><span class="pill pill-neutral">${g.page_cnt} 页</span></div>
              <div class="kpi-val">${A.fmtUsd(g.spend)}</div>
              <div class="kpi-sub">ROAS <b>${A.fmtRoas(g.roas)}</b> · 转化 ${A.fmtNum(g.conv, 1)}</div>
            </div>
          `).join('')}
          <div class="kpi-card" style="border-color:var(--neg-border)">
            <div class="kpi-label"><span class="neg">非转化/客服/博客跑偏花费</span></div>
            <div class="kpi-val neg">${A.fmtUsd(riskSpend)}</div>
            <div class="kpi-sub">建议在 PMax 关闭 Final URL Expansion 或加 URL 排除</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div><h2 class="panel-title">Google Ads 去重落地页 × GA4 站内行为 × 售前咨询联动表（12月MTD）</h2><div class="panel-sub">一眼定位「广告点击贵、跳出率高、或售前选型/安装疑问集中导致转化卡顿」的落地页</div></div>
            <div class="panel-tools">
              <div class="seg-tabs">
                <button class="seg-tab ${ui.lpFilter === 'ALL' ? 'active' : ''}" data-lpf="ALL">全部落地页 (${(L.pages || []).length})</button>
                <button class="seg-tab ${ui.lpFilter === 'pdp' ? 'active' : ''}" data-lpf="pdp">仅商品页 PDP</button>
                <button class="seg-tab ${ui.lpFilter === 'risk' ? 'active' : ''}" data-lpf="risk">低效 / 跑偏预警</button>
              </div>
            </div>
          </div>
          <div class="table-wrap">
            <table class="dt">
              <thead>
                <tr>
                  <th>落地页路径</th>
                  <th>渠道</th>
                  <th class="num">去重花费</th>
                  <th class="num">广告点击</th>
                  <th class="num">ROAS</th>
                  <th class="num">GA4 会话</th>
                  <th class="num">GA4 跳出率</th>
                  <th class="num">GA4 加购</th>
                  <th class="num">售前咨询</th>
                  <th class="num">安装视频播放</th>
                  <th>诊断</th>
                </tr>
              </thead>
              <tbody>
                ${pages.map(p => {
                  const diag = p.is_risk
                    ? '<span class="pill pill-neg">跑偏非转化页</span>'
                    : p.roas < 2.5 && p.spend >= 400
                      ? '<span class="pill pill-warn">低效需优化</span>'
                      : (p.bounce_rate != null && p.bounce_rate > 65)
                        ? '<span class="pill pill-warn">高跳出承接弱</span>'
                        : '<span class="pill pill-pos">承接正常</span>';
                  return `<tr>
                    <td class="mono" style="max-width:270px"><strong class="trunc" style="display:block">${A.esc(p.path)}</strong></td>
                    <td class="muted" style="font-size:11px">${A.esc(p.channels)}</td>
                    <td class="num"><strong>${A.fmtUsd(p.spend)}</strong></td>
                    <td class="num">${A.fmtNum(p.clicks)}</td>
                    <td class="num ${p.roas >= 5 ? 'pos' : p.roas < 2.5 ? 'neg' : ''}"><strong>${A.fmtRoas(p.roas)}</strong></td>
                    <td class="num">${p.ga4_sessions ? A.fmtNum(p.ga4_sessions) : '—'}</td>
                    <td class="num ${(p.bounce_rate || 0) > 65 ? 'neg' : ''}">${p.bounce_rate != null ? A.fmtPct(p.bounce_rate, 1) : '—'}</td>
                    <td class="num">${p.atc_events ? A.fmtNum(p.atc_events) : '—'}</td>
                    <td class="num">${p.presale_q ? `<span class="pill pill-info">${p.presale_q}</span>` : '—'}</td>
                    <td class="num">${p.install_vid || '—'}</td>
                    <td>${diag}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-lpf]').forEach(b => b.addEventListener('click', () => { ui.lpFilter = b.dataset.lpf; renderLandingPages(root, state); }));
  }

  /* ---------- 09. 投放变更记录（调整预算、出价及结构后的效果复盘） ---------- */
  function renderChanges(root, state) {
    const A = DellaApp;
    const C = state.data.google.changes || {};
    const bdiffs = C.budget_diffs || [];
    const events = C.events || [];
    const withImpact = bdiffs.filter(x => x.impact);

    root.innerHTML = `
      <div class="stack">
        <div class="grid-4">
          <div class="kpi-card"><div class="kpi-label">近期操作审计事件</div><div class="kpi-val">${events.length}</div><div class="kpi-sub">11-25 ~ 12-29 美西时间</div></div>
          <div class="kpi-card"><div class="kpi-label">预算调整记录</div><div class="kpi-val">${bdiffs.length}</div><div class="kpi-sub">其中 ${withImpact.length} 次已具前后 7 日对比</div></div>
          <div class="kpi-card"><div class="kpi-label">调预算后 ROAS 提升</div><div class="kpi-val pos">${withImpact.filter(x => (x.impact.roas_delta || 0) > 0).length} 次</div><div class="kpi-sub">正向效果操作</div></div>
          <div class="kpi-card"><div class="kpi-label">调预算后 ROAS 下滑</div><div class="kpi-val neg">${withImpact.filter(x => (x.impact.roas_delta || 0) < -0.5).length} 次</div><div class="kpi-sub">需警惕过快加预算或 tROAS 突变</div></div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div class="seg-tabs">
              <button class="seg-tab ${ui.chgTab === 'budget' ? 'active' : ''}" data-chgtab="budget">预算调整前后效果复盘 (${bdiffs.length})</button>
              <button class="seg-tab ${ui.chgTab === 'log' ? 'active' : ''}" data-chgtab="log">全量操作变更日志 (${events.length})</button>
            </div>
          </div>
          <div class="table-wrap">
            ${ui.chgTab === 'budget' ? `
              <table class="dt">
                <thead>
                  <tr><th>变更日期</th><th>广告系列</th><th class="num">调整前日预算</th><th class="num">调整后日预算</th><th class="num">幅度</th><th class="num">前7日均花 → 后7日均花</th><th class="num">前7日 ROAS → 后7日 ROAS</th><th>效果判定</th></tr>
                </thead>
                <tbody>
                  ${bdiffs.map(b => {
                    const im = b.impact;
                    const verdict = !im
                      ? '<span class="pill pill-neutral">观察期不足</span>'
                      : im.roas_delta >= 0.3
                        ? '<span class="pill pill-pos">ROAS 提升</span>'
                        : im.roas_delta <= -0.8
                          ? '<span class="pill pill-neg">效率下滑</span>'
                          : '<span class="pill pill-info">基本持平</span>';
                    return `<tr>
                      <td class="mono">${A.esc(b.date)}</td>
                      <td style="max-width:260px"><strong class="trunc" style="display:block">${A.esc(b.campaign)}</strong></td>
                      <td class="num">${b.before_usd != null ? A.fmtUsd(b.before_usd) : '—'}</td>
                      <td class="num"><strong>${b.after_usd != null ? A.fmtUsd(b.after_usd) : '—'}</strong></td>
                      <td class="num">${b.delta_pct != null ? `<span class="delta ${b.delta_pct >= 0 ? 'up' : 'down'}">${b.delta_pct > 0 ? '+' : ''}${b.delta_pct.toFixed(0)}%</span>` : '—'}</td>
                      <td class="num mono">${im ? `${A.fmtUsd(im.before_daily_spend)} → ${A.fmtUsd(im.after_daily_spend)}` : '—'}</td>
                      <td class="num mono">${im ? `${A.fmtRoas(im.before_roas)} → <b>${A.fmtRoas(im.after_roas)}</b>` : '—'}</td>
                      <td>${verdict}</td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            ` : `
              <table class="dt">
                <thead><tr><th>操作时间 (PT)</th><th>操作人</th><th>资源类型</th><th>操作</th><th>关联系列</th><th>变更字段</th></tr></thead>
                <tbody>
                  ${events.map(e => `<tr>
                    <td class="mono">${A.esc(e.time)}</td>
                    <td><span class="pill pill-neutral">${A.esc(e.operator)}</span></td>
                    <td>${A.esc(e.resource)}</td>
                    <td><strong>${A.esc(e.op)}</strong></td>
                    <td style="max-width:240px"><span class="trunc" style="display:block">${A.esc(e.campaign)}</span></td>
                    <td class="mono muted" style="max-width:220px"><span class="trunc" style="display:block">${A.esc(e.fields)}</span></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            `}
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-chgtab]').forEach(b => b.addEventListener('click', () => { ui.chgTab = b.dataset.chgtab; renderChanges(root, state); }));
  }

  return { render };
})();
