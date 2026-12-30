/* ==========================================================================
   DELLA Region x Product (BTU) x Ads x Weather x Warehouse Stock x Profit
   ========================================================================== */
window.DellaGeoProduct = (() => {
  let ui = {
    region: 'ALL',
    action: 'ALL',
    btu: 'ALL',
    q: '',
    sort: 'post_ad_profit',
    dir: -1,
    invTab: 'btu_matrix',
  };

  function render(root, state) {
    const A = DellaApp;
    const GP = state.data.geo_product;
    if (!GP) {
      root.innerHTML = `<div class="callout warn">当前数据包尚未包含「地区 × 产品 × 库存」扩展层，请刷新数据。</div>`;
      return;
    }

    const regions = GP.regions || [];
    const allStates = GP.states || [];
    const whs = GP.warehouses || [];
    const whBtu = GP.wh_btu_stock || [];
    const oosAlerts = GP.sku_wh_alerts || [];
    const nws = GP.nws_summary || {};
    const btuOrder = GP.btu_order || [];

    const filteredStates = allStates.filter(s => {
      if (ui.region !== 'ALL' && s.region !== ui.region) return false;
      if (ui.action !== 'ALL' && s.action !== ui.action) return false;
      if (ui.btu !== 'ALL' && s.top_btu !== ui.btu) return false;
      if (ui.q && !(s.state + ' ' + s.name + ' ' + s.top_btu + ' ' + s.region_name).toLowerCase().includes(ui.q.toLowerCase())) return false;
      return true;
    }).sort((a, b) => ((a[ui.sort] ?? -1e9) - (b[ui.sort] ?? -1e9)) * ui.dir);

    const scaleStates = allStates.filter(s => s.action === '重点加预算').sort((a, b) => (b.post_ad_profit || 0) - (a.post_ad_profit || 0));
    const restockStates = allStates.filter(s => s.action === '补货再放量').sort((a, b) => (b.cross_pct || 0) - (a.cross_pct || 0));
    const cutStates = allStates.filter(s => s.action === '控本降价').sort((a, b) => (a.post_ad_profit || 0) - (b.post_ad_profit || 0));
    const dualOosSkus = oosAlerts.filter(x => x.oos_hubs.length >= 2);
    const topCrossReg = [...regions].sort((a, b) => (b.cross_pct || 0) - (a.cross_pct || 0))[0] || {};
    const topOosNames = dualOosSkus.slice(0, 2).map(x => `<b>${A.esc(x.sku)}</b>`).join(' 与 ');
    const flState = allStates.find(s => s.state === 'FL');

    root.innerHTML = `
      <div class="stack">
        <!-- 4-Question Regional Budget Decision Strip -->
        ${A.renderDecisionStrip([
          {
            q: '1. 哪些州最值得立刻加预算？',
            tag: `${scaleStates.length} 州可放量`, tone: 'profit',
            metric: `${scaleStates.slice(0, 3).map(s => s.state).join(' · ')} 领跑`,
            body: `Top 盈利州：<b>${scaleStates[0]?.state}</b>（+${A.fmtUsd(scaleStates[0]?.post_ad_profit)}，MER ${A.fmtRoas(scaleStates[0]?.mer)}）、<b>${scaleStates[1]?.state}</b>（+${A.fmtUsd(scaleStates[1]?.post_ad_profit)}）、<b>${scaleStates[2]?.state}</b>（+${A.fmtUsd(scaleStates[2]?.post_ad_profit)}），本地主仓库存健康。`,
          },
          {
            q: '2. 气温与极端天气催生哪类需求？',
            tag: `NWS 预警 ${nws.affected_states || 0} 州`, tone: 'scale',
            metric: `${A.fmtPct(nws.order_weight_pct || 0, 1)} 订单受寒潮/预警覆盖`,
            body: `冬季/寒潮预警覆盖 <b>${A.fmtPct(nws.cold_weight_pct || 0, 1)}</b> 订单权重，停电风暴占 <b>${A.fmtPct(nws.outage_weight_pct || 0, 1)}</b>。美东/美南热泵制热刚需显著${flState ? `，FL 独树一帜以<b>${A.esc(flState.top_btu)}</b>为第一主力` : ''}。`,
          },
          {
            q: '3. 哪些区域受跨仓物流与断货拖累？',
            tag: `${restockStates.length} 州需先补货`, tone: 'waste',
            metric: `${dualOosSkus.length} 款热销 SKU 双/三仓断货`,
            body: `如 ${topOosNames || '头部多仓缺货 SKU'} 存在双/三仓断货；${A.esc((topCrossReg.name || '').split(' ')[0])}因主仓仅 ${A.fmtNum(topCrossReg.wh_hvac_avail)} 台，跨区调拨达 <b>${A.fmtPct(topCrossReg.cross_pct, 1)}</b>（${restockStates.slice(0, 2).map(s => `${s.state} ${s.cross_pct}%`).join('、')}）。`,
          },
          {
            q: '4. 哪些州应控本降价？',
            tag: `${cutStates.length} 州广告后承压`, tone: 'test',
            metric: `${cutStates.slice(0, 3).map(s => s.state).join(' · ') || '—'}`,
            body: `该批州 MER 低于各自 BTU 结构的盈亏平衡线或站内 CVR 偏低，建议在 Google 分州出价调降 15%–25%，把预算向高利润高库存州倾斜。`,
          },
        ])}

        <div class="callout">
          <strong>6 维融合口径说明：</strong>
          ① <b>气温/预警</b>取 NOAA GHCND 7 日实测与 NWS 实时预警；
          ② <b>BTU 需求</b>取 Sage 11–12 月 DELLA 独立站真实发货单 + Google Keyword Planner 分州搜索量；
          ③ <b>库存</b>取 Sage NAS 251 扣单后分仓实时可用库存（CA 000 / SC 110 / TX 120 / NJ T01）；
          ④ <b>物流成本</b>按该州真实 SKU 的 Base44 尾程运费均值 + 实测跨区调拨长距溢价核算；
          ⑤ <b>转化率与利润</b>联结 Shopify 分州会话 CVR、净销售额与分州 Google+Meta 可定位广告花费（不含未定位品牌视频摊销）。
        </div>

        <!-- Section 1: 4 Operational Regions Cards (Clickable Filter!) -->
        <div class="grid-4">
          ${regions.map(r => {
            const active = ui.region === r.code;
            return `<div class="kpi-card" style="cursor:pointer;${active ? 'border-color:var(--brand);box-shadow:0 0 0 2px var(--brand-soft);' : ''}" data-pick-reg="${r.code}">
              <div class="kpi-label">
                <strong>${A.esc(r.name)}</strong>
                <span class="pill ${r.cross_pct >= 15 ? 'pill-warn' : 'pill-pos'}">跨仓 ${r.cross_pct}%</span>
              </div>
              <div class="kpi-val pos" style="font-size:20px">+${A.fmtUsd(r.post_ad_profit)} <span class="muted" style="font-size:12px;font-weight:500">广告后利润</span></div>
              <div class="kpi-sub" style="margin-bottom:6px">
                <span>净销 <b>${A.fmtUsd(r.shop_sales)}</b></span> · <span>MER <b>${A.fmtRoas(r.mer)}</b></span> · <span>CVR <b>${A.fmtPct(r.cvr, 2)}</b></span>
              </div>
              <div style="font-size:11.5px;color:var(--ink-2);border-top:1px solid var(--border);padding-top:6px;display:flex;flex-direction:column;gap:3px">
                <div style="display:flex;justify-content:space-between"><span>主仓可用（Top80空调）</span><strong class="mono">${A.fmtNum(r.wh_hvac_avail)} 台</strong></div>
                <div style="display:flex;justify-content:space-between"><span>单均物流成本（含跨区）</span><strong class="mono">${A.fmtUsd(r.avg_freight)}/单</strong></div>
                <div style="display:flex;justify-content:space-between"><span>近7日均温 / HDD65</span><span class="mono">${r.avg_temp_f ?? '—'}°F / ${Math.round(r.avg_hdd_7d || 0)}</span></div>
                <div style="display:flex;justify-content:space-between"><span>区域第一主力品</span><strong style="color:var(--brand)">${A.esc(r.top_btu)}</strong></div>
              </div>
            </div>`;
          }).join('')}
        </div>

        <!-- Section 2: Region x BTU Demand Heatmap + Warehouse x BTU Stock / OOS Alerts -->
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">四大区域 × 9 大 BTU 空调产品线真实需求矩阵</h2>
                <div class="panel-sub">单元格显示 11–12 月实发台数（悬停显示占该大区比例 + 对应主仓实时可用库存）</div>
              </div>
            </div>
            <div class="panel-body">
              <div id="gpRegionBtuHeat" class="chart-box tall"></div>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">各区域仓实时可用库存（NAS 251）与断货风险预警</h2>
                <div class="panel-sub">投放加预算前必查：防止在单仓断货 BTU 品类上放量导致跨海岸高额运费</div>
              </div>
              <div class="panel-tools">
                <div class="seg-tabs">
                  <button class="seg-tab ${ui.invTab === 'btu_matrix' ? 'active' : ''}" data-invtab="btu_matrix">分 BTU 分仓库存</button>
                  <button class="seg-tab ${ui.invTab === 'oos_skus' ? 'active' : ''}" data-invtab="oos_skus">单仓断货预警 (${oosAlerts.length})</button>
                </div>
              </div>
            </div>

            ${ui.invTab === 'btu_matrix' ? `
              <div class="panel-body" style="padding-bottom:8px">
                <div class="grid-4" style="gap:8px">
                  ${whs.map(w => `
                    <div style="padding:8px 9px;border:1px solid var(--border);border-radius:7px;background:var(--bg-subtle)">
                      <div style="font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${A.esc(w.label)}">${A.esc(w.label)}</div>
                      <div style="font-size:15.5px;font-weight:700;margin:2px 0">${A.fmtNum(w.hvac_top80_available)} <span class="muted" style="font-size:10.5px;font-weight:400">台主力</span></div>
                      <div class="muted" style="font-size:10.5px;white-space:nowrap">全仓ERP ${A.fmtNum(w.erp_available_all)} · 缺 <b class="${w.low_or_oos_skus > 5 ? 'neg' : ''}">${w.low_or_oos_skus}</b></div>
                    </div>
                  `).join('')}
                </div>
              </div>
              <div class="table-wrap">
                <table class="dt compact">
                  <thead>
                    <tr>
                      <th>BTU 产品线</th>
                      <th class="num">CA(000)</th>
                      <th class="num">SC(110)</th>
                      <th class="num">TX(120)</th>
                      <th class="num">合计</th>
                      <th class="num">60日发运</th>
                      <th class="num">毛利/尾程</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${whBtu.map(row => `<tr>
                      <td><strong>${A.esc(row.btu.replace(' 单联机', '').replace(' 多联机', '').replace(' 大匹数', '').replace(' 泳池热泵', ' 泳池').replace(' 中央空调', ' 中央').replace(' 窗机移动', ' 窗移'))}</strong><div class="muted" style="font-size:10px">${row.sku_cnt}款 · ${row.oos_wh_skus}单仓缺</div></td>
                      <td class="num ${row.ca < 30 ? 'neg' : ''}"><strong>${A.fmtNum(row.ca)}</strong></td>
                      <td class="num ${row.sc < 30 ? 'neg' : ''}"><strong>${A.fmtNum(row.sc)}</strong></td>
                      <td class="num ${row.tx < 30 ? 'neg' : ''}"><strong>${A.fmtNum(row.tx)}</strong></td>
                      <td class="num">${A.fmtNum(row.total)}</td>
                      <td class="num">${A.fmtNum(row.shipped_60d)}</td>
                      <td class="num mono">${row.base_margin}%/$${row.base_ship}</td>
                    </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            ` : `
              <div class="table-wrap" style="max-height:430px;overflow-y:auto">
                <table class="dt">
                  <thead><tr><th>SKU / 产品线</th><th class="num">CA(000)</th><th class="num">SC(110)</th><th class="num">TX(120)</th><th>缺货仓告警</th><th class="num">12月净销</th></tr></thead>
                  <tbody>
                    ${oosAlerts.slice(0, 35).map(x => `<tr>
                      <td><strong class="mono">${A.esc(x.sku)}</strong><div class="muted" style="font-size:10.5px">${A.esc(x.btu)} · 象限 ${A.esc(x.quadrant)}</div></td>
                      <td class="num ${x.ca <= 3 ? 'neg' : ''}"><strong>${x.ca}</strong></td>
                      <td class="num ${x.sc <= 3 ? 'neg' : ''}"><strong>${x.sc}</strong></td>
                      <td class="num ${x.tx <= 3 ? 'neg' : ''}"><strong>${x.tx}</strong></td>
                      <td>${x.oos_hubs.map(h => `<span class="pill pill-neg" style="margin-right:3px">${A.esc(h)} 缺</span>`).join('')}</td>
                      <td class="num">${A.fmtUsd(x.dec_sales)}</td>
                    </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>

        <!-- Section 3: State Conversion Rate x Regional Actual Profit Scatter Matrix -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">51 州「站内转化率 CVR × 估算广告后实际利润」预算决策气泡图</h2>
              <div class="panel-sub">横轴：独立站会话转化率 CVR (%) · 纵轴：区域估算广告后利润 (USD) · 气泡大小：独立站净销售额 · 颜色：预算建议（点击气泡看单州完整 6 维剖析）</div>
            </div>
            <div class="panel-tools">
              ${ui.region !== 'ALL' ? `<button class="btn btn-xs" id="btnClearReg">清除大区筛选 (${A.esc(regions.find(r => r.code === ui.region)?.name || ui.region)} ✕)</button>` : ''}
            </div>
          </div>
          <div class="panel-body">
            <div id="gpStateBubble" class="chart-box tall"></div>
          </div>
        </div>

        <!-- Section 4: Complete 51-State 6-Dimension Budget Decision Table -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">美国 51 州「气温 × BTU需求 × 物流跨仓 × 库存 × 转化率 × 实际利润」预算决策表（共 ${filteredStates.length} 州 · 点击行下钻单州剖析）</h2>
            </div>
            <div class="panel-tools">
              <input id="gpSearch" class="input input-xs" style="width:160px" placeholder="搜索州名或 BTU..." value="${A.esc(ui.q)}" />
              <select id="gpRegSel" class="input input-xs">
                <option value="ALL" ${ui.region === 'ALL' ? 'selected' : ''}>全部大区</option>
                ${regions.map(r => `<option value="${r.code}" ${ui.region === r.code ? 'selected' : ''}>${A.esc(r.name)}</option>`).join('')}
              </select>
              <select id="gpActSel" class="input input-xs">
                <option value="ALL" ${ui.action === 'ALL' ? 'selected' : ''}>全部建议</option>
                <option value="重点加预算" ${ui.action === '重点加预算' ? 'selected' : ''}>重点加预算</option>
                <option value="补货再放量" ${ui.action === '补货再放量' ? 'selected' : ''}>补货再放量</option>
                <option value="稳投提效" ${ui.action === '稳投提效' ? 'selected' : ''}>稳投提效</option>
                <option value="控本降价" ${ui.action === '控本降价' ? 'selected' : ''}>控本降价</option>
              </select>
              <select id="gpBtuSel" class="input input-xs">
                <option value="ALL" ${ui.btu === 'ALL' ? 'selected' : ''}>全部主力 BTU</option>
                ${btuOrder.map(b => `<option value="${A.esc(b)}" ${ui.btu === b ? 'selected' : ''}>${A.esc(b)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="dt">
              <thead>
                <tr>
                  <th>州 / 大区</th>
                  <th>气温 / 预警</th>
                  <th>第一主力 BTU</th>
                  <th class="num">主仓主力库存</th>
                  <th class="num sortable" data-gpsort="est_unit_freight">单均物流 / 跨仓率</th>
                  <th class="num sortable" data-gpsort="cvr">转化率 CVR</th>
                  <th class="num sortable" data-gpsort="shop_sales">12月净销</th>
                  <th class="num sortable" data-gpsort="ad_spend">分州广告花费</th>
                  <th class="num sortable" data-gpsort="mer">区域 MER</th>
                  <th class="num sortable" data-gpsort="post_ad_profit">估算广告后利润</th>
                  <th>预算建议</th>
                </tr>
              </thead>
              <tbody>
                ${filteredStates.map(s => {
                  const pCls = s.action_tone === 'pos' ? 'pill-pos' : s.action_tone === 'warn' ? 'pill-warn' : s.action_tone === 'info' ? 'pill-info' : 'pill-neg';
                  return `<tr class="clickable" data-open-st="${A.esc(s.state)}">
                    <td><strong>${A.esc(s.state)} ${A.esc(s.name)}</strong><div class="muted" style="font-size:10.5px">${A.esc(s.primary_wh_label)}</div></td>
                    <td>
                      <span class="mono">${s.tavg_f != null ? s.tavg_f.toFixed(0) + '°F' : '—'}</span>
                      <span class="muted" style="font-size:10.5px"> HDD ${Math.round(s.hdd_7d || 0)}</span>
                      ${s.alerts.length ? `<div><span class="pill pill-info" style="font-size:10px;padding:1px 5px">${A.esc(s.alerts[0].slice(0, 18))}</span></div>` : ''}
                    </td>
                    <td><strong>${A.esc(s.top_btu)}</strong><div class="muted" style="font-size:10.5px">占 ${A.fmtPct(s.top_btu_share, 0)} · 搜 ${A.fmtNum(s.kw_mini_split)}</div></td>
                    <td class="num ${s.local_stock_top_btu < 25 ? 'neg' : 'pos'}"><strong>${A.fmtNum(s.local_stock_top_btu)}</strong> 台</td>
                    <td class="num"><strong>${A.fmtUsd(s.est_unit_freight)}</strong><div class="${s.cross_pct >= 20 ? 'neg' : 'muted'}" style="font-size:10.5px">跨仓 ${A.fmtPct(s.cross_pct, 1)}</div></td>
                    <td class="num"><strong>${A.fmtPct(s.cvr, 2)}</strong><div class="muted" style="font-size:10.5px">加购 ${A.fmtPct(s.atc_rate, 1)}</div></td>
                    <td class="num"><strong>${A.fmtUsd(s.shop_sales)}</strong><div class="muted" style="font-size:10.5px">${s.shop_orders} 单</div></td>
                    <td class="num">${A.fmtUsd(s.ad_spend)}<div class="muted" style="font-size:10.5px">G ${A.fmtUsd(s.g_spend)} · M ${A.fmtUsd(s.m_spend)}</div></td>
                    <td class="num"><strong>${A.fmtRoas(s.mer)}</strong><div class="muted" style="font-size:10.5px">保本 ${A.fmtRoas(s.be_mer)}</div></td>
                    <td class="num ${s.post_ad_profit >= 0 ? 'pos' : 'neg'}"><strong>${s.post_ad_profit >= 0 ? '+' : ''}${A.fmtUsd(s.post_ad_profit)}</strong></td>
                    <td><span class="pill ${pCls}">${A.esc(s.action)}</span></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // Render ECharts 1: Region x BTU Demand Heatmap
    DellaCharts.renderRegionBtuHeatmap('gpRegionBtuHeat', {
      btuLabels: btuOrder.map(b => b.replace(' 单联机', '').replace(' 多联机', '').replace(' 大匹数', '').replace(' 泳池热泵', '').replace(' 中央空调', '').replace(' 窗机移动', '')),
      regionLabels: regions.map(r => r.name.split(' ')[0]),
      data: GP.region_btu_matrix || [],
    });

    // Render ECharts 2: State CVR x Actual Profit Decision Bubble Chart
    DellaCharts.renderStateProfitBubble('gpStateBubble', filteredStates, {
      onSelectState: stObj => openStateModal(stObj, GP),
    });

    // Event bindings
    root.querySelectorAll('[data-pick-reg]').forEach(c => c.addEventListener('click', () => {
      ui.region = ui.region === c.dataset.pickReg ? 'ALL' : c.dataset.pickReg;
      render(root, state);
    }));
    root.querySelector('#btnClearReg')?.addEventListener('click', () => { ui.region = 'ALL'; render(root, state); });
    root.querySelectorAll('[data-invtab]').forEach(b => b.addEventListener('click', () => { ui.invTab = b.dataset.invtab; render(root, state); }));
    root.querySelector('#gpSearch')?.addEventListener('input', e => { ui.q = e.target.value; render(root, state); });
    root.querySelector('#gpRegSel')?.addEventListener('change', e => { ui.region = e.target.value; render(root, state); });
    root.querySelector('#gpActSel')?.addEventListener('change', e => { ui.action = e.target.value; render(root, state); });
    root.querySelector('#gpBtuSel')?.addEventListener('change', e => { ui.btu = e.target.value; render(root, state); });
    root.querySelectorAll('[data-gpsort]').forEach(th => th.addEventListener('click', () => {
      const k = th.dataset.gpsort;
      ui.dir = ui.sort === k ? -ui.dir : -1;
      ui.sort = k;
      render(root, state);
    }));
    root.querySelectorAll('[data-open-st]').forEach(tr => tr.addEventListener('click', () => {
      const obj = allStates.find(x => x.state === tr.dataset.openSt);
      if (obj) openStateModal(obj, GP);
    }));
  }

  /* ---------- Single-State Deep 6-Dimension Budget Decision Modal ---------- */
  function openStateModal(s, GP) {
    const A = DellaApp;
    const btuEntries = Object.entries(s.btu_breakdown || {}).sort((a, b) => b[1] - a[1]);
    const totU = btuEntries.reduce((acc, [, v]) => acc + v, 0) || 1;
    const whMap = {};
    for (const r of (GP.wh_btu_stock || [])) whMap[r.btu] = r;
    const whKey = s.primary_wh === '000' ? 'ca' : s.primary_wh === '120' ? 'tx' : 'sc';

    const body = `
      <div class="stack">
        <div class="callout ${s.action_tone}">
          <strong>区域投放预算建议【${A.esc(s.action)}】：</strong>${A.esc(s.action_reason)}
        </div>

        <div class="grid-4">
          <div class="kpi-card"><div class="kpi-label">估算广告后利润</div><div class="kpi-val ${s.post_ad_profit >= 0 ? 'pos' : 'neg'}" style="font-size:18px">${s.post_ad_profit >= 0 ? '+' : ''}${A.fmtUsd(s.post_ad_profit)}</div><div class="kpi-sub">净销 ${A.fmtUsd(s.shop_sales)} · 净利率 ${s.post_ad_margin_pct != null ? s.post_ad_margin_pct + '%' : '—'}</div></div>
          <div class="kpi-card"><div class="kpi-label">分州广告花费 / MER</div><div class="kpi-val" style="font-size:18px">${A.fmtUsd(s.ad_spend)}</div><div class="kpi-sub">MER <b>${A.fmtRoas(s.mer)}</b>（保本 ${A.fmtRoas(s.be_mer)}）</div></div>
          <div class="kpi-card"><div class="kpi-label">转化率 CVR / 加购率</div><div class="kpi-val" style="font-size:18px">${A.fmtPct(s.cvr, 2)}</div><div class="kpi-sub">11月 ${s.nov_cvr != null ? A.fmtPct(s.nov_cvr, 2) : '—'} · 加购 ${A.fmtPct(s.atc_rate, 1)}</div></div>
          <div class="kpi-card"><div class="kpi-label">单均物流 / 跨仓率</div><div class="kpi-val" style="font-size:18px">${A.fmtUsd(s.est_unit_freight)}</div><div class="kpi-sub">基准 $${s.base_ship} + 跨仓溢价 $${s.cross_pen} (${s.cross_pct}%)</div></div>
        </div>

        <div class="grid-2">
          <div class="panel" style="padding:14px">
            <div style="font-size:13px;font-weight:700;margin-bottom:8px">① 该州实发 BTU 产品需求结构 & 对应主仓库存（${A.esc(s.primary_wh_label)}）</div>
            ${btuEntries.length ? btuEntries.map(([b, cnt]) => {
              const pct = (cnt / totU) * 100;
              const stk = (whMap[b] || {})[whKey];
              const stkHtml = stk == null ? '—' : `<span class="${stk <= 3 ? 'neg' : ''}">仓存 ${A.fmtNum(stk)}</span>`;
              return `<div class="waterfall-row">
                <div class="waterfall-label" style="width:128px;flex-shrink:0;white-space:nowrap">${A.esc(b)}</div>
                <div class="waterfall-bar-wrap"><div class="waterfall-bar" style="width:${Math.max(4, pct).toFixed(1)}%;background:#1d4ed8"></div></div>
                <div class="waterfall-val" style="width:168px;flex-shrink:0;white-space:nowrap">${cnt}台 (${pct.toFixed(0)}%) · ${stkHtml}</div>
              </div>`;
            }).join('') : '<div class="muted">近 60 天暂无主机发货记录</div>'}
          </div>

          <div class="stack">
            <div class="panel" style="padding:14px">
              <div style="font-size:13px;font-weight:700;margin-bottom:8px">② 气温、天气预警与本地仓履约路由</div>
              <div style="font-size:12.5px;display:flex;flex-direction:column;gap:5px">
                <div>近 7 日均温：<b>${s.tavg_f != null ? s.tavg_f + '°F' : '—'}</b>（较常年距平 <b>${s.anom_f != null ? (s.anom_f > 0 ? '+' : '') + s.anom_f + '°F' : '—'}</b>）</div>
                <div>7 日需求指数：采暖 HDD65 = <b>${Math.round(s.hdd_7d || 0)}</b> · 制冷 CDD65 = <b>${Math.round(s.cdd_7d || 0)}</b></div>
                <div>NWS 活跃预警：${s.alerts.length ? s.alerts.map(a => `<span class="pill pill-info">${A.esc(a)}</span>`).join(' ') : '<span class="muted">当前无极端预警</span>'}</div>
                <div>真实发货仓路由（11–12月）：<strong class="mono">${A.esc(s.wh_mix)}</strong></div>
                <div>加权 BTU 广告前毛利率：<b>${A.fmtPct(s.mix_margin_pct, 1)}</b></div>
              </div>
            </div>

            <div class="panel" style="padding:14px">
              <div style="font-size:13px;font-weight:700;margin-bottom:8px">③ Google Keyword Planner 该州月搜索需求</div>
              <div class="grid-2" style="gap:8px;font-size:12px">
                <div style="padding:7px 9px;background:var(--bg-subtle);border-radius:6px">mini split：<b>${A.fmtNum(s.kw_mini_split)}</b></div>
                <div style="padding:7px 9px;background:var(--bg-subtle);border-radius:6px">heat pump：<b>${A.fmtNum(s.kw_heat_pump)}</b></div>
                <div style="padding:7px 9px;background:var(--bg-subtle);border-radius:6px">12000 btu：<b>${A.fmtNum(s.kw_12k)}</b></div>
                <div style="padding:7px 9px;background:var(--bg-subtle);border-radius:6px">diy mini split：<b>${A.fmtNum(s.kw_diy)}</b></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    A.openModal(
      `${s.state} ${s.name} · 地区 × 产品 × 广告盈利深度剖析`,
      `${s.region_name} · 主履约仓：${s.primary_wh_label} · 12月订单 ${s.shop_orders} 单`,
      body
    );
  }

  return { render };
})();
