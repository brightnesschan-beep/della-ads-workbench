/* ==========================================================================
   DELLA Ads Workbench — ECharts Wrapper Library (Theme-Aware, Responsive)
   ========================================================================== */
window.DellaCharts = (() => {
  const instances = new Map();

  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function themeTokens() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      dark,
      ink1: cssVar('--ink-1', dark ? '#f8fafc' : '#0f172a'),
      ink2: cssVar('--ink-2', dark ? '#cbd5e1' : '#334155'),
      ink3: cssVar('--ink-3', dark ? '#94a3b8' : '#64748b'),
      border: cssVar('--border', dark ? '#1f2937' : '#e2e8f0'),
      surface: cssVar('--bg-surface', dark ? '#111827' : '#ffffff'),
      brand: cssVar('--brand', '#2563eb'),
      pos: cssVar('--pos', '#059669'),
      warn: cssVar('--warn', '#d97706'),
      neg: cssVar('--neg', '#dc2626'),
      info: cssVar('--info', '#0284c7'),
    };
  }

  function disposeAll() {
    for (const [, chart] of instances) {
      try { chart.dispose(); } catch (_) {}
    }
    instances.clear();
  }

  function mount(elOrId, option) {
    const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (!el || typeof echarts === 'undefined') return null;
    if (instances.has(el)) {
      try { instances.get(el).dispose(); } catch (_) {}
      instances.delete(el);
    }
    const chart = echarts.init(el);
    chart.setOption({ animationDuration: 260, ...option }, true);
    instances.set(el, chart);
    return chart;
  }

  window.addEventListener('resize', () => {
    for (const [, chart] of instances) {
      try { chart.resize(); } catch (_) {}
    }
  });

  /* 1. Multi-series Dual-Axis Trend Chart */
  function renderTrend(elId, { dates, bars = [], lines = [], leftFmt = '$', rightFmt = 'x', height }) {
    const t = themeTokens();
    const series = [];
    for (const b of bars) {
      series.push({
        name: b.name,
        type: 'bar',
        stack: b.stack || undefined,
        barMaxWidth: 22,
        yAxisIndex: 0,
        itemStyle: { color: b.color, borderRadius: b.stack ? [0, 0, 0, 0] : [3, 3, 0, 0] },
        data: b.data,
      });
    }
    for (const l of lines) {
      series.push({
        name: l.name,
        type: 'line',
        smooth: 0.25,
        symbol: 'circle',
        symbolSize: 5,
        yAxisIndex: l.yAxisIndex ?? 1,
        lineStyle: { width: 2.2, color: l.color, type: l.dashed ? 'dashed' : 'solid' },
        itemStyle: { color: l.color },
        areaStyle: l.area ? { color: l.area } : undefined,
        data: l.data,
      });
    }
    const fmtVal = (v, unit) => {
      if (v == null || isNaN(v)) return '—';
      if (unit === '$') return '$' + Number(v).toLocaleString('en-US', { maximumFractionDigits: 0 });
      if (unit === 'x') return Number(v).toFixed(2) + 'x';
      if (unit === '%') return Number(v).toFixed(2) + '%';
      return Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 });
    };
    return mount(elId, {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
        axisPointer: { type: 'cross', lineStyle: { color: t.ink3 } },
      },
      legend: {
        top: 0, left: 0, itemWidth: 12, itemHeight: 8,
        textStyle: { color: t.ink2, fontSize: 11.5 },
      },
      grid: { top: 38, left: 56, right: lines.some(l => (l.yAxisIndex ?? 1) === 1) ? 52 : 18, bottom: 28 },
      xAxis: {
        type: 'category',
        data: dates.map(d => (d && d.length >= 10 ? d.slice(5) : d)),
        axisLine: { lineStyle: { color: t.border } },
        axisLabel: { color: t.ink3, fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          axisLabel: { color: t.ink3, fontSize: 11, formatter: v => fmtVal(v, leftFmt) },
          splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
        },
        {
          type: 'value',
          show: lines.some(l => (l.yAxisIndex ?? 1) === 1),
          axisLabel: { color: t.ink3, fontSize: 11, formatter: v => fmtVal(v, rightFmt) },
          splitLine: { show: false },
        },
      ],
      series,
    });
  }

  /* 2. SKU Four-Quadrant Profitability Bubble Matrix (Pricing System x Ads) */
  function renderSkuQuadrant(elId, items, { avgMargin = 28, onSelectSku }) {
    const t = themeTokens();
    const quadColors = {
      Q1: '#059669', // 明星放量
      Q2: '#2563eb', // 走量金牛
      Q3: '#d97706', // 潜力优化
      Q4: '#dc2626', // 亏损止损
    };
    const quadLabels = {
      Q1: 'Q1 明星放量（高毛利 × 盈利）',
      Q2: 'Q2 走量金牛（中低毛利 × 盈利）',
      Q3: 'Q3 潜力优化（高毛利 × 亏损）',
      Q4: 'Q4 亏损止损（低毛利 × 亏损）',
    };

    const maxSpend = Math.max(500, ...items.map(x => x.ad_spend || 0));
    const maxRatio = Math.min(3.2, Math.max(2.0, ...items.map(x => Math.min(3.2, x.roas_ratio || 0))));
    const minMargin = Math.max(0, Math.floor(Math.min(12, ...items.map(x => x.pre_ad_margin_pct || 15)) - 3));
    const maxMargin = Math.min(65, Math.ceil(Math.max(42, ...items.map(x => x.pre_ad_margin_pct || 35)) + 4));

    const byQ = { Q1: [], Q2: [], Q3: [], Q4: [] };
    for (const it of items) {
      if (it.pre_ad_margin_pct == null || it.roas_ratio == null) continue;
      const xVal = Math.min(maxRatio, Math.max(0, Number(it.roas_ratio.toFixed(2))));
      const yVal = Math.min(maxMargin, Math.max(minMargin, Number(it.pre_ad_margin_pct.toFixed(1))));
      const sz = Math.max(11, Math.min(44, 10 + 34 * Math.sqrt((it.ad_spend || 50) / maxSpend)));
      byQ[it.quadrant || 'Q4'].push({
        value: [xVal, yVal, it.ad_spend || 0, sz],
        raw: it,
      });
    }

    const series = ['Q1', 'Q2', 'Q3', 'Q4'].map(q => ({
      name: quadLabels[q],
      type: 'scatter',
      symbolSize: d => d[3],
      itemStyle: {
        color: quadColors[q],
        opacity: 0.82,
        borderColor: t.surface,
        borderWidth: 1.5,
      },
      emphasis: { scale: 1.18, itemStyle: { opacity: 1 } },
      data: byQ[q],
      markLine: q === 'Q1' ? {
        silent: true,
        symbol: 'none',
        lineStyle: { color: t.ink3, type: 'dashed', width: 1.4 },
        data: [
          { xAxis: 1.0, label: { formatter: '盈亏平衡线 (1.0x)', position: 'end', distance: 6, color: t.neg, fontSize: 11, fontWeight: 700 } },
          { yAxis: avgMargin, label: { formatter: `均线 ${avgMargin.toFixed(1)}%`, position: 'insideEndTop', color: t.ink3, fontSize: 11 } },
        ],
      } : undefined,
    }));

    const chart = mount(elId, {
      backgroundColor: 'transparent',
      legend: { top: 0, left: 0, textStyle: { color: t.ink2, fontSize: 11.5 } },
      grid: { top: 64, left: 60, right: 26, bottom: 46 },
      tooltip: {
        trigger: 'item',
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
        formatter: p => {
          const r = p.data.raw;
          const profitColor = (r.est_post_ad_profit || 0) >= 0 ? '#059669' : '#dc2626';
          return `<div style="min-width:230px;line-height:1.6">
            <div style="font-weight:700;margin-bottom:4px">${r.sku} <span style="font-weight:500;color:#64748b">(${r.category})</span></div>
            <div>定价/均价：<b>$${(r.price || 0).toFixed(2)}</b> · 广告花费：<b>$${(r.ad_spend || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}</b></div>
            <div>广告前贡献利润率：<b>${(r.pre_ad_margin_pct || 0).toFixed(1)}%</b></div>
            <div>盈亏平衡 ROAS：<b>${(r.break_even_roas || 0).toFixed(2)}x</b> · 实际 ROAS：<b>${(r.actual_roas || 0).toFixed(2)}x</b></div>
            <div>ROAS / 保本线：<b>${(r.roas_ratio || 0).toFixed(2)}x</b></div>
            <div>估算广告后贡献利润：<b style="color:${profitColor}">${(r.est_post_ad_profit || 0) >= 0 ? '+' : ''}$${Math.round(r.est_post_ad_profit || 0).toLocaleString('en-US')}</b></div>
            <div style="margin-top:4px;font-size:11px;color:#2563eb">点击气泡查看 Base44 成本瀑布拆解 →</div>
          </div>`;
        },
      },
      xAxis: {
        type: 'value',
        name: '实际 ROAS ÷ 盈亏平衡 ROAS（> 1.0 表示广告后盈利）',
        nameLocation: 'middle',
        nameGap: 26,
        nameTextStyle: { color: t.ink3, fontSize: 11.5 },
        min: 0,
        max: Number(maxRatio.toFixed(1)),
        axisLabel: { color: t.ink3, fontSize: 11, formatter: v => v.toFixed(1) + 'x' },
        splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
      },
      yAxis: {
        type: 'value',
        name: '广告前贡献利润率 (%)',
        nameGap: 14,
        nameTextStyle: { color: t.ink3, fontSize: 11.5 },
        min: minMargin,
        max: maxMargin,
        axisLabel: { color: t.ink3, fontSize: 11, formatter: v => v + '%' },
        splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
      },
      series,
    });

    if (chart && onSelectSku) {
      chart.on('click', params => {
        if (params.data && params.data.raw) onSelectSku(params.data.raw);
      });
    }
    return chart;
  }

  /* 3. Horizontal Bar Chart */
  function renderHBar(elId, { labels, values, color = '#2563eb', unit = '$', secondValues, secondName, secondColor = '#059669' }) {
    const t = themeTokens();
    const series = [
      {
        name: secondName ? '花费' : '数值',
        type: 'bar',
        barMaxWidth: 16,
        itemStyle: { color, borderRadius: [0, 4, 4, 0] },
        data: values,
      },
    ];
    if (secondValues) {
      series.push({
        name: secondName,
        type: 'bar',
        barMaxWidth: 16,
        itemStyle: { color: secondColor, borderRadius: [0, 4, 4, 0] },
        data: secondValues,
      });
    }
    return mount(elId, {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
      },
      legend: secondValues ? { top: 0, left: 0, textStyle: { color: t.ink2, fontSize: 11.5 } } : undefined,
      grid: { top: secondValues ? 32 : 12, left: 110, right: 24, bottom: 24 },
      xAxis: {
        type: 'value',
        axisLabel: {
          color: t.ink3, fontSize: 11,
          formatter: v => unit === '$' ? '$' + v.toLocaleString() : unit === '%' ? v + '%' : unit === 'x' ? v + 'x' : v,
        },
        splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: labels,
        axisLine: { lineStyle: { color: t.border } },
        axisLabel: { color: t.ink2, fontSize: 11.5, width: 100, overflow: 'truncate' },
      },
      series,
    });
  }

  /* 4. Video Second-by-Second Retention Curve */
  function renderVideoCurve(elId, { seconds, curves }) {
    const t = themeTokens();
    const palette = ['#2563eb', '#059669', '#d97706', '#dc2626', '#0284c7'];
    return mount(elId, {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
        valueFormatter: v => (v == null ? '—' : Number(v).toFixed(1) + '%'),
      },
      legend: { top: 0, left: 0, textStyle: { color: t.ink2, fontSize: 11.5 } },
      grid: { top: 38, left: 48, right: 18, bottom: 32 },
      xAxis: {
        type: 'category',
        data: seconds.map(s => s + 's'),
        axisLabel: { color: t.ink3, fontSize: 11 },
        axisLine: { lineStyle: { color: t.border } },
      },
      yAxis: {
        type: 'value',
        min: 0, max: 100,
        axisLabel: { color: t.ink3, fontSize: 11, formatter: v => v + '%' },
        splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
      },
      series: curves.map((c, idx) => ({
        name: c.name,
        type: 'line',
        smooth: 0.2,
        symbolSize: 5,
        lineStyle: { width: 2.3, color: palette[idx % palette.length] },
        itemStyle: { color: palette[idx % palette.length] },
        areaStyle: curves.length === 1 ? { color: 'rgba(37,99,235,0.10)' } : undefined,
        markLine: idx === 0 ? {
          silent: true, symbol: 'none',
          lineStyle: { color: '#d97706', type: 'dashed' },
          data: [{ xAxis: '3s', label: { formatter: '3秒黄金留存点', color: '#b45309', fontSize: 11 } }],
        } : undefined,
        data: c.data,
      })),
    });
  }

  /* 5. Selling-Point x Format Cross Heatmap */
  function renderHeatmap(elId, { xLabels, yLabels, data, metricLabel = 'ROAS' }) {
    const t = themeTokens();
    const vals = data.map(d => d[2]).filter(v => v != null && v > 0);
    const maxV = Math.max(1, ...vals);
    return mount(elId, {
      backgroundColor: 'transparent',
      tooltip: {
        position: 'top',
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
        formatter: p => {
          const [xi, yi, val, spend, cnt] = p.data;
          return `<b>${yLabels[yi]} × ${xLabels[xi]}</b><br/>${metricLabel}: <b>${val != null ? val.toFixed(2) + 'x' : '—'}</b><br/>素材数: ${cnt || 0} 条 · 花费: $${Math.round(spend || 0).toLocaleString()}`;
        },
      },
      grid: { top: 14, left: 82, right: 16, bottom: 38 },
      xAxis: { type: 'category', data: xLabels, axisTick: { show: false }, axisLine: { lineStyle: { color: t.border } }, axisLabel: { interval: 0, color: t.ink2, fontSize: 11 }, splitArea: { show: true } },
      yAxis: { type: 'category', data: yLabels, axisTick: { show: false }, axisLine: { lineStyle: { color: t.border } }, axisLabel: { interval: 0, color: t.ink2, fontSize: 11 }, splitArea: { show: true } },
      visualMap: {
        dimension: 2,
        min: 0, max: maxV, show: false,
        inRange: { color: t.dark ? ['#1e293b', '#1d4ed8', '#059669'] : ['#f1f5f9', '#93c5fd', '#10b981'] },
      },
      series: [{
        type: 'heatmap',
        data,
        label: {
          show: true,
          fontSize: 11.5,
          fontWeight: 600,
          formatter: p => {
            const v = p.data[2];
            if (!(v > 0)) return '{dim|—}';
            return v >= maxV * 0.55 ? `{inv|${v.toFixed(2)}x}` : `{norm|${v.toFixed(2)}x}`;
          },
          rich: {
            inv: { color: '#ffffff', fontWeight: 700, fontSize: 11.5 },
            norm: { color: t.ink1, fontWeight: 600, fontSize: 11.5 },
            dim: { color: t.ink3, fontWeight: 400, fontSize: 11 },
          },
        },
        itemStyle: { borderColor: t.surface, borderWidth: 2, borderRadius: 4 },
      }],
    });
  }

  /* 6. Region x BTU Demand Heatmap */
  function renderRegionBtuHeatmap(elId, { btuLabels, regionLabels, data }) {
    const t = themeTokens();
    const maxU = Math.max(10, ...data.map(d => d[2] || 0));
    return mount(elId, {
      backgroundColor: 'transparent',
      tooltip: {
        position: 'top',
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
        formatter: p => {
          const [bi, ri, units, pct, stock] = p.data;
          const stkColor = stock < 30 ? '#dc2626' : '#059669';
          return `<b>${regionLabels[ri]} × ${btuLabels[bi]}</b><br/>11–12月实发：<b>${units} 台</b>（占该区 ${pct}%）<br/>对应主仓实时可用库存：<b style="color:${stkColor}">${stock} 台</b>`;
        },
      },
      grid: { top: 14, left: 92, right: 16, bottom: 64 },
      xAxis: {
        type: 'category',
        data: btuLabels,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: t.border } },
        axisLabel: { interval: 0, rotate: 28, color: t.ink2, fontSize: 10.5 },
        splitArea: { show: true, areaStyle: { color: [t.dark ? 'rgba(255,255,255,0.015)' : 'rgba(15,23,42,0.015)', 'transparent'] } },
      },
      yAxis: {
        type: 'category',
        data: regionLabels,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: t.border } },
        axisLabel: { interval: 0, color: t.ink2, fontSize: 11.5 },
        splitArea: { show: true, areaStyle: { color: [t.dark ? 'rgba(255,255,255,0.015)' : 'rgba(15,23,42,0.015)', 'transparent'] } },
      },
      visualMap: {
        dimension: 2,
        min: 0, max: maxU, show: false,
        inRange: {
          color: t.dark
            ? ['#1e293b', '#1e3a5f', '#1d4ed8', '#2563eb', '#10b981']
            : ['#f1f5f9', '#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8'],
        },
      },
      series: [{
        type: 'heatmap',
        data,
        label: {
          show: true,
          formatter: p => {
            const v = p.data[2] || 0;
            if (v <= 0) return '{dim|·}';
            return v >= maxU * 0.45 ? `{inv|${v}}` : `{norm|${v}}`;
          },
          rich: {
            inv: { color: '#ffffff', fontWeight: 700, fontSize: 11.5 },
            norm: { color: t.ink1, fontWeight: 600, fontSize: 11.5 },
            dim: { color: t.ink3, fontWeight: 500, fontSize: 11 },
          },
        },
        itemStyle: { borderColor: t.surface, borderWidth: 3, borderRadius: 5 },
      }],
    });
  }

  /* 7. State CVR x Regional Post-Ad Profit Decision Bubble Matrix */
  function renderStateProfitBubble(elId, states, { onSelectState }) {
    const t = themeTokens();
    const colors = { '重点加预算': '#059669', '补货再放量': '#d97706', '稳投提效': '#2563eb', '控本降价': '#dc2626' };
    const maxSales = Math.max(10000, ...states.map(s => s.shop_sales || 0));
    const groups = { '重点加预算': [], '补货再放量': [], '稳投提效': [], '控本降价': [] };

    for (const s of states) {
      if ((s.shop_sales || 0) <= 0 && (s.ad_spend || 0) <= 0) continue;
      const cvr = Math.min(2.4, Math.max(0, Number((s.cvr || 0).toFixed(2))));
      const prof = Number((s.post_ad_profit || 0).toFixed(0));
      const sz = Math.max(12, Math.min(46, 11 + 35 * Math.sqrt((s.shop_sales || 500) / maxSales)));
      const key = groups[s.action] ? s.action : '稳投提效';
      groups[key].push({ value: [cvr, prof, s.shop_sales || 0, sz], name: s.state, raw: s });
    }

    const avgCvr = 0.65;
    const series = Object.keys(groups).map((act, idx) => ({
      name: act,
      type: 'scatter',
      symbolSize: d => d[3],
      itemStyle: { color: colors[act], opacity: 0.84, borderColor: t.surface, borderWidth: 1.5 },
      label: {
        show: true,
        formatter: p => (p.data.raw.shop_sales >= 16000 || p.data.raw.post_ad_profit >= 4000 ? p.data.raw.state : ''),
        color: '#ffffff',
        fontSize: 10.5,
        fontWeight: 700,
      },
      emphasis: { scale: 1.15 },
      data: groups[act],
      markLine: idx === 0 ? {
        silent: true,
        symbol: 'none',
        lineStyle: { color: t.ink3, type: 'dashed', width: 1.3 },
        data: [
          { yAxis: 0, label: { formatter: '广告后盈亏平衡线 ($0)', position: 'insideEndTop', color: t.neg, fontSize: 11, fontWeight: 700 } },
          { xAxis: avgCvr, label: { formatter: `全站均 CVR ${avgCvr}%`, position: 'end', distance: 6, color: t.ink3, fontSize: 11 } },
        ],
      } : undefined,
    }));

    const chart = mount(elId, {
      backgroundColor: 'transparent',
      legend: { top: 2, left: 0, textStyle: { color: t.ink2, fontSize: 11.5 } },
      grid: { top: 70, left: 68, right: 24, bottom: 44 },
      tooltip: {
        trigger: 'item',
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
        formatter: p => {
          const s = p.data.raw;
          const pc = s.post_ad_profit >= 0 ? '#059669' : '#dc2626';
          return `<div style="min-width:230px;line-height:1.6">
            <div style="font-weight:700;margin-bottom:4px">${s.state} ${s.name} · <span style="color:${colors[s.action]}">${s.action}</span></div>
            <div>12月净销：<b>$${Math.round(s.shop_sales).toLocaleString()}</b>（${s.shop_orders}单） · CVR <b>${s.cvr}%</b></div>
            <div>分州广告花费：<b>$${Math.round(s.ad_spend).toLocaleString()}</b> · MER <b>${s.mer}x</b></div>
            <div>估算广告后利润：<b style="color:${pc}">${s.post_ad_profit >= 0 ? '+' : ''}$${Math.round(s.post_ad_profit).toLocaleString()}</b></div>
            <div>主力 BTU：<b>${s.top_btu}</b> · 主仓可用 <b>${s.local_stock_top_btu}</b> 台</div>
            <div>单均物流：<b>$${s.est_unit_freight}</b>（跨仓率 ${s.cross_pct}%） · 均温 ${s.tavg_f ?? '—'}°F</div>
            <div style="margin-top:4px;font-size:11px;color:#2563eb">点击查看单州 6 维剖析 →</div>
          </div>`;
        },
      },
      xAxis: {
        type: 'value',
        name: '独立站州级会话转化率 CVR (%)',
        nameLocation: 'middle',
        nameGap: 26,
        nameTextStyle: { color: t.ink3, fontSize: 11.5 },
        min: 0,
        axisLabel: { color: t.ink3, fontSize: 11, formatter: v => v.toFixed(1) + '%' },
        splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
      },
      yAxis: {
        type: 'value',
        name: '估算广告后贡献利润 (USD)',
        nameGap: 14,
        nameTextStyle: { color: t.ink3, fontSize: 11.5 },
        axisLabel: { color: t.ink3, fontSize: 11, formatter: v => '$' + Number(v).toLocaleString() },
        splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
      },
      series,
    });

    if (chart && onSelectState) {
      chart.on('click', params => {
        if (params.data && params.data.raw) onSelectState(params.data.raw);
      });
    }
    return chart;
  }

  /* 8. Stacked Daily TOF / MOF / BOF Funnel Spend Trend */
  function renderStackedFunnelTrend(elId, dailyTrend) {
    const t = themeTokens();
    const dates = dailyTrend.map(r => (r.d || '').slice(5));
    return mount(elId, {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
        formatter: params => {
          const tot = params.reduce((s, p) => s + (Number(p.value) || 0), 0);
          const rows = params.map(p => {
            const pct = tot > 0 ? ((Number(p.value) || 0) / tot * 100).toFixed(1) : '0.0';
            return `<div>${p.marker} ${p.seriesName}: <b>$${Math.round(p.value || 0).toLocaleString()}</b> (${pct}%)</div>`;
          }).join('');
          return `<div style="font-weight:700;margin-bottom:4px">${params[0]?.axisValue} · 合计 $${Math.round(tot).toLocaleString()}</div>${rows}`;
        },
      },
      legend: { top: 0, left: 0, textStyle: { color: t.ink2, fontSize: 11.5 } },
      grid: { top: 38, left: 58, right: 16, bottom: 28 },
      xAxis: {
        type: 'category', data: dates,
        axisLabel: { color: t.ink3, fontSize: 11 },
        axisLine: { lineStyle: { color: t.border } },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: t.ink3, fontSize: 11, formatter: v => '$' + Number(v).toLocaleString() },
        splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
      },
      series: [
        { name: 'BOF 收割层', type: 'bar', stack: 'f', barMaxWidth: 18, itemStyle: { color: '#059669' }, data: dailyTrend.map(r => r.bof || 0) },
        { name: 'MOF 承接层', type: 'bar', stack: 'f', barMaxWidth: 18, itemStyle: { color: '#2563eb' }, data: dailyTrend.map(r => r.mof || 0) },
        { name: 'TOF 种草层', type: 'bar', stack: 'f', barMaxWidth: 18, itemStyle: { color: '#d97706', borderRadius: [3, 3, 0, 0] }, data: dailyTrend.map(r => r.tof || 0) },
      ],
    });
  }

  /* 9. YouTube Video 25% -> 50% -> 75% -> 100% Quartile Retention Curve */
  function renderQuartileRetention(elId, { p25, p50, p75, p100, title }) {
    const t = themeTokens();
    return mount(elId, {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: t.surface, borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
        formatter: p => `${p[0].axisValue} 播放留存：<b>${p[0].value != null ? p[0].value + '%' : '—'}</b>`,
      },
      grid: { top: 24, left: 46, right: 18, bottom: 28 },
      xAxis: {
        type: 'category',
        data: ['起播(0%)', '25%', '50%', '75%', '完播(100%)'],
        axisLabel: { color: t.ink2, fontSize: 11, interval: 0 },
        axisLine: { lineStyle: { color: t.border } },
      },
      yAxis: {
        type: 'value', min: 0, max: 105,
        axisLabel: { color: t.ink3, fontSize: 11, formatter: v => (v <= 100 ? v + '%' : '') },
        splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
      },
      series: [{
        name: title || '播放留存',
        type: 'line',
        smooth: 0.25,
        symbolSize: 8,
        lineStyle: { width: 2.6, color: '#dc2626' },
        itemStyle: { color: '#dc2626' },
        areaStyle: { color: 'rgba(220, 38, 38, 0.12)' },
        label: { show: true, position: 'top', formatter: p => (p.value != null ? p.value + '%' : ''), color: t.ink1, fontSize: 11, fontWeight: 700 },
        data: [100, p25, p50, p75, p100],
      }],
    });
  }

  /* 10. Meta 4-Layer Stacked Daily Funnel Spend Trend */
  function renderMetaFunnelTrend(elId, dailyTrend) {
    const t = themeTokens();
    const dates = dailyTrend.map(r => (r.d || '').slice(5));
    return mount(elId, {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: t.surface,
        borderColor: t.border,
        textStyle: { color: t.ink1, fontSize: 12 },
        formatter: params => {
          const tot = params.reduce((s, p) => s + (Number(p.value) || 0), 0);
          const rows = params.map(p => {
            const pct = tot > 0 ? ((Number(p.value) || 0) / tot * 100).toFixed(1) : '0.0';
            return `<div>${p.marker} ${p.seriesName}: <b>$${Math.round(p.value || 0).toLocaleString()}</b> (${pct}%)</div>`;
          }).join('');
          return `<div style="font-weight:700;margin-bottom:4px">${params[0]?.axisValue} · 合计 $${Math.round(tot).toLocaleString()}</div>${rows}`;
        },
      },
      legend: { top: 0, left: 0, textStyle: { color: t.ink2, fontSize: 11 } },
      grid: { top: 44, left: 54, right: 14, bottom: 26 },
      xAxis: {
        type: 'category', data: dates,
        axisLabel: { color: t.ink3, fontSize: 11 },
        axisLine: { lineStyle: { color: t.border } },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: t.ink3, fontSize: 11, formatter: v => '$' + Number(v).toLocaleString() },
        splitLine: { lineStyle: { color: t.border, type: 'dashed' } },
      },
      series: [
        { name: 'BOF 真实再营销', type: 'bar', stack: 'mf', barMaxWidth: 16, itemStyle: { color: '#059669' }, data: dailyTrend.map(r => r.bof_rtg || 0) },
        { name: 'MOF 泛投/混投', type: 'bar', stack: 'mf', barMaxWidth: 16, itemStyle: { color: '#7c3aed' }, data: dailyTrend.map(r => r.mof_mixed || 0) },
        { name: 'TOF/MOF 纯净拉新', type: 'bar', stack: 'mf', barMaxWidth: 16, itemStyle: { color: '#2563eb' }, data: dailyTrend.map(r => r.tof_pure || 0) },
        { name: 'TOF 种草引流', type: 'bar', stack: 'mf', barMaxWidth: 16, itemStyle: { color: '#d97706', borderRadius: [3, 3, 0, 0] }, data: dailyTrend.map(r => r.tof_reach || 0) },
      ],
    });
  }

  return { mount, disposeAll, renderTrend, renderSkuQuadrant, renderHBar, renderVideoCurve, renderHeatmap, renderRegionBtuHeatmap, renderStateProfitBubble, renderStackedFunnelTrend, renderQuartileRetention, renderMetaFunnelTrend };
})();
