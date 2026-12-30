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
      xAxis: { type: 'category', data: xLabels, axisLabel: { interval: 0, color: t.ink2, fontSize: 11 }, splitArea: { show: true } },
      yAxis: { type: 'category', data: yLabels, axisLabel: { interval: 0, color: t.ink2, fontSize: 11 }, splitArea: { show: true } },
      visualMap: {
        min: 0, max: maxV, show: false,
        inRange: { color: t.dark ? ['#1e293b', '#1d4ed8', '#059669'] : ['#f1f5f9', '#93c5fd', '#10b981'] },
      },
      series: [{
        type: 'heatmap',
        data,
        label: {
          show: true,
          color: t.ink1,
          fontSize: 11.5,
          fontWeight: 600,
          formatter: p => (p.data[2] > 0 ? p.data[2].toFixed(2) + 'x' : '—'),
        },
        itemStyle: { borderColor: t.surface, borderWidth: 2, borderRadius: 4 },
      }],
    });
  }

  return { mount, disposeAll, renderTrend, renderSkuQuadrant, renderHBar, renderVideoCurve, renderHeatmap };
})();
