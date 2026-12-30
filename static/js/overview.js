/* ==========================================================================
   Workspace 01: DELLA Shared Executive Overview & SKU 4-Quadrant Profit Matrix
   ========================================================================== */
window.DellaOverview = (() => {
  let skuState = { mode: 'google_live', quadrant: 'ALL', category: 'ALL', q: '', sort: 'ad_spend', dir: -1 };

  function render(root, state) {
    if (state.page === 'action_center') {
      window.DellaActionCenter.render(root, state);
    } else if (state.page === 'sku_quad') {
      renderSkuQuadrantPage(root, state);
    } else if (state.page === 'geo_prod') {
      window.DellaGeoProduct.render(root, state);
    } else {
      renderExecOverview(root, state);
    }
  }

  /* ---------- Page 01: 广告经营总览（7大模块） ---------- */
  function renderExecOverview(root, state) {
    const A = DellaApp;
    const cur = A.aggregateDaily();
    const prv = A.prevPeriodAgg();
    const cfg = state.cfg;
    const data = state.data;
    const buds = data.sys.daily_budgets || {};

    // Budget pacing calculation
    const isDec = state.dateEnd >= '2026-12-01';
    const monthDays = isDec ? 31 : 30;
    const elapsedDays = isDec ? Number(state.dateEnd.slice(8, 10)) : 30;
    const timePacePct = (elapsedDays / monthDays) * 100;
    const mtdSpend = isDec ? A.aggregateDaily('2026-12-01', state.dateEnd).tot_sp : cur.tot_sp;
    const budgetPacePct = cfg.monthBudget > 0 ? (mtdSpend / cfg.monthBudget) * 100 : 0;
    const avgDailySpend = cur.days > 0 ? cur.tot_sp / cur.days : 0;
    const dailyUtilPct = buds.total > 0 ? (avgDailySpend / buds.total) * 100 : 0;
    const targetAchievePct = cfg.targetRoas > 0 ? (cur.mer / cfg.targetRoas) * 100 : 0;

    // Growth & Incremental performance vs previous period
    const spGrowth = prv && prv.tot_sp > 0 ? ((cur.tot_sp - prv.tot_sp) / prv.tot_sp) * 100 : null;
    const salesGrowth = prv && prv.net_sales > 0 ? ((cur.net_sales - prv.net_sales) / prv.net_sales) * 100 : null;
    const dSpend = prv ? cur.tot_sp - prv.tot_sp : null;
    const dSales = prv ? cur.net_sales - prv.net_sales : null;
    const incRoas = dSpend && Math.abs(dSpend) > 500 ? dSales / dSpend : null;

    // Build 4-Question Decision Cards from live data
    const skus = data.overview.sku_matrix || [];
    const realSkus = skus.filter(x => x.ad_basis.includes('Google'));
    const q1Top = realSkus.filter(x => (x.quadrant === 'Q1' || x.quadrant === 'Q2') && (x.ad_spend || 0) >= 150).sort((a, b) => (b.est_post_ad_profit || 0) - (a.est_post_ad_profit || 0));
    const q4Bleed = realSkus.filter(x => x.quadrant === 'Q4').sort((a, b) => (a.est_post_ad_profit || 0) - (b.est_post_ad_profit || 0));
    const wasteTerms = data.google.search.waste || [];
    const wasteSum = wasteTerms.reduce((s, x) => s + (x.spend || 0), 0);
    const metaFatigueCnt = (data.meta.fatigue || []).filter(x => x.fatigue === '严重疲劳').length;
    const gScaleCamps = (data.google.campaigns || []).filter(c => c.status === 'ENABLED' && (c.roas || 0) >= cfg.googleTargetRoas && (c.spend || 0) >= 1500);

    const decisionHtml = A.renderDecisionStrip([
      {
        q: '1. 哪些广告赚钱？',
        tag: '盈利核心',
        tone: 'profit',
        metric: A.fmtUsd(cur.est_post_ad_profit),
        body: `全站 MER <b>${A.fmtRoas(cur.mer)}</b>（保本线 ${A.fmtRoas(cur.break_even_roas)}）。实投盈利标杆：<b>${A.esc(q1Top[0]?.sku || 'Multi-Zone')}</b>（ROAS ${A.fmtRoas(q1Top[0]?.actual_roas)} vs 保本 ${A.fmtRoas(q1Top[0]?.break_even_roas)}）。`,
        action: { ws: 'overview', page: 'sku_quad', label: '进入 SKU 四象限看盈利明细' },
      },
      {
        q: '2. 哪些广告可以放量？',
        tag: '放量机会',
        tone: 'scale',
        metric: `${gScaleCamps.length} 个 Google 系列 + ${q1Top.filter(x => x.quadrant === 'Q1').length} 款 Q1 SKU`,
        body: `Multi-Zone 高毛利款（保本仅 2.7–3.1x）及 <b>${A.esc((gScaleCamps[0]?.name || '').slice(0, 26))}</b>（ROAS ${A.fmtRoas(gScaleCamps[0]?.roas)}）仍有预算放量空间。`,
        action: { ws: 'google', page: 'g_campaigns', label: '查看 Google 放量候选系列' },
      },
      {
        q: '3. 哪些广告在浪费预算？',
        tag: '止损排查',
        tone: 'waste',
        metric: `${A.fmtUsd(wasteSum)} 零转词 + ${q4Bleed.length} 款亏损品`,
        body: `Google 高花零转词 ${wasteTerms.length} 个、Q4 低于保本线 SKU（如 <b>${A.esc(q4Bleed[0]?.sku || '—')}</b>），Meta 存在 <b>${metaFatigueCnt} 条严重疲劳素材</b>。`,
        action: { ws: 'google', page: 'g_search', label: '立即排查零转化浪费词' },
      },
      {
        q: '4. 下一阶段应该测试什么？',
        tag: '测试路线',
        tone: 'test',
        metric: `Q3 潜力品 ${realSkus.filter(x => x.quadrant === 'Q3').length} 款 · Meta 卖点迭代`,
        body: `优先修复高毛利低转 Q3 品落地页（如 <b>${A.esc(realSkus.find(x => x.quadrant === 'Q3')?.sku || '—')}</b>），并在 Meta 扩测「UGC/产品演示 × 节能/制热」高留存组合。`,
        action: { ws: 'meta', page: 'm_selling', label: '进入 Meta 卖点矩阵定选题' },
      },
    ]);

    // 7 Executive Modules Grid
    const paceCls = budgetPacePct > timePacePct + 10 ? 'warn' : budgetPacePct < timePacePct - 15 ? 'warn' : 'pos';
    const modulesHtml = `
      <section class="module-grid">
        <!-- 1. 预算管理 -->
        <div class="module-card">
          <div class="module-head">
            <span class="module-name">01 · 预算管理</span>
            <span class="pill ${paceCls === 'pos' ? 'pill-pos' : 'pill-warn'}">时间进度 ${timePacePct.toFixed(0)}%</span>
          </div>
          <div class="module-metrics">
            <div>
              <div class="m-item-label">当前启用日预算合计</div>
              <div class="m-item-val">${A.fmtUsd(buds.total)}</div>
              <div class="m-item-sub">Google ${A.fmtUsd(buds.google)} · Meta ${A.fmtUsd(buds.meta)}</div>
            </div>
            <div>
              <div class="m-item-label">区间实际花费</div>
              <div class="m-item-val">${A.fmtUsd(cur.tot_sp)} ${prv ? A.fmtDelta(cur.tot_sp, prv.tot_sp) : ''}</div>
              <div class="m-item-sub">日均花费 ${A.fmtUsd(avgDailySpend)}</div>
            </div>
            <div>
              <div class="m-item-label">日预算消耗率</div>
              <div class="m-item-val">${A.fmtPct(dailyUtilPct)}</div>
              <div class="m-item-sub">日均实际 ÷ 启用日预算</div>
            </div>
            <div>
              <div class="m-item-label">月度预算进度</div>
              <div class="m-item-val">${A.fmtPct(budgetPacePct)}</div>
              <div class="m-item-sub">目标 ${A.fmtUsd(cfg.monthBudget)}（已花 ${A.fmtUsd(mtdSpend)}）</div>
            </div>
          </div>
          <div class="progress-track" title="黑线为当月自然时间进度">
            <div class="progress-fill ${paceCls}" style="width:${Math.min(100, budgetPacePct).toFixed(1)}%"></div>
            <div class="progress-marker" style="left:${Math.min(100, timePacePct).toFixed(1)}%"></div>
          </div>
        </div>

        <!-- 2. 流量成本 -->
        <div class="module-card">
          <div class="module-head">
            <span class="module-name">02 · 流量成本</span>
            <span class="pill pill-neutral">全渠道汇总</span>
          </div>
          <div class="module-metrics">
            <div>
              <div class="m-item-label">综合 CPM</div>
              <div class="m-item-val">${A.fmtUsd(cur.cpm, 2)} ${prv ? A.fmtDelta(cur.cpm, prv.cpm, { invert: true }) : ''}</div>
              <div class="m-item-sub">G ${A.fmtUsd(cur.g_cpm, 2)} · M ${A.fmtUsd(cur.m_cpm, 2)}</div>
            </div>
            <div>
              <div class="m-item-label">综合 CPC</div>
              <div class="m-item-val">${A.fmtUsd(cur.cpc, 2)} ${prv ? A.fmtDelta(cur.cpc, prv.cpc, { invert: true }) : ''}</div>
              <div class="m-item-sub">G ${A.fmtUsd(cur.g_cpc, 2)} · M ${A.fmtUsd(cur.m_cpc, 2)}</div>
            </div>
            <div>
              <div class="m-item-label">综合 CTR</div>
              <div class="m-item-val">${A.fmtPct(cur.ctr, 2)} ${prv ? A.fmtDelta(cur.ctr, prv.ctr) : ''}</div>
              <div class="m-item-sub">G ${A.fmtPct(cur.g_ctr, 2)} · M ${A.fmtPct(cur.m_ctr, 2)}</div>
            </div>
            <div>
              <div class="m-item-label">总点击量</div>
              <div class="m-item-val">${A.fmtNum(cur.tot_clk)}</div>
              <div class="m-item-sub">总曝光 ${A.fmtNum(cur.tot_imp)}</div>
            </div>
          </div>
        </div>

        <!-- 3. 转化表现 -->
        <div class="module-card">
          <div class="module-head">
            <span class="module-name">03 · 转化表现</span>
            <span class="pill pill-info">Shopify 实收 + 平台</span>
          </div>
          <div class="module-metrics">
            <div>
              <div class="m-item-label">独立站会话 CVR</div>
              <div class="m-item-val">${A.fmtPct(cur.cvr, 2)} ${prv ? A.fmtDelta(cur.cvr, prv.cvr) : ''}</div>
              <div class="m-item-sub">GA4 会话 ${A.fmtNum(cur.sessions)}</div>
            </div>
            <div>
              <div class="m-item-label">独立站订单量</div>
              <div class="m-item-val">${A.fmtNum(cur.orders)} ${prv ? A.fmtDelta(cur.orders, prv.orders) : ''}</div>
              <div class="m-item-sub">客单价 AOV ${A.fmtUsd(cur.orders > 0 ? cur.net_sales / cur.orders : 0)}</div>
            </div>
            <div>
              <div class="m-item-label">综合单均广告成本 (CPA)</div>
              <div class="m-item-val">${A.fmtUsd(cur.cpa_shop)} ${prv ? A.fmtDelta(cur.cpa_shop, prv.cpa_shop, { invert: true }) : ''}</div>
              <div class="m-item-sub">G ${A.fmtUsd(cur.g_cpa)} · M自报 ${A.fmtUsd(cur.m_cpa)}</div>
            </div>
            <div>
              <div class="m-item-label">独立站净销售额</div>
              <div class="m-item-val">${A.fmtUsd(cur.net_sales)} ${prv ? A.fmtDelta(cur.net_sales, prv.net_sales) : ''}</div>
              <div class="m-item-sub">Google自报 ${A.fmtUsd(cur.g_val)}</div>
            </div>
          </div>
        </div>

        <!-- 4. 投放效率 -->
        <div class="module-card">
          <div class="module-head">
            <span class="module-name">04 · 投放效率</span>
            <span class="pill ${targetAchievePct >= 100 ? 'pill-pos' : 'pill-warn'}">达成率 ${targetAchievePct.toFixed(1)}%</span>
          </div>
          <div class="module-metrics">
            <div>
              <div class="m-item-label">全站综合 MER (净销/花费)</div>
              <div class="m-item-val">${A.fmtRoas(cur.mer)} ${prv ? A.fmtDelta(cur.mer, prv.mer) : ''}</div>
              <div class="m-item-sub">目标 ${A.fmtRoas(cfg.targetRoas)}</div>
            </div>
            <div>
              <div class="m-item-label">广告费率 (花费/净销)</div>
              <div class="m-item-val">${A.fmtPct(cur.ad_ratio, 1)} ${prv ? A.fmtDelta(cur.ad_ratio, prv.ad_ratio, { invert: true }) : ''}</div>
              <div class="m-item-sub">越低说明整体杠杆越高</div>
            </div>
            <div>
              <div class="m-item-label">Google / Meta 平台 ROAS</div>
              <div class="m-item-val">${A.fmtRoas(cur.g_roas)} / ${A.fmtRoas(cur.m_roas)}</div>
              <div class="m-item-sub">${cur.m_align_roas != null ? `Align 一方：G ${A.fmtRoas(cur.g_align_roas)} · M ${A.fmtRoas(cur.m_align_roas)}` : '平台原生自报口径'}</div>
            </div>
            <div>
              <div class="m-item-label">目标 ROAS 达成率</div>
              <div class="m-item-val ${targetAchievePct >= 100 ? 'pos' : 'warn'}">${A.fmtPct(targetAchievePct, 1)}</div>
              <div class="m-item-sub">当前 MER ÷ 目标 MER</div>
            </div>
          </div>
        </div>

        <!-- 5. 利润表现 -->
        <div class="module-card">
          <div class="module-head">
            <span class="module-name">05 · 利润表现</span>
            <span class="pill ${cur.est_post_ad_profit >= 0 ? 'pill-pos' : 'pill-neg'}">${cur.est_post_ad_profit >= 0 ? '广告后盈利' : '低于保本线'}</span>
          </div>
          <div class="module-metrics">
            <div>
              <div class="m-item-label">广告前贡献利润率</div>
              <div class="m-item-val">${A.fmtPct(cur.pre_ad_margin_pct, 2)}</div>
              <div class="m-item-sub">11月核对 27.22%（MSKU成本表）</div>
            </div>
            <div>
              <div class="m-item-label">盈亏平衡 MER / ROAS</div>
              <div class="m-item-val">${A.fmtRoas(cur.break_even_roas)}</div>
              <div class="m-item-sub">不同 SKU 区间 2.50x ~ 6.64x</div>
            </div>
            <div>
              <div class="m-item-label">估算广告后贡献利润</div>
              <div class="m-item-val ${cur.est_post_ad_profit >= 0 ? 'pos' : 'neg'}">${cur.est_post_ad_profit >= 0 ? '+' : ''}${A.fmtUsd(cur.est_post_ad_profit)}</div>
              <div class="m-item-sub">净销 × 广告前率 − 实花</div>
            </div>
            <div>
              <div class="m-item-label">利润安全垫 (Headroom)</div>
              <div class="m-item-val ${(cur.pre_ad_margin_pct - cur.ad_ratio) >= 0 ? 'pos' : 'neg'}">${(cur.pre_ad_margin_pct - cur.ad_ratio >= 0 ? '+' : '') + (cur.pre_ad_margin_pct - cur.ad_ratio).toFixed(2)} pp</div>
              <div class="m-item-sub">广告前率 − 实际广告费率</div>
            </div>
          </div>
        </div>

        <!-- 6. 获客质量 -->
        <div class="module-card">
          <div class="module-head">
            <span class="module-name">06 · 获客质量</span>
            <span class="pill pill-info">Shopify 首购 + Align v2</span>
          </div>
          <div class="module-metrics">
            <div>
              <div class="m-item-label">新客数量</div>
              <div class="m-item-val">${A.fmtNum(cur.new_cust)} ${prv ? A.fmtDelta(cur.new_cust, prv.new_cust) : ''}</div>
              <div class="m-item-sub">新客贡献净额 ${A.fmtUsd(cur.new_sales)}</div>
            </div>
            <div>
              <div class="m-item-label">新客订单占比</div>
              <div class="m-item-val">${A.fmtPct(cur.new_pct, 1)}</div>
              <div class="m-item-sub">老客复购占比 ${A.fmtPct(100 - cur.new_pct, 1)}</div>
            </div>
            <div>
              <div class="m-item-label">全站新客 CAC (nCAC)</div>
              <div class="m-item-val">${A.fmtUsd(cur.ncac)} ${prv ? A.fmtDelta(cur.ncac, prv.ncac, { invert: true }) : ''}</div>
              <div class="m-item-sub">总媒体花费 ÷ 新客人数</div>
            </div>
            <div>
              <div class="m-item-label">新客效率 aMER</div>
              <div class="m-item-val">${A.fmtRoas(cur.amer)}</div>
              <div class="m-item-sub">新客净销 ÷ 总媒体花费</div>
            </div>
          </div>
        </div>

        <!-- 7. 增长能力 -->
        <div class="module-card">
          <div class="module-head">
            <span class="module-name">07 · 增长能力</span>
            <span class="pill pill-neutral">${prv ? 'vs ' + prv.label : '首期窗口'}</span>
          </div>
          <div class="module-metrics">
            <div>
              <div class="m-item-label">广告花费增幅</div>
              <div class="m-item-val">${spGrowth != null ? (spGrowth > 0 ? '+' : '') + spGrowth.toFixed(1) + '%' : '—'}</div>
              <div class="m-item-sub">${prv ? `上期 ${A.fmtUsd(prv.tot_sp)}` : '无前序对比窗'}</div>
            </div>
            <div>
              <div class="m-item-label">净销售增幅</div>
              <div class="m-item-val ${salesGrowth != null ? (salesGrowth >= 0 ? 'pos' : 'neg') : ''}">${salesGrowth != null ? (salesGrowth > 0 ? '+' : '') + salesGrowth.toFixed(1) + '%' : '—'}</div>
              <div class="m-item-sub">${prv ? `上期 ${A.fmtUsd(prv.net_sales)}` : '无前序对比窗'}</div>
            </div>
            <div>
              <div class="m-item-label">增量投入产出比 (iMER)</div>
              <div class="m-item-val">${incRoas != null ? incRoas.toFixed(2) + 'x' : '—'}</div>
              <div class="m-item-sub">Δ净销售 ÷ Δ花费（同向变化参考）</div>
            </div>
            <div>
              <div class="m-item-label">花费变动差额</div>
              <div class="m-item-val">${dSpend != null ? (dSpend >= 0 ? '+' : '') + A.fmtUsd(dSpend) : '—'}</div>
              <div class="m-item-sub">${dSales != null ? `销售差额 ${dSales >= 0 ? '+' : ''}${A.fmtUsd(dSales)}` : ''}</div>
            </div>
          </div>
        </div>
      </section>
    `;

    // Align v2 channel attribution summary (Dec 03 ~ Dec 28)
    const alignRows = (data.overview.align_channels || []).slice(0, 10);
    const channelCompRows = [
      {
        name: 'Google Ads（主力投放）',
        owner: 'Google 投手',
        spend: cur.g_sp,
        share: cur.tot_sp > 0 ? (cur.g_sp / cur.tot_sp) * 100 : 0,
        imp: cur.g_imp, clk: cur.g_clk, ctr: cur.g_ctr, cpc: cur.g_cpc, cpm: cur.g_cpm,
        plat_val: cur.g_val, plat_roas: cur.g_roas, plat_cpa: cur.g_cpa,
        align_val: cur.has_align_days ? cur.g_align : null,
        align_roas: cur.g_align_roas,
        ws: 'google',
      },
      {
        name: 'Meta Ads（双户 7861+0152）',
        owner: 'Meta 投手',
        spend: cur.m_sp,
        share: cur.tot_sp > 0 ? (cur.m_sp / cur.tot_sp) * 100 : 0,
        imp: cur.m_imp, clk: cur.m_clk, ctr: cur.m_ctr, cpc: cur.m_cpc, cpm: cur.m_cpm,
        plat_val: cur.m_val, plat_roas: cur.m_roas, plat_cpa: cur.m_cpa,
        align_val: cur.has_align_days ? cur.m_align : null,
        align_roas: cur.m_align_roas,
        ws: 'meta',
      },
      {
        name: 'Bing Ads（辅助搜索）',
        owner: 'Search 协同',
        spend: cur.b_sp,
        share: cur.tot_sp > 0 ? (cur.b_sp / cur.tot_sp) * 100 : 0,
        imp: cur.b_imp, clk: cur.b_clk,
        ctr: cur.b_imp > 0 ? (cur.b_clk / cur.b_imp) * 100 : 0,
        cpc: cur.b_clk > 0 ? cur.b_sp / cur.b_clk : 0,
        cpm: cur.b_imp > 0 ? (cur.b_sp / cur.b_imp) * 1000 : 0,
        plat_val: cur.b_val, plat_roas: cur.b_sp > 0 ? cur.b_val / cur.b_sp : 0,
        plat_cpa: cur.b_conv > 0 ? cur.b_sp / cur.b_conv : 0,
        align_val: cur.has_align_days ? cur.b_align : null,
        align_roas: cur.has_align_days && cur.b_sp > 0 ? cur.b_align / cur.b_sp : null,
        ws: null,
      },
    ];

    root.innerHTML = `
      <div class="stack">
        ${window.DellaActionCenter ? DellaActionCenter.renderRoleBanner('ALL', state) : ''}
        ${decisionHtml}
        ${modulesHtml}

        <!-- Charts Row -->
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">每日花费 × 独立站净销售额 × MER 趋势</h2>
                <div class="panel-sub">双轴联动追踪投放节奏、站内实收与整体杠杆效率</div>
              </div>
            </div>
            <div class="panel-body">
              <div id="ovTrendChart" class="chart-box"></div>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">Google vs Meta 每日花费与平台 ROAS 走势</h2>
                <div class="panel-sub">拆分两个独立投手的预算配比与日度效率波动</div>
              </div>
            </div>
            <div class="panel-body">
              <div id="ovChannelChart" class="chart-box"></div>
            </div>
          </div>
        </div>

        <!-- Channel Reconciliation Table (Native vs Align v2 First-Party) -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">分渠道投放效率与一方归因对账（点击进入对应投手工作台）</h2>
              <div class="panel-sub">同时列示平台自报 ROAS 与 Align v2 第一方归因 ROAS，避免 Meta 1d_view 高估误判</div>
            </div>
            <div class="panel-tools">
              <button class="btn btn-sm" onclick="DellaApp.nav('google','g_overview')">进入 Google 工作台 →</button>
              <button class="btn btn-sm" onclick="DellaApp.nav('meta','m_overview')">进入 Meta 工作台 →</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="dt">
              <thead>
                <tr>
                  <th>投放渠道</th>
                  <th>归属投手</th>
                  <th class="num">花费 (USD)</th>
                  <th class="num">花费占比</th>
                  <th class="num">CPM</th>
                  <th class="num">CPC</th>
                  <th class="num">CTR</th>
                  <th class="num">平台转化价值</th>
                  <th class="num">平台自报 ROAS</th>
                  <th class="num">Align 一方归因营收</th>
                  <th class="num">Align 一方 ROAS</th>
                  <th class="num">平台 CPA</th>
                </tr>
              </thead>
              <tbody>
                ${channelCompRows.map(c => `
                  <tr class="${c.ws ? 'clickable' : ''}" ${c.ws ? `onclick="DellaApp.nav('${c.ws}')"` : ''}>
                    <td><strong>${A.esc(c.name)}</strong></td>
                    <td><span class="pill pill-neutral">${A.esc(c.owner)}</span></td>
                    <td class="num"><strong>${A.fmtUsd(c.spend)}</strong></td>
                    <td class="num">${A.fmtPct(c.share, 1)}</td>
                    <td class="num">${A.fmtUsd(c.cpm, 2)}</td>
                    <td class="num">${A.fmtUsd(c.cpc, 2)}</td>
                    <td class="num">${A.fmtPct(c.ctr, 2)}</td>
                    <td class="num">${A.fmtUsd(c.plat_val)}</td>
                    <td class="num"><strong>${A.fmtRoas(c.plat_roas)}</strong></td>
                    <td class="num">${c.align_val != null ? A.fmtUsd(c.align_val) : '—'}</td>
                    <td class="num">${c.align_roas != null ? `<strong>${A.fmtRoas(c.align_roas)}</strong>` : '—'}</td>
                    <td class="num">${c.plat_cpa ? A.fmtUsd(c.plat_cpa) : '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Align v2 First-Party New vs Returning + Monthly Acquisition -->
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">Align v2 第一方归因：各渠道首购新客 vs 复购拆分</h2>
                <div class="panel-sub">口径：2026-12-03 ~ 12-28（Last Click，712/712 订单零漏单对账）</div>
              </div>
            </div>
            <div class="table-wrap">
              <table class="dt">
                <thead>
                  <tr>
                    <th>归因渠道 / 平台</th>
                    <th class="num">归因订单</th>
                    <th class="num">新客订单</th>
                    <th class="num">复购订单</th>
                    <th class="num">新客占比</th>
                    <th class="num">归因净额</th>
                    <th class="num">份额</th>
                  </tr>
                </thead>
                <tbody>
                  ${alignRows.map(r => {
                    const np = r.orders > 0 ? (r.new_orders / r.orders) * 100 : 0;
                    return `<tr>
                      <td><strong>${A.esc(r.channel)}</strong> <span class="muted">(${A.esc(r.platform)})</span></td>
                      <td class="num">${A.fmtNum(r.orders, 0)}</td>
                      <td class="num pos">${A.fmtNum(r.new_orders, 0)}</td>
                      <td class="num">${A.fmtNum(r.ret_orders, 0)}</td>
                      <td class="num">${A.fmtPct(np, 1)}</td>
                      <td class="num"><strong>${A.fmtUsd(r.subtotal_usd)}</strong></td>
                      <td class="num">${A.fmtPct(r.share_pct, 1)}</td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">月度首购新客与双平台投放趋势（2026下半年）</h2>
                <div class="panel-sub">观察旺季与淡季切换下的新客获取量级与平台花费走势</div>
              </div>
            </div>
            <div class="panel-body">
              <div id="ovAcqChart" class="chart-box"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Render charts
    const rows = cur.rows;
    DellaCharts.renderTrend('ovTrendChart', {
      dates: rows.map(r => r.d),
      bars: [
        { name: '独立站净销售额', data: rows.map(r => r.net_sales), color: 'rgba(37, 99, 235, 0.22)' },
        { name: '总广告花费', data: rows.map(r => Number(((r.g_sp || 0) + (r.m_sp || 0) + (r.b_sp || 0)).toFixed(0))), color: '#1d4ed8' },
      ],
      lines: [
        { name: '全站 MER', data: rows.map(r => { const sp = (r.g_sp || 0) + (r.m_sp || 0) + (r.b_sp || 0); return sp > 0 ? Number((r.net_sales / sp).toFixed(2)) : null; }), color: '#059669', yAxisIndex: 1 },
        { name: '盈亏平衡线', data: rows.map(() => Number(cur.break_even_roas.toFixed(2))), color: '#dc2626', dashed: true, yAxisIndex: 1 },
      ],
      leftFmt: '$', rightFmt: 'x',
    });

    DellaCharts.renderTrend('ovChannelChart', {
      dates: rows.map(r => r.d),
      bars: [
        { name: 'Google 花费', stack: 'sp', data: rows.map(r => r.g_sp), color: '#2563eb' },
        { name: 'Meta 双户花费', stack: 'sp', data: rows.map(r => r.m_sp), color: '#0ea5e9' },
        { name: 'Bing 花费', stack: 'sp', data: rows.map(r => r.b_sp), color: '#94a3b8' },
      ],
      lines: [
        { name: 'Google ROAS', data: rows.map(r => r.g_sp > 0 ? Number((r.g_val / r.g_sp).toFixed(2)) : null), color: '#059669', yAxisIndex: 1 },
        { name: 'Meta Align ROAS', data: rows.map(r => (r.m_align != null && r.m_sp > 0) ? Number((r.m_align / r.m_sp).toFixed(2)) : null), color: '#d97706', yAxisIndex: 1 },
      ],
      leftFmt: '$', rightFmt: 'x',
    });

    const acq = data.overview.acq_monthly || [];
    DellaCharts.renderTrend('ovAcqChart', {
      dates: acq.map(m => m.month),
      bars: [
        { name: 'Google 月花费', stack: 'm', data: acq.map(m => m.g_spend), color: '#2563eb' },
        { name: 'Meta 主户花费', stack: 'm', data: acq.map(m => m.m_spend), color: '#0ea5e9' },
      ],
      lines: [
        { name: '官网首购新客数', data: acq.map(m => m.first_customers), color: '#059669', yAxisIndex: 1 },
      ],
      leftFmt: '$', rightFmt: 'n',
    });
  }

  /* ---------- Page 02: SKU 四象限投放盈利分析（定价系统 × 广告投放联动） ---------- */
  function renderSkuQuadrantPage(root, state) {
    const A = DellaApp;
    const allSkus = state.data.overview.sku_matrix || [];
    const avgMargin = state.data.overview.sku_avg_margin || 31.4;
    const cats = ['ALL', ...Array.from(new Set(allSkus.map(x => x.category))).sort()];

    let filtered = allSkus.filter(x => {
      if (skuState.mode === 'google_live' && !x.ad_basis.includes('Google')) return false;
      if (skuState.mode === 'base44_only' && !x.pricing_src.includes('Base44')) return false;
      if (skuState.quadrant !== 'ALL' && x.quadrant !== skuState.quadrant) return false;
      if (skuState.category !== 'ALL' && x.category !== skuState.category) return false;
      if (skuState.q && !(x.sku + ' ' + x.category).toLowerCase().includes(skuState.q.toLowerCase())) return false;
      return true;
    });

    filtered.sort((a, b) => {
      const av = a[skuState.sort] ?? -1e9;
      const bv = b[skuState.sort] ?? -1e9;
      return (av - bv) * skuState.dir;
    });

    // Quadrant summary on mode-filtered scope (ignoring quadrant filter so cards stay stable)
    const modePool = allSkus.filter(x => {
      if (skuState.mode === 'google_live' && !x.ad_basis.includes('Google')) return false;
      if (skuState.mode === 'base44_only' && !x.pricing_src.includes('Base44')) return false;
      return true;
    });
    const qStats = ['Q1', 'Q2', 'Q3', 'Q4'].map(q => {
      const arr = modePool.filter(x => x.quadrant === q);
      const sp = arr.reduce((s, x) => s + (x.ad_spend || 0), 0);
      const pr = arr.reduce((s, x) => s + (x.est_post_ad_profit || 0), 0);
      const avgBe = arr.length ? arr.reduce((s, x) => s + (x.break_even_roas || 0), 0) / arr.length : 0;
      return { q, cnt: arr.length, spend: sp, profit: pr, avgBe };
    });
    const qMeta = {
      Q1: { title: 'Q1 明星放量区', sub: '高毛利 × 超过保本线', pill: 'pill-pos', rule: '放宽 tROAS，优先加预算抢份额' },
      Q2: { title: 'Q2 走量金牛区', sub: '中低毛利 × 超过保本线', pill: 'pill-info', rule: '严守目标 ROAS 红线，控 CPC 稳出单' },
      Q3: { title: 'Q3 潜力优化区', sub: '高毛利 × 低于保本线', pill: 'pill-warn', rule: '产品利润厚，优先改落地页/素材而非砍品' },
      Q4: { title: 'Q4 亏损止损区', sub: '低毛利 × 低于保本线', pill: 'pill-neg', rule: '立即降出价/移出主力 PMax 或反馈调价' },
    };

    root.innerHTML = `
      <div class="stack">
        <div class="callout">
          <strong>核心理念：不同产品必须使用不同的投放盈利标准。</strong>
          本页将 <b>Base44 实时定价系统</b>（采购/海运/尾程/佣金/OP 13.5%/RMA）与 <b>MSKU 贡献利润表</b> 关联至 <b>Google Ads 实投 SKU 花费与转化</b>。
          例如 Multi-Zone 多联机广告前贡献率高达 <b>35%–40%（保本 ROAS 仅 2.5x–2.9x）</b>，而 12K 入门单联机或部分中央空调仅 <b>15%–24%（保本 ROAS 高达 4.2x–6.6x）</b>。点击任意气泡或行即可打开成本瀑布与调价/调 ROAS 模拟器。
        </div>

        <!-- 4 Quadrant Cards -->
        <div class="grid-4">
          ${qStats.map(s => {
            const m = qMeta[s.q];
            const active = skuState.quadrant === s.q;
            return `<div class="kpi-card" style="cursor:pointer;${active ? 'border-color:var(--brand);box-shadow:0 0 0 2px var(--brand-soft);' : ''}" data-pick-q="${s.q}">
              <div class="kpi-label"><span>${m.title}</span><span class="pill ${m.pill}">${s.cnt} 款</span></div>
              <div class="kpi-val ${s.profit >= 0 ? 'pos' : 'neg'}">${s.profit >= 0 ? '+' : ''}${A.fmtUsd(s.profit)}</div>
              <div class="kpi-sub"><span>花费 ${A.fmtUsd(s.spend)}</span> · <span>均保本 ${s.avgBe ? s.avgBe.toFixed(2) + 'x' : '—'}</span></div>
              <div class="muted" style="font-size:11px;margin-top:5px">${m.rule}</div>
            </div>`;
          }).join('')}
        </div>

        <!-- Filter Bar + Scatter Quadrant Chart -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">SKU 投放盈利四象限矩阵（横轴：实际 ROAS ÷ 盈亏平衡 ROAS · 纵轴：广告前贡献利润率 · 气泡大小：花费）</h2>
              <div class="panel-sub">虚线交点为「盈亏平衡线 (1.0x)」与「均值毛利线 (${avgMargin.toFixed(1)}%)」，点击任意气泡下钻 Base44 定价成本瀑布</div>
            </div>
            <div class="panel-tools">
              <div class="seg-tabs">
                <button class="seg-tab ${skuState.mode === 'google_live' ? 'active' : ''}" data-sku-mode="google_live">Google 实投 SKU (69)</button>
                <button class="seg-tab ${skuState.mode === 'base44_only' ? 'active' : ''}" data-sku-mode="base44_only">Base44 实时定价 (32)</button>
                <button class="seg-tab ${skuState.mode === 'all' ? 'active' : ''}" data-sku-mode="all">全部 Top SKU (${allSkus.length})</button>
              </div>
            </div>
          </div>
          <div class="panel-body">
            <div id="skuQuadChart" class="chart-box tall"></div>
          </div>
        </div>

        <!-- Detailed SKU Profitability & Pricing Table -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">SKU 差异化投放标准明细表（共 ${filtered.length} 款 · 点击行打开定价系统拆解与试算）</h2>
            </div>
            <div class="panel-tools">
              <input id="skuSearch" class="input input-xs" style="width:180px" placeholder="搜索 SKU 或品类..." value="${A.esc(skuState.q)}" />
              <select id="skuCatSel" class="input input-xs">
                ${cats.map(c => `<option value="${A.esc(c)}" ${skuState.category === c ? 'selected' : ''}>${c === 'ALL' ? '全部品类' : A.esc(c)}</option>`).join('')}
              </select>
              <select id="skuQuadSel" class="input input-xs">
                <option value="ALL" ${skuState.quadrant === 'ALL' ? 'selected' : ''}>全部象限</option>
                <option value="Q1" ${skuState.quadrant === 'Q1' ? 'selected' : ''}>Q1 明星放量</option>
                <option value="Q2" ${skuState.quadrant === 'Q2' ? 'selected' : ''}>Q2 走量金牛</option>
                <option value="Q3" ${skuState.quadrant === 'Q3' ? 'selected' : ''}>Q3 潜力优化</option>
                <option value="Q4" ${skuState.quadrant === 'Q4' ? 'selected' : ''}>Q4 亏损止损</option>
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="dt">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>品类</th>
                  <th>定价/成本源</th>
                  <th class="num sortable" data-skusort="price">售价</th>
                  <th class="num sortable" data-skusort="pre_ad_margin_pct">广告前贡献率</th>
                  <th class="num sortable" data-skusort="break_even_roas">盈亏平衡 ROAS</th>
                  <th class="num">10%净利目标 ROAS</th>
                  <th class="num sortable" data-skusort="ad_spend">广告花费</th>
                  <th class="num sortable" data-skusort="actual_roas">实际 ROAS</th>
                  <th class="num sortable" data-skusort="roas_ratio">ROAS/保本</th>
                  <th class="num sortable" data-skusort="est_post_ad_profit">估算广告后利润</th>
                  <th>四象限动作</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(x => {
                  const pCls = x.quadrant === 'Q1' ? 'pill-pos' : x.quadrant === 'Q2' ? 'pill-info' : x.quadrant === 'Q3' ? 'pill-warn' : 'pill-neg';
                  return `<tr class="clickable" data-open-sku="${A.esc(x.sku)}">
                    <td class="mono"><strong>${A.esc(x.sku)}</strong><div class="muted" style="font-size:10.5px">${A.esc(x.ad_basis)}</div></td>
                    <td>${A.esc(x.category)}</td>
                    <td><span class="pill ${x.pricing_src.includes('Base44') ? 'pill-info' : 'pill-neutral'}">${A.esc(x.pricing_src)}</span></td>
                    <td class="num">${x.price ? A.fmtUsd(x.price, 0) : '—'}</td>
                    <td class="num"><strong>${A.fmtPct(x.pre_ad_margin_pct, 1)}</strong></td>
                    <td class="num"><strong>${A.fmtRoas(x.break_even_roas)}</strong></td>
                    <td class="num muted">${A.fmtRoas(x.target_roas_10)}</td>
                    <td class="num">${A.fmtUsd(x.ad_spend)}</td>
                    <td class="num"><strong>${A.fmtRoas(x.actual_roas)}</strong></td>
                    <td class="num ${x.roas_ratio >= 1 ? 'pos' : 'neg'}"><strong>${x.roas_ratio.toFixed(2)}x</strong></td>
                    <td class="num ${x.est_post_ad_profit >= 0 ? 'pos' : 'neg'}"><strong>${x.est_post_ad_profit >= 0 ? '+' : ''}${A.fmtUsd(x.est_post_ad_profit)}</strong></td>
                    <td><span class="pill ${pCls}">${A.esc(x.quad_label)}</span></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    DellaCharts.renderSkuQuadrant('skuQuadChart', filtered, {
      avgMargin,
      onSelectSku: skuObj => openSkuDetailModal(skuObj, state),
    });

    // Event bindings
    root.querySelectorAll('[data-sku-mode]').forEach(b => b.addEventListener('click', () => {
      skuState.mode = b.dataset.skuMode;
      renderSkuQuadrantPage(root, state);
    }));
    root.querySelectorAll('[data-pick-q]').forEach(c => c.addEventListener('click', () => {
      skuState.quadrant = skuState.quadrant === c.dataset.pickQ ? 'ALL' : c.dataset.pickQ;
      renderSkuQuadrantPage(root, state);
    }));
    root.querySelector('#skuCatSel')?.addEventListener('change', e => { skuState.category = e.target.value; renderSkuQuadrantPage(root, state); });
    root.querySelector('#skuQuadSel')?.addEventListener('change', e => { skuState.quadrant = e.target.value; renderSkuQuadrantPage(root, state); });
    root.querySelector('#skuSearch')?.addEventListener('input', e => { skuState.q = e.target.value; renderSkuQuadrantPage(root, state); });
    root.querySelectorAll('[data-skusort]').forEach(th => th.addEventListener('click', () => {
      const k = th.dataset.skusort;
      skuState.dir = skuState.sort === k ? -skuState.dir : -1;
      skuState.sort = k;
      renderSkuQuadrantPage(root, state);
    }));
    root.querySelectorAll('[data-open-sku]').forEach(tr => tr.addEventListener('click', () => {
      const obj = allSkus.find(x => x.sku === tr.dataset.openSku);
      if (obj) openSkuDetailModal(obj, state);
    }));
  }

  /* ---------- Interactive SKU Pricing Waterfall & ROAS Simulator Modal ---------- */
  function openSkuDetailModal(x, state) {
    const A = DellaApp;
    const f = x.fees;
    let waterfallHtml = '';
    if (f && f.price) {
      const items = [
        { label: '官网当前售价 (Base44)', val: f.price, pct: 100, color: '#1d4ed8' },
        { label: '− 采购成本 (COGS)', val: -f.purchase, pct: (f.purchase / f.price) * 100, color: '#64748b' },
        { label: '− 海运头程', val: -f.sea_freight, pct: (f.sea_freight / f.price) * 100, color: '#64748b' },
        { label: '− 美国尾程配送', val: -f.shipping, pct: (f.shipping / f.price) * 100, color: '#64748b' },
        { label: '− 支付/平台佣金', val: -f.commission, pct: (f.commission / f.price) * 100, color: '#94a3b8' },
        { label: `− 运营费 OP (${f.op_pct}%)`, val: -f.op, pct: (f.op / f.price) * 100, color: '#94a3b8' },
        { label: '− RMA 退货预留', val: -f.rma, pct: (Math.abs(f.rma) / f.price) * 100, color: '#d97706' },
        { label: '= 广告前单件贡献利润', val: f.pre_ad_unit_profit, pct: x.pre_ad_margin_pct, color: '#059669' },
      ];
      waterfallHtml = items.map(it => `
        <div class="waterfall-row">
          <div class="waterfall-label">${it.label}</div>
          <div class="waterfall-bar-wrap"><div class="waterfall-bar" style="width:${Math.min(100, Math.max(2, it.pct)).toFixed(1)}%;background:${it.color}"></div></div>
          <div class="waterfall-val">${it.val >= 0 ? '' : '-'}$${Math.abs(it.val).toFixed(2)} <span class="muted">(${it.pct.toFixed(1)}%)</span></div>
        </div>
      `).join('');
    } else {
      waterfallHtml = `<div class="callout">该 SKU 暂未录入 Base44 Top 32 精确单件报价，当前使用 <b>${A.esc(x.pricing_src)}</b> 汇总核算：广告前贡献利润率 <b>${A.fmtPct(x.pre_ad_margin_pct, 2)}</b>，精确盈亏平衡 ROAS = <b>${A.fmtRoas(x.break_even_roas)}</b>。</div>`;
    }

    const body = `
      <div class="stack">
        <div class="grid-4">
          <div class="kpi-card"><div class="kpi-label">象限定位</div><div class="kpi-val" style="font-size:17px">${A.esc(x.quad_label)}</div><div class="kpi-sub">${A.esc(x.category)}</div></div>
          <div class="kpi-card"><div class="kpi-label">广告前贡献率</div><div class="kpi-val">${A.fmtPct(x.pre_ad_margin_pct, 2)}</div><div class="kpi-sub">${A.esc(x.pricing_src)}</div></div>
          <div class="kpi-card"><div class="kpi-label">盈亏平衡 ROAS</div><div class="kpi-val neg">${A.fmtRoas(x.break_even_roas)}</div><div class="kpi-sub">10%净利需 ${A.fmtRoas(x.target_roas_10)}</div></div>
          <div class="kpi-card"><div class="kpi-label">当前实投 ROAS</div><div class="kpi-val ${x.roas_ratio >= 1 ? 'pos' : 'neg'}">${A.fmtRoas(x.actual_roas)}</div><div class="kpi-sub">花费 ${A.fmtUsd(x.ad_spend)} (${A.esc(x.ad_basis)})</div></div>
        </div>

        <div class="callout ${x.quadrant === 'Q1' ? 'pos' : x.quadrant === 'Q4' ? 'neg' : 'warn'}">
          <strong>投放决策建议：</strong>${A.esc(x.advice)}
        </div>

        <div>
          <h3 style="margin:0 0 8px;font-size:13.5px">Base44 定价系统单件成本与贡献利润瀑布</h3>
          ${waterfallHtml}
        </div>

        <!-- Live Interactive What-If Simulator -->
        <div class="panel" style="padding:14px">
          <div style="font-weight:700;margin-bottom:8px">实时投放盈利试算器（模拟调价或调整目标 tROAS）</div>
          <div class="grid-2">
            <div>
              <label class="field-label">模拟目标 ROAS：<strong id="simRoasVal">${(x.actual_roas || x.break_even_roas).toFixed(2)}x</strong></label>
              <input id="simRoasRange" type="range" min="1.5" max="10" step="0.1" value="${Math.min(10, Math.max(1.5, x.actual_roas || x.break_even_roas)).toFixed(1)}" style="width:100%" />
            </div>
            <div>
              <label class="field-label">模拟售价调整：<strong id="simPriceVal">0%</strong></label>
              <input id="simPriceRange" type="range" min="-15" max="15" step="1" value="0" style="width:100%" />
            </div>
          </div>
          <div id="simOutput" style="margin-top:10px;padding:10px;border-radius:6px;background:var(--bg-subtle);font-size:12.5px"></div>
        </div>
      </div>
    `;

    A.openModal(
      `${x.sku} · 定价系统与投放盈利拆解`,
      `品类：${x.category} · 12月独立站净销：${A.fmtUsd(x.net_sales_dec)} · 11月净销：${A.fmtUsd(x.nov_sales)}`,
      body,
      el => {
        const rIn = el.querySelector('#simRoasRange');
        const pIn = el.querySelector('#simPriceRange');
        const out = el.querySelector('#simOutput');
        const recalc = () => {
          const roas = Number(rIn.value);
          const pDelta = Number(pIn.value);
          el.querySelector('#simRoasVal').textContent = roas.toFixed(2) + 'x';
          el.querySelector('#simPriceVal').textContent = (pDelta > 0 ? '+' : '') + pDelta + '%';
          const basePrice = x.price || 1500;
          const newPrice = basePrice * (1 + pDelta / 100);
          // Variable cost stays fixed in USD except commission/OP (~15.7% of price)
          const fixedCost = basePrice * (1 - x.pre_ad_margin_pct / 100) - basePrice * 0.157;
          const newPreAd = newPrice - fixedCost - newPrice * 0.157;
          const newPreAdPct = (newPreAd / newPrice) * 100;
          const newBeRoas = newPreAdPct > 0 ? 100 / newPreAdPct : 99;
          const adCostPct = (1 / roas) * 100;
          const postMarginPct = newPreAdPct - adCostPct;
          const unitPostProfit = newPrice * (postMarginPct / 100);
          const color = postMarginPct >= 0 ? 'var(--pos)' : 'var(--neg)';
          out.innerHTML = `调整后售价 <b>$${newPrice.toFixed(0)}</b> → 广告前贡献率 <b>${newPreAdPct.toFixed(1)}%</b> → 新盈亏平衡 ROAS <b>${newBeRoas.toFixed(2)}x</b>。<br/>在 <b>${roas.toFixed(2)}x</b> ROAS（广告费率 ${adCostPct.toFixed(1)}%）下，单件广告后净利 <strong style="color:${color}">${unitPostProfit >= 0 ? '+' : ''}$${unitPostProfit.toFixed(0)}（净利率 ${postMarginPct.toFixed(1)}%）</strong>。`;
        };
        rIn.addEventListener('input', recalc);
        pIn.addEventListener('input', recalc);
        recalc();
      }
    );
  }

  return { render, openSkuDetailModal };
})();
