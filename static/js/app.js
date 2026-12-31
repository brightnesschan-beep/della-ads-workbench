/* ==========================================================================
   DELLA Ads Command Center — Core App Shell, AES-256-GCM Decryptor & Router
   ========================================================================== */
window.DellaApp = (() => {
  const CFG_KEY = 'della_ads_wb_cfg_v1';
  const TAGS_KEY = 'della_meta_creative_tags_v1';
  const MANUAL_CREATIVES_KEY = 'della_meta_manual_creatives_v1';
  const SESSION_K = 'della_ads_wb_k';
  const THEME_KEY = 'della_ads_wb_theme';

  const WORKSPACES = {
    overview: {
      label: '01 广告经营总览',
      desc: '每日行动清单 · 7大经营模块 · SKU/区域矩阵',
      pages: [
        { id: 'action_center', idx: '01', name: '每日行动清单（9大待办）', group: '每日优先执行' },
        { id: 'exec', idx: '02', name: '广告经营总览（7大模块）', group: '全局经营' },
        { id: 'sku_quad', idx: '03', name: 'SKU 四象限盈利分析', group: '定价 × 投放联动' },
        { id: 'geo_prod', idx: '04', name: '地区 × 产品 × 广告矩阵', group: '区域预算决策' },
      ],
    },
    google: {
      label: '02 DELLA Google Ads 工作台',
      desc: 'Google 投手专项 · 2879324343',
      pages: [
        { id: 'g_overview', idx: '01', name: '投放经营总览', group: '核心经营' },
        { id: 'g_campaigns', idx: '02', name: 'Campaign 管理', group: '核心经营' },
        { id: 'g_pmax', idx: '03', name: 'PMax 深度分析', group: '核心经营' },
        { id: 'g_funnel', idx: '04', name: '全漏斗结构 (TOF/MOF/BOF)', group: '核心经营' },
        { id: 'g_search', idx: '05', name: '搜索词与关键词 (QS三子项)', group: '搜索与文案诊断' },
        { id: 'g_rsa', idx: '06', name: 'RSA 广告层级诊断', group: '搜索与文案诊断' },
        { id: 'g_products', idx: '07', name: '商品投放与盈利', group: '商品与视频灵感库' },
        { id: 'g_youtube', idx: '08', name: 'YouTube 视频与灵感库', group: '商品与视频灵感库' },
        { id: 'g_feed', idx: '09', name: 'GMC Feed 表现与诊断', group: '商品与视频灵感库' },
        { id: 'g_geo', idx: '10', name: '地区与天气分析', group: '地域与承接' },
        { id: 'g_landing', idx: '11', name: '落地页站内行为', group: '地域与承接' },
        { id: 'g_changes', idx: '12', name: '投放变更记录', group: '运营复盘' },
      ],
    },
    meta: {
      label: '03 DELLA Meta Ads 工作台',
      desc: 'Meta 投手专项 · 双户 7861 / 0152',
      pages: [
        { id: 'm_overview', idx: '01', name: '投放总览', group: '核心经营' },
        { id: 'm_campaigns', idx: '02', name: 'Campaign 三层分析', group: '核心经营' },
        { id: 'm_funnel', idx: '03', name: '全漏斗结构 (TOF/MOF/BOF)', group: '核心经营' },
        { id: 'm_assets', idx: '04', name: '素材资产数据库（可维护）', group: '素材与创意' },
        { id: 'm_selling', idx: '05', name: '卖点分析 & PDP/SEO 反哺', group: '素材与创意' },
        { id: 'm_video', idx: '06', name: '视频留存深度分析', group: '素材与创意' },
        { id: 'm_fatigue', idx: '07', name: '素材疲劳监控', group: '素材与创意' },
        { id: 'm_audience', idx: '08', name: '人群包使用与定向诊断', group: '获客与放量' },
        { id: 'm_testing', idx: '09', name: '素材测试复盘', group: '获客与放量' },
        { id: 'm_scaling', idx: '10', name: '放量追踪', group: '获客与放量' },
        { id: 'm_changes', idx: '11', name: '投放变更记录', group: '运营复盘' },
      ],
    },
  };

  const state = {
    data: null,
    keyText: '',
    ws: 'overview',
    page: 'exec',
    period: 'mtd',
    dateStart: '2026-12-01',
    dateEnd: '2026-12-28',
    cfg: null,
    customTags: {},
    manualCreatives: [],
    metaAccount: 'ALL',
    ui: {},
  };

  /* ---------- Utilities ---------- */
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function fmtUsd(v, digits = 0) {
    if (v == null || isNaN(v)) return '—';
    const sign = v < 0 ? '-' : '';
    return sign + '$' + Math.abs(Number(v)).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }
  function fmtNum(v, digits = 0) {
    if (v == null || isNaN(v)) return '—';
    return Number(v).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }
  function fmtPct(v, digits = 1) {
    if (v == null || isNaN(v)) return '—';
    return Number(v).toFixed(digits) + '%';
  }
  function fmtRoas(v) {
    if (v == null || isNaN(v)) return '—';
    return Number(v).toFixed(2) + 'x';
  }
  function fmtDelta(cur, prev, { invert = false, suffix = '%' } = {}) {
    if (cur == null || prev == null || isNaN(cur) || isNaN(prev) || Math.abs(prev) < 1e-6) return '';
    const pct = ((cur - prev) / Math.abs(prev)) * 100;
    const isGood = invert ? pct <= 0 : pct >= 0;
    const cls = Math.abs(pct) < 1 ? 'flat' : isGood ? 'up' : 'down';
    const sign = pct > 0 ? '+' : '';
    return `<span class="delta ${cls}">${sign}${pct.toFixed(1)}${suffix}</span>`;
  }

  function toast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  /* ---------- Period & Daily Aggregation Engine ---------- */
  function addDays(iso, delta) {
    const dt = new Date(iso + 'T12:00:00Z');
    dt.setUTCDate(dt.getUTCDate() + delta);
    return dt.toISOString().slice(0, 10);
  }
  function diffDays(s, e) {
    return Math.max(1, Math.round((new Date(e + 'T12:00:00Z') - new Date(s + 'T12:00:00Z')) / 86400000) + 1);
  }
  function periodBounds(period) {
    const mx = state.data?.sys?.closed_end || '2026-12-28';
    const mn = state.data?.sys?.closed_start || '2026-11-01';
    if (period === 'yest') return [mx, mx];
    if (period === 'd7') return [addDays(mx, -6), mx];
    if (period === 'd14') return [addDays(mx, -13), mx];
    if (period === 'mtd') return [mx.slice(0, 8) + '01', mx];
    if (period === 'nov') return [mn, '2026-11-30'];
    return [state.dateStart, state.dateEnd];
  }

  function sliceDaily(ds = state.dateStart, de = state.dateEnd) {
    const rows = state.data?.daily || [];
    return rows.filter(r => r.d >= ds && r.d <= de);
  }

  function aggregateDaily(ds = state.dateStart, de = state.dateEnd) {
    const rows = sliceDaily(ds, de);
    const s = {
      days: rows.length,
      net_sales: 0, orders: 0, new_cust: 0, new_sales: 0, sessions: 0, atc: 0,
      g_sp: 0, g_imp: 0, g_clk: 0, g_conv: 0, g_val: 0, g_align: 0,
      m1_sp: 0, m1_imp: 0, m1_clk: 0, m1_conv: 0, m1_val: 0,
      m2_sp: 0, m2_imp: 0, m2_clk: 0, m2_conv: 0, m2_val: 0,
      m_sp: 0, m_imp: 0, m_clk: 0, m_conv: 0, m_val: 0, m_align: 0,
      b_sp: 0, b_imp: 0, b_clk: 0, b_conv: 0, b_val: 0, b_align: 0,
      has_align_days: 0,
    };
    for (const r of rows) {
      s.net_sales += r.net_sales || 0;
      s.orders += r.orders || 0;
      s.new_cust += r.new_cust || 0;
      s.new_sales += r.new_sales || 0;
      s.sessions += r.sessions || 0;
      s.atc += r.atc || 0;
      s.g_sp += r.g_sp || 0; s.g_imp += r.g_imp || 0; s.g_clk += r.g_clk || 0; s.g_conv += r.g_conv || 0; s.g_val += r.g_val || 0;
      s.m1_sp += r.m1_sp || 0; s.m1_imp += r.m1_imp || 0; s.m1_clk += r.m1_clk || 0; s.m1_conv += r.m1_conv || 0; s.m1_val += r.m1_val || 0;
      s.m2_sp += r.m2_sp || 0; s.m2_imp += r.m2_imp || 0; s.m2_clk += r.m2_clk || 0; s.m2_conv += r.m2_conv || 0; s.m2_val += r.m2_val || 0;
      s.m_sp += r.m_sp || 0; s.m_imp += r.m_imp || 0; s.m_clk += r.m_clk || 0; s.m_conv += r.m_conv || 0; s.m_val += r.m_val || 0;
      s.b_sp += r.b_sp || 0; s.b_imp += r.b_imp || 0; s.b_clk += r.b_clk || 0; s.b_conv += r.b_conv || 0; s.b_val += r.b_val || 0;
      if (r.g_align != null || r.m_align != null) {
        s.has_align_days++;
        s.g_align += r.g_align || 0;
        s.m_align += r.m_align || 0;
        s.b_align += r.b_align || 0;
      }
    }
    s.tot_sp = s.g_sp + s.m_sp + s.b_sp;
    s.tot_imp = s.g_imp + s.m_imp + s.b_imp;
    s.tot_clk = s.g_clk + s.m_clk + s.b_clk;
    s.tot_plat_val = s.g_val + s.m_val + s.b_val;
    s.tot_plat_conv = s.g_conv + s.m_conv + s.b_conv;
    s.cpm = s.tot_imp > 0 ? (s.tot_sp / s.tot_imp) * 1000 : 0;
    s.cpc = s.tot_clk > 0 ? s.tot_sp / s.tot_clk : 0;
    s.ctr = s.tot_imp > 0 ? (s.tot_clk / s.tot_imp) * 100 : 0;
    s.cvr = s.sessions > 0 ? (s.orders / s.sessions) * 100 : 0;
    s.cpa_shop = s.orders > 0 ? s.tot_sp / s.orders : 0;
    s.mer = s.tot_sp > 0 ? s.net_sales / s.tot_sp : 0;
    s.ad_ratio = s.net_sales > 0 ? (s.tot_sp / s.net_sales) * 100 : 0;
    s.new_pct = s.orders > 0 ? (s.new_cust / s.orders) * 100 : 0;
    s.ncac = s.new_cust > 0 ? s.tot_sp / s.new_cust : 0;
    s.amer = s.tot_sp > 0 ? s.new_sales / s.tot_sp : 0;

    s.g_roas = s.g_sp > 0 ? s.g_val / s.g_sp : 0;
    s.g_cpa = s.g_conv > 0 ? s.g_sp / s.g_conv : 0;
    s.g_ctr = s.g_imp > 0 ? (s.g_clk / s.g_imp) * 100 : 0;
    s.g_cpc = s.g_clk > 0 ? s.g_sp / s.g_clk : 0;
    s.g_cpm = s.g_imp > 0 ? (s.g_sp / s.g_imp) * 1000 : 0;
    s.g_align_roas = s.has_align_days > 0 && s.g_sp > 0 ? s.g_align / s.g_sp : null;

    s.m_roas = s.m_sp > 0 ? s.m_val / s.m_sp : 0;
    s.m_cpa = s.m_conv > 0 ? s.m_sp / s.m_conv : 0;
    s.m_ctr = s.m_imp > 0 ? (s.m_clk / s.m_imp) * 100 : 0;
    s.m_cpc = s.m_clk > 0 ? s.m_sp / s.m_clk : 0;
    s.m_cpm = s.m_imp > 0 ? (s.m_sp / s.m_imp) * 1000 : 0;
    s.m_align_roas = s.has_align_days > 0 && s.m_sp > 0 ? s.m_align / s.m_sp : null;

    // Profit estimation using Nov/Dec workbook pre-ad contribution margin
    const wbMargin = de <= '2026-11-30'
      ? (state.data?.overview?.nov_workbook?.pre_ad_margin_pct || 27.22)
      : (state.data?.overview?.dec_workbook?.pre_ad_margin_pct || 27.22);
    s.pre_ad_margin_pct = wbMargin;
    s.break_even_roas = wbMargin > 0 ? 100 / wbMargin : 3.67;
    s.est_post_ad_profit = s.net_sales * (wbMargin / 100) - s.tot_sp;
    s.rows = rows;
    return s;
  }

  function prevPeriodAgg(ds = state.dateStart, de = state.dateEnd) {
    const mn = state.data?.sys?.closed_start || '2026-11-01';
    const n = diffDays(ds, de);
    let ps, pe;
    if (state.period === 'mtd') {
      // Compare Dec 1..28 against Nov 1..28!
      ps = '2026-11-01';
      pe = addDays('2026-11-01', n - 1);
    } else {
      pe = addDays(ds, -1);
      ps = addDays(ds, -n);
    }
    if (ps < mn || pe < mn) return null;
    const agg = aggregateDaily(ps, pe);
    agg.label = `${ps.slice(5)}~${pe.slice(5)}`;
    return agg.days > 0 ? agg : null;
  }

  /* ---------- Creative Database & Custom Tag Persistence ---------- */
  function loadCustomTags() {
    try {
      state.customTags = JSON.parse(localStorage.getItem(TAGS_KEY) || '{}') || {};
    } catch {
      state.customTags = {};
    }
    try {
      state.manualCreatives = JSON.parse(localStorage.getItem(MANUAL_CREATIVES_KEY) || '[]') || [];
    } catch {
      state.manualCreatives = [];
    }
  }
  function getEffectiveTags(creative) {
    const ov = state.customTags[creative.ad_id];
    const base = creative.tags || {};
    if (!ov) return base;
    return {
      format: ov.format ?? base.format,
      selling_point: ov.selling_point ?? base.selling_point,
      scene: ov.scene ?? base.scene,
      structure: ov.structure ?? base.structure,
      video_length: ov.video_length ?? base.video_length,
      user_type: ov.user_type ?? base.user_type,
    };
  }
  function getEffectiveCreative(creative) {
    const ov = state.customTags[creative.ad_id];
    if (!ov) return creative;
    return {
      ...creative,
      product: ov.product != null && ov.product !== '' ? ov.product : creative.product,
      notes: ov.notes != null ? ov.notes : (creative.notes || ''),
      tags: getEffectiveTags(creative),
    };
  }
  function getAllCreatives() {
    const base = (state.data?.meta?.creatives || []).map(getEffectiveCreative);
    const manual = (state.manualCreatives || []).map(getEffectiveCreative);
    return [...manual, ...base];
  }
  function saveCreativeTags(adId, nextPatch) {
    state.customTags[adId] = { ...(state.customTags[adId] || {}), ...nextPatch };
    try { localStorage.setItem(TAGS_KEY, JSON.stringify(state.customTags)); } catch {}
    toast('素材数据库记录与 6 维度标签已保存，卖点分析及 PDP/SEO 建议已即时重算');
  }
  function addManualCreative(rec) {
    state.manualCreatives = [rec, ...(state.manualCreatives || [])];
    try { localStorage.setItem(MANUAL_CREATIVES_KEY, JSON.stringify(state.manualCreatives)); } catch {}
    toast(`已新增素材记录 ${rec.asset_code}，并写入本地素材数据库`);
  }
  function deleteManualCreative(adId) {
    state.manualCreatives = (state.manualCreatives || []).filter(x => x.ad_id !== adId);
    try { localStorage.setItem(MANUAL_CREATIVES_KEY, JSON.stringify(state.manualCreatives)); } catch {}
    toast('已删除自定义素材记录');
  }
  function bulkImportCreativeUpdates(updates) {
    let updated = 0;
    for (const u of updates) {
      if (!u.ad_id) continue;
      state.customTags[u.ad_id] = { ...(state.customTags[u.ad_id] || {}), ...u.patch };
      updated++;
    }
    try { localStorage.setItem(TAGS_KEY, JSON.stringify(state.customTags)); } catch {}
    toast(`已从 CSV 批量同步更新 ${updated} 条素材标签与商品归类`);
    return updated;
  }

  /* ---------- Config Persistence ---------- */
  function loadCfg() {
    const defs = state.data?.sys?.defaults || {
      monthBudget: 260000, googleBudget: 180000, metaBudget: 65000,
      targetRoas: 5.0, googleTargetRoas: 5.5, metaTargetRoas: 3.2,
      targetMargin: 10, testMinSpend: 200,
    };
    try {
      const saved = JSON.parse(localStorage.getItem(CFG_KEY) || 'null');
      state.cfg = saved ? { ...defs, ...saved } : { ...defs };
    } catch {
      state.cfg = { ...defs };
    }
  }
  function saveCfg(next) {
    state.cfg = { ...state.cfg, ...next };
    try { localStorage.setItem(CFG_KEY, JSON.stringify(state.cfg)); } catch {}
  }

  /* ---------- 4-Question Decision Card Strip Helper ---------- */
  function renderDecisionStrip(cards) {
    return `<section class="decision-strip">${cards.map(c => `
      <div class="decision-card">
        <div class="decision-head">
          <span class="decision-q">${esc(c.q)}</span>
          <span class="decision-tag ${c.tone}">${esc(c.tag)}</span>
        </div>
        <div class="decision-metric">${esc(c.metric)}</div>
        <div class="decision-body">${c.body}</div>
        ${c.action ? `<button class="decision-action" onclick="DellaApp.nav('${c.action.ws}','${c.action.page}')">${esc(c.action.label)} →</button>` : ''}
      </div>
    `).join('')}</section>`;
  }

  /* ---------- Modal & Settings Drawer ---------- */
  function openModal(title, subtitle, bodyHtml, onReady) {
    $('modalTitle').textContent = title;
    $('modalSubtitle').textContent = subtitle || '';
    $('modalBody').innerHTML = bodyHtml;
    $('detailModal').classList.remove('hidden');
    if (onReady) requestAnimationFrame(() => onReady($('modalBody')));
  }
  function closeModal() {
    $('detailModal').classList.add('hidden');
    $('modalBody').innerHTML = '';
  }

  function openSettings() {
    const c = state.cfg;
    $('cfgMonthBudget').value = c.monthBudget;
    $('cfgGoogleBudget').value = c.googleBudget;
    $('cfgMetaBudget').value = c.metaBudget;
    $('cfgTargetRoas').value = c.targetRoas;
    $('cfgGoogleTargetRoas').value = c.googleTargetRoas;
    $('cfgMetaTargetRoas').value = c.metaTargetRoas;
    $('cfgTargetMargin').value = c.targetMargin;
    $('cfgTestMinSpend').value = c.testMinSpend;
    const wms = state.data?.sys?.watermarks || [];
    $('watermarkSummary').innerHTML = wms.map(w => `
      <div class="wm-row">
        <div><strong>${esc(w.source)}</strong><div class="muted" style="font-size:11px">${esc(w.range)}</div></div>
        <span class="pill pill-pos">${esc(w.status)}</span>
      </div>
    `).join('');
    $('settingsDrawer').classList.remove('hidden');
  }
  function closeSettings() { $('settingsDrawer').classList.add('hidden'); }

  /* ---------- Navigation & Rendering ---------- */
  function syncUrlHash() {
    if (!state.keyText) return;
    const nextHash = `#k=${state.keyText}&ws=${state.ws}&page=${state.page}`;
    try { history.replaceState(null, '', nextHash); } catch {}
  }

  function nav(ws, page) {
    if (!WORKSPACES[ws]) ws = 'overview';
    state.ws = ws;
    const validPages = WORKSPACES[ws].pages.map(p => p.id);
    const defaultPage = ws === 'overview' ? 'exec' : validPages[0];
    state.page = (page && validPages.includes(page)) ? page : defaultPage;
    syncUrlHash();
    closeMobileSidebar();
    render();
  }

  function renderSidebar() {
    const def = WORKSPACES[state.ws];
    $('sidebarWsLabel').textContent = def.label;
    $('sidebarWsDesc').textContent = def.desc;

    // Alert badges computed from real data
    const wasteCnt = (state.data?.google?.search?.waste || []).length;
    const fatigueCnt = (state.data?.meta?.fatigue || []).filter(x => x.fatigue === '严重疲劳').length;
    const q4Cnt = (state.data?.overview?.sku_matrix || []).filter(x => x.quadrant === 'Q4').length;
    const geoScaleCnt = (state.data?.geo_product?.states || []).filter(x => x.action === '重点加预算').length;
    const p0ActionCnt = (state.data?.action_center?.queues || [])
      .filter(q => q.priority === 'P0')
      .reduce((s, q) => s + (q.items || []).length, 0);
    const rsaWeakCnt = (state.data?.google?.rsa?.ads || []).filter(a => a.strength_tone === 'neg').length;
    const ytCnt = (state.data?.google?.youtube?.videos || []).length;
    const feedVilCnt = ((state.data?.google?.feed?.buckets || []).find(b => b.key === 'Villains') || {}).cnt || 0;
    const mNoExcCnt = (state.data?.meta?.audience_packages?.adset_audit || []).filter(a => !a.has_buyer_exc).length;
    const mDisappCnt = (state.data?.meta?.changes?.events || []).filter(e => e.category === '广告拒登').length;
    const badges = {
      action_center: p0ActionCnt > 0 ? { text: p0ActionCnt + ' P0急', cls: 'alert' } : null,
      sku_quad: q4Cnt > 0 ? { text: q4Cnt + ' 亏损', cls: 'alert' } : null,
      geo_prod: geoScaleCnt > 0 ? { text: geoScaleCnt + ' 州可放量', cls: 'ok' } : null,
      g_search: wasteCnt > 0 ? { text: wasteCnt + ' 浪费词', cls: 'alert' } : null,
      g_rsa: rsaWeakCnt > 0 ? { text: rsaWeakCnt + ' 偏弱', cls: 'alert' } : null,
      g_youtube: ytCnt > 0 ? { text: ytCnt + ' 视频', cls: 'ok' } : null,
      g_feed: feedVilCnt > 0 ? { text: feedVilCnt + ' 吸血品', cls: 'alert' } : null,
      m_assets: { text: getAllCreatives().length + ' 条', cls: 'ok' },
      m_fatigue: fatigueCnt > 0 ? { text: fatigueCnt + ' 告警', cls: 'alert' } : null,
      m_audience: mNoExcCnt > 0 ? { text: mNoExcCnt + ' 漏排', cls: 'alert' } : null,
      m_changes: mDisappCnt > 0 ? { text: mDisappCnt + ' 拒登', cls: 'alert' } : null,
    };

    let html = '';
    let lastGroup = '';
    for (const p of def.pages) {
      if (p.group !== lastGroup) {
        html += `<div class="nav-group-label">${esc(p.group)}</div>`;
        lastGroup = p.group;
      }
      const b = badges[p.id];
      html += `
        <button class="side-item ${p.id === state.page ? 'active' : ''}" data-page="${p.id}">
          <span class="side-item-left">
            <span class="side-idx">${p.idx}</span>
            <span class="trunc">${esc(p.name)}</span>
          </span>
          ${b ? `<span class="side-badge ${b.cls}">${esc(b.text)}</span>` : ''}
        </button>`;
    }
    const navEl = $('sidebarNav');
    navEl.innerHTML = html;
    navEl.querySelectorAll('.side-item').forEach(btn => {
      btn.addEventListener('click', () => nav(state.ws, btn.dataset.page));
    });

    // Intraday pulse widget
    const ip = state.data?.sys?.intraday || {};
    $('sidebarPulse').innerHTML = `
      <div class="pulse-row"><span>观测时间</span><span class="mono">${esc((ip.observed_at_pt || '').slice(5, 16))}</span></div>
      <div class="pulse-row"><span>Google 盘中</span><strong class="mono">${fmtUsd(ip.google_spend, 2)}</strong></div>
      <div class="pulse-row"><span>Meta 双户盘中</span><strong class="mono">${fmtUsd(ip.meta_spend, 2)}</strong></div>
      <div class="pulse-row"><span>Google 启用日预算</span><span class="mono">${fmtUsd(ip.google_daily_budget, 0)}</span></div>
    `;
  }

  function syncTopbar() {
    document.querySelectorAll('#wsSwitcher .ws-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.ws === state.ws);
    });
    document.querySelectorAll('#periodSwitcher .period-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.period === state.period);
    });
    $('dateStart').value = state.dateStart;
    $('dateEnd').value = state.dateEnd;
    $('dateStart').min = state.data?.sys?.closed_start || '2026-11-01';
    $('dateEnd').max = state.data?.sys?.closed_end || '2026-12-28';

    const wm = state.data?.sys;
    $('metaWatermark').textContent = `美西闭日口径：${wm.closed_start} ~ ${wm.closed_end}`;
    $('metaIntraday').textContent = `盘中 ${String(wm.intraday?.observed_at_pt || '').slice(5, 16)} PT`;
  }

  function render() {
    if (!state.data) return;
    DellaCharts.disposeAll();
    syncTopbar();
    renderSidebar();

    const pageObj = WORKSPACES[state.ws].pages.find(p => p.id === state.page) || WORKSPACES[state.ws].pages[0];
    $('pageTitle').textContent = pageObj.name;
    $('pageSubtitle').textContent = `${WORKSPACES[state.ws].label} · 当前区间 ${state.dateStart} ~ ${state.dateEnd}（${diffDays(state.dateStart, state.dateEnd)} 天）`;

    const root = $('viewRoot');
    try {
      if (state.ws === 'overview') {
        window.DellaOverview.render(root, state);
      } else if (state.ws === 'google') {
        window.DellaGoogleWb.render(root, state);
      } else if (state.ws === 'meta') {
        window.DellaMetaWb.render(root, state);
      }
    } catch (err) {
      console.error(err);
      root.innerHTML = `<div class="callout neg"><strong>页面渲染异常：</strong>${esc(err?.message || String(err))}</div>`;
    }
  }

  /* ---------- Export Markdown Brief ---------- */
  function exportBrief() {
    const cur = aggregateDaily();
    const prv = prevPeriodAgg();
    const skus = state.data?.overview?.sku_matrix || [];
    const q1 = skus.filter(x => x.quadrant === 'Q1').slice(0, 5);
    const q4 = skus.filter(x => x.quadrant === 'Q4').slice(0, 5);
    const waste = (state.data?.google?.search?.waste || []).slice(0, 8);
    const lines = [
      `# DELLA 广告经营与双投手复盘简报（${state.dateStart} ~ ${state.dateEnd}）`,
      ``,
      `## 1. 全盘核心表现`,
      `- 总广告花费：${fmtUsd(cur.tot_sp)}（Google ${fmtUsd(cur.g_sp)} / Meta ${fmtUsd(cur.m_sp)} / Bing ${fmtUsd(cur.b_sp)}）`,
      `- 独立站净销售额：${fmtUsd(cur.net_sales)} · 订单数：${fmtNum(cur.orders)} · 全站 MER：${fmtRoas(cur.mer)}（广告费率 ${fmtPct(cur.ad_ratio)}）`,
      `- 利润表现：广告前贡献利润率 ${fmtPct(cur.pre_ad_margin_pct)} · 盈亏平衡 MER ${fmtRoas(cur.break_even_roas)} · 估算广告后贡献利润 ${fmtUsd(cur.est_post_ad_profit)}`,
      `- 获客质量：新客 ${fmtNum(cur.new_cust)} 人（占比 ${fmtPct(cur.new_pct)}）· 新客 CAC ${fmtUsd(cur.ncac)} · aMER ${fmtRoas(cur.amer)}`,
      prv ? `- 环比对比（vs ${prv.label}）：花费 ${((cur.tot_sp / Math.max(1, prv.tot_sp) - 1) * 100).toFixed(1)}% · 净销售 ${((cur.net_sales / Math.max(1, prv.net_sales) - 1) * 100).toFixed(1)}%` : '',
      ``,
      `## 2. SKU 四象限重点（定价系统联动）`,
      `- **Q1 明星放量 Top 5**：${q1.map(x => `${x.sku}（保本 ${x.break_even_roas}x / 实投 ${x.actual_roas}x）`).join('；')}`,
      `- **Q4 亏损止损 Top**：${q4.map(x => `${x.sku}（保本 ${x.break_even_roas}x / 实投 ${x.actual_roas}x）`).join('；') || '暂无'}`,
      ``,
      `## 3. Google Ads 高花费无转化止损词 Top 8`,
      ...waste.map(w => `- \`${w.term}\`：花费 ${fmtUsd(w.spend)} / ${w.clicks} 点击 / 0 转化（${w.campaign}）`),
      ``,
      `## 4. Meta Ads 双户表现（12月MTD）`,
      ...(state.data?.meta?.accounts || []).map(a => `- ${a.label}：花费 ${fmtUsd(a.spend)} · 平台自报 ROAS ${fmtRoas(a.roas)} · CPA ${fmtUsd(a.cpa)} · CTR ${fmtPct(a.ctr, 2)}`),
    ].filter(Boolean).join('\n');

    const blob = new Blob([lines], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `DELLA_Ads_Brief_${state.dateStart}_${state.dateEnd}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('已导出 Markdown 复盘简报');
  }

  /* ---------- AES-256-GCM Unlock Flow ---------- */
  function b64ToBytes(str) {
    const norm = str.replace(/-/g, '+').replace(/_/g, '/');
    const pad = norm + '='.repeat((4 - (norm.length % 4)) % 4);
    const bin = atob(pad);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }

  async function gunzipToJson(u8) {
    const ds = new DecompressionStream('gzip');
    const w = ds.writable.getWriter();
    w.write(u8);
    w.close();
    return new Response(ds.readable).json();
  }

  function parseHashParams(raw) {
    const frag = String(raw || '').replace(/^#/, '');
    const out = {};
    if (/^[A-Za-z0-9_-]{43}$/.test(frag)) {
      out.k = frag;
      return out;
    }
    for (const part of frag.split('&')) {
      const idx = part.indexOf('=');
      if (idx > 0) {
        out[decodeURIComponent(part.slice(0, idx))] = decodeURIComponent(part.slice(idx + 1));
      }
    }
    return out;
  }

  async function unlockWithInput(rawVal, optWs, optPage) {
    let text = String(rawVal || '').trim();
    if (text.includes('#')) text = text.split('#').at(-1);
    const params = parseHashParams(text);
    const keyText = (params.k || text).trim();
    const errEl = $('unlockError');
    const btn = $('unlockBtn');
    errEl.classList.add('hidden');
    errEl.textContent = '';

    if (!window.crypto?.subtle) {
      errEl.textContent = '当前浏览器不支持 Web Crypto API，请通过 HTTPS 打开。';
      errEl.classList.remove('hidden');
      return;
    }
    if (!/^[A-Za-z0-9_-]{43}$/.test(keyText)) {
      errEl.textContent = '访问码格式不正确，请粘贴包含 #k=... 的完整专属链接或 43 位访问码。';
      errEl.classList.remove('hidden');
      return;
    }
    btn.disabled = true;
    btn.textContent = '正在本地解密数据…';

    try {
      const resp = await fetch('./data/della_ads_payload.enc.json?v=' + Date.now(), { cache: 'no-store' });
      if (!resp.ok) throw new Error('加密数据文件读取失败（HTTP ' + resp.status + '）');
      const enc = await resp.json();
      const key = await crypto.subtle.importKey('raw', b64ToBytes(keyText), 'AES-GCM', false, ['decrypt']);
      const clearBuf = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: b64ToBytes(enc.iv), tagLength: 128 },
        key,
        b64ToBytes(enc.ct)
      );
      const data = await gunzipToJson(new Uint8Array(clearBuf));

      state.data = data;
      state.keyText = keyText;
      try { sessionStorage.setItem(SESSION_K, keyText); } catch {}
      loadCfg();
      loadCustomTags();

      const [ds, de] = periodBounds('mtd');
      state.dateStart = ds;
      state.dateEnd = de;

      const targetWs = optWs || params.ws || 'overview';
      const targetPage = optPage || params.page || null;

      $('authGate').classList.add('hidden');
      $('appShell').classList.remove('hidden');
      nav(targetWs, targetPage);
    } catch (err) {
      console.error(err);
      btn.disabled = false;
      btn.textContent = '本地解密并进入工作台';
      errEl.textContent = '访问码校验失败或数据解密异常，请核对专属链接后重试。';
      errEl.classList.remove('hidden');
    }
  }

  /* ---------- Theme & Mobile Sidebar ---------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    $('btnThemeToggle').textContent = theme === 'dark' ? '浅色' : '深色';
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }
  function closeMobileSidebar() {
    $('sidebar')?.classList.remove('open');
    $('sidebarBackdrop')?.classList.add('hidden');
  }

  /* ---------- Bind Events & Bootstrap ---------- */
  function init() {
    const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
    applyTheme(savedTheme);

    $('unlockForm').addEventListener('submit', e => {
      e.preventDefault();
      unlockWithInput($('accessCode').value);
    });

    document.querySelectorAll('#wsSwitcher .ws-btn').forEach(b => {
      b.addEventListener('click', () => nav(b.dataset.ws));
    });

    document.querySelectorAll('#periodSwitcher .period-btn').forEach(b => {
      b.addEventListener('click', () => {
        state.period = b.dataset.period;
        const [ds, de] = periodBounds(state.period);
        state.dateStart = ds;
        state.dateEnd = de;
        render();
      });
    });

    $('dateStart').addEventListener('change', e => {
      state.dateStart = e.target.value;
      if (state.dateEnd < state.dateStart) state.dateEnd = state.dateStart;
      state.period = 'custom';
      render();
    });
    $('dateEnd').addEventListener('change', e => {
      state.dateEnd = e.target.value;
      if (state.dateStart > state.dateEnd) state.dateStart = state.dateEnd;
      state.period = 'custom';
      render();
    });

    $('btnThemeToggle').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      if (state.data) render();
    });

    $('btnOpenSettings').addEventListener('click', openSettings);
    $('btnCloseSettings').addEventListener('click', closeSettings);
    $('settingsDrawer').addEventListener('click', e => { if (e.target === $('settingsDrawer')) closeSettings(); });
    $('settingsForm').addEventListener('submit', e => {
      e.preventDefault();
      saveCfg({
        monthBudget: Number($('cfgMonthBudget').value) || 260000,
        googleBudget: Number($('cfgGoogleBudget').value) || 180000,
        metaBudget: Number($('cfgMetaBudget').value) || 65000,
        targetRoas: Number($('cfgTargetRoas').value) || 5.0,
        googleTargetRoas: Number($('cfgGoogleTargetRoas').value) || 5.5,
        metaTargetRoas: Number($('cfgMetaTargetRoas').value) || 3.2,
        targetMargin: Number($('cfgTargetMargin').value) || 10,
        testMinSpend: Number($('cfgTestMinSpend').value) || 200,
      });
      closeSettings();
      toast('预算与目标参数已保存并即时重算');
      render();
    });
    $('btnResetSettings').addEventListener('click', () => {
      try { localStorage.removeItem(CFG_KEY); } catch {}
      loadCfg();
      openSettings();
      render();
      toast('已恢复默认预算与目标');
    });

    $('btnCloseModal').addEventListener('click', closeModal);
    $('detailModal').addEventListener('click', e => { if (e.target === $('detailModal')) closeModal(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeModal(); closeSettings(); closeMobileSidebar(); }
    });

    $('btnExportBrief').addEventListener('click', exportBrief);

    $('btnMobileMenu').addEventListener('click', () => {
      $('sidebar').classList.toggle('open');
      $('sidebarBackdrop').classList.toggle('hidden');
    });
    $('sidebarBackdrop').addEventListener('click', closeMobileSidebar);

    document.querySelectorAll('[data-copy-ws]').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetWs = btn.dataset.copyWs;
        const targetPage = btn.dataset.copyPage;
        const base = location.origin + location.pathname;
        const url = targetPage
          ? `${base}#k=${state.keyText}&ws=${targetWs}&page=${targetPage}`
          : `${base}#k=${state.keyText}&ws=${targetWs}`;
        const label = targetPage
          ? (WORKSPACES[targetWs].pages.find(p => p.id === targetPage)?.name || WORKSPACES[targetWs].label)
          : WORKSPACES[targetWs].label;
        navigator.clipboard?.writeText(url).then(() => {
          toast(`已复制「${label}」直达加密链接`);
        }).catch(() => toast(url));
      });
    });

    // Support hash deep-link navigation within the same tab
    window.addEventListener('hashchange', () => {
      const h = parseHashParams(location.hash);
      if (state.data) {
        if (h.ws && WORKSPACES[h.ws] && (h.ws !== state.ws || (h.page && h.page !== state.page))) {
          nav(h.ws, h.page || null);
        }
      } else if (h.k && /^[A-Za-z0-9_-]{43}$/.test(h.k)) {
        unlockWithInput(location.hash, h.ws, h.page);
      }
    });

    // Auto-unlock from URL hash or sessionStorage
    const hp = parseHashParams(location.hash);
    if (hp.k && /^[A-Za-z0-9_-]{43}$/.test(hp.k)) {
      unlockWithInput(location.hash, hp.ws, hp.page);
    } else {
      try {
        const cached = sessionStorage.getItem(SESSION_K) || '';
        if (/^[A-Za-z0-9_-]{43}$/.test(cached)) {
          unlockWithInput(cached, hp.ws, hp.page);
        }
      } catch {}
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    state, WORKSPACES, esc, fmtUsd, fmtNum, fmtPct, fmtRoas, fmtDelta,
    toast, nav, render, aggregateDaily, prevPeriodAgg, sliceDaily, diffDays,
    renderDecisionStrip, openModal, closeModal, getEffectiveTags, saveCreativeTags,
    getAllCreatives, getEffectiveCreative, addManualCreative, deleteManualCreative, bulkImportCreativeUpdates,
  };
})();
