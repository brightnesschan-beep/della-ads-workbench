/* ==========================================================================
   Workspace 03: DELLA Meta Ads 9-Page Creative & Acquisition Workbench
   Real Permanent Preview Media · 6-Dimension Creative Tagging · Video Curves
   ========================================================================== */
window.DellaMetaWb = (() => {
  const TAG_DIMS = [
    { key: 'format', label: '素材形式', options: ['UGC', '产品演示', '视频', '静态图片', '轮播/目录多图', '目录动态图'] },
    { key: 'selling_point', label: '核心卖点', options: ['节能', '制冷', '制热', '静音', '安装', '性价比', '促销权益'] },
    { key: 'scene', label: '使用场景', options: ['Bedroom', 'Garage', 'Living Room', 'Whole Home', 'Pool'] },
    { key: 'structure', label: '内容结构', options: ['痛点切入', '效果对比', '用户证言', '产品卖点直给', '促销权益直给'] },
    { key: 'video_length', label: '视频长度', options: ['15秒', '30秒', '60秒', '60秒+', '静态/图文'] },
    { key: 'user_type', label: '用户类型', options: ['家庭用户', 'DIY用户', '房屋业主', '再营销潜客'] },
  ];

  const PRODUCT_OPTIONS = [
    'Mini Split 主力系列',
    '9K BTU Mini Split',
    '12K BTU Mini Split',
    '18K BTU Mini Split',
    '24K BTU Mini Split',
    '36K BTU 大匹数单联机',
    'Multi-Zone 多联机',
    'Optima Series 变频空调',
    'Vita Series 变频空调',
    'Hero / Arva 系列空调',
    'Heat Pump 冷暖热泵空调',
    'Pool Heater 泳池热泵',
    'Window / Portable 窗机移动',
    '全系列 Mini Split 目录',
  ];

  let ui = {
    acc: 'ALL',
    campLevel: 'campaign',
    campQ: '',
    assetView: 'db',
    assetQ: '',
    assetProduct: 'ALL',
    assetFormat: 'ALL',
    assetSp: 'ALL',
    assetScene: 'ALL',
    assetLife: 'ALL',
    assetSort: 'tot_spend',
    sellDim: 'selling_point',
    seoTab: 'gaps',
    selectedVidIdx: 0,
    selectedFatigueIdx: 0,
  };

  function filterByAcc(arr) {
    if (ui.acc === 'ALL') return arr;
    return arr.filter(x => x.account_key === ui.acc || x.account_label === ui.acc || x.is_manual);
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
      m_funnel: (r, s) => window.DellaMetaFunnelAud ? DellaMetaFunnelAud.renderFunnel(r, s) : renderOverview(r, s),
      m_assets: renderAssetLibrary,
      m_selling: renderSellingPoints,
      m_video: renderVideoAnalysis,
      m_fatigue: renderFatigue,
      m_audience: (r, s) => window.DellaMetaFunnelAud ? DellaMetaFunnelAud.renderAudiencePackages(r, s) : renderAudience(r, s),
      m_testing: renderTesting,
      m_scaling: renderScaling,
      m_changes: (r, s) => window.DellaMetaFunnelAud ? DellaMetaFunnelAud.renderChanges(r, s) : renderOverview(r, s),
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

    const topCreatives = filterByAcc(A.getAllCreatives()).filter(c => c.dec_spend >= 200).sort((a, b) => (b.dec_roas || 0) - (a.dec_roas || 0));
    const fatigueSevere = filterByAcc(M.fatigue).filter(f => f.fatigue === '严重疲劳');
    const healthyScales = (M.scaling || []).filter(s => s.verdict === '健康放量');

    root.innerHTML = `
      <div class="stack">
        ${window.DellaActionCenter ? DellaActionCenter.renderRoleBanner('Meta', state) : ''}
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

  /* ---------- CSV Line Parser Helper (Supports Quoted Fields) ---------- */
  function parseCsvText(text) {
    const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const lines = clean.split('\n').filter(l => l.trim().length > 0);
    if (lines.length < 2) return [];
    const splitRow = line => {
      const out = [];
      let cur = '', inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
          else inQ = !inQ;
        } else if (ch === ',' && !inQ) {
          out.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      out.push(cur.trim());
      return out;
    };
    const headers = splitRow(lines[0]);
    return lines.slice(1).map(l => {
      const cols = splitRow(l);
      const obj = {};
      headers.forEach((h, idx) => { obj[h] = cols[idx] ?? ''; });
      return obj;
    });
  }

  /* ---------- 03. 素材资产数据库（可维护表 + 画廊预览 + CSV 双向同步 + 生命周期） ---------- */
  function renderAssetLibrary(root, state) {
    const A = DellaApp;
    const all = filterByAcc(A.getAllCreatives());
    const products = Array.from(new Set(all.map(c => c.product || 'Mini Split 主力系列'))).sort();
    const lifeStages = ['长青主力', '黄金放量期', '成熟观察期', '疲劳衰退期', '初期测试', '测试淘汰'];

    const list = all.filter(c => {
      const t = A.getEffectiveTags(c);
      if (ui.assetProduct !== 'ALL' && (c.product || '') !== ui.assetProduct) return false;
      if (ui.assetFormat !== 'ALL' && t.format !== ui.assetFormat) return false;
      if (ui.assetSp !== 'ALL' && t.selling_point !== ui.assetSp) return false;
      if (ui.assetScene !== 'ALL' && t.scene !== ui.assetScene) return false;
      if (ui.assetLife !== 'ALL' && (c.lifecycle_stage || '') !== ui.assetLife) return false;
      if (ui.assetQ) {
        const hay = `${c.asset_code || ''} ${c.ad_id} ${c.product || ''} ${c.ad_name} ${c.campaign_name} ${c.primary_text || ''} ${c.notes || ''} ${Object.values(t).join(' ')}`.toLowerCase();
        if (!hay.includes(ui.assetQ.toLowerCase())) return false;
      }
      return true;
    }).sort((a, b) => {
      const k = ui.assetSort;
      if (k === 'dec_cpa') {
        const av = a.dec_cpa ?? 1e9, bv = b.dec_cpa ?? 1e9;
        return av - bv;
      }
      return (b[k] || 0) - (a[k] || 0);
    });

    // Live Creative Database KPI summary
    const totSpend = list.reduce((s, c) => s + (c.tot_spend || c.dec_spend || 0), 0);
    const avgLife = list.length ? list.reduce((s, c) => s + (c.active_days || 0), 0) / list.length : 0;
    const evergreenCnt = list.filter(c => (c.active_days || 0) >= 21).length;
    const manualCnt = list.filter(c => c.is_manual).length;

    root.innerHTML = `
      <div class="stack">
        <!-- Creative DB Summary KPIs -->
        <div class="grid-4">
          <div class="kpi-card">
            <div class="kpi-label"><span>入库素材总数</span><span class="pill pill-info">${manualCnt ? `含自建 ${manualCnt}` : '全量同步'}</span></div>
            <div class="kpi-val">${list.length} <span class="muted" style="font-size:13px;font-weight:500">/ ${all.length} 条</span></div>
            <div class="kpi-sub">每条均含固定短码 ID · 支持 CSV 双向维护</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>筛选素材累计花费</span></div>
            <div class="kpi-val">${A.fmtUsd(totSpend)}</div>
            <div class="kpi-sub">11–12 月累计实投沉淀数据</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>平均投放生命周期</span><span class="pill pill-pos">长青 ≥21天: ${evergreenCnt}条</span></div>
            <div class="kpi-val">${avgLife.toFixed(1)} 天</div>
            <div class="kpi-sub">追踪从首投至衰退的真实存活周期</div>
          </div>
          <div class="kpi-card" style="cursor:pointer;border-color:var(--brand)" onclick="DellaApp.nav('meta','m_selling')">
            <div class="kpi-label"><span>素材沉淀 → 站内反哺</span><span class="pill pill-pos">查看洞察 →</span></div>
            <div class="kpi-val" style="font-size:16px;color:var(--brand)">反哺 PDP 商品页 & SEO</div>
            <div class="kpi-sub">自动将高 ROAS 卖点/形式映射至详情页与自然词</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">DELLA Meta 素材资产数据库（可维护 · 点击行预览原图并编辑商品/卖点/备注）</h2>
              <div class="panel-sub">标准字段：素材ID · 商品 · 卖点 · 形式 · 花费 · CTR · CPA · ROAS · 生命周期（修改后即时重算卖点交叉矩阵与 PDP/SEO 建议）</div>
            </div>
            <div class="panel-tools">
              ${renderAccToolbar(state)}
              <div class="seg-tabs">
                <button class="seg-tab ${ui.assetView === 'db' ? 'active' : ''}" data-aview="db">素材数据库表</button>
                <button class="seg-tab ${ui.assetView === 'grid' ? 'active' : ''}" data-aview="grid">画廊卡片预览</button>
              </div>
              <button id="btnAddCreative" class="btn btn-sm btn-primary">+ 新增素材记录</button>
              <button id="btnImportTagsCsv" class="btn btn-sm" title="上传修改后的 CSV 批量更新商品与标签">导入 CSV</button>
              <button id="btnExportTagsCsv" class="btn btn-sm">导出 CSV</button>
              <input id="csvImportInput" type="file" accept=".csv,text/csv" style="display:none" />
            </div>
          </div>

          <div class="panel-body">
            <div class="filter-bar">
              <input id="mAssetQ" class="input input-xs" style="width:185px" placeholder="搜索 ID、商品、文案或备注..." value="${A.esc(ui.assetQ)}" />
              <select id="mAssetProd" class="input input-xs">
                <option value="ALL">全部商品</option>
                ${products.map(p => `<option value="${A.esc(p)}" ${ui.assetProduct === p ? 'selected' : ''}>${A.esc(p)}</option>`).join('')}
              </select>
              <select id="mAssetSp" class="input input-xs">
                <option value="ALL">全部卖点</option>
                ${TAG_DIMS[1].options.map(o => `<option value="${o}" ${ui.assetSp === o ? 'selected' : ''}>${o}</option>`).join('')}
              </select>
              <select id="mAssetFmt" class="input input-xs">
                <option value="ALL">全部形式</option>
                ${TAG_DIMS[0].options.map(o => `<option value="${o}" ${ui.assetFormat === o ? 'selected' : ''}>${o}</option>`).join('')}
              </select>
              <select id="mAssetSc" class="input input-xs">
                <option value="ALL">全部场景</option>
                ${TAG_DIMS[2].options.map(o => `<option value="${o}" ${ui.assetScene === o ? 'selected' : ''}>${o}</option>`).join('')}
              </select>
              <select id="mAssetLife" class="input input-xs">
                <option value="ALL">全部生命周期</option>
                ${lifeStages.map(o => `<option value="${o}" ${ui.assetLife === o ? 'selected' : ''}>${o}</option>`).join('')}
              </select>
              <select id="mAssetSort" class="input input-xs">
                <option value="tot_spend" ${ui.assetSort === 'tot_spend' ? 'selected' : ''}>按累计花费降序</option>
                <option value="dec_spend" ${ui.assetSort === 'dec_spend' ? 'selected' : ''}>按12月花费降序</option>
                <option value="tot_roas" ${ui.assetSort === 'tot_roas' ? 'selected' : ''}>按累计ROAS降序</option>
                <option value="dec_ctr" ${ui.assetSort === 'dec_ctr' ? 'selected' : ''}>按CTR降序</option>
                <option value="dec_cpa" ${ui.assetSort === 'dec_cpa' ? 'selected' : ''}>按CPA升序</option>
                <option value="active_days" ${ui.assetSort === 'active_days' ? 'selected' : ''}>按生命周期天数降序</option>
              </select>
            </div>

            ${ui.assetView === 'db' ? `
              <div class="table-wrap">
                <table class="dt">
                  <thead>
                    <tr>
                      <th style="width:82px">素材ID</th>
                      <th style="width:52px">画面</th>
                      <th>商品 / 广告名称</th>
                      <th>核心卖点</th>
                      <th>形式 / 场景</th>
                      <th class="num">花费</th>
                      <th class="num">CTR</th>
                      <th class="num">CPA</th>
                      <th class="num">ROAS</th>
                      <th class="num">生命周期</th>
                      <th>状态 / 操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${list.map(c => {
                      const t = A.getEffectiveTags(c);
                      const spend = c.tot_spend || c.dec_spend || 0;
                      const roas = c.tot_roas != null ? c.tot_roas : c.dec_roas;
                      const cpa = c.tot_cpa != null ? c.tot_cpa : c.dec_cpa;
                      const ctr = c.tot_ctr != null ? c.tot_ctr : c.dec_ctr;
                      const lCls = c.lifecycle_stage === '长青主力' ? 'pill-pos' : c.lifecycle_stage === '疲劳衰退期' || c.lifecycle_stage === '测试淘汰' ? 'pill-neg' : 'pill-info';
                      return `<tr class="clickable" data-open-ad="${A.esc(c.ad_id)}">
                        <td class="mono"><strong>${A.esc(c.asset_code || c.ad_id.slice(-6))}</strong>${c.is_manual ? '<div><span class="pill pill-info" style="font-size:9.5px;padding:0 4px">自建</span></div>' : ''}</td>
                        <td>${c.preview_url ? `<img class="mini-thumb" src="${A.esc(c.preview_url)}" alt="" loading="lazy" />` : `<div class="mini-thumb" style="display:grid;place-items:center;font-size:10px;color:var(--ink-3)">无图</div>`}</td>
                        <td style="max-width:230px">
                          <strong>${A.esc(c.product || 'Mini Split 主力系列')}</strong>
                          <div class="muted trunc" style="font-size:10.5px" title="${A.esc(c.ad_name)}">${A.esc(c.ad_name)}</div>
                          ${c.notes ? `<div style="font-size:10.5px;color:var(--brand)">备注：${A.esc(c.notes)}</div>` : ''}
                        </td>
                        <td><span class="tag-chip accent">${A.esc(t.selling_point)}</span><div class="muted" style="font-size:10px;margin-top:2px">${A.esc(t.structure)}</div></td>
                        <td><span class="tag-chip">${A.esc(t.format)}</span> <span class="tag-chip">${A.esc(t.scene)}</span></td>
                        <td class="num"><strong>${A.fmtUsd(spend)}</strong><div class="muted" style="font-size:10px">12月 ${A.fmtUsd(c.dec_spend)}</div></td>
                        <td class="num">${A.fmtPct(ctr, 2)}</td>
                        <td class="num">${cpa != null ? A.fmtUsd(cpa) : '—'}</td>
                        <td class="num ${(roas || 0) >= state.cfg.metaTargetRoas ? 'pos' : (roas || 0) < 2 && spend > 200 ? 'neg' : ''}"><strong>${A.fmtRoas(roas)}</strong></td>
                        <td class="num"><strong>${c.active_days || 0}天</strong><div><span class="pill ${lCls}" style="font-size:10px;padding:0 6px">${A.esc(c.lifecycle_stage || '活跃')}</span></div></td>
                        <td><button class="btn btn-xs" type="button">编辑打标</button></td>
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            ` : `
              <div class="creative-grid">
                ${list.slice(0, 48).map((c, idx) => {
                  const t = A.getEffectiveTags(c);
                  const isVid = c.media_type === 'VIDEO';
                  return `<article class="creative-card" data-open-ad="${A.esc(c.ad_id)}">
                    <div class="creative-thumb-wrap">
                      ${c.preview_url
                        ? `<img src="${A.esc(c.preview_url)}" alt="${A.esc(c.ad_name)}" loading="${idx < 9 ? 'eager' : 'lazy'}" onerror="this.style.display='none';this.nextElementSibling.style.display='block'" /><div class="creative-thumb-fallback" style="display:none">预览图加载失败</div>`
                        : `<div class="creative-thumb-fallback">暂无预览图</div>`}
                      <span class="creative-type-badge">${A.esc(c.asset_code || '')} · ${isVid ? '▶ VIDEO' : A.esc(c.media_type)}</span>
                      <span class="creative-status-badge ${c.status === 'ACTIVE' ? 'ACTIVE' : 'PAUSED'}">${c.status === 'ACTIVE' ? '投放中' : '已暂停'}</span>
                      ${c.dur_sec ? `<span class="creative-dur-badge">${Math.round(c.dur_sec)}s</span>` : ''}
                    </div>
                    <div class="creative-body">
                      <div style="font-size:11px;font-weight:700;color:var(--brand)">${A.esc(c.product || 'Mini Split 主力系列')}</div>
                      <div class="creative-name" title="${A.esc(c.ad_name)}">${A.esc(c.ad_name)}</div>
                      <div class="creative-kpis">
                        <div><div class="ck-lbl">累计花费</div><div class="ck-val">${A.fmtUsd(c.tot_spend || c.dec_spend)}</div></div>
                        <div><div class="ck-lbl">ROAS</div><div class="ck-val ${(c.tot_roas ?? c.dec_roas) >= state.cfg.metaTargetRoas ? 'pos' : ''}">${A.fmtRoas(c.tot_roas ?? c.dec_roas)}</div></div>
                        <div><div class="ck-lbl">CTR</div><div class="ck-val">${A.fmtPct(c.tot_ctr ?? c.dec_ctr, 2)}</div></div>
                        <div><div class="ck-lbl">生命周期</div><div class="ck-val">${c.active_days || 0}天</div></div>
                      </div>
                      <div class="tag-chips">
                        <span class="tag-chip accent">${A.esc(t.format)}</span>
                        <span class="tag-chip accent">${A.esc(t.selling_point)}</span>
                        <span class="tag-chip">${A.esc(t.scene)}</span>
                        <span class="tag-chip">${A.esc(t.structure)}</span>
                        <span class="tag-chip">${A.esc(t.user_type)}</span>
                      </div>
                      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-3);margin-top:auto">
                        <span>CPA ${c.tot_cpa != null ? A.fmtUsd(c.tot_cpa) : (c.dec_cpa != null ? A.fmtUsd(c.dec_cpa) : '—')} · ${A.esc(c.lifecycle_stage || '')}</span>
                        <span style="color:var(--brand);font-weight:600">预览/编辑 →</span>
                      </div>
                    </div>
                  </article>`;
                }).join('')}
              </div>
              ${list.length > 48 ? `<div class="muted" style="text-align:center;margin-top:12px">画廊展示前 48 条，可切换「素材数据库表」查看全部 ${list.length} 条。</div>` : ''}
            `}
          </div>
        </div>
      </div>
    `;

    bindAccToolbar(root, state);
    root.querySelectorAll('[data-aview]').forEach(b => b.addEventListener('click', () => { ui.assetView = b.dataset.aview; renderAssetLibrary(root, state); }));
    root.querySelector('#mAssetQ')?.addEventListener('input', e => { ui.assetQ = e.target.value; renderAssetLibrary(root, state); });
    root.querySelector('#mAssetProd')?.addEventListener('change', e => { ui.assetProduct = e.target.value; renderAssetLibrary(root, state); });
    root.querySelector('#mAssetFmt')?.addEventListener('change', e => { ui.assetFormat = e.target.value; renderAssetLibrary(root, state); });
    root.querySelector('#mAssetSp')?.addEventListener('change', e => { ui.assetSp = e.target.value; renderAssetLibrary(root, state); });
    root.querySelector('#mAssetSc')?.addEventListener('change', e => { ui.assetScene = e.target.value; renderAssetLibrary(root, state); });
    root.querySelector('#mAssetLife')?.addEventListener('change', e => { ui.assetLife = e.target.value; renderAssetLibrary(root, state); });
    root.querySelector('#mAssetSort')?.addEventListener('change', e => { ui.assetSort = e.target.value; renderAssetLibrary(root, state); });
    root.querySelectorAll('[data-open-ad]').forEach(el => el.addEventListener('click', () => {
      const cr = A.getAllCreatives().find(x => x.ad_id === el.dataset.openAd);
      if (cr) openCreativeModal(cr, state, () => renderAssetLibrary(root, state));
    }));
    root.querySelector('#btnAddCreative')?.addEventListener('click', () => {
      openAddCreativeModal(state, () => renderAssetLibrary(root, state));
    });

    // Export Structured Creative Database CSV
    root.querySelector('#btnExportTagsCsv')?.addEventListener('click', () => {
      const header = ['素材ID', 'Meta_Ad_ID', '商品', '卖点', '形式', '场景', '内容结构', '视频长度', '用户类型', '累计花费', 'CTR(%)', 'CPA($)', 'ROAS', '生命周期(天)', '生命周期阶段', '广告名称', '投手备注'];
      const rows = list.map(c => {
        const t = A.getEffectiveTags(c);
        return [
          c.asset_code || '', c.ad_id, c.product || '', t.selling_point, t.format, t.scene,
          t.structure, t.video_length, t.user_type,
          c.tot_spend ?? c.dec_spend ?? 0, c.tot_ctr ?? c.dec_ctr ?? 0,
          c.tot_cpa ?? c.dec_cpa ?? '', c.tot_roas ?? c.dec_roas ?? 0,
          c.active_days || 0, c.lifecycle_stage || '', c.ad_name || '', c.notes || '',
        ].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',');
      });
      const blob = new Blob(['\uFEFF' + [header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `DELLA_Meta_Creative_Database_${state.dateEnd}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
      A.toast('已导出标准素材资产数据库 CSV（可直接用 Excel/飞书表格维护后回导）');
    });

    // Import CSV to bulk-update tags / product / notes
    const fileInp = root.querySelector('#csvImportInput');
    root.querySelector('#btnImportTagsCsv')?.addEventListener('click', () => fileInp?.click());
    fileInp?.addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = parseCsvText(String(reader.result || ''));
        const byCode = {};
        const byId = {};
        for (const c of A.getAllCreatives()) {
          if (c.asset_code) byCode[c.asset_code.toUpperCase()] = c.ad_id;
          byId[c.ad_id] = c.ad_id;
        }
        const updates = [];
        for (const r of parsed) {
          const adId = byId[r.Meta_Ad_ID || r.ad_id || ''] || byCode[String(r['素材ID'] || r.asset_code || '').toUpperCase()];
          if (!adId) continue;
          const patch = {};
          if (r['商品'] || r.product) patch.product = r['商品'] || r.product;
          if (r['卖点'] || r.selling_point) patch.selling_point = r['卖点'] || r.selling_point;
          if (r['形式'] || r.format) patch.format = r['形式'] || r.format;
          if (r['场景'] || r.scene) patch.scene = r['场景'] || r.scene;
          if (r['内容结构'] || r.structure) patch.structure = r['内容结构'] || r.structure;
          if (r['视频长度'] || r.video_length) patch.video_length = r['视频长度'] || r.video_length;
          if (r['用户类型'] || r.user_type) patch.user_type = r['用户类型'] || r.user_type;
          if (r['投手备注'] != null || r.notes != null) patch.notes = r['投手备注'] ?? r.notes ?? '';
          updates.push({ ad_id: adId, patch });
        }
        if (updates.length) {
          A.bulkImportCreativeUpdates(updates);
          renderAssetLibrary(root, state);
        } else {
          A.toast('未在 CSV 中匹配到有效的「素材ID」或「Meta_Ad_ID」列');
        }
      };
      reader.readAsText(file, 'utf-8');
    });
  }

  /* ---------- Add New Creative Record Modal ---------- */
  function openAddCreativeModal(state, onAdded) {
    const A = DellaApp;
    const nextIdx = A.getAllCreatives().length + 1;
    const defCode = `DL-M${String(nextIdx).padStart(3, '0')}`;
    const body = `
      <form id="addCreativeForm" class="stack">
        <div class="callout">用于登记即将上线测试、线下合作达人（UGC）或手工归档的素材记录，保存后立即进入素材数据库并参与卖点分析。</div>
        <div class="form-grid" style="gap:10px">
          <div>
            <label class="field-label">素材ID（短码）</label>
            <input name="asset_code" class="input input-xs" style="width:100%" value="${defCode}" required />
          </div>
          <div>
            <label class="field-label">所属商品</label>
            <select name="product" class="input input-xs" style="width:100%">
              ${PRODUCT_OPTIONS.map(p => `<option value="${A.esc(p)}">${A.esc(p)}</option>`).join('')}
            </select>
          </div>
          <div style="grid-column:span 2">
            <label class="field-label">素材/广告名称</label>
            <input name="ad_name" class="input input-xs" style="width:100%" placeholder="例：UGC_Garage_12K_DIY安装30s_v1" required />
          </div>
          ${TAG_DIMS.map(dim => `
            <div>
              <label class="field-label">${dim.label}</label>
              <select name="${dim.key}" class="input input-xs" style="width:100%">
                ${dim.options.map(o => `<option value="${o}">${o}</option>`).join('')}
              </select>
            </div>
          `).join('')}
          <div>
            <label class="field-label">累计花费 (USD)</label>
            <input name="tot_spend" type="number" step="1" class="input input-xs" style="width:100%" value="0" />
          </div>
          <div>
            <label class="field-label">CTR (%)</label>
            <input name="tot_ctr" type="number" step="0.01" class="input input-xs" style="width:100%" value="0" />
          </div>
          <div>
            <label class="field-label">CPA (USD)</label>
            <input name="tot_cpa" type="number" step="0.1" class="input input-xs" style="width:100%" value="0" />
          </div>
          <div>
            <label class="field-label">ROAS (x)</label>
            <input name="tot_roas" type="number" step="0.01" class="input input-xs" style="width:100%" value="0" />
          </div>
          <div>
            <label class="field-label">生命周期（天）</label>
            <input name="active_days" type="number" step="1" class="input input-xs" style="width:100%" value="7" />
          </div>
          <div>
            <label class="field-label">投手复盘备注</label>
            <input name="notes" class="input input-xs" style="width:100%" placeholder="首3秒钩子 / 复投建议..." />
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
          <button type="submit" class="btn btn-primary btn-sm">写入素材数据库</button>
        </div>
      </form>
    `;
    A.openModal('新增 Meta 素材数据库记录', '保存在本地浏览器，支持随时导出 CSV 沉淀团队资产', body, el => {
      el.querySelector('#addCreativeForm')?.addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const spend = Number(fd.get('tot_spend')) || 0;
        const roas = Number(fd.get('tot_roas')) || 0;
        const cpa = Number(fd.get('tot_cpa')) || null;
        const ctr = Number(fd.get('tot_ctr')) || 0;
        const days = Number(fd.get('active_days')) || 1;
        const rec = {
          ad_id: 'manual_' + Date.now(),
          asset_code: String(fd.get('asset_code') || defCode).trim(),
          account_key: 'manual',
          account_label: '投手自建记录',
          ad_name: String(fd.get('ad_name') || '').trim(),
          campaign_name: '自建素材库录入',
          status: 'ACTIVE',
          media_type: String(fd.get('video_length')).includes('静态') ? 'IMAGE' : 'VIDEO',
          preview_url: '',
          product: String(fd.get('product') || PRODUCT_OPTIONS[0]),
          active_days: days,
          lifecycle_stage: days >= 21 ? '长青主力' : days >= 7 ? '黄金放量期' : '初期测试',
          dec_spend: spend, tot_spend: spend,
          dec_val: spend * roas, tot_val: spend * roas,
          dec_conv: cpa && cpa > 0 ? Math.round(spend / cpa) : 0,
          tot_conv: cpa && cpa > 0 ? Math.round(spend / cpa) : 0,
          dec_roas: roas, tot_roas: roas,
          dec_cpa: cpa, tot_cpa: cpa,
          dec_ctr: ctr, tot_ctr: ctr,
          frequency: null, fatigue: '健康',
          notes: String(fd.get('notes') || '').trim(),
          is_manual: true,
          tags: {
            format: String(fd.get('format')),
            selling_point: String(fd.get('selling_point')),
            scene: String(fd.get('scene')),
            structure: String(fd.get('structure')),
            video_length: String(fd.get('video_length')),
            user_type: String(fd.get('user_type')),
          },
        };
        A.addManualCreative(rec);
        A.closeModal();
        if (onAdded) onAdded();
      });
    });
  }

  /* ---------- Creative Preview & Full Database Record Editor Modal ---------- */
  function openCreativeModal(rawC, state, onSaved) {
    const A = DellaApp;
    const c = A.getEffectiveCreative(rawC);
    const eff = A.getEffectiveTags(c);
    const vidObj = (state.data.meta.videos || []).find(v => v.ad_id === c.ad_id);
    const prodOpts = PRODUCT_OPTIONS.includes(c.product) ? PRODUCT_OPTIONS : [c.product, ...PRODUCT_OPTIONS].filter(Boolean);

    const body = `
      <div class="grid-2" style="align-items:start">
        <div class="stack">
          <div style="border-radius:10px;overflow:hidden;border:1px solid var(--border);background:#0f172a;text-align:center">
            ${c.preview_url
              ? `<img src="${A.esc(c.preview_url)}" alt="${A.esc(c.ad_name)}" style="max-width:100%;max-height:340px;object-fit:contain;display:block;margin:0 auto" />`
              : `<div style="padding:60px;color:#94a3b8">无预览图</div>`}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px">
            <span class="pill pill-info">${A.esc(c.asset_code || '')} · ${A.esc(c.media_type)}${c.dur_sec ? ` · ${Math.round(c.dur_sec)}秒` : ''} · 生命周期 ${c.active_days || 0} 天</span>
            ${c.preview_url ? `<a href="${A.esc(c.preview_url)}" target="_blank" rel="noopener" style="color:var(--brand);font-weight:600">新窗口查看高清原图 ↗</a>` : ''}
          </div>
          <div class="panel" style="padding:12px">
            <div style="font-size:12px;font-weight:700;margin-bottom:6px">广告标题与正文文案</div>
            ${c.headline ? `<div style="font-weight:700;margin-bottom:4px">${A.esc(c.headline)}</div>` : ''}
            <div style="font-size:12px;color:var(--ink-2);white-space:pre-line;max-height:140px;overflow-y:auto">${A.esc(c.primary_text || '（动态目录或未提取到正文文案）')}</div>
          </div>
        </div>

        <div class="stack">
          <div class="grid-2" style="gap:8px">
            <div class="kpi-card"><div class="kpi-label">累计花费 / 12月花费</div><div class="kpi-val" style="font-size:17px">${A.fmtUsd(c.tot_spend || c.dec_spend)}</div><div class="kpi-sub">12月 ${A.fmtUsd(c.dec_spend)} · 生命周期 <b>${c.active_days || 0}天</b> (${A.esc(c.lifecycle_stage || '活跃')})</div></div>
            <div class="kpi-card"><div class="kpi-label">平台 ROAS / CPA</div><div class="kpi-val" style="font-size:17px">${A.fmtRoas(c.tot_roas ?? c.dec_roas)}</div><div class="kpi-sub">CPA ${(c.tot_cpa ?? c.dec_cpa) != null ? A.fmtUsd(c.tot_cpa ?? c.dec_cpa) : '—'} · 转化 ${c.tot_conv ?? c.dec_conv ?? 0}</div></div>
            <div class="kpi-card"><div class="kpi-label">CTR / CPC / CPM</div><div class="kpi-val" style="font-size:17px">${A.fmtPct(c.tot_ctr ?? c.dec_ctr, 2)}</div><div class="kpi-sub">CPC ${A.fmtUsd(c.dec_cpc, 2)} · CPM ${A.fmtUsd(c.dec_cpm, 2)}</div></div>
            <div class="kpi-card"><div class="kpi-label">频次 / 3秒留存 / 疲劳</div><div class="kpi-val" style="font-size:17px">${c.frequency != null ? c.frequency.toFixed(2) : '—'}</div><div class="kpi-sub">3s留存 ${c.hook_3s != null ? A.fmtPct(c.hook_3s, 1) : '—'} · ${A.esc(c.fatigue)}</div></div>
          </div>

          <form id="tagEditForm" class="panel" style="padding:14px">
            <div style="font-size:13px;font-weight:700;margin-bottom:10px">素材数据库字段维护（商品归类 + 6 维度标签 + 复盘备注）</div>
            <div class="form-grid" style="gap:9px">
              <div style="grid-column:span 2">
                <label class="field-label">所属商品（DELLA 产品线）</label>
                <select class="input input-xs" style="width:100%" name="product">
                  ${prodOpts.map(opt => `<option value="${A.esc(opt)}" ${c.product === opt ? 'selected' : ''}>${A.esc(opt)}</option>`).join('')}
                </select>
              </div>
              ${TAG_DIMS.map(dim => `
                <div>
                  <label class="field-label">${dim.label}</label>
                  <select class="input input-xs" style="width:100%" name="${dim.key}">
                    ${dim.options.map(opt => `<option value="${opt}" ${eff[dim.key] === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                  </select>
                </div>
              `).join('')}
              <div style="grid-column:span 2">
                <label class="field-label">投手复盘备注（如钩子表现、翻拍方向、是否反哺商品页）</label>
                <input class="input input-xs" style="width:100%" name="notes" value="${A.esc(c.notes || '')}" placeholder="例：前3秒痛点钩子留存34%，建议将DIY安装对比图放入12K PDP首屏..." />
              </div>
            </div>
            <div style="margin-top:12px;display:flex;gap:8px;justify-content:space-between">
              ${c.is_manual ? `<button type="button" id="btnDelManualAd" class="btn btn-sm" style="color:var(--neg)">删除此自建记录</button>` : '<span></span>'}
              <button type="submit" class="btn btn-primary btn-sm">保存数据库更新</button>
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
      `${c.asset_code || ''} · ${c.ad_name}`,
      `${c.account_label} · 商品：${c.product || 'Mini Split'} · Ad ID: ${c.ad_id}`,
      body,
      el => {
        el.querySelector('#tagEditForm')?.addEventListener('submit', e => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const next = { product: String(fd.get('product') || ''), notes: String(fd.get('notes') || '').trim() };
          for (const dim of TAG_DIMS) next[dim.key] = fd.get(dim.key);
          A.saveCreativeTags(c.ad_id, next);
          A.closeModal();
          if (onSaved) onSaved();
        });
        el.querySelector('#btnDelManualAd')?.addEventListener('click', () => {
          A.deleteManualCreative(c.ad_id);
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

  /* ---------- 04. 素材卖点与 6 维度标签交叉分析 + 站内 PDP / SEO 内容反哺 ---------- */
  function renderSellingPoints(root, state) {
    const A = DellaApp;
    const list = filterByAcc(A.getAllCreatives());
    const activeDim = TAG_DIMS.find(d => d.key === ui.sellDim) || TAG_DIMS[1];
    const fb = state.data.meta.pdp_seo_feedback || {};

    // Aggregate by active dimension using effective (including user-calibrated!) tags
    const aggByKey = dimKey => {
      const agg = {};
      let totalSp = 0;
      for (const c of list) {
        const t = A.getEffectiveTags(c);
        const val = t[dimKey] || '未分类';
        if (!agg[val]) agg[val] = { label: val, cnt: 0, spend: 0, rev: 0, conv: 0, imp: 0, clk: 0, hookSum: 0, hookCnt: 0, lifeSum: 0 };
        const sp = c.tot_spend || c.dec_spend || 0;
        totalSp += sp;
        agg[val].cnt++;
        agg[val].spend += sp;
        agg[val].rev += c.tot_val || c.dec_val || 0;
        agg[val].conv += c.tot_conv || c.dec_conv || 0;
        agg[val].lifeSum += c.active_days || 0;
        agg[val].imp += c.dec_cpm > 0 ? (c.dec_spend / c.dec_cpm) * 1000 : 0;
        agg[val].clk += c.dec_cpc > 0 ? (c.dec_spend / c.dec_cpc) : 0;
        if (c.hook_3s != null) { agg[val].hookSum += c.hook_3s; agg[val].hookCnt++; }
      }
      return Object.values(agg).map(x => ({
        ...x,
        share: totalSp > 0 ? (x.spend / totalSp) * 100 : 0,
        roas: x.spend > 0 ? x.rev / x.spend : 0,
        cpa: x.conv > 0 ? x.spend / x.conv : null,
        ctr: x.imp > 0 ? (x.clk / x.imp) * 100 : 0,
        hook3: x.hookCnt > 0 ? x.hookSum / x.hookCnt : null,
        avgLife: x.cnt > 0 ? x.lifeSum / x.cnt : 0,
      })).sort((a, b) => b.spend - a.spend);
    };

    const rows = aggByKey(activeDim.key);
    const spStatsMap = {};
    for (const r of aggByKey('selling_point')) spStatsMap[r.label] = r;

    // Build Selling Point x Format Cross Matrix for Heatmap
    const xFmts = TAG_DIMS[0].options;
    const ySps = TAG_DIMS[1].options;
    const cellMap = {};
    for (const c of list) {
      const t = A.getEffectiveTags(c);
      const k = t.format + '|' + t.selling_point;
      if (!cellMap[k]) cellMap[k] = { sp: 0, rev: 0, cnt: 0 };
      cellMap[k].sp += c.tot_spend || c.dec_spend || 0;
      cellMap[k].rev += c.tot_val || c.dec_val || 0;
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

    const blueprints = (fb.angle_blueprints || []).map(bp => ({
      ...bp,
      stat: spStatsMap[bp.selling_point] || null,
    })).sort((a, b) => (b.stat?.roas || 0) - (a.stat?.roas || 0));

    const gscRows = fb.gsc_nonbrand || [];
    const seoOpps = fb.seo_opps || [];
    const pdpTargets = fb.pdp_targets || [];

    root.innerHTML = `
      <div class="stack">
        <div class="callout pos">
          <strong>什么内容最打动 DELLA 消费者？（基于素材数据库 ${list.length} 条真实投放沉淀）</strong><br/>
          黄金内容组合 Top 3：${combos.slice(0, 3).map((x, i) => `<b>#${i + 1} ${A.esc(x.label)}</b>（ROAS ${A.fmtRoas(x.roas)}，${x.cnt}条，花费 ${A.fmtUsd(x.sp)}）`).join(' · ') || '数据积累中'}。
          下方已自动将广告验证过的高转化卖点，反哺映射至 <b>站内商品页（PDP）模块改造</b> 与 <b>SEO 冲首页/缺词内容选题</b>。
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
                <tr><th>${activeDim.label}</th><th class="num">素材条数</th><th class="num">累计花费</th><th class="num">花费占比</th><th class="num">平台 ROAS</th><th class="num">CPA</th><th class="num">均 CTR</th><th class="num">均 3s 留存</th><th class="num">平均生命周期</th></tr>
              </thead>
              <tbody>
                ${rows.map(r => `<tr>
                  <td><strong>${A.esc(r.label)}</strong></td>
                  <td class="num">${r.cnt}</td>
                  <td class="num"><strong>${A.fmtUsd(r.spend)}</strong></td>
                  <td class="num">${A.fmtPct(r.share, 1)}</td>
                  <td class="num ${r.roas >= 10 ? 'pos' : ''}"><strong>${A.fmtRoas(r.roas)}</strong></td>
                  <td class="num">${r.cpa != null ? A.fmtUsd(r.cpa) : '—'}</td>
                  <td class="num">${A.fmtPct(r.ctr, 2)}</td>
                  <td class="num">${r.hook3 != null ? A.fmtPct(r.hook3, 1) : '—'}</td>
                  <td class="num"><strong>${r.avgLife.toFixed(1)} 天</strong></td>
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

        <!-- Creative Database -> PDP & SEO Content Construction Feedback Loop -->
        ${blueprints.length ? `
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">从广告素材数据库反哺：站内商品页（PDP）改造 &amp; SEO 内容建设蓝图</h2>
              <div class="panel-sub">把 Meta 付费广告真金白银验证过的高 ROAS / 长生命周期卖点，直接转化为独立站详情页高转化模块与自然搜索增量选题</div>
            </div>
            <div class="panel-tools">
              <button class="btn btn-xs" onclick="DellaApp.nav('meta','m_assets')">维护素材数据库 →</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="dt">
              <thead>
                <tr>
                  <th style="width:92px">广告验证卖点</th>
                  <th class="num" style="width:140px">广告实测表现</th>
                  <th>站内商品页（PDP）首屏 / 模块改造建议</th>
                  <th>SEO 博客 / 专题落地页选题</th>
                  <th>匹配的真实 GSC / 竞品缺词依据</th>
                </tr>
              </thead>
              <tbody>
                ${blueprints.map(bp => {
                  const st = bp.stat;
                  return `<tr>
                    <td><span class="pill pill-info">${A.esc(bp.selling_point)}</span></td>
                    <td class="num">
                      ${st ? `<strong>ROAS ${A.fmtRoas(st.roas)}</strong><div class="muted" style="font-size:10.5px">${st.cnt}条 · 均活 ${st.avgLife.toFixed(0)}天</div>` : '<span class="muted">待扩测</span>'}
                    </td>
                    <td style="font-size:12px;line-height:1.45">${A.esc(bp.pdp_module)}<div class="muted" style="font-size:10.5px;margin-top:2px">承接页：${A.esc(bp.target_page)}</div></td>
                    <td style="font-size:12px;font-weight:600;color:var(--brand);line-height:1.45">${A.esc(bp.seo_topics)}</td>
                    <td style="font-size:11.5px;color:var(--ink-2);line-height:1.45">${A.esc(bp.matched_keywords)}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>` : ''}

        <!-- Real GSC Non-Brand Queries vs DataForSEO Gaps & GA4 Landing Page PDP Health -->
        ${(gscRows.length || seoOpps.length) ? `
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">DELLA 美国站 GSC 非品牌高展示机会词（近 30 天）</h2>
                <div class="panel-sub">高展示、低点击、排名 10–50 位的真实自然需求，最适合用广告验证过的卖点内容承接</div>
              </div>
            </div>
            <div class="table-wrap" style="max-height:380px;overflow-y:auto">
              <table class="dt compact">
                <thead><tr><th>自然搜索词 (GSC US)</th><th class="num">30天展示</th><th class="num">点击</th><th class="num">平均排名</th><th>建议反哺卖点</th></tr></thead>
                <tbody>
                  ${gscRows.slice(0, 18).map(r => {
                    const ql = r.query.toLowerCase();
                    const tag = ql.includes('install') ? '安装 (DIY指南)' : ql.includes('heat') ? '制热 (低温热泵)' : ql.includes('cost') || ql.includes('price') ? '性价比 / 节能' : ql.includes('window') ? '静音 / 换代对比' : '制冷 / BTU选型';
                    return `<tr>
                      <td><strong>${A.esc(r.query)}</strong></td>
                      <td class="num">${A.fmtNum(r.impressions)}</td>
                      <td class="num ${r.clicks === 0 ? 'neg' : ''}">${r.clicks}</td>
                      <td class="num ${r.position <= 15 ? 'pos' : ''}"><strong>#${r.position}</strong></td>
                      <td><span class="tag-chip accent">${tag}</span></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">${ui.seoTab === 'gaps' ? 'DataForSEO 竞品缺词与冲首页词库（DELLA）' : 'GA4 核心 PDP / 集合页承接体检'}</h2>
                <div class="panel-sub">${ui.seoTab === 'gaps' ? '对比 Senville / Pioneer / Carrier 的高搜索量缺口与 #11–30 冲首页词' : '高流量高跳出页面优先植入 Meta 爆款卖点图与 UGC 短视频'}</div>
              </div>
              <div class="panel-tools">
                <div class="seg-tabs">
                  <button class="seg-tab ${ui.seoTab === 'gaps' ? 'active' : ''}" data-seotab="gaps">SEO 缺词/冲首页 (${seoOpps.length})</button>
                  <button class="seg-tab ${ui.seoTab === 'pdp' ? 'active' : ''}" data-seotab="pdp">PDP 承接体检 (${pdpTargets.length})</button>
                </div>
              </div>
            </div>
            <div class="table-wrap" style="max-height:380px;overflow-y:auto">
              ${ui.seoTab === 'gaps' ? `
                <table class="dt compact">
                  <thead><tr><th>关键词</th><th class="num">月搜索量</th><th class="num">我方排名</th><th>竞品标杆 / 机会</th></tr></thead>
                  <tbody>
                    ${seoOpps.map(o => `<tr>
                      <td><strong>${A.esc(o.keyword)}</strong>${o.url ? `<div class="muted" style="font-size:10px">${A.esc(o.url)}</div>` : ''}</td>
                      <td class="num"><strong>${A.fmtNum(o.volume)}</strong></td>
                      <td class="num ${o.own_rank == null ? 'neg' : o.own_rank <= 15 ? 'pos' : ''}">${o.own_rank != null ? '#' + o.own_rank : '未上榜'}</td>
                      <td><span class="pill ${o.gap_type === 'MISSING' ? 'pill-neg' : o.gap_type === 'PAGE2' ? 'pill-pos' : 'pill-warn'}">${A.esc(o.comp)}</span></td>
                    </tr>`).join('')}
                  </tbody>
                </table>
              ` : `
                <table class="dt compact">
                  <thead><tr><th>站内商品 / 集合页路径</th><th class="num">GA4 会话</th><th class="num">跳出率</th><th class="num">加购数</th><th class="num">广告 ROAS</th></tr></thead>
                  <tbody>
                    ${pdpTargets.map(p => `<tr>
                      <td class="mono" style="max-width:210px"><span class="trunc" style="display:block" title="${A.esc(p.path)}">${A.esc(p.path)}</span></td>
                      <td class="num">${A.fmtNum(p.sessions)}</td>
                      <td class="num ${(p.bounce_rate || 0) >= 60 ? 'neg' : ''}"><strong>${A.fmtPct(p.bounce_rate, 1)}</strong></td>
                      <td class="num">${A.fmtNum(p.atc)}</td>
                      <td class="num">${A.fmtRoas(p.ad_roas)}</td>
                    </tr>`).join('')}
                  </tbody>
                </table>
              `}
            </div>
          </div>
        </div>` : ''}
      </div>
    `;

    bindAccToolbar(root, state);
    root.querySelectorAll('[data-sdim]').forEach(b => b.addEventListener('click', () => { ui.sellDim = b.dataset.sdim; renderSellingPoints(root, state); }));
    root.querySelectorAll('[data-seotab]').forEach(b => b.addEventListener('click', () => { ui.seoTab = b.dataset.seotab; renderSellingPoints(root, state); }));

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

  return { render, openCreativeModal };
})();
