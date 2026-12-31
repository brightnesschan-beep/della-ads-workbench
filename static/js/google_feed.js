/* ==========================================================================
   DELLA Google Ads: 09 GMC Feed 表现与健康诊断中心
   Data-driven renderer for GMC Price Competitiveness x Dec Ad Performance,
   5-Bucket Product Health Tiering, Multi-Channel Feed Split, Title SEO Audit,
   Below-Benchmark Zero-Impression Rescue, and Shopping SERP Price Drops.
   ========================================================================== */
window.DellaGoogleFeed = (() => {
  let ui = {
    tab: 'buckets',       // buckets | gmc_price | rescue | channels | title_serp
    bucket: 'ALL',        // ALL | Heroes | Sidekicks | Core | Villains | Zombies
    gmcPos: 'ALL',        // ALL | BELOW_BENCHMARK | AT_BENCHMARK | ABOVE_BENCHMARK
    gmcServe: 'ALL',      // ALL | SERVED | ZERO
    rescuePos: 'ALL',     // ALL | BELOW_BENCHMARK | AT_BENCHMARK | ABOVE_BENCHMARK
    chDivergeOnly: false,
    q: '',
    sort: 'spend_desc',   // spend_desc | roas_desc | roas_asc | title_asc
    showAll: false,
  };

  const POS_LABEL = {
    BELOW_BENCHMARK: { text: '低于基准', cls: 'pill-pos' },
    AT_BENCHMARK: { text: '持平基准', cls: 'pill-info' },
    ABOVE_BENCHMARK: { text: '高于基准', cls: 'pill-neg' },
    NO_BENCHMARK: { text: '无基准', cls: 'pill-neutral' },
  };

  const BUCKET_PILL = {
    Heroes: { text: 'Heroes 明星', cls: 'pill-pos' },
    Sidekicks: { text: 'Sidekicks 潜力', cls: 'pill-info' },
    Core: { text: 'Core 稳态', cls: 'pill-neutral' },
    Villains: { text: 'Villains 吸血', cls: 'pill-neg' },
    Zombies: { text: 'Zombies 僵尸', cls: 'pill-warn' },
  };

  function posPill(pos, diffPct) {
    if (!pos) return '<span class="muted">无基准</span>';
    const meta = POS_LABEL[pos] || POS_LABEL.NO_BENCHMARK;
    const diffStr = diffPct != null ? ` ${diffPct > 0 ? '+' : ''}${Number(diffPct).toFixed(1)}%` : '';
    return `<span class="pill ${meta.cls}" style="font-size:10px;padding:1px 6px">${meta.text}${diffStr}</span>`;
  }

  function bucketPill(bk) {
    const meta = BUCKET_PILL[bk] || { text: bk || '—', cls: 'pill-neutral' };
    return `<span class="pill ${meta.cls}" style="font-size:10px;padding:1px 6px">${meta.text}</span>`;
  }

  function scorePill(score) {
    const s = Number(score ?? 0);
    const cls = s >= 85 ? 'pill-pos' : s >= 65 ? 'pill-warn' : 'pill-neg';
    return `<span class="pill ${cls}" style="font-size:10px;padding:1px 6px">${s}分</span>`;
  }

  function copyOfferIds(ids, label) {
    const clean = [...new Set((ids || []).filter(Boolean))];
    if (!clean.length) {
      DellaApp.toast('当前筛选结果无可复制的 Offer ID');
      return;
    }
    const text = clean.join('\n');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        DellaApp.toast(`已复制 ${clean.length} 个 Offer ID（${label}），可直接粘贴至 PMax Listing Group / Feed Rule`);
      }).catch(() => fallbackCopy(text, clean.length, label));
    } else {
      fallbackCopy(text, clean.length, label);
    }
  }

  function fallbackCopy(text, cnt, label) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      DellaApp.toast(`已复制 ${cnt} 个 Offer ID（${label}）`);
    } catch {
      DellaApp.toast('复制失败，请手动复制');
    }
    ta.remove();
  }

  function channelAdvice(r) {
    const pmS = r.pmax_spend || 0;
    const shS = r.shop_spend || 0;
    const pmR = r.pmax_roas || 0;
    const shR = r.shop_roas || 0;
    if (pmS < 15 || shS < 15) return { text: pmS >= shS ? '以 PMax 主导' : '以 Shopping 主导', cls: 'pill-neutral' };
    if (pmR >= 4 && shR >= 4) return { text: '双渠道齐推放量', cls: 'pill-pos' };
    if (pmR >= shR + 2 && pmR >= 3) return { text: '归并至 PMax 主推', cls: 'pill-info' };
    if (shR >= pmR + 2 && shR >= 3) return { text: '转标准购物控价', cls: 'pill-info' };
    if (pmR < 1.5 && shR < 1.5 && (pmS + shS) >= 80) return { text: '双渠道低效→止血', cls: 'pill-neg' };
    return { text: '保持观察分流', cls: 'pill-neutral' };
  }

  function gmcActionVerdict(it) {
    const sp = it.spend || 0;
    const imp = it.imp || 0;
    const roas = it.roas || 0;
    if (it.position === 'ABOVE_BENCHMARK') {
      if (sp >= 20 && roas < 1) return { text: '偏贵且零效→优先核价/降出价', cls: 'pill-neg' };
      if (imp === 0) return { text: '偏贵 0 曝光→核查竞品定价', cls: 'pill-warn' };
      return { text: '偏贵受限→关注转化下滑', cls: 'pill-warn' };
    }
    if (it.position === 'BELOW_BENCHMARK') {
      if (imp === 0) return { text: '低价 0 曝光→拉入拯救系列', cls: 'pill-info' };
      if (roas >= 4) return { text: '价格占优高 ROAS→放量', cls: 'pill-pos' };
      return { text: '价格优势→观察放量空间', cls: 'pill-info' };
    }
    if (imp === 0) return { text: '持平 0 曝光→核查覆盖/缺货', cls: 'pill-warn' };
    if (roas >= 4) return { text: '主力高效→稳健放量', cls: 'pill-pos' };
    if (sp >= 80 && roas < 2) return { text: '持平但低效→查落地页/否词', cls: 'pill-neg' };
    return { text: '主流稳态观察', cls: 'pill-neutral' };
  }

  function openOfferModal(r) {
    const A = DellaApp;
    const miss = r.missing_attrs || [];
    const chRows = [
      { name: 'Performance Max (PMax)', sp: r.pmax_spend, roas: r.pmax_roas },
      { name: 'Standard Shopping 标准购物', sp: r.shop_spend, roas: r.shop_roas },
      { name: 'Demand Gen 目录 Feed', sp: r.dg_spend, roas: r.dg_roas },
    ];
    const body = `
      <div class="stack">
        <div class="callout ${r.bucket === 'Villains' ? 'neg' : r.bucket === 'Heroes' ? 'pos' : r.bucket === 'Sidekicks' ? '' : 'warn'}">
          <strong>当前分层：</strong>${bucketPill(r.bucket)}
          <span style="margin-left:8px">Offer ID：<code class="mono">${A.esc(r.offer_id)}</code></span>
          <button id="btnCopyOneOffer" class="btn btn-xs" style="margin-left:8px">复制 Offer ID</button>
        </div>

        <div class="grid-4">
          <div class="kpi-card">
            <div class="kpi-label">12月实投花费</div>
            <div class="kpi-val" style="font-size:18px">${A.fmtUsd(r.spend, 2)}</div>
            <div class="kpi-sub">活跃 ${r.active_days || 0} 天 · ${r.camp_cnt || 0} 个系列</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">转化 / 平台 ROAS</div>
            <div class="kpi-val ${(r.roas || 0) >= 4 ? 'pos' : (r.roas || 0) < 2 && (r.spend || 0) >= 80 ? 'neg' : ''}" style="font-size:18px">${A.fmtRoas(r.roas)}</div>
            <div class="kpi-sub">${A.fmtNum(r.conv, 1)} 单 · 转化价值 ${A.fmtUsd(r.val)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">GMC 价格定位</div>
            <div class="kpi-val" style="font-size:16px">${posPill(r.gmc_pos, r.gmc_diff_pct)}</div>
            <div class="kpi-sub">${r.gmc_price != null ? `售价 ${A.fmtUsd(r.gmc_price, 2)} vs 基准 ${A.fmtUsd(r.gmc_bench, 2)}` : 'GMC 无竞品比价基准'}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">标题 SEO 体检得分</div>
            <div class="kpi-val" style="font-size:18px">${scorePill(r.title_score)}</div>
            <div class="kpi-sub">${miss.length ? `缺失 ${miss.length} 项核心属性` : '核心检索属性完整'}</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><div><h3 class="panel-title">三大 Feed 投放渠道拆解</h3></div></div>
          <div class="table-wrap">
            <table class="dt compact">
              <thead><tr><th>投放渠道</th><th class="num">12月花费</th><th class="num">渠道占比</th><th class="num">渠道 ROAS</th></tr></thead>
              <tbody>
                ${chRows.map(c => `<tr>
                  <td><strong>${c.name}</strong></td>
                  <td class="num">${(c.sp || 0) > 0 ? A.fmtUsd(c.sp, 2) : '<span class="muted">$0.00</span>'}</td>
                  <td class="num">${r.spend > 0 ? A.fmtPct((c.sp || 0) / r.spend * 100, 1) : '—'}</td>
                  <td class="num">${c.roas != null ? `<strong class="${c.roas >= 4 ? 'pos' : c.roas < 2 ? 'neg' : ''}">${A.fmtRoas(c.roas)}</strong>` : '<span class="muted">—</span>'}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><div><h3 class="panel-title">当前 Feed 商品标题与改写建议</h3></div></div>
          <div class="panel-body">
            <div style="font-size:13px;font-weight:600;margin-bottom:8px;line-height:1.5">${A.esc(r.title)}</div>
            <div class="muted" style="font-size:12px;margin-bottom:8px">品类路径：${A.esc(r.type_l1 || '未归类')}</div>
            ${miss.length ? `
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <span style="font-size:12px;font-weight:600">建议补充属性：</span>
                ${miss.map(m => `<span class="pill pill-warn" style="font-size:11px">${A.esc(m)}</span>`).join('')}
              </div>
            ` : `<span class="pill pill-pos">核心品牌/匹数/能效/热泵关键词覆盖达标</span>`}
          </div>
        </div>
      </div>
    `;

    A.openModal(
      `Feed Offer 诊断 · ${r.offer_id}`,
      `${r.type_l1 || 'Shopping Feed'} · ${r.bucket}`,
      body,
      el => {
        el.querySelector('#btnCopyOneOffer')?.addEventListener('click', () => copyOfferIds([r.offer_id], '单品'));
      }
    );
  }

  function render(root, state) {
    const A = DellaApp;
    const F = state.data?.google?.feed || {};
    const buckets = F.buckets || [];
    const priceX = F.price_x_ads || [];
    const chSplit = F.channel_split || [];
    const titleAudit = F.title_audit || [];
    const offers = F.feed_offers || [];
    const gmcItems = F.items || [];
    const rescueItems = F.gmc_zero_imp_items || [];
    const kwSerp = F.keyword_serp || [];
    const priceDrops = F.price_drops || [];

    const bMap = {};
    for (const b of buckets) bMap[b.key] = b;
    const pMap = {};
    for (const p of priceX) pMap[p.key] = p;

    const hero = bMap.Heroes || { cnt: 0, spend: 0, spend_pct: 0, roas: 0, conv: 0 };
    const sdk = bMap.Sidekicks || { cnt: 0, spend: 0, spend_pct: 0, roas: 0, conv: 0 };
    const vil = bMap.Villains || { cnt: 0, spend: 0, spend_pct: 0, roas: 0, conv: 0 };
    const zom = bMap.Zombies || { cnt: 0, spend: 0, spend_pct: 0, roas: 0, conv: 0 };

    const belowP = pMap.BELOW_BENCHMARK || { cnt: 0, zero_imp: 0, spend: 0, roas: 0, cvr: 0 };
    const aboveP = pMap.ABOVE_BENCHMARK || { cnt: 0, zero_imp: 0, spend: 0, roas: 0, cvr: 0 };
    const lowestAttr = [...titleAudit].sort((a, b) => (a.pct || 0) - (b.pct || 0))[0] || { label: '核心属性', pct: 0 };
    const hpAttr = titleAudit.find(x => x.key === 'hp_inv') || lowestAttr;

    const qLow = (ui.q || '').trim().toLowerCase();

    // Tab 1: 5-Bucket Offers
    let fOffers = offers.filter(r => {
      if (ui.bucket !== 'ALL' && r.bucket !== ui.bucket) return false;
      if (qLow) {
        const hay = `${r.offer_id} ${r.title} ${r.type_l1} ${(r.missing_attrs || []).join(' ')}`.toLowerCase();
        if (!hay.includes(qLow)) return false;
      }
      return true;
    });
    fOffers = [...fOffers].sort((a, b) => {
      if (ui.sort === 'roas_desc') return (b.roas || 0) - (a.roas || 0) || (b.spend || 0) - (a.spend || 0);
      if (ui.sort === 'roas_asc') return (a.roas || 0) - (b.roas || 0) || (b.spend || 0) - (a.spend || 0);
      if (ui.sort === 'title_asc') return (a.title_score || 0) - (b.title_score || 0) || (b.spend || 0) - (a.spend || 0);
      return (b.spend || 0) - (a.spend || 0);
    });

    // Tab 2: GMC Price x Ad Performance
    const fGmc = gmcItems.filter(it => {
      if (ui.gmcPos !== 'ALL' && it.position !== ui.gmcPos) return false;
      if (ui.gmcServe === 'SERVED' && (it.imp || 0) === 0) return false;
      if (ui.gmcServe === 'ZERO' && (it.imp || 0) > 0) return false;
      if (qLow) {
        const hay = `${it.offer_id} ${it.title} ${it.type_l1}`.toLowerCase();
        if (!hay.includes(qLow)) return false;
      }
      return true;
    });

    // Tab 3: Zero-Impression Rescue Pool
    const fRescue = rescueItems.filter(it => {
      if (ui.rescuePos !== 'ALL' && it.gmc_pos !== ui.rescuePos) return false;
      if (qLow) {
        const hay = `${it.offer_id} ${it.title} ${it.type_l1}`.toLowerCase();
        if (!hay.includes(qLow)) return false;
      }
      return true;
    });

    // Tab 4: PMax vs Shopping Dual-Channel Overlap (meaningful spend in both channels)
    const fDual = offers.filter(r => {
      if ((r.pmax_spend || 0) < 10 || (r.shop_spend || 0) < 5) return false;
      if (ui.chDivergeOnly && Math.abs((r.pmax_roas || 0) - (r.shop_roas || 0)) < 2.0) return false;
      if (qLow) {
        const hay = `${r.offer_id} ${r.title} ${r.type_l1}`.toLowerCase();
        if (!hay.includes(qLow)) return false;
      }
      return true;
    }).sort((a, b) => ((b.pmax_spend || 0) + (b.shop_spend || 0)) - ((a.pmax_spend || 0) + (a.shop_spend || 0)));

    // Tab 5: Low-Score High-Spend Titles needing rewrite
    const fTitleFix = offers.filter(r => {
      if ((r.spend || 0) < 50 || (r.title_score || 100) >= 85) return false;
      if (qLow) {
        const hay = `${r.offer_id} ${r.title} ${(r.missing_attrs || []).join(' ')}`.toLowerCase();
        if (!hay.includes(qLow)) return false;
      }
      return true;
    }).sort((a, b) => (b.spend || 0) - (a.spend || 0));

    const limitN = ui.showAll ? fOffers.length : Math.min(80, fOffers.length);

    root.innerHTML = `
      <div class="stack">
        <!-- Top 4 Clickable Executive KPIs -->
        <div class="grid-4">
          <div class="kpi-card" data-fquick="all" style="cursor:pointer">
            <div class="kpi-label"><span>Feed 在投商品 / 12月花费</span><span class="pill pill-neutral" style="font-size:10px">GMC ${A.esc(F.merchant_id || '—')}</span></div>
            <div class="kpi-val">${A.fmtNum(F.served_shopping_skus)} 款</div>
            <div class="kpi-sub">花费 <b>${A.fmtUsd(F.total_feed_spend)}</b> · ROAS <b class="pos">${A.fmtRoas(F.total_feed_roas)}</b> · ${A.fmtNum(F.total_feed_conv, 1)} 单</div>
          </div>
          <div class="kpi-card" data-fquick="villains" style="cursor:pointer;border-color:var(--neg-border)">
            <div class="kpi-label"><span class="neg">高花低效吸血品 (Villains)</span><span class="pill pill-neg" style="font-size:10px">优先止血</span></div>
            <div class="kpi-val neg">${vil.cnt} 款</div>
            <div class="kpi-sub">消耗 <b>${A.fmtUsd(vil.spend)}</b> (${A.fmtPct(vil.spend_pct, 1)}) · ROAS <b class="neg">${A.fmtRoas(vil.roas)}</b></div>
          </div>
          <div class="kpi-card" data-fquick="sidekicks" style="cursor:pointer;border-color:var(--info-border)">
            <div class="kpi-label"><span style="color:var(--info)">曝光不足潜力品 (Sidekicks)</span><span class="pill pill-info" style="font-size:10px">拆分放量</span></div>
            <div class="kpi-val pos">${sdk.cnt} 款</div>
            <div class="kpi-sub">仅花 <b>${A.fmtUsd(sdk.spend)}</b> · ${A.fmtNum(sdk.conv, 1)} 单 · ROAS <b class="pos">${A.fmtRoas(sdk.roas)}</b></div>
          </div>
          <div class="kpi-card" data-fquick="rescue" style="cursor:pointer;border-color:var(--warn-border)">
            <div class="kpi-label"><span class="warn">GMC 偏贵受限 / 低价 0 曝光</span><span class="pill pill-warn" style="font-size:10px">核价+拯救</span></div>
            <div class="kpi-val warn">${aboveP.cnt} 偏贵 · ${belowP.zero_imp} 低价0曝</div>
            <div class="kpi-sub">偏贵 ROAS <b class="neg">${A.fmtRoas(aboveP.roas)}</b> · 低价 ROAS <b class="pos">${A.fmtRoas(belowP.roas)}</b></div>
          </div>
        </div>

        <!-- Executive Action Callout + Honest API Boundary -->
        <div class="callout neg">
          <strong>GMC Feed 投放核心诊断（${A.esc(F.window_label || '')}）：</strong>
          ① <b>止血</b>：<b>${vil.cnt}</b> 款 Villains 吸血品吃掉全盘 <b>${A.fmtPct(vil.spend_pct, 1)}</b> 的 Feed 预算（<b>${A.fmtUsd(vil.spend)}</b>），ROAS 仅 <b>${A.fmtRoas(vil.roas)}</b>，建议下方一键复制 Offer ID 在 PMax Listing Group 排除；
          ② <b>放量与拯救</b>：<b>${sdk.cnt}</b> 款 Sidekicks 仅花 <b>${A.fmtUsd(sdk.spend)}</b> 却跑出 <b>${A.fmtRoas(sdk.roas)}</b>，叠加 <b>${belowP.zero_imp}</b> 款 GMC 低于市场基准价却 <b>0 曝光</b>的潜力 SKU，强烈建议建独立提权/拯救系列；
          ③ <b>价格敏感验证</b>：高于市场基准价商品 CVR 跌至 <b>${A.fmtPct(aboveP.cvr, 2)}</b>（ROAS <b>${A.fmtRoas(aboveP.roas)}</b>），低于基准价商品 ROAS 高达 <b>${A.fmtRoas(belowP.roas)}</b>；
          ④ <b>标题缺词</b>：在投商品中「${A.esc(hpAttr.label)}」覆盖率仅 <b>${A.fmtPct(hpAttr.pct, 1)}</b>，建议用 GMC Feed Rule 批量前置补全。
        </div>
        ${F.api_boundary ? `
        <div class="callout" style="font-size:12px;padding:9px 14px">
          <span class="pill pill-info" style="font-size:10px;margin-right:6px">数据口径与 API 边界</span>${A.esc(F.api_boundary)}
        </div>` : ''}

        <!-- Middle 2-Column Overview: 5-Bucket Health + Channel Split | GMC Price Matrix + Title SEO -->
        <div class="grid-2">
          <!-- Left: 5-Bucket Health & 3-Channel Split -->
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">Feed 5 桶商品健康分层 & 三大渠道效率对照</h2>
                <div class="panel-sub">点击任一分层桶可直接筛选下方明细并一键复制 Offer ID</div>
              </div>
              <span class="pill pill-neutral">共 ${A.fmtNum(F.served_shopping_skus)} 款在投</span>
            </div>
            <div class="panel-body">
              <!-- Proportional Spend Distribution Bar -->
              <div style="margin-bottom:10px">
                <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-3);margin-bottom:4px">
                  <span>12月 Feed 花费结构占比（总花费 ${A.fmtUsd(F.total_feed_spend)}）</span>
                  <span>Heroes + Sidekicks 占比 ${A.fmtPct((hero.spend_pct || 0) + (sdk.spend_pct || 0), 1)} vs Villains ${A.fmtPct(vil.spend_pct, 1)}</span>
                </div>
                <div style="display:flex;height:12px;border-radius:99px;overflow:hidden;background:var(--bg-muted);gap:1px">
                  ${buckets.map(b => `<div title="${A.esc(b.label)}: ${A.fmtUsd(b.spend)} (${b.spend_pct}%)" style="flex:0 0 ${Math.max(b.spend_pct || 0, b.spend > 0 ? 1.2 : 0)}%;background:${b.color};cursor:pointer" data-bkrow="${b.key}"></div>`).join('')}
                </div>
              </div>

              <!-- 5-Bucket Table -->
              <div class="table-wrap" style="margin-bottom:14px">
                <table class="dt compact">
                  <thead>
                    <tr>
                      <th>健康分层</th>
                      <th class="num">商品数</th>
                      <th class="num">12月花费 (占比)</th>
                      <th class="num">转化</th>
                      <th class="num">ROAS</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${buckets.map(b => `
                      <tr class="clickable" data-bkrow="${b.key}" style="${ui.tab === 'buckets' && ui.bucket === b.key ? 'background:var(--brand-soft)' : ''}">
                        <td style="white-space:normal">
                          <div style="display:flex;align-items:center;gap:6px">
                            <span style="width:8px;height:8px;border-radius:99px;background:${b.color};flex-shrink:0"></span>
                            <strong>${A.esc(b.label)}</strong>
                          </div>
                          <div class="muted" style="font-size:10.5px;margin-top:1px">${A.esc(b.desc)}</div>
                        </td>
                        <td class="num"><strong>${A.fmtNum(b.cnt)}</strong><div class="muted" style="font-size:10px">${A.fmtPct(b.cnt_pct, 1)}</div></td>
                        <td class="num"><strong class="${b.key === 'Villains' ? 'neg' : ''}">${A.fmtUsd(b.spend)}</strong><div class="muted" style="font-size:10px">${A.fmtPct(b.spend_pct, 1)}</div></td>
                        <td class="num">${A.fmtNum(b.conv, 1)}</td>
                        <td class="num"><strong class="${b.roas >= 4 ? 'pos' : b.roas < 2 ? 'neg' : ''}">${A.fmtRoas(b.roas)}</strong></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>

              <!-- 3-Channel Feed Split -->
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;padding-top:10px;border-top:1px solid var(--border)">
                <span style="font-size:12.5px;font-weight:700">三大 Feed 投放渠道效率对照</span>
                <span class="muted" style="font-size:11px">PMax × Standard Shopping 同品重叠 <b>${A.fmtNum(F.dual_channel_overlap_cnt)}</b> 款</span>
              </div>
              <div class="table-wrap">
                <table class="dt compact">
                  <thead>
                    <tr>
                      <th>Feed 投放渠道</th>
                      <th class="num">覆盖 Offer</th>
                      <th class="num">花费</th>
                      <th class="num">CTR / CPC</th>
                      <th class="num">转化</th>
                      <th class="num">ROAS</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${chSplit.map(c => `<tr>
                      <td><strong>${A.esc(c.label)}</strong></td>
                      <td class="num">${A.fmtNum(c.offers)}</td>
                      <td class="num"><strong>${A.fmtUsd(c.spend)}</strong></td>
                      <td class="num">${A.fmtPct(c.ctr, 2)}<div class="muted" style="font-size:10px">${c.cpc != null ? A.fmtUsd(c.cpc, 2) : '—'}</div></td>
                      <td class="num">${A.fmtNum(c.conv, 1)}</td>
                      <td class="num"><strong class="${c.roas >= 4 ? 'pos' : c.roas < 2.8 ? 'warn' : ''}">${A.fmtRoas(c.roas)}</strong></td>
                    </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Right: GMC Price Position x Ad Perf + Title SEO 7-Attr Audit -->
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">GMC 价格定位 × 实投表现 & Feed 标题 7 维体检</h2>
                <div class="panel-sub">价格弹性交叉验证（点击定位行可筛选对应明细）</div>
              </div>
              <span class="pill pill-info">GMC 基准 ${A.fmtNum(F.gmc_priced_skus)} 款</span>
            </div>
            <div class="panel-body">
              <div class="table-wrap" style="margin-bottom:14px">
                <table class="dt compact">
                  <thead>
                    <tr>
                      <th>GMC 价格定位</th>
                      <th class="num">SKU (0曝光)</th>
                      <th class="num">12月花费</th>
                      <th class="num">CTR / CVR</th>
                      <th class="num">CPC</th>
                      <th class="num">ROAS</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${priceX.map(p => `
                      <tr class="${p.key !== 'NO_BENCHMARK' ? 'clickable' : ''}" ${p.key !== 'NO_BENCHMARK' ? `data-posrow="${p.key}"` : ''}>
                        <td style="white-space:normal">
                          <span class="pill pill-${p.tone}" style="font-size:10.5px">${A.esc(p.label)}</span>
                        </td>
                        <td class="num">
                          <strong>${A.fmtNum(p.cnt)}</strong>
                          ${p.zero_imp > 0 ? `<div class="${p.key === 'BELOW_BENCHMARK' ? 'warn' : 'muted'}" style="font-size:10px">${p.zero_imp} 款0曝</div>` : '<div class="muted" style="font-size:10px">全覆盖</div>'}
                        </td>
                        <td class="num"><strong>${A.fmtUsd(p.spend)}</strong></td>
                        <td class="num">${A.fmtPct(p.ctr, 2)}<div class="${p.key === 'ABOVE_BENCHMARK' ? 'neg' : 'muted'}" style="font-size:10px">CVR ${A.fmtPct(p.cvr, 2)}</div></td>
                        <td class="num">${p.cpc != null ? A.fmtUsd(p.cpc, 2) : '—'}</td>
                        <td class="num"><strong class="${p.roas >= 4 ? 'pos' : p.roas < 1 ? 'neg' : ''}">${A.fmtRoas(p.roas)}</strong></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>

              <!-- Title SEO 7-Attribute Audit -->
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;padding-top:10px;border-top:1px solid var(--border)">
                <span style="font-size:12.5px;font-weight:700">Feed 标题核心搜索词覆盖率体检</span>
                <span class="muted" style="font-size:11px">样本：12月花费 ≥ $20 的 <b>${A.fmtNum(F.title_audit_sample_n)}</b> 款在投商品</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px">
                ${titleAudit.map(t => {
                  const p = Number(t.pct || 0);
                  const cls = p < 30 ? 'neg' : p < 60 ? 'warn' : 'pos';
                  return `
                    <div>
                      <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:2px">
                        <span><strong>${A.esc(t.label)}</strong></span>
                        <span class="mono"><strong class="${cls}">${A.fmtPct(p, 1)}</strong> <span class="muted">(${t.ok}/${t.total})</span></span>
                      </div>
                      <div class="progress-track" style="margin:2px 0 0;height:6px">
                        <div class="progress-fill ${cls}" style="width:${Math.min(100, p)}%"></div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- Main Interactive 5-Tab Diagnostic Panel -->
        <div class="panel" id="feedMainPanel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">GMC Feed 深度诊断与执行工作台</h2>
              <div class="panel-sub">按健康分层排除吸血品、拉起低价零曝光 SKU、对比 PMax/Shopping 同品效率并修复缺词标题</div>
            </div>
            <div class="panel-tools">
              <div class="seg-tabs">
                <button class="seg-tab ${ui.tab === 'buckets' ? 'active' : ''}" data-ftab="buckets">5 桶商品分层 (${offers.length})</button>
                <button class="seg-tab ${ui.tab === 'gmc_price' ? 'active' : ''}" data-ftab="gmc_price">GMC 比价×实投 (${gmcItems.length})</button>
                <button class="seg-tab ${ui.tab === 'rescue' ? 'active' : ''}" data-ftab="rescue">低价 0 曝光拯救 (${rescueItems.length})</button>
                <button class="seg-tab ${ui.tab === 'channels' ? 'active' : ''}" data-ftab="channels">PMax vs Shopping 同品 (${fDual.length})</button>
                <button class="seg-tab ${ui.tab === 'title_serp' ? 'active' : ''}" data-ftab="title_serp">标题改写 & SERP 降价</button>
              </div>
            </div>
          </div>

          <div class="panel-body">
            <!-- Contextual Filter Toolbar -->
            <div class="filter-bar">
              ${ui.tab === 'buckets' ? `
                <div class="seg-tabs">
                  <button class="seg-tab ${ui.bucket === 'ALL' ? 'active' : ''}" data-fbk="ALL">全部明细 (${offers.length})</button>
                  <button class="seg-tab ${ui.bucket === 'Heroes' ? 'active' : ''}" data-fbk="Heroes">Heroes (${hero.cnt})</button>
                  <button class="seg-tab ${ui.bucket === 'Sidekicks' ? 'active' : ''}" data-fbk="Sidekicks">Sidekicks (${sdk.cnt})</button>
                  <button class="seg-tab ${ui.bucket === 'Villains' ? 'active' : ''}" data-fbk="Villains">Villains (${vil.cnt})</button>
                  <button class="seg-tab ${ui.bucket === 'Core' ? 'active' : ''}" data-fbk="Core">Core</button>
                  <button class="seg-tab ${ui.bucket === 'Zombies' ? 'active' : ''}" data-fbk="Zombies">Zombies</button>
                </div>
                <select id="feedSort" class="input input-xs" style="width:auto">
                  <option value="spend_desc" ${ui.sort === 'spend_desc' ? 'selected' : ''}>按 12月花费降序</option>
                  <option value="roas_desc" ${ui.sort === 'roas_desc' ? 'selected' : ''}>按 ROAS 降序</option>
                  <option value="roas_asc" ${ui.sort === 'roas_asc' ? 'selected' : ''}>按 ROAS 升序</option>
                  <option value="title_asc" ${ui.sort === 'title_asc' ? 'selected' : ''}>按标题分升序</option>
                </select>
              ` : ui.tab === 'gmc_price' ? `
                <div class="seg-tabs">
                  <button class="seg-tab ${ui.gmcPos === 'ALL' ? 'active' : ''}" data-fgpos="ALL">全部 (${gmcItems.length})</button>
                  <button class="seg-tab ${ui.gmcPos === 'ABOVE_BENCHMARK' ? 'active' : ''}" data-fgpos="ABOVE_BENCHMARK">高于基准 (${aboveP.cnt})</button>
                  <button class="seg-tab ${ui.gmcPos === 'AT_BENCHMARK' ? 'active' : ''}" data-fgpos="AT_BENCHMARK">持平 (${(pMap.AT_BENCHMARK || {}).cnt || 0})</button>
                  <button class="seg-tab ${ui.gmcPos === 'BELOW_BENCHMARK' ? 'active' : ''}" data-fgpos="BELOW_BENCHMARK">低于基准 (${belowP.cnt})</button>
                </div>
                <div class="seg-tabs">
                  <button class="seg-tab ${ui.gmcServe === 'ALL' ? 'active' : ''}" data-fgserve="ALL">全量</button>
                  <button class="seg-tab ${ui.gmcServe === 'SERVED' ? 'active' : ''}" data-fgserve="SERVED">有曝光</button>
                  <button class="seg-tab ${ui.gmcServe === 'ZERO' ? 'active' : ''}" data-fgserve="ZERO">0曝光</button>
                </div>
              ` : ui.tab === 'rescue' ? `
                <div class="seg-tabs">
                  <button class="seg-tab ${ui.rescuePos === 'ALL' ? 'active' : ''}" data-frpos="ALL">全部 0 曝光 (${rescueItems.length})</button>
                  <button class="seg-tab ${ui.rescuePos === 'BELOW_BENCHMARK' ? 'active' : ''}" data-frpos="BELOW_BENCHMARK">低于基准优先拯救 (${belowP.zero_imp})</button>
                  <button class="seg-tab ${ui.rescuePos === 'AT_BENCHMARK' ? 'active' : ''}" data-frpos="AT_BENCHMARK">持平基准 (${(pMap.AT_BENCHMARK || {}).zero_imp || 0})</button>
                  <button class="seg-tab ${ui.rescuePos === 'ABOVE_BENCHMARK' ? 'active' : ''}" data-frpos="ABOVE_BENCHMARK">高于基准 (${aboveP.zero_imp})</button>
                </div>
              ` : ui.tab === 'channels' ? `
                <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;cursor:pointer">
                  <input type="checkbox" id="feedChDiv" ${ui.chDivergeOnly ? 'checked' : ''} />
                  仅看 PMax 与 Shopping 效率显著分歧商品（ROAS 差 ≥ 2x）
                </label>
              ` : `
                <span class="muted" style="font-size:12px">优先展示 12 月花费 ≥ $50 且标题得分 &lt; 85 分的待改写商品（共 ${fTitleFix.length} 款）</span>
              `}

              <input id="feedQ" type="search" class="input input-xs" style="width:210px" placeholder="搜索 Offer ID / 标题 / 品类…" value="${A.esc(ui.q)}" />

              ${ui.tab === 'buckets' ? `
                <button id="btnCopyFeedIds" class="btn btn-xs btn-primary" style="margin-left:auto">一键复制当前 ${fOffers.length} 个 Offer ID</button>
              ` : ui.tab === 'rescue' ? `
                <button id="btnCopyRescueIds" class="btn btn-xs btn-primary" style="margin-left:auto">一键复制 ${fRescue.length} 个拯救 Offer ID</button>
              ` : ui.tab === 'gmc_price' ? `
                <button id="btnCopyGmcIds" class="btn btn-xs" style="margin-left:auto">复制当前 ${fGmc.length} 个 Offer ID</button>
              ` : ''}
            </div>

            <!-- Tab Content -->
            ${ui.tab === 'buckets' ? `
              <div class="table-wrap">
                <table class="dt compact">
                  <thead>
                    <tr>
                      <th>商品标题 & Offer ID（点行看详情）</th>
                      <th>健康分层</th>
                      <th class="num">12月花费 / 转化</th>
                      <th class="num">ROAS</th>
                      <th class="num">曝光 / CTR / CPC</th>
                      <th class="num">PMax vs Shopping</th>
                      <th>GMC 比价</th>
                      <th>标题体检 & 缺词</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${fOffers.slice(0, limitN).map(r => {
                      const miss = r.missing_attrs || [];
                      return `
                        <tr class="clickable" data-open-offer="${A.esc(r.offer_id)}">
                          <td style="max-width:265px;white-space:normal">
                            <div style="font-weight:600;line-height:1.35">${A.esc(r.title)}</div>
                            <div class="mono muted" style="font-size:10px;margin-top:2px">${A.esc(r.offer_id)}${r.type_l1 ? ' · ' + A.esc(r.type_l1) : ''}</div>
                          </td>
                          <td>${bucketPill(r.bucket)}</td>
                          <td class="num">
                            <strong class="${r.bucket === 'Villains' ? 'neg' : ''}">${A.fmtUsd(r.spend)}</strong>
                            <div class="muted" style="font-size:10px">${A.fmtNum(r.conv, 1)} 单 · ${r.active_days}天</div>
                          </td>
                          <td class="num"><strong class="${r.roas >= 4 ? 'pos' : r.roas < 2 && r.spend >= 80 ? 'neg' : ''}">${A.fmtRoas(r.roas)}</strong></td>
                          <td class="num">
                            ${A.fmtNum(r.imp)}
                            <div class="muted" style="font-size:10px">${A.fmtPct(r.ctr, 2)} · ${r.cpc != null ? A.fmtUsd(r.cpc, 2) : '—'}</div>
                          </td>
                          <td class="num">
                            ${(r.pmax_spend || 0) > 0 ? `<div>PM ${A.fmtUsd(r.pmax_spend)} <span class="muted">(${A.fmtRoas(r.pmax_roas)})</span></div>` : ''}
                            ${(r.shop_spend || 0) > 0 ? `<div class="muted" style="font-size:10px">SH ${A.fmtUsd(r.shop_spend)} (${A.fmtRoas(r.shop_roas)})</div>` : ''}
                            ${(r.pmax_spend || 0) === 0 && (r.shop_spend || 0) === 0 && (r.dg_spend || 0) > 0 ? `<div class="muted" style="font-size:10px">DG ${A.fmtUsd(r.dg_spend)} (${A.fmtRoas(r.dg_roas)})</div>` : ''}
                          </td>
                          <td>${posPill(r.gmc_pos, r.gmc_diff_pct)}</td>
                          <td style="max-width:170px;white-space:normal">
                            ${scorePill(r.title_score)}
                            ${miss.length ? `<div class="muted" style="font-size:10px;margin-top:2px">${A.esc(miss.slice(0, 2).join('、'))}${miss.length > 2 ? '…' : ''}</div>` : '<div class="pos" style="font-size:10px;margin-top:2px">核心词齐全</div>'}
                          </td>
                        </tr>
                      `;
                    }).join('') || `<tr><td colspan="8" class="muted" style="text-align:center;padding:24px">当前筛选条件下无匹配商品</td></tr>`}
                  </tbody>
                </table>
              </div>
              ${fOffers.length > 80 ? `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px">
                  <span class="muted">当前显示 ${limitN} / ${fOffers.length} 款高信号明细（已完整包含全部 Heroes / Sidekicks / Villains 及 GMC 匹配 SKU）</span>
                  <button id="btnFeedToggleAll" class="btn btn-xs">${ui.showAll ? '收起至前 80 条' : `展开全部 ${fOffers.length} 条`}</button>
                </div>
              ` : ''}
            ` : ui.tab === 'gmc_price' ? `
              <div class="table-wrap">
                <table class="dt compact">
                  <thead>
                    <tr>
                      <th>商品标题 & Offer ID</th>
                      <th class="num">DELLA 售价</th>
                      <th class="num">GMC 基准价</th>
                      <th class="num">价差 %</th>
                      <th>价格定位</th>
                      <th class="num">12月花费</th>
                      <th class="num">曝光 / CTR</th>
                      <th class="num">转化 / ROAS</th>
                      <th>执行建议</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${fGmc.map(it => {
                      const act = gmcActionVerdict(it);
                      return `<tr>
                        <td style="max-width:255px;white-space:normal">
                          <div style="font-weight:600;line-height:1.35">${A.esc(it.title)}</div>
                          <div class="mono muted" style="font-size:10px;margin-top:2px">${A.esc(it.offer_id)}${it.type_l1 ? ' · ' + A.esc(it.type_l1) : ''}</div>
                        </td>
                        <td class="num"><strong>${A.fmtUsd(it.price, 2)}</strong></td>
                        <td class="num">${A.fmtUsd(it.benchmark, 2)}</td>
                        <td class="num ${(it.diff_pct || 0) > 3 ? 'neg' : (it.diff_pct || 0) < -3 ? 'pos' : ''}"><strong>${it.diff_pct != null ? (it.diff_pct > 0 ? '+' : '') + it.diff_pct.toFixed(1) + '%' : '—'}</strong></td>
                        <td>${posPill(it.position, null)}</td>
                        <td class="num"><strong>${it.spend > 0 ? A.fmtUsd(it.spend, 2) : '<span class="muted">$0</span>'}</strong></td>
                        <td class="num">${it.imp > 0 ? `${A.fmtNum(it.imp)}<div class="muted" style="font-size:10px">${A.fmtPct(it.ctr, 2)}</div>` : '<span class="warn">0 曝光</span>'}</td>
                        <td class="num">${it.spend > 0 ? `${A.fmtNum(it.conv, 1)}<div class="${it.roas >= 4 ? 'pos' : it.roas < 1 ? 'neg' : 'muted'}" style="font-size:10px"><b>${A.fmtRoas(it.roas)}</b></div>` : '<span class="muted">—</span>'}</td>
                        <td><span class="pill ${act.cls}" style="font-size:10px">${act.text}</span></td>
                      </tr>`;
                    }).join('') || `<tr><td colspan="9" class="muted" style="text-align:center;padding:24px">无匹配的 GMC 商品</td></tr>`}
                  </tbody>
                </table>
              </div>
            ` : ui.tab === 'rescue' ? `
              <div class="callout warn" style="margin-bottom:12px">
                <strong>零曝光拯救策略：</strong>下方 <b>${rescueItems.length}</b> 款商品均已进入 GMC 官方比价监控且有明确基准价，但在 12 月 Google Ads 中获得 <b>0 次曝光</b>（其中 <b>${belowP.zero_imp}</b> 款更是处于「低于市场基准价」的强价格优势区间）。建议一键复制 Offer ID，核查 Shopify 库存与 GMC 审核状态后，拉入独立 <code>Standard Shopping 拯救系列</code> 或专属 PMax Asset Group 测试冷启动。
              </div>
              <div class="table-wrap">
                <table class="dt compact">
                  <thead>
                    <tr>
                      <th>商品标题 & Offer ID</th>
                      <th>GMC 价格定位</th>
                      <th class="num">DELLA 售价</th>
                      <th class="num">GMC 基准价</th>
                      <th class="num">价格差幅</th>
                      <th>标题体检 & 缺失项</th>
                      <th>拯救优先级</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${fRescue.map(it => {
                      const pri = it.gmc_pos === 'BELOW_BENCHMARK'
                        ? { text: 'P0 立即拉起曝光', cls: 'pill-pos' }
                        : it.gmc_pos === 'AT_BENCHMARK'
                          ? { text: 'P1 排查覆盖/库存', cls: 'pill-info' }
                          : { text: 'P2 需先核价再拉起', cls: 'pill-warn' };
                      const miss = it.missing_attrs || [];
                      return `<tr>
                        <td style="max-width:290px;white-space:normal">
                          <div style="font-weight:600;line-height:1.35">${A.esc(it.title)}</div>
                          <div class="mono muted" style="font-size:10px;margin-top:2px">${A.esc(it.offer_id)}${it.type_l1 ? ' · ' + A.esc(it.type_l1) : ''}</div>
                        </td>
                        <td>${posPill(it.gmc_pos, null)}</td>
                        <td class="num"><strong>${A.fmtUsd(it.gmc_price, 2)}</strong></td>
                        <td class="num">${A.fmtUsd(it.gmc_bench, 2)}</td>
                        <td class="num ${(it.gmc_diff_pct || 0) < 0 ? 'pos' : 'neg'}"><strong>${it.gmc_diff_pct != null ? (it.gmc_diff_pct > 0 ? '+' : '') + it.gmc_diff_pct.toFixed(1) + '%' : '—'}</strong></td>
                        <td style="max-width:190px;white-space:normal">
                          ${scorePill(it.title_score)}
                          ${miss.length ? `<span class="muted" style="font-size:10px;margin-left:4px">${A.esc(miss.slice(0, 2).join('、'))}</span>` : ''}
                        </td>
                        <td><span class="pill ${pri.cls}" style="font-size:10px">${pri.text}</span></td>
                      </tr>`;
                    }).join('') || `<tr><td colspan="7" class="muted" style="text-align:center;padding:24px">无匹配的 0 曝光商品</td></tr>`}
                  </tbody>
                </table>
              </div>
            ` : ui.tab === 'channels' ? `
              <div class="table-wrap">
                <table class="dt compact">
                  <thead>
                    <tr>
                      <th>同品重叠商品 & Offer ID</th>
                      <th>健康分层</th>
                      <th class="num">合计花费</th>
                      <th class="num">PMax 花费 / ROAS</th>
                      <th class="num">Standard Shopping 花费 / ROAS</th>
                      <th class="num">Demand Gen 花费 / ROAS</th>
                      <th>渠道归属建议</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${fDual.slice(0, 80).map(r => {
                      const adv = channelAdvice(r);
                      return `<tr class="clickable" data-open-offer="${A.esc(r.offer_id)}">
                        <td style="max-width:265px;white-space:normal">
                          <div style="font-weight:600;line-height:1.35">${A.esc(r.title)}</div>
                          <div class="mono muted" style="font-size:10px;margin-top:2px">${A.esc(r.offer_id)}</div>
                        </td>
                        <td>${bucketPill(r.bucket)}</td>
                        <td class="num"><strong>${A.fmtUsd(r.spend)}</strong></td>
                        <td class="num">
                          <strong>${A.fmtUsd(r.pmax_spend)}</strong>
                          <div class="${(r.pmax_roas || 0) >= 4 ? 'pos' : (r.pmax_roas || 0) < 2 ? 'neg' : 'muted'}" style="font-size:10px">${A.fmtRoas(r.pmax_roas)}</div>
                        </td>
                        <td class="num">
                          <strong>${A.fmtUsd(r.shop_spend)}</strong>
                          <div class="${(r.shop_roas || 0) >= 4 ? 'pos' : (r.shop_roas || 0) < 2 ? 'neg' : 'muted'}" style="font-size:10px">${A.fmtRoas(r.shop_roas)}</div>
                        </td>
                        <td class="num">
                          ${(r.dg_spend || 0) > 0 ? `${A.fmtUsd(r.dg_spend)}<div class="muted" style="font-size:10px">${A.fmtRoas(r.dg_roas)}</div>` : '<span class="muted">—</span>'}
                        </td>
                        <td><span class="pill ${adv.cls}" style="font-size:10px">${adv.text}</span></td>
                      </tr>`;
                    }).join('') || `<tr><td colspan="7" class="muted" style="text-align:center;padding:24px">无符合条件的多渠道重叠商品</td></tr>`}
                  </tbody>
                </table>
              </div>
            ` : `
              <!-- Tab 5: High-Spend Low-Score Title Fix + SERP Benchmarks & Price Drops -->
              <div class="stack">
                ${(F.malformed_none_cnt || 0) > 0 ? `
                <div class="callout neg" style="margin-bottom:0">
                  <strong>Feed 标题脏字符告警（Shopify 变体拼接泄漏）：</strong>监测到 <b>${F.malformed_none_cnt}</b> 款在投商品（12 月合计消耗 <b>${A.fmtUsd(F.malformed_none_spend)}</b>）的 Google Shopping 标题中直接暴露 <code>None / None / None</code> 等异常占位字符，严重影响点击率与品牌信任感。建议在 GMC Feed Rules 添加「查找并替换 <code> / None</code> → 空」规则 5 分钟批量清洗！
                </div>` : ''}
                <div class="table-wrap" style="border:1px solid var(--border);border-radius:7px">
                  <table class="dt compact">
                    <thead>
                      <tr>
                        <th>高花费低分标题待优化商品（花费 ≥ $50 且得分 &lt; 85）</th>
                        <th>分层</th>
                        <th class="num">12月花费</th>
                        <th class="num">ROAS</th>
                        <th class="num">标题分</th>
                        <th>缺失检索属性 / 脏字符（建议 GMC Feed Rule 修复）</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${fTitleFix.slice(0, 40).map(r => `<tr class="clickable" data-open-offer="${A.esc(r.offer_id)}">
                        <td style="max-width:300px;white-space:normal">
                          <div style="font-weight:600;line-height:1.35">${A.esc(r.title)}</div>
                          <div class="mono muted" style="font-size:10px;margin-top:2px">${A.esc(r.offer_id)}</div>
                        </td>
                        <td>${bucketPill(r.bucket)}</td>
                        <td class="num"><strong>${A.fmtUsd(r.spend)}</strong></td>
                        <td class="num"><strong class="${r.roas >= 4 ? 'pos' : r.roas < 2 ? 'neg' : ''}">${A.fmtRoas(r.roas)}</strong></td>
                        <td class="num">${scorePill(r.title_score)}</td>
                        <td style="max-width:260px;white-space:normal">
                          ${(r.missing_attrs || []).map(m => `<span class="pill ${m.includes('None') ? 'pill-neg' : 'pill-warn'}" style="font-size:10px;padding:1px 5px;margin:1px 3px 1px 0">${A.esc(m)}</span>`).join('')}
                        </td>
                      </tr>`).join('') || `<tr><td colspan="6" class="muted" style="text-align:center;padding:20px">暂无符合条件的待改写标题</td></tr>`}
                    </tbody>
                  </table>
                </div>

                <div class="grid-2">
                  <div class="panel">
                    <div class="panel-head"><div><h3 class="panel-title">核心大词 Google Shopping SERP 价格定位（${A.esc(F.report_date || '')}）</h3><div class="panel-sub">对比 DELLA 最佳排名/最低价与市场中位价</div></div></div>
                    <div class="table-wrap">
                      <table class="dt compact">
                        <thead><tr><th>核心大词</th><th class="num">最佳排名</th><th class="num">DELLA 最低</th><th class="num">市场中位</th><th class="num">市场最低</th><th class="num">降价竞品</th></tr></thead>
                        <tbody>
                          ${kwSerp.map(k => `<tr>
                            <td><strong>${A.esc(k.keyword)}</strong></td>
                            <td class="num">${k.own_rank != null ? '#' + k.own_rank : '<span class="muted">未进前页</span>'}</td>
                            <td class="num"><strong>${A.fmtUsd(k.own_min)}</strong></td>
                            <td class="num">${A.fmtUsd(k.mkt_med)}</td>
                            <td class="num muted">${A.fmtUsd(k.mkt_min)}</td>
                            <td class="num">${k.price_drops > 0 ? `<span class="pill pill-warn" style="font-size:10px">${k.price_drops}款降价</span>` : '0'}</td>
                          </tr>`).join('')}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div class="panel">
                    <div class="panel-head"><div><h3 class="panel-title">近期竞品 Shopping 降价预警（${priceDrops.length} 起）</h3><div class="panel-sub">监控竞品调价对 DELLA Shopping CTR/CVR 的冲击</div></div></div>
                    <div class="table-wrap">
                      <table class="dt compact">
                        <thead><tr><th>竞品</th><th>商品</th><th class="num">原价</th><th class="num">现价</th><th class="num">跌幅</th></tr></thead>
                        <tbody>
                          ${priceDrops.map(d => `<tr>
                            <td><strong>${A.esc(d.competitor || '竞品')}</strong></td>
                            <td style="max-width:210px;white-space:normal;font-size:11px;line-height:1.35">${A.esc(d.title)}</td>
                            <td class="num muted">${A.fmtUsd(d.prev_price)}</td>
                            <td class="num"><strong>${A.fmtUsd(d.price)}</strong></td>
                            <td class="num neg"><strong>${d.drop_pct != null ? d.drop_pct.toFixed(1) + '%' : '—'}</strong></td>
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
      </div>
    `;

    // Event bindings
    root.querySelectorAll('[data-fquick]').forEach(el => el.addEventListener('click', () => {
      const k = el.dataset.fquick;
      if (k === 'all') { ui.tab = 'buckets'; ui.bucket = 'ALL'; }
      else if (k === 'villains') { ui.tab = 'buckets'; ui.bucket = 'Villains'; ui.sort = 'spend_desc'; }
      else if (k === 'sidekicks') { ui.tab = 'buckets'; ui.bucket = 'Sidekicks'; ui.sort = 'roas_desc'; }
      else if (k === 'rescue') { ui.tab = 'rescue'; ui.rescuePos = 'BELOW_BENCHMARK'; }
      render(root, state);
      root.querySelector('#feedMainPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));

    root.querySelectorAll('[data-bkrow]').forEach(el => el.addEventListener('click', () => {
      ui.tab = 'buckets';
      ui.bucket = el.dataset.bkrow;
      ui.showAll = false;
      render(root, state);
    }));

    root.querySelectorAll('[data-posrow]').forEach(el => el.addEventListener('click', () => {
      const pos = el.dataset.posrow;
      ui.tab = 'gmc_price';
      ui.gmcPos = pos;
      ui.gmcServe = 'ALL';
      render(root, state);
    }));

    root.querySelectorAll('[data-ftab]').forEach(b => b.addEventListener('click', () => {
      ui.tab = b.dataset.ftab;
      ui.showAll = false;
      render(root, state);
    }));

    root.querySelectorAll('[data-fbk]').forEach(b => b.addEventListener('click', () => {
      ui.bucket = b.dataset.fbk;
      ui.showAll = false;
      render(root, state);
    }));

    root.querySelectorAll('[data-fgpos]').forEach(b => b.addEventListener('click', () => {
      ui.gmcPos = b.dataset.fgpos;
      render(root, state);
    }));

    root.querySelectorAll('[data-fgserve]').forEach(b => b.addEventListener('click', () => {
      ui.gmcServe = b.dataset.fgserve;
      render(root, state);
    }));

    root.querySelectorAll('[data-frpos]').forEach(b => b.addEventListener('click', () => {
      ui.rescuePos = b.dataset.frpos;
      render(root, state);
    }));

    root.querySelector('#feedSort')?.addEventListener('change', e => {
      ui.sort = e.target.value;
      render(root, state);
    });

    root.querySelector('#feedChDiv')?.addEventListener('change', e => {
      ui.chDivergeOnly = e.target.checked;
      render(root, state);
    });

    root.querySelector('#feedQ')?.addEventListener('input', e => {
      const val = e.target.value;
      const pos = e.target.selectionStart;
      ui.q = val;
      render(root, state);
      const inp = root.querySelector('#feedQ');
      if (inp) {
        inp.focus();
        try { inp.setSelectionRange(pos, pos); } catch {}
      }
    });

    root.querySelector('#btnFeedToggleAll')?.addEventListener('click', () => {
      ui.showAll = !ui.showAll;
      render(root, state);
    });

    root.querySelector('#btnCopyFeedIds')?.addEventListener('click', () => {
      copyOfferIds(fOffers.map(r => r.offer_id), ui.bucket === 'ALL' ? '当前筛选' : ui.bucket);
    });

    root.querySelector('#btnCopyRescueIds')?.addEventListener('click', () => {
      copyOfferIds(fRescue.map(r => r.offer_id), '零曝光拯救池');
    });

    root.querySelector('#btnCopyGmcIds')?.addEventListener('click', () => {
      copyOfferIds(fGmc.map(r => r.offer_id), 'GMC比价筛选');
    });

    root.querySelectorAll('[data-open-offer]').forEach(tr => tr.addEventListener('click', () => {
      const rec = offers.find(x => x.offer_id === tr.dataset.openOffer);
      if (rec) openOfferModal(rec);
    }));
  }

  return { render };
})();
