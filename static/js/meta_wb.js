/* ==========================================================================
   Workspace 03: DELLA Meta Ads 9-Page Creative & Acquisition Workbench
   Real Permanent Preview Media · 6-Dimension Creative Tagging · Video Curves
   ========================================================================== */
window.DellaMetaWb = (() => {
  const TAG_DIMS = [
    { key: 'format', label: '素材形式', options: ['UGC', '产品演示', '静态图片', '轮播/目录多图', '目录动态图'] },
    { key: 'selling_point', label: '核心卖点', options: ['节能', '制冷', '制热', '静音', '安装', '促销权益'] },
    { key: 'scene', label: '使用场景', options: ['Bedroom', 'Garage', 'Living Room', 'Whole Home', 'Pool'] },
    { key: 'structure', label: '内容结构', options: ['痛点切入', '效果对比', '用户证言', '产品卖点直给', '促销权益直给'] },
    { key: 'video_length', label: '视频长度', options: ['15秒', '30秒', '60秒', '60秒+', '静态/图文'] },
    { key: 'user_type', label: '用户类型', options: ['家庭用户', 'DIY用户', '房屋业主', '再营销潜客'] },
  ];

  let ui = {
    acc: 'ALL',
    campLevel: 'campaign',
    campQ: '',
    assetView: 'grid',
    assetQ: '',
    assetFormat: 'ALL',
    assetSp: 'ALL',
    assetScene: 'ALL',
    assetSort: 'dec_spend',
    sellDim: 'selling_point',
    selectedVidIdx: 0,
    selectedFatigueIdx: 0,
  };

  function filterByAcc(arr) {
    if (ui.acc === 'ALL') return arr;
    return arr.filter(x => x.account_key === ui.acc || x.account_label === ui.acc);
  }

  function renderAccToolbar(state) {
    const accs = state.data.meta.accounts || [];
    return `
      <div class="seg-tabs">
        <button class="seg-tab ${ui.acc === 'ALL' ? 'active' : ''}" data-macc="ALL">全部双户 (${accs.length})</button>
        ${accs.map(a => `<button class="seg-tab ${ui.acc === a.account_key ? 'active' : ''}" data-macc="${a.account_key}">${DellaApp.esc(a.label)}</button>`).join('')}
      </div>
    `;
  }

  function bindAccToolbar(root, state) {
    root.querySelectorAll('[data-macc]').forEach(b => b.addEventListener('click', () => {
      ui.acc = b.dataset.macc;
      render(root, state);
    }));
  }

  function render(root, state) {
    const map = {
      m_overview: renderOverview,
      m_campaigns: renderCampaigns,
      m_assets: renderAssetLibrary,
      m_selling: renderSellingPoints,
      m_video: renderVideoAnalysis,
      m_fatigue: renderFatigue,
      m_audience: renderAudience,
      m_testing: renderTesting,
      m_scaling: renderScaling,
    };
    (map[state.page] || renderOverview)(root, state);
  }

  /* ---------- 01. Meta 投放总览 ---------- */
  function renderOverview(root, state) {
    const A = DellaApp;
    const cur = A.aggregateDaily();
    const prv = A.prevPeriodAgg();
    const M = state.data.meta;
    const cfg = state.cfg;

    // Align v2 Meta New Customer stats
    const alignFb = (state.data.overview.align_channels || []).filter(c => (c.platform || '').toLowerCase().includes('meta') || (c.platform || '').toLowerCase().includes('facebook') || (c.channel || '').toLowerCase().includes('social'));
    const fbNewOrders = alignFb.reduce((s, c) => s + (c.new_orders || 0), 0);
    const fbTotOrders = alignFb.reduce((s, c) => s + (c.orders || 0), 0);
    const fbNcac = fbNewOrders > 0 ? cur.m_sp / fbNewOrders : null;

    const topCreatives = filterByAcc(M.creatives).filter(c => c.dec_spend >= 200).sort((a, b) => (b.dec_roas || 0) - (a.dec_roas || 0));
    const fatigueSevere = filterByAcc(M.fatigue).filter(f => f.fatigue === '严重疲劳');
    const healthyScales = (M.scaling || []).filter(s => s.verdict === '健康放量');

    root.innerHTML = `
      <div class="stack">
        ${A.renderDecisionStrip([
          {
            q: '1. 哪些 Meta 广告赚钱？',
            tag: '爆款素材', tone: 'profit',
            metric: `${topCreatives.filter(c => c.dec_roas >= cfg.metaTargetRoas).length} 条高回报素材`,
            body: `头部爆款 <b>${A.esc((topCreatives[0]?.ad_name || '—').slice(0, 28))}</b>（平台 ROAS ${A.fmtRoas(topCreatives[0]?.dec_roas)}）。注：Meta 平台自报 <b>${A.fmtRoas(cur.m_roas)}</b>，Align 一方归因 <b>${cur.m_align_roas != null ? A.fmtRoas(cur.m_align_roas) : '—'}</b>。`,
            action: { ws: 'meta', page: 'm_assets', label: '打开素材资产库看真实画面' },
          },
          {
            q: '2. 哪些广告可以放量？',
            tag: '放量候选', tone: 'scale',
            metric: `${healthyScales.length} 个已验证健康放量系列`,
            body: `频次 &lt; 2.0 且 CPA 稳定的高留存视频（如 <b>${A.esc((healthyScales[0]?.campaign || '').slice(0, 24))}</b>）可继续阶梯加预算 20–30%。`,
            action: { ws: 'meta', page: 'm_scaling', label: '查看放量前后效率追踪' },
          },
          {
            q: '3. 哪些广告在浪费预算？',
            tag: '疲劳与止损', tone: 'waste',
            metric: `${fatigueSevere.length} 条素材严重疲劳告警`,
            body: `频次冲高伴随 CTR 下滑/CPA 抬升，建议立刻下线或更换前 3 秒 Hook 首帧。`,
            action: { ws: 'meta', page: 'm_fatigue', label: '进入素材疲劳监控排查' },
          },
          {
            q: '4. 下一阶段应该测试什么？',
            tag: '内容迭代', tone: 'test',
            metric: `${M.videos.length} 条视频秒级留存可拆解`,
            body: `复刻前 3 秒留存 &gt; 35% 的「痛点切入 / 用户证言」开头结构，围绕冬季制热、节能省电、DIY 安装扩测 15–30s 变体。`,
            action: { ws: 'meta', page: 'm_video', label: '进入视频 0-14s 留存诊断' },
          },
        ])}

        <div class="callout">
          <strong>双口径透明核对：</strong>
          Meta Ads Manager 平台自报含 1d_view 归因（本区间自报 ROAS <b>${A.fmtRoas(cur.m_roas)}</b>，转化价值 ${A.fmtUsd(cur.m_val)}），而 <b>Align v2 第一方归因</b> 实收校准为 <b>${cur.has_align_days ? A.fmtUsd(cur.m_align) : '—'}（一方 ROAS ${cur.m_align_roas != null ? A.fmtRoas(cur.m_align_roas) : '—'}）</b>。素材间横向赛马可用平台自报，整体预算增减建议锚定 Align 一方 ROAS 与新客 CAC。
        </div>

        <div class="grid-5">
          <div class="kpi-card">
            <div class="kpi-label"><span>Meta 双户总花费</span>${prv ? A.fmtDelta(cur.m_sp, prv.m_sp) : ''}</div>
            <div class="kpi-val">${A.fmtUsd(cur.m_sp)}</div>
            <div class="kpi-sub">主户 ${A.fmtUsd(cur.m1_sp)} · 二户 ${A.fmtUsd(cur.m2_sp)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>平台 CPA / 一方新客 CAC</span></div>
            <div class="kpi-val">${A.fmtUsd(cur.m_cpa)}</div>
            <div class="kpi-sub">Align 新客 ${A.fmtNum(fbNewOrders, 0)} 单${fbNcac ? ` · 一方 nCAC ${A.fmtUsd(fbNcac)}` : ''}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>平台自报 / Align 一方 ROAS</span></div>
            <div class="kpi-val">${A.fmtRoas(cur.m_roas)}</div>
            <div class="kpi-sub">Align 一方：<b>${cur.m_align_roas != null ? A.fmtRoas(cur.m_align_roas) : '—'}</b>（目标 ${A.fmtRoas(cfg.metaTargetRoas)}）</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>CPM / CPC</span>${prv ? A.fmtDelta(cur.m_cpm, prv.m_cpm, { invert: true }) : ''}</div>
            <div class="kpi-val">${A.fmtUsd(cur.m_cpm, 2)}</div>
            <div class="kpi-sub">CPC ${A.fmtUsd(cur.m_cpc, 2)} · CTR ${A.fmtPct(cur.m_ctr, 2)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>新客占比（Align 社交）</span></div>
            <div class="kpi-val">${fbTotOrders > 0 ? A.fmtPct((fbNewOrders / fbTotOrders) * 100, 1) : '—'}</div>
            <div class="kpi-sub">已归档可预览素材 <b>${M.creatives.length}</b> 条</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="panel">
            <div class="panel-head"><div><h2 class="panel-title">Meta 双户逐日花费 × 平台/Align 一方 ROAS 走势</h2></div></div>
            <div class="panel-body"><div id="mOvTrend" class="chart-box"></div></div>
          </div>
          <div class="panel">
            <div class="panel-head"><div><h2 class="panel-title">DELLA Meta 双户表现对比（12月MTD）</h2><div class="panel-sub">主户 1164376341297861 vs 二户 1128730393650152</div></div></div>
            <div class="table-wrap">
              <table class="dt">
                <thead><tr><th>广告账户</th><th class="num">花费</th><th class="num">平台收入</th><th class="num">转化</th><th class="num">平台 ROAS</th><th class="num">CPA</th><th class="num">CPM</th><th class="num">CTR</th></tr></thead>
                <tbody>
                  ${(M.accounts || []).map(a => `<tr>
                    <td><strong>${A.esc(a.label)}</strong></td>
                    <td class="num"><strong>${A.fmtUsd(a.spend)}</strong></td>
                    <td class="num">${A.fmtUsd(a.val)}</td>
                    <td class="num">${A.fmtNum(a.conv, 0)}</td>
                    <td class="num pos"><strong>${A.fmtRoas(a.roas)}</strong></td>
                    <td class="num">${a.cpa != null ? A.fmtUsd(a.cpa) : '—'}</td>
                    <td class="num">${A.fmtUsd(a.cpm, 2)}</td>
                    <td class="num">${A.fmtPct(a.ctr, 2)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
            <div class="panel-body" style="padding-top:10px">
              <div style="font-size:12px;font-weight:700;margin-bottom:8px">Top 4 头部消耗素材速览（点击看大图与 6 维标签）</div>
              <div class="grid-2" style="gap:8px">
                ${M.creatives.slice(0, 4).map(c => `
                  <div style="display:flex;gap:8px;align-items:center;padding:6px;border:1px solid var(--border);border-radius:7px;cursor:pointer" data-quick-ad="${A.esc(c.ad_id)}">
                    <img class="mini-thumb" src="${A.esc(c.preview_url)}" alt="" loading="lazy" />
                    <div style="min-width:0;flex:1">
                      <div class="trunc" style="font-size:11.5px;font-weight:600">${A.esc(c.ad_name)}</div>
                      <div class="muted" style="font-size:11px">花 ${A.fmtUsd(c.dec_spend)} · ROAS <b>${A.fmtRoas(c.dec_roas)}</b></div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const rows = cur.rows;
    DellaCharts.renderTrend('mOvTrend', {
      dates: rows.map(r => r.d),
      bars: [
        { name: '主户 7861 花费', stack: 'm', data: rows.map(r => r.m1_sp), color: '#0866ff' },
        { name: '二户 0152 花费', stack: 'm', data: rows.map(r => r.m2_sp), color: '#38bdf8' },
      ],
      lines: [
        { name: 'Align 一方 ROAS', data: rows.map(r => (r.m_align != null && r.m_sp > 0) ? Number((r.m_align / r.m_sp).toFixed(2)) : null), color: '#059669', yAxisIndex: 1 },
        { name: 'Meta 平台 ROAS', data: rows.map(r => r.m_sp > 0 ? Number((r.m_val / r.m_sp).toFixed(2)) : null), color: '#d97706', dashed: true, yAxisIndex: 1 },
      ],
      leftFmt: '$', rightFmt: 'x',
    });

    root.querySelectorAll('[data-quick-ad]').forEach(el => el.addEventListener('click', () => {
      const cr = M.creatives.find(x => x.ad_id === el.dataset.quickAd);
      if (cr) openCreativeModal(cr, state, () => render(root, state));
    }));
  }

  /* ---------- 02. Campaign / Ad Set / Ad 三层分析 ---------- */
  function renderCampaigns(root, state) {
    const A = DellaApp;
    const M = state.data.meta;
    const q = ui.campQ.toLowerCase();
    const camps = filterByAcc(M.campaigns).filter(x => !q || x.name.toLowerCase().includes(q));
    const adsets = filterByAcc(M.adsets).filter(x => !q || (x.name + ' ' + x.campaign_name).toLowerCase().includes(q));
    const ads = filterByAcc(M.creatives).filter(x => !q || (x.ad_name + ' ' + x.campaign_name).toLowerCase().includes(q));

    root.innerHTML = `
      <div class="stack">
        <div class="panel">
          <div class="panel-head">
            <div class="seg-tabs">
              <button class="seg-tab ${ui.campLevel === 'campaign' ? 'active' : ''}" data-mlvl="campaign">Campaign 层 (${camps.length})</button>
              <button class="seg-tab ${ui.campLevel === 'adset' ? 'active' : ''}" data-mlvl="adset">Ad Set 受众组 (${adsets.length})</button>
              <button class="seg-tab ${ui.campLevel === 'ad' ? 'active' : ''}" data-mlvl="ad">Ad 单条广告 (${ads.length})</button>
            </div>
            <div class="panel-tools">
              ${renderAccToolbar(state)}
              <input id="mCampQ" class="input input-xs" style="width:170px" placeholder="搜索名称..." value="${A.esc(ui.campQ)}" />
            </div>
          </div>

          <div class="table-wrap">
            ${ui.campLevel === 'campaign' ? `
              <table class="dt">
                <thead><tr><th>账户</th><th>Campaign 名称</th><th>受众类型</th><th>状态</th><th class="num">12月花费</th><th class="num">平台收入</th><th class="num">转化</th><th class="num">平台 ROAS</th><th class="num">11月 ROAS</th><th class="num">CPA</th><th class="num">CPM / CTR</th></tr></thead>
                <tbody>
                  ${camps.map(c => `<tr>
                    <td><span class="pill pill-neutral">${A.esc(c.account_label.slice(-6))}</span></td>
                    <td style="max-width:260px"><strong class="trunc" style="display:block">${A.esc(c.name)}</strong></td>
                    <td><span class="pill pill-info">${A.esc(c.audience_bucket)}</span></td>
                    <td><span class="pill ${c.status === 'ACTIVE' ? 'pill-pos' : 'pill-neutral'}">${A.esc(c.status)}</span></td>
                    <td class="num"><strong>${A.fmtUsd(c.spend)}</strong></td>
                    <td class="num">${A.fmtUsd(c.val)}</td>
                    <td class="num">${A.fmtNum(c.conv, 0)}</td>
                    <td class="num"><strong>${A.fmtRoas(c.roas)}</strong></td>
                    <td class="num muted">${c.nov_roas != null ? A.fmtRoas(c.nov_roas) : '—'}</td>
                    <td class="num">${c.cpa != null ? A.fmtUsd(c.cpa) : '—'}</td>
                    <td class="num">${A.fmtUsd(c.cpm, 2)} / ${A.fmtPct(c.ctr, 2)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            ` : ui.campLevel === 'adset' ? `
              <table class="dt">
                <thead><tr><th>账户</th><th>Ad Set 名称</th><th>受众分组</th><th>年龄 / 归因窗</th><th class="num">广告数</th><th class="num">12月花费</th><th class="num">转化</th><th class="num">ROAS</th><th class="num">CPA</th><th class="num">CTR</th></tr></thead>
                <tbody>
                  ${adsets.map(a => `<tr>
                    <td><span class="pill pill-neutral">${A.esc(a.account_label.slice(-6))}</span></td>
                    <td style="max-width:240px"><strong class="trunc" style="display:block">${A.esc(a.name)}</strong><div class="muted trunc" style="font-size:10.5px">${A.esc(a.campaign_name)}</div></td>
                    <td><span class="pill pill-info">${A.esc(a.audience_bucket)}</span></td>
                    <td class="mono" style="font-size:11px">${A.esc(a.age_range)} · ${A.esc(a.attribution)}</td>
                    <td class="num">${a.ad_cnt}</td>
                    <td class="num"><strong>${A.fmtUsd(a.spend)}</strong></td>
                    <td class="num">${A.fmtNum(a.conv, 0)}</td>
                    <td class="num"><strong>${A.fmtRoas(a.roas)}</strong></td>
                    <td class="num">${a.cpa != null ? A.fmtUsd(a.cpa) : '—'}</td>
                    <td class="num">${A.fmtPct(a.ctr, 2)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            ` : `
              <table class="dt">
                <thead><tr><th>画面</th><th>Ad 名称（点击看大图）</th><th>形式 / 卖点</th><th class="num">12月花费</th><th class="num">转化</th><th class="num">ROAS</th><th class="num">CPA</th><th class="num">CTR</th><th class="num">频次</th><th>疲劳</th></tr></thead>
                <tbody>
                  ${ads.map(c => {
                    const t = A.getEffectiveTags(c);
                    return `<tr class="clickable" data-open-ad="${A.esc(c.ad_id)}">
                      <td><img class="mini-thumb" src="${A.esc(c.preview_url)}" alt="" loading="lazy" /></td>
                      <td style="max-width:250px"><strong class="trunc" style="display:block">${A.esc(c.ad_name)}</strong><div class="muted trunc" style="font-size:10.5px">${A.esc(c.campaign_name)}</div></td>
                      <td><span class="tag-chip accent">${A.esc(t.format)}</span> <span class="tag-chip">${A.esc(t.selling_point)}</span></td>
                      <td class="num"><strong>${A.fmtUsd(c.dec_spend)}</strong></td>
                      <td class="num">${A.fmtNum(c.dec_conv, 0)}</td>
                      <td class="num"><strong>${A.fmtRoas(c.dec_roas)}</strong></td>
                      <td class="num">${c.dec_cpa != null ? A.fmtUsd(c.dec_cpa) : '—'}</td>
                      <td class="num">${A.fmtPct(c.dec_ctr, 2)}</td>
                      <td class="num">${c.frequency != null ? c.frequency.toFixed(2) : '—'}</td>
                      <td><span class="pill ${c.fatigue === '严重疲劳' ? 'pill-neg' : c.fatigue === '轻度疲劳' ? 'pill-warn' : 'pill-pos'}">${A.esc(c.fatigue)}</span></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            `}
          </div>
        </div>
      </div>
    `;

    bindAccToolbar(root, state);
    root.querySelectorAll('[data-mlvl]').forEach(b => b.addEventListener('click', () => { ui.campLevel = b.dataset.mlvl; renderCampaigns(root, state); }));
    root.querySelector('#mCampQ')?.addEventListener('input', e => { ui.campQ = e.target.value; renderCampaigns(root, state); });
    root.querySelectorAll('[data-open-ad]').forEach(tr => tr.addEventListener('click', () => {
      const cr = M.creatives.find(x => x.ad_id === tr.dataset.openAd);
      if (cr) openCreativeModal(cr, state, () => renderCampaigns(root, state));
    }));
  }

  /* ---------- 03. 素材资产库（真实图片/视频预览 + 6 维度标签筛选与编辑！） ---------- */
  function renderAssetLibrary(root, state) {
    const A = DellaApp;
    const all = filterByAcc(state.data.meta.creatives || []);
    const list = all.filter(c => {
      const t = A.getEffectiveTags(c);
      if (ui.assetFormat !== 'ALL' && t.format !== ui.assetFormat) return false;
      if (ui.assetSp !== 'ALL' && t.selling_point !== ui.assetSp) return false;
      if (ui.assetScene !== 'ALL' && t.scene !== ui.assetScene) return false;
      if (ui.assetQ && !(c.ad_name + ' ' + c.campaign_name + ' ' + c.primary_text + ' ' + Object.values(t).join(' ')).toLowerCase().includes(ui.assetQ.toLowerCase())) return false;
      return true;
    }).sort((a, b) => (b[ui.assetSort] || 0) - (a[ui.assetSort] || 0));

    root.innerHTML = `
      <div class="stack">
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">DELLA Meta 素材资产库（${list.length} / ${all.length} 条 · 100% 永久实图/视频封面直连预览）</h2>
              <div class="panel-sub">每条素材自动提取 6 维度内容标签；点击任意卡片可看高清原图、完整广告文案、并手动校准标签沉淀资产</div>
            </div>
            <div class="panel-tools">
              ${renderAccToolbar(state)}
              <div class="seg-tabs">
                <button class="seg-tab ${ui.assetView === 'grid' ? 'active' : ''}" data-aview="grid">画廊卡片</button>
                <button class="seg-tab ${ui.assetView === 'table' ? 'active' : ''}" data-aview="table">明细表格</button>
              </div>
              <button id="btnExportTagsCsv" class="btn btn-sm">导出素材标签库 CSV</button>
            </div>
          </div>

          <div class="panel-body">
            <div class="filter-bar">
              <input id="mAssetQ" class="input input-xs" style="width:200px" placeholder="搜索广告名、文案或卖点..." value="${A.esc(ui.assetQ)}" />
              <select id="mAssetFmt" class="input input-xs">
                <option value="ALL">全部素材形式</option>
                ${TAG_DIMS[0].options.map(o => `<option value="${o}" ${ui.assetFormat === o ? 'selected' : ''}>${o}</option>`).join('')}
              </select>
              <select id="mAssetSp" class="input input-xs">
                <option value="ALL">全部核心卖点</option>
                ${TAG_DIMS[1].options.map(o => `<option value="${o}" ${ui.assetSp === o ? 'selected' : ''}>${o}</option>`).join('')}
              </select>
              <select id="mAssetSc" class="input input-xs">
                <option value="ALL">全部使用场景</option>
                ${TAG_DIMS[2].options.map(o => `<option value="${o}" ${ui.assetScene === o ? 'selected' : ''}>${o}</option>`).join('')}
              </select>
              <select id="mAssetSort" class="input input-xs">
                <option value="dec_spend" ${ui.assetSort === 'dec_spend' ? 'selected' : ''}>按12月花费降序</option>
                <option value="tot_spend" ${ui.assetSort === 'tot_spend' ? 'selected' : ''}>按11-12月累计花费</option>
                <option value="dec_roas" ${ui.assetSort === 'dec_roas' ? 'selected' : ''}>按12月ROAS降序</option>
                <option value="dec_ctr" ${ui.assetSort === 'dec_ctr' ? 'selected' : ''}>按CTR降序</option>
              </select>
            </div>

            ${ui.assetView === 'grid' ? `
              <div class="creative-grid">
                ${list.slice(0, 48).map((c, idx) => {
                  const t = A.getEffectiveTags(c);
                  const isVid = c.media_type === 'VIDEO';
                  return `<article class="creative-card" data-open-ad="${A.esc(c.ad_id)}">
                    <div class="creative-thumb-wrap">
                      ${c.preview_url
                        ? `<img src="${A.esc(c.preview_url)}" alt="${A.esc(c.ad_name)}" loading="${idx < 9 ? 'eager' : 'lazy'}" onerror="this.style.display='none';this.nextElementSibling.style.display='block'" /><div class="creative-thumb-fallback" style="display:none">预览图加载失败</div>`
                        : `<div class="creative-thumb-fallback">暂无预览图</div>`}
                      <span class="creative-type-badge">${isVid ? '▶ VIDEO' : A.esc(c.media_type)}</span>
                      <span class="creative-status-badge ${c.status === 'ACTIVE' ? 'ACTIVE' : 'PAUSED'}">${c.status === 'ACTIVE' ? '投放中' : '已暂停'}</span>
                      ${c.dur_sec ? `<span class="creative-dur-badge">${Math.round(c.dur_sec)}s</span>` : ''}
                    </div>
                    <div class="creative-body">
                      <div class="creative-name" title="${A.esc(c.ad_name)}">${A.esc(c.ad_name)}</div>
                      <div class="creative-kpis">
                        <div><div class="ck-lbl">12月花费</div><div class="ck-val">${A.fmtUsd(c.dec_spend)}</div></div>
                        <div><div class="ck-lbl">ROAS</div><div class="ck-val ${c.dec_roas >= state.cfg.metaTargetRoas ? 'pos' : ''}">${A.fmtRoas(c.dec_roas)}</div></div>
                        <div><div class="ck-lbl">CTR</div><div class="ck-val">${A.fmtPct(c.dec_ctr, 2)}</div></div>
                        <div><div class="ck-lbl">频次</div><div class="ck-val ${(c.frequency || 0) >= 2.5 ? 'neg' : ''}">${c.frequency != null ? c.frequency.toFixed(1) : '—'}</div></div>
                      </div>
                      <div class="tag-chips">
                        <span class="tag-chip accent">${A.esc(t.format)}</span>
                        <span class="tag-chip accent">${A.esc(t.selling_point)}</span>
                        <span class="tag-chip">${A.esc(t.scene)}</span>
                        <span class="tag-chip">${A.esc(t.structure)}</span>
                        <span class="tag-chip">${A.esc(t.video_length)}</span>
                        <span class="tag-chip">${A.esc(t.user_type)}</span>
                      </div>
                      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-3);margin-top:auto">
                        <span>活跃 ${c.active_days} 天 · 累计 ${A.fmtUsd(c.tot_spend)}</span>
                        <span style="color:var(--brand);font-weight:600">预览/打标 →</span>
                      </div>
                    </div>
                  </article>`;
                }).join('')}
              </div>
              ${list.length > 48 ? `<div class="muted" style="text-align:center;margin-top:12px">当前展示前 48 条高消耗素材，可切换「明细表格」或使用筛选条件查看全部 ${list.length} 条。</div>` : ''}
            ` : `
              <div class="table-wrap">
                <table class="dt">
                  <thead><tr><th>预览</th><th>素材名称</th><th>6 维度标签</th><th class="num">活跃天数</th><th class="num">12月花费</th><th class="num">11-12月累计</th><th class="num">ROAS</th><th class="num">CPA</th><th class="num">CTR</th><th class="num">3s留存</th></tr></thead>
                  <tbody>
                    ${list.map(c => {
                      const t = A.getEffectiveTags(c);
                      return `<tr class="clickable" data-open-ad="${A.esc(c.ad_id)}">
                        <td><img class="mini-thumb" src="${A.esc(c.preview_url)}" alt="" loading="lazy" /></td>
                        <td style="max-width:220px"><strong class="trunc" style="display:block">${A.esc(c.ad_name)}</strong><div class="muted" style="font-size:10.5px">${A.esc(c.account_label)} · ${A.esc(c.media_type)}</div></td>
                        <td style="max-width:280px"><div class="tag-chips">${Object.values(t).map(v => `<span class="tag-chip">${A.esc(v)}</span>`).join('')}</div></td>
                        <td class="num">${c.active_days}d</td>
                        <td class="num"><strong>${A.fmtUsd(c.dec_spend)}</strong></td>
                        <td class="num">${A.fmtUsd(c.tot_spend)}</td>
                        <td class="num"><strong>${A.fmtRoas(c.dec_roas)}</strong></td>
                        <td class="num">${c.dec_cpa != null ? A.fmtUsd(c.dec_cpa) : '—'}</td>
                        <td class="num">${A.fmtPct(c.dec_ctr, 2)}</td>
                        <td class="num">${c.hook_3s != null ? A.fmtPct(c.hook_3s, 1) : '—'}</td>
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    bindAccToolbar(root, state);
    root.querySelectorAll('[data-aview]').forEach(b => b.addEventListener('click', () => { ui.assetView = b.dataset.aview; renderAssetLibrary(root, state); }));
    root.querySelector('#mAssetQ')?.addEventListener('input', e => { ui.assetQ = e.target.value; renderAssetLibrary(root, state); });
    root.querySelector('#mAssetFmt')?.addEventListener('change', e => { ui.assetFormat = e.target.value; renderAssetLibrary(root, state); });
    root.querySelector('#mAssetSp')?.addEventListener('change', e => { ui.assetSp = e.target.value; renderAssetLibrary(root, state); });
    root.querySelector('#mAssetSc')?.addEventListener('change', e => { ui.assetScene = e.target.value; renderAssetLibrary(root, state); });
    root.querySelector('#mAssetSort')?.addEventListener('change', e => { ui.assetSort = e.target.value; renderAssetLibrary(root, state); });
    root.querySelectorAll('[data-open-ad]').forEach(el => el.addEventListener('click', () => {
      const cr = state.data.meta.creatives.find(x => x.ad_id === el.dataset.openAd);
      if (cr) openCreativeModal(cr, state, () => renderAssetLibrary(root, state));
    }));
    root.querySelector('#btnExportTagsCsv')?.addEventListener('click', () => {
      const header = ['ad_id', 'account', 'ad_name', 'media_type', 'format', 'selling_point', 'scene', 'structure', 'video_length', 'user_type', 'dec_spend', 'tot_spend', 'dec_roas', 'dec_cpa', 'dec_ctr', 'frequency', 'preview_url'];
      const rows = list.map(c => {
        const t = A.getEffectiveTags(c);
        return [c.ad_id, c.account_label, c.ad_name, c.media_type, t.format, t.selling_point, t.scene, t.structure, t.video_length, t.user_type, c.dec_spend, c.tot_spend, c.dec_roas, c.dec_cpa ?? '', c.dec_ctr, c.frequency ?? '', c.preview_url]
          .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',');
      });
      const blob = new Blob(['\uFEFF' + [header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `DELLA_Meta_Creative_Assets_Tags_${state.dateEnd}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
      A.toast('已导出 6 维度素材资产标签表 CSV');
    });
  }

  /* ---------- Creative Preview & 6-Dimension Tag Editor Modal ---------- */
  function openCreativeModal(c, state, onSaved) {
    const A = DellaApp;
    const eff = A.getEffectiveTags(c);
    const vidObj = (state.data.meta.videos || []).find(v => v.ad_id === c.ad_id);

    const body = `
      <div class="grid-2" style="align-items:start">
        <div class="stack">
          <div style="border-radius:10px;overflow:hidden;border:1px solid var(--border);background:#0f172a;text-align:center">
            ${c.preview_url
              ? `<img src="${A.esc(c.preview_url)}" alt="${A.esc(c.ad_name)}" style="max-width:100%;max-height:360px;object-fit:contain;display:block;margin:0 auto" />`
              : `<div style="padding:60px;color:#94a3b8">无预览图</div>`}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px">
            <span class="pill pill-info">${A.esc(c.media_type)}${c.dur_sec ? ` · ${Math.round(c.dur_sec)}秒` : ''}</span>
            ${c.preview_url ? `<a href="${A.esc(c.preview_url)}" target="_blank" rel="noopener" style="color:var(--brand);font-weight:600">新窗口查看高清原图 ↗</a>` : ''}
          </div>
          <div class="panel" style="padding:12px">
            <div style="font-size:12px;font-weight:700;margin-bottom:6px">广告标题与正文文案</div>
            ${c.headline ? `<div style="font-weight:700;margin-bottom:4px">${A.esc(c.headline)}</div>` : ''}
            <div style="font-size:12px;color:var(--ink-2);white-space:pre-line;max-height:150px;overflow-y:auto">${A.esc(c.primary_text || '（动态目录或未提取到正文文案）')}</div>
          </div>
        </div>

        <div class="stack">
          <div class="grid-2" style="gap:8px">
            <div class="kpi-card"><div class="kpi-label">12月花费 / 累计花费</div><div class="kpi-val" style="font-size:17px">${A.fmtUsd(c.dec_spend)}</div><div class="kpi-sub">11-12月累计 ${A.fmtUsd(c.tot_spend)} · 活跃 ${c.active_days} 天</div></div>
            <div class="kpi-card"><div class="kpi-label">平台 ROAS / CPA</div><div class="kpi-val" style="font-size:17px">${A.fmtRoas(c.dec_roas)}</div><div class="kpi-sub">CPA ${c.dec_cpa != null ? A.fmtUsd(c.dec_cpa) : '—'} · 转化 ${c.dec_conv}</div></div>
            <div class="kpi-card"><div class="kpi-label">CTR / CPC / CPM</div><div class="kpi-val" style="font-size:17px">${A.fmtPct(c.dec_ctr, 2)}</div><div class="kpi-sub">CPC ${A.fmtUsd(c.dec_cpc, 2)} · CPM ${A.fmtUsd(c.dec_cpm, 2)}</div></div>
            <div class="kpi-card"><div class="kpi-label">频次 / 3秒留存 / 疲劳</div><div class="kpi-val" style="font-size:17px">${c.frequency != null ? c.frequency.toFixed(2) : '—'}</div><div class="kpi-sub">3s留存 ${c.hook_3s != null ? A.fmtPct(c.hook_3s, 1) : '—'} · ${A.esc(c.fatigue)}</div></div>
          </div>

          <form id="tagEditForm" class="panel" style="padding:14px">
            <div style="font-size:13px;font-weight:700;margin-bottom:10px">6 维度素材标签体系（支持人工校准并实时同步卖点分析）</div>
            <div class="form-grid" style="gap:10px">
              ${TAG_DIMS.map(dim => `
                <div>
                  <label class="field-label">${dim.label}</label>
                  <select class="input input-xs" style="width:100%" name="${dim.key}">
                    ${dim.options.map(opt => `<option value="${opt}" ${eff[dim.key] === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                  </select>
                </div>
              `).join('')}
            </div>
            <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end">
              <button type="submit" class="btn btn-primary btn-sm">保存标签校准</button>
            </div>
          </form>

          ${vidObj && vidObj.curve && vidObj.curve.length ? `
            <div class="panel" style="padding:12px">
              <div style="font-size:12.5px;font-weight:700;margin-bottom:6px">视频 0–14s+ 秒级留存曲线（前 3 秒留存 ${vidObj.ret_3s != null ? vidObj.ret_3s + '%' : '—'}）</div>
              <div id="modalVidCurve" class="chart-box sm"></div>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    A.openModal(
      c.ad_name,
      `${c.account_label} · Campaign: ${c.campaign_name} · Ad ID: ${c.ad_id}`,
      body,
      el => {
        el.querySelector('#tagEditForm')?.addEventListener('submit', e => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const next = {};
          for (const dim of TAG_DIMS) next[dim.key] = fd.get(dim.key);
          A.saveCreativeTags(c.ad_id, next);
          A.closeModal();
          if (onSaved) onSaved();
        });
        if (vidObj && vidObj.curve && vidObj.curve.length) {
          DellaCharts.renderVideoCurve('modalVidCurve', {
            seconds: vidObj.curve_seconds,
            curves: [{ name: c.ad_name.slice(0, 26), data: vidObj.curve }],
          });
        }
      }
    );
  }

  /* ---------- 04. 素材卖点与 6 维度标签交叉分析 ---------- */
  function renderSellingPoints(root, state) {
    const A = DellaApp;
    const list = filterByAcc(state.data.meta.creatives || []);
    const activeDim = TAG_DIMS.find(d => d.key === ui.sellDim) || TAG_DIMS[1];

    // Aggregate by active dimension using effective (including user-calibrated!) tags
    const agg = {};
    let totalSp = 0;
    for (const c of list) {
      const t = A.getEffectiveTags(c);
      const val = t[activeDim.key] || '未分类';
      if (!agg[val]) agg[val] = { label: val, cnt: 0, spend: 0, rev: 0, conv: 0, imp: 0, clk: 0, hookSum: 0, hookCnt: 0 };
      const sp = c.tot_spend || 0;
      totalSp += sp;
      agg[val].cnt++;
      agg[val].spend += sp;
      agg[val].rev += c.tot_val || 0;
      agg[val].conv += c.tot_conv || 0;
      agg[val].imp += c.dec_cpm > 0 ? (c.dec_spend / c.dec_cpm) * 1000 : 0;
      agg[val].clk += c.dec_cpc > 0 ? (c.dec_spend / c.dec_cpc) : 0;
      if (c.hook_3s != null) { agg[val].hookSum += c.hook_3s; agg[val].hookCnt++; }
    }
    const rows = Object.values(agg).map(x => ({
      ...x,
      share: totalSp > 0 ? (x.spend / totalSp) * 100 : 0,
      roas: x.spend > 0 ? x.rev / x.spend : 0,
      cpa: x.conv > 0 ? x.spend / x.conv : null,
      ctr: x.imp > 0 ? (x.clk / x.imp) * 100 : 0,
      hook3: x.hookCnt > 0 ? x.hookSum / x.hookCnt : null,
    })).sort((a, b) => b.spend - a.spend);

    // Build Selling Point x Format Cross Matrix for Heatmap
    const xFmts = TAG_DIMS[0].options;
    const ySps = TAG_DIMS[1].options;
    const cellMap = {};
    for (const c of list) {
      const t = A.getEffectiveTags(c);
      const k = t.format + '|' + t.selling_point;
      if (!cellMap[k]) cellMap[k] = { sp: 0, rev: 0, cnt: 0 };
      cellMap[k].sp += c.tot_spend || 0;
      cellMap[k].rev += c.tot_val || 0;
      cellMap[k].cnt++;
    }
    const heatData = [];
    const combos = [];
    xFmts.forEach((xf, xi) => {
      ySps.forEach((ys, yi) => {
        const cell = cellMap[xf + '|' + ys];
        const roas = cell && cell.sp > 0 ? Number((cell.rev / cell.sp).toFixed(2)) : 0;
        heatData.push([xi, yi, roas, cell ? cell.sp : 0, cell ? cell.cnt : 0]);
        if (cell && cell.sp >= 300) combos.push({ label: `${xf} × ${ys}`, roas, sp: cell.sp, cnt: cell.cnt });
      });
    });
    combos.sort((a, b) => b.roas - a.roas);

    root.innerHTML = `
      <div class="stack">
        <div class="callout pos">
          <strong>什么内容最打动 DELLA 用户？（基于 11–12 月 ${list.length} 条真实投放素材沉淀）</strong><br/>
          黄金内容组合 Top 3：${combos.slice(0, 3).map((x, i) => `<b>#${i + 1} ${A.esc(x.label)}</b>（ROAS ${A.fmtRoas(x.roas)}，${x.cnt}条，花费 ${A.fmtUsd(x.sp)}）`).join(' · ') || '数据积累中'}。
        </div>

        <div class="panel">
          <div class="panel-head">
            <div class="seg-tabs">
              ${TAG_DIMS.map(d => `<button class="seg-tab ${ui.sellDim === d.key ? 'active' : ''}" data-sdim="${d.key}">${d.label}</button>`).join('')}
            </div>
            <div class="panel-tools">${renderAccToolbar(state)}</div>
          </div>
          <div class="table-wrap">
            <table class="dt">
              <thead>
                <tr><th>${activeDim.label}</th><th class="num">素材条数</th><th class="num">11-12月累计花费</th><th class="num">花费占比</th><th class="num">平台转化价值</th><th class="num">平台 ROAS</th><th class="num">CPA</th><th class="num">均 CTR</th><th class="num">均 3s 留存</th></tr>
              </thead>
              <tbody>
                ${rows.map(r => `<tr>
                  <td><strong>${A.esc(r.label)}</strong></td>
                  <td class="num">${r.cnt}</td>
                  <td class="num"><strong>${A.fmtUsd(r.spend)}</strong></td>
                  <td class="num">${A.fmtPct(r.share, 1)}</td>
                  <td class="num">${A.fmtUsd(r.rev)}</td>
                  <td class="num ${r.roas >= 10 ? 'pos' : ''}"><strong>${A.fmtRoas(r.roas)}</strong></td>
                  <td class="num">${r.cpa != null ? A.fmtUsd(r.cpa) : '—'}</td>
                  <td class="num">${A.fmtPct(r.ctr, 2)}</td>
                  <td class="num">${r.hook3 != null ? A.fmtPct(r.hook3, 1) : '—'}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="grid-2">
          <div class="panel">
            <div class="panel-head"><div><h2 class="panel-title">「核心卖点 × 素材形式」ROAS 交叉热力矩阵</h2><div class="panel-sub">颜色越深表示该内容组合 ROAS 越高，辅助创意团队精准定选题</div></div></div>
            <div class="panel-body"><div id="mHeatChart" class="chart-box"></div></div>
          </div>
          <div class="panel">
            <div class="panel-head"><div><h2 class="panel-title">${activeDim.label} · 花费分布对比</h2></div></div>
            <div class="panel-body"><div id="mDimBarChart" class="chart-box"></div></div>
          </div>
        </div>
      </div>
    `;

    bindAccToolbar(root, state);
    root.querySelectorAll('[data-sdim]').forEach(b => b.addEventListener('click', () => { ui.sellDim = b.dataset.sdim; renderSellingPoints(root, state); }));

    DellaCharts.renderHeatmap('mHeatChart', { xLabels: xFmts, yLabels: ySps, data: heatData, metricLabel: '平台 ROAS' });
    DellaCharts.renderHBar('mDimBarChart', { labels: rows.map(r => r.label), values: rows.map(r => r.spend), color: '#0866ff', unit: '$' });
  }

  /* ---------- 05. 视频留存深度分析（前3秒留存 / 播放深度 / 完播率 / 0-14s曲线） ---------- */
  function renderVideoAnalysis(root, state) {
    const A = DellaApp;
    const vids = filterByAcc(state.data.meta.videos || []);
    const sel = vids[ui.selectedVidIdx] || vids[0];
    const avg3s = vids.filter(v => v.ret_3s != null).reduce((s, v, _, arr) => s + v.ret_3s / arr.length, 0);
    const avgP25 = vids.reduce((s, v) => s + (v.p25_rate || 0), 0) / Math.max(1, vids.length);
    const avgP100 = vids.reduce((s, v) => s + (v.p100_rate || 0), 0) / Math.max(1, vids.length);
    const avgWatch = vids.filter(v => v.avg_watch_sec != null).reduce((s, v, _, arr) => s + v.avg_watch_sec / arr.length, 0);

    root.innerHTML = `
      <div class="stack">
        <div class="grid-4">
          <div class="kpi-card"><div class="kpi-label">已采集留存视频广告</div><div class="kpi-val">${vids.length} 条</div><div class="kpi-sub">近 30 天 Meta 原生逐秒曲线</div></div>
          <div class="kpi-card"><div class="kpi-label">平均前 3 秒留存率</div><div class="kpi-val">${A.fmtPct(avg3s, 1)}</div><div class="kpi-sub">行业基准 &ge; 30% 为优秀 Hook</div></div>
          <div class="kpi-card"><div class="kpi-label">平均 25% / 100% 完播率</div><div class="kpi-val">${A.fmtPct(avgP25, 1)} / ${A.fmtPct(avgP100, 1)}</div><div class="kpi-sub">占视频起播次数比例</div></div>
          <div class="kpi-card"><div class="kpi-label">平均观看时长</div><div class="kpi-val">${avgWatch.toFixed(1)} 秒</div><div class="kpi-sub">点击下方任意视频切换曲线</div></div>
        </div>

        ${sel ? `
        <div class="panel">
          <div class="panel-head">
            <div style="display:flex;align-items:center;gap:12px">
              ${sel.preview_url ? `<img class="mini-thumb" style="width:52px;height:52px" src="${A.esc(sel.preview_url)}" alt="" />` : ''}
              <div>
                <h2 class="panel-title">秒级留存曲线对比：${A.esc(sel.ad_name)}</h2>
                <div class="panel-sub">3秒留存 <b>${sel.ret_3s ?? '—'}%</b> · 25%播 ${A.fmtPct(sel.p25_rate, 1)} · 50%播 ${A.fmtPct(sel.p50_rate, 1)} · 完播 ${A.fmtPct(sel.p100_rate, 1)} · 均看 ${sel.avg_watch_sec ?? '—'}s（虚线对比 Top 3 均线）</div>
              </div>
            </div>
            <div class="panel-tools">${renderAccToolbar(state)}</div>
          </div>
          <div class="panel-body">
            <div id="mVideoCurveChart" class="chart-box"></div>
          </div>
        </div>` : ''}

        <div class="panel">
          <div class="panel-head"><div><h2 class="panel-title">全部视频素材留存漏斗明细（点击行切换上方 0–14s+ 秒级曲线）</h2></div></div>
          <div class="table-wrap">
            <table class="dt">
              <thead><tr><th>封面</th><th>视频广告名称</th><th>卖点 / 场景</th><th class="num">12月花费</th><th class="num">ROAS</th><th class="num">前3秒留存</th><th class="num">25%播放</th><th class="num">50%播放</th><th class="num">75%播放</th><th class="num">100%完播</th><th class="num">均看(秒)</th></tr></thead>
              <tbody>
                ${vids.map((v, i) => `
                  <tr class="clickable" style="${i === ui.selectedVidIdx ? 'background:var(--brand-soft)' : ''}" data-pick-vid="${i}">
                    <td><img class="mini-thumb" src="${A.esc(v.preview_url)}" alt="" loading="lazy" /></td>
                    <td style="max-width:240px"><strong class="trunc" style="display:block">${A.esc(v.ad_name)}</strong><div class="muted trunc" style="font-size:10.5px">${A.esc(v.account_label)}</div></td>
                    <td><span class="tag-chip accent">${A.esc(v.tags?.selling_point || '—')}</span> <span class="tag-chip">${A.esc(v.tags?.scene || '—')}</span></td>
                    <td class="num"><strong>${A.fmtUsd(v.spend)}</strong></td>
                    <td class="num"><strong>${A.fmtRoas(v.roas)}</strong></td>
                    <td class="num ${(v.ret_3s || 0) >= 30 ? 'pos' : (v.ret_3s || 0) < 20 ? 'neg' : ''}"><strong>${v.ret_3s != null ? v.ret_3s.toFixed(0) + '%' : '—'}</strong></td>
                    <td class="num">${A.fmtPct(v.p25_rate, 1)}</td>
                    <td class="num">${A.fmtPct(v.p50_rate, 1)}</td>
                    <td class="num">${A.fmtPct(v.p75_rate, 1)}</td>
                    <td class="num">${A.fmtPct(v.p100_rate, 1)}</td>
                    <td class="num">${v.avg_watch_sec != null ? v.avg_watch_sec + 's' : '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindAccToolbar(root, state);
    root.querySelectorAll('[data-pick-vid]').forEach(tr => tr.addEventListener('click', () => {
      ui.selectedVidIdx = Number(tr.dataset.pickVid);
      renderVideoAnalysis(root, state);
    }));

    if (sel && sel.curve && sel.curve.length) {
      // Compute benchmark average curve across all videos of matching length
      const len = sel.curve.length;
      const avgCurve = Array.from({ length: len }, (_, idx) => {
        const vals = vids.filter(v => v.curve && v.curve.length > idx).map(v => v.curve[idx]);
        return vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)) : null;
      });
      DellaCharts.renderVideoCurve('mVideoCurveChart', {
        seconds: sel.curve_seconds,
        curves: [
          { name: sel.ad_name.slice(0, 30), data: sel.curve },
          { name: 'DELLA 全部视频平均留存曲线', data: avgCurve },
        ],
      });
    }
  }

  /* ---------- 06. 素材疲劳监控（CTR × 频次 × CPA 周趋势） ---------- */
  function renderFatigue(root, state) {
    const A = DellaApp;
    const items = filterByAcc(state.data.meta.fatigue || []);
    const sel = items[ui.selectedFatigueIdx] || items[0];
    const sevCnt = items.filter(x => x.fatigue === '严重疲劳').length;
    const mildCnt = items.filter(x => x.fatigue === '轻度疲劳').length;

    root.innerHTML = `
      <div class="stack">
        <div class="grid-4">
          <div class="kpi-card"><div class="kpi-label">追踪中核心素材</div><div class="kpi-val">${items.length} 条</div><div class="kpi-sub">连续投放 ≥ 2 周且花费 ≥ $150</div></div>
          <div class="kpi-card" style="border-color:var(--neg-border)"><div class="kpi-label"><span class="neg">严重疲劳告警</span></div><div class="kpi-val neg">${sevCnt} 条</div><div class="kpi-sub">频次 ≥ 2.6 或 频次涨+CTR跌20%</div></div>
          <div class="kpi-card" style="border-color:var(--warn-border)"><div class="kpi-label"><span class="warn">轻度疲劳观察</span></div><div class="kpi-val warn">${mildCnt} 条</div><div class="kpi-sub">建议准备替代首帧/新版本</div></div>
          <div class="kpi-card"><div class="kpi-label"><span class="pos">健康可续投</span></div><div class="kpi-val pos">${items.length - sevCnt - mildCnt} 条</div><div class="kpi-sub">频次健康，CTR 保持稳定</div></div>
        </div>

        ${sel ? `
        <div class="panel">
          <div class="panel-head">
            <div style="display:flex;align-items:center;gap:12px">
              ${sel.preview_url ? `<img class="mini-thumb" src="${A.esc(sel.preview_url)}" alt="" />` : ''}
              <div>
                <h2 class="panel-title">素材疲劳轨迹：${A.esc(sel.ad_name)}</h2>
                <div class="panel-sub">柱状为周频次 (Frequency)，折线为 CTR (%) 与 CPA ($)，直观捕捉受众触达饱和拐点</div>
              </div>
            </div>
            <div class="panel-tools">${renderAccToolbar(state)}</div>
          </div>
          <div class="panel-body"><div id="mFatigueChart" class="chart-box"></div></div>
        </div>` : ''}

        <div class="panel">
          <div class="panel-head"><div><h2 class="panel-title">核心素材周度疲劳监控表（点击任意行切换上方趋势图）</h2></div></div>
          <div class="table-wrap">
            <table class="dt">
              <thead><tr><th>预览</th><th>素材名称</th><th>状态判定</th><th class="num">活跃周数</th><th class="num">累计花费</th><th class="num">首周 → 末周频次</th><th class="num">首周 → 末周 CTR</th><th class="num">末周 CPA</th></tr></thead>
              <tbody>
                ${items.map((f, idx) => {
                  const w0 = f.weeks[0] || {};
                  const w1 = f.weeks[f.weeks.length - 1] || {};
                  const cls = f.fatigue === '严重疲劳' ? 'pill-neg' : f.fatigue === '轻度疲劳' ? 'pill-warn' : 'pill-pos';
                  return `<tr class="clickable" style="${idx === ui.selectedFatigueIdx ? 'background:var(--brand-soft)' : ''}" data-pick-fat="${idx}">
                    <td><img class="mini-thumb" src="${A.esc(f.preview_url)}" alt="" loading="lazy" /></td>
                    <td style="max-width:250px"><strong class="trunc" style="display:block">${A.esc(f.ad_name)}</strong><div class="muted" style="font-size:10.5px">${A.esc(f.account_label)}</div></td>
                    <td><span class="pill ${cls}">${A.esc(f.fatigue)}</span></td>
                    <td class="num">${f.weeks.length} 周</td>
                    <td class="num"><strong>${A.fmtUsd(f.tot_spend)}</strong></td>
                    <td class="num mono">${w0.freq ?? '—'} → <b>${w1.freq ?? '—'}</b></td>
                    <td class="num mono">${w0.ctr != null ? w0.ctr + '%' : '—'} → <b>${w1.ctr != null ? w1.ctr + '%' : '—'}</b></td>
                    <td class="num">${w1.cpa != null ? A.fmtUsd(w1.cpa) : '—'}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindAccToolbar(root, state);
    root.querySelectorAll('[data-pick-fat]').forEach(tr => tr.addEventListener('click', () => {
      ui.selectedFatigueIdx = Number(tr.dataset.pickFat);
      renderFatigue(root, state);
    }));

    if (sel && sel.weeks && sel.weeks.length) {
      DellaCharts.renderTrend('mFatigueChart', {
        dates: sel.weeks.map(w => w.w),
        bars: [{ name: '周频次 (Frequency)', data: sel.weeks.map(w => w.freq), color: 'rgba(217, 119, 6, 0.35)' }],
        lines: [
          { name: 'CTR (%)', data: sel.weeks.map(w => w.ctr), color: '#2563eb', yAxisIndex: 1 },
          { name: '3秒留存 (%)', data: sel.weeks.map(w => w.hook_3s), color: '#059669', dashed: true, yAxisIndex: 1 },
        ],
        leftFmt: 'n', rightFmt: '%',
      });
    }
  }

  /* ---------- 07. 人群与新客分析 ---------- */
  function renderAudience(root, state) {
    const A = DellaApp;
    const aud = state.data.meta.audiences || {};
    const buckets = aud.buckets || [];
    const geoSt = aud.geo_states || [];
    const totSp = buckets.reduce((s, b) => s + (b.spend || 0), 0) || 1;

    root.innerHTML = `
      <div class="stack">
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head"><div><h2 class="panel-title">新客拉新 vs 再营销 vs 兴趣/目录 受众桶表现（12月MTD）</h2><div class="panel-sub">拆解 Ad Set 受众层级配置与花费产出比</div></div></div>
            <div class="panel-body"><div id="mAudBar" class="chart-box"></div></div>
          </div>

          <div class="panel">
            <div class="panel-head"><div><h2 class="panel-title">各受众层级效率对账表</h2></div></div>
            <div class="table-wrap">
              <table class="dt">
                <thead><tr><th>受众层级</th><th class="num">组/广告</th><th class="num">12月花费</th><th class="num">占比</th><th class="num">ROAS</th><th class="num">CPA</th><th class="num">CPM</th><th class="num">CTR</th></tr></thead>
                <tbody>
                  ${buckets.map(b => `<tr>
                    <td><strong>${A.esc(b.bucket)}</strong></td>
                    <td class="num">${b.adsets} / ${b.ads}</td>
                    <td class="num"><strong>${A.fmtUsd(b.spend)}</strong></td>
                    <td class="num">${A.fmtPct((b.spend / totSp) * 100, 1)}</td>
                    <td class="num"><strong>${A.fmtRoas(b.roas)}</strong></td>
                    <td class="num">${b.cpa != null ? A.fmtUsd(b.cpa) : '—'}</td>
                    <td class="num">${A.fmtUsd(b.cpm, 2)}</td>
                    <td class="num">${A.fmtPct(b.ctr, 2)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><div><h2 class="panel-title">Meta 分州触达人数、频次与 CPM Top 20（12月闭周汇总）</h2><div class="panel-sub">识别高 CPM 或高频次饱和州，配合 Google 地域天气优化跨渠道预算分配</div></div></div>
          <div class="table-wrap">
            <table class="dt">
              <thead><tr><th>美国州</th><th class="num">花费</th><th class="num">去重触达人数</th><th class="num">曝光</th><th class="num">人均频次</th><th class="num">CPM</th><th class="num">CTR</th></tr></thead>
              <tbody>
                ${geoSt.slice(0, 20).map(s => `<tr>
                  <td><strong>${A.esc(s.state)}</strong> <span class="muted">${A.esc(s.name)}</span></td>
                  <td class="num"><strong>${A.fmtUsd(s.spend)}</strong></td>
                  <td class="num">${A.fmtNum(s.reach)}</td>
                  <td class="num">${A.fmtNum(s.imp)}</td>
                  <td class="num ${(s.freq || 0) >= 3.0 ? 'warn' : ''}">${s.freq != null ? s.freq.toFixed(2) : '—'}</td>
                  <td class="num">${A.fmtUsd(s.cpm, 2)}</td>
                  <td class="num">${A.fmtPct(s.ctr, 2)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    DellaCharts.renderHBar('mAudBar', {
      labels: buckets.map(b => b.bucket),
      values: buckets.map(b => b.spend),
      color: '#0866ff',
      unit: '$',
    });
  }

  /* ---------- 08. 素材测试复盘（测试成本 / 成功率 / 生命周期） ---------- */
  function renderTesting(root, state) {
    const A = DellaApp;
    const cfg = state.cfg;
    const minSpend = cfg.testMinSpend || 200;
    const targetRoas = cfg.metaTargetRoas || 3.2;
    const all = filterByAcc(state.data.meta.creatives || []);

    // Classify every creative into Winner (跑通放量) / Testing (测试观察中) / Failed (淘汰止损)
    const winners = [];
    const testing = [];
    const failed = [];
    for (const c of all) {
      if (c.tot_spend >= minSpend && c.tot_roas >= targetRoas) {
        winners.push({ ...c, test_state: '跑通胜出' });
      } else if (c.tot_spend < minSpend && c.status === 'ACTIVE') {
        testing.push({ ...c, test_state: '测试观察中' });
      } else {
        failed.push({ ...c, test_state: '未达标/淘汰' });
      }
    }
    const decided = winners.length + failed.length;
    const winRate = decided > 0 ? (winners.length / decided) * 100 : 0;
    const failedSpend = failed.reduce((s, x) => s + (x.tot_spend || 0), 0);
    const totalTestSpend = all.reduce((s, x) => s + Math.min(x.tot_spend || 0, minSpend), 0);
    const costPerWinner = winners.length > 0 ? totalTestSpend / winners.length : 0;
    const avgWinnerLife = winners.length > 0 ? winners.reduce((s, x) => s + (x.active_days || 0), 0) / winners.length : 0;

    const merged = [...winners, ...testing, ...failed].sort((a, b) => (b.tot_spend || 0) - (a.tot_spend || 0));

    root.innerHTML = `
      <div class="stack">
        <div class="callout">
          <strong>素材测试判定口径（可在右上角「目标设置」自定义）：</strong>
          累计花费 ≥ <b>${A.fmtUsd(minSpend)}</b> 且平台 ROAS ≥ <b>${A.fmtRoas(targetRoas)}</b> 记为「跑通胜出」；花费未满门槛且投放中记为「测试观察中」；其余记为「未达标/淘汰」。
        </div>

        <div class="grid-5">
          <div class="kpi-card"><div class="kpi-label">参与测试素材数</div><div class="kpi-val">${all.length} 条</div><div class="kpi-sub">胜出 ${winners.length} · 观察 ${testing.length} · 淘汰 ${failed.length}</div></div>
          <div class="kpi-card"><div class="kpi-label">素材测试成功率</div><div class="kpi-val ${winRate >= 30 ? 'pos' : 'warn'}">${A.fmtPct(winRate, 1)}</div><div class="kpi-sub">胜出 ÷ (胜出 + 淘汰)</div></div>
          <div class="kpi-card"><div class="kpi-label">沉没试错花费</div><div class="kpi-val neg">${A.fmtUsd(failedSpend)}</div><div class="kpi-sub">未达标素材总消耗</div></div>
          <div class="kpi-card"><div class="kpi-label">单条胜出测试成本</div><div class="kpi-val">${A.fmtUsd(costPerWinner)}</div><div class="kpi-sub">测试预算池 ÷ 胜出条数</div></div>
          <div class="kpi-card"><div class="kpi-label">胜出素材平均生命周期</div><div class="kpi-val pos">${avgWinnerLife.toFixed(1)} 天</div><div class="kpi-sub">11–12月活跃有消耗天数</div></div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div><h2 class="panel-title">素材测试全周期台账（点击任意行预览素材与标签）</h2></div>
            <div class="panel-tools">${renderAccToolbar(state)}</div>
          </div>
          <div class="table-wrap">
            <table class="dt">
              <thead><tr><th>预览</th><th>素材名称</th><th>状态池</th><th>核心标签</th><th class="num">首投日期</th><th class="num">活跃生命周期</th><th class="num">累计花费</th><th class="num">累计 ROAS</th><th class="num">CPA</th></tr></thead>
              <tbody>
                ${merged.map(c => {
                  const t = A.getEffectiveTags(c);
                  const cls = c.test_state === '跑通胜出' ? 'pill-pos' : c.test_state === '测试观察中' ? 'pill-info' : 'pill-neg';
                  return `<tr class="clickable" data-open-ad="${A.esc(c.ad_id)}">
                    <td><img class="mini-thumb" src="${A.esc(c.preview_url)}" alt="" loading="lazy" /></td>
                    <td style="max-width:240px"><strong class="trunc" style="display:block">${A.esc(c.ad_name)}</strong><div class="muted" style="font-size:10.5px">${A.esc(c.account_label)}</div></td>
                    <td><span class="pill ${cls}">${A.esc(c.test_state)}</span></td>
                    <td><span class="tag-chip accent">${A.esc(t.format)}</span> <span class="tag-chip">${A.esc(t.selling_point)}</span></td>
                    <td class="num mono">${A.esc(c.first_seen || c.created_time || '—')}</td>
                    <td class="num"><strong>${c.active_days} 天</strong></td>
                    <td class="num"><strong>${A.fmtUsd(c.tot_spend)}</strong></td>
                    <td class="num"><strong>${A.fmtRoas(c.tot_roas)}</strong></td>
                    <td class="num">${c.tot_cpa != null ? A.fmtUsd(c.tot_cpa) : '—'}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindAccToolbar(root, state);
    root.querySelectorAll('[data-open-ad]').forEach(tr => tr.addEventListener('click', () => {
      const cr = state.data.meta.creatives.find(x => x.ad_id === tr.dataset.openAd);
      if (cr) openCreativeModal(cr, state, () => renderTesting(root, state));
    }));
  }

  /* ---------- 09. 放量追踪（增加预算后的效率变化） ---------- */
  function renderScaling(root, state) {
    const A = DellaApp;
    const events = filterByAcc(state.data.meta.scaling || []);
    const okCnt = events.filter(x => x.verdict === '健康放量').length;
    const warnCnt = events.filter(x => x.verdict === '效率承压').length;
    const badCnt = events.filter(x => x.verdict === '放量衰减').length;

    root.innerHTML = `
      <div class="stack">
        <div class="grid-4">
          <div class="kpi-card"><div class="kpi-label">检测到显著放量动作</div><div class="kpi-val">${events.length} 次</div><div class="kpi-sub">连续 4 日均花跃升 ≥ +35%（日花≥$60）</div></div>
          <div class="kpi-card"><div class="kpi-label"><span class="pos">健康放量</span></div><div class="kpi-val pos">${okCnt} 次</div><div class="kpi-sub">加预算后 ROAS 稳住或继续上升</div></div>
          <div class="kpi-card"><div class="kpi-label"><span class="warn">效率承压</span></div><div class="kpi-val warn">${warnCnt} 次</div><div class="kpi-sub">ROAS 出现一定回落，需控频次</div></div>
          <div class="kpi-card"><div class="kpi-label"><span class="neg">放量衰减</span></div><div class="kpi-val neg">${badCnt} 次</div><div class="kpi-sub">放量后效率跌破阈值，建议回调预算</div></div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div><h2 class="panel-title">放量前后日均花费对比（Top 12 显著加预算系列）</h2><div class="panel-sub">对比放量前 4 日 vs 放量后 4 日的真实预算爬坡幅度与 ROAS 承受力</div></div>
            <div class="panel-tools">${renderAccToolbar(state)}</div>
          </div>
          <div class="panel-body"><div id="mScaleChart" class="chart-box"></div></div>
        </div>

        <div class="panel">
          <div class="panel-head"><div><h2 class="panel-title">Meta 系列放量追踪复盘表</h2></div></div>
          <div class="table-wrap">
            <table class="dt">
              <thead>
                <tr><th>账户</th><th>放量拐点日</th><th>Campaign 系列</th><th class="num">放量前日均</th><th class="num">放量后日均</th><th class="num">增幅 %</th><th class="num">前 ROAS → 后 ROAS</th><th class="num">前 CPA → 后 CPA</th><th>放量判定</th></tr>
              </thead>
              <tbody>
                ${events.map(e => {
                  const cls = e.verdict === '健康放量' ? 'pill-pos' : e.verdict === '效率承压' ? 'pill-warn' : 'pill-neg';
                  return `<tr>
                    <td><span class="pill pill-neutral">${A.esc(e.account_label.slice(-6))}</span></td>
                    <td class="mono">${A.esc(e.date)}</td>
                    <td style="max-width:250px"><strong class="trunc" style="display:block">${A.esc(e.campaign)}</strong></td>
                    <td class="num">${A.fmtUsd(e.before_spend)}</td>
                    <td class="num"><strong>${A.fmtUsd(e.after_spend)}</strong></td>
                    <td class="num"><span class="delta up">+${e.jump_pct.toFixed(0)}%</span></td>
                    <td class="num mono">${A.fmtRoas(e.before_roas)} → <b>${A.fmtRoas(e.after_roas)}</b></td>
                    <td class="num mono">${e.before_cpa ? A.fmtUsd(e.before_cpa) : '—'} → <b>${e.after_cpa ? A.fmtUsd(e.after_cpa) : '—'}</b></td>
                    <td><span class="pill ${cls}">${A.esc(e.verdict)}</span></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindAccToolbar(root, state);
    const topS = events.slice(0, 12);
    DellaCharts.renderHBar('mScaleChart', {
      labels: topS.map(x => x.campaign.slice(0, 26)),
      values: topS.map(x => x.before_spend),
      secondValues: topS.map(x => x.after_spend),
      secondName: '放量后日均花费',
      color: '#94a3b8',
      secondColor: '#0866ff',
      unit: '$',
    });
  }

  return { render };
})();
