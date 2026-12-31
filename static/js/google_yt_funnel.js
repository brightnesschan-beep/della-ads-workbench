/* ==========================================================================
   DELLA Google Ads: YouTube Video Inspiration Library + TOF/MOF/BOF Funnel
   ========================================================================== */
window.DellaGoogleYtFunnel = (() => {
  const YT_NOTES_KEY = 'della_yt_creative_notes_v1';
  const YT_MANUAL_KEY = 'della_yt_manual_videos_v1';

  const YT_PRODUCTS = [
    'Mini Split 主力系列', '9K BTU Mini Split', '12K BTU Mini Split', '18K BTU Mini Split',
    '24K BTU Mini Split', '36K BTU 大匹数单联机', 'Multi-Zone 多联机',
    'Heat Pump 冷暖热泵', 'Pool Heater 泳池热泵', 'Window / Portable 窗机移动', '全系列品牌/促销',
  ];
  const YT_FORMATS = ['达人评测/植入', 'DIY安装教程', '痛点切入短剧', '产品功能演示', '品牌联名/背书', '对比测评', 'Shorts 竖屏短片'];
  const YT_ANGLES = ['DIY安装便捷', '节能省电', '快速制冷/舒适', '冷暖制热', '静音低噪', '售后保障', '促销权益', '性价比对比'];
  const YT_FUNNELS = ['TOF 种草', 'MOF 承接', 'BOF 收割'];

  let ui = {
    ytView: 'map',       // map (系列→视频映射) | library (可维护视频灵感库表) | gallery (视频画廊)
    ytCh: 'ALL',         // ALL | VIDEO | DEMAND_GEN | PERFORMANCE_MAX
    ytStatus: 'ALL',     // ALL | ENABLED
    ytFunnel: 'ALL',     // ALL | TOF | MOF | BOF
    ytFormat: 'ALL',
    ytAngle: 'ALL',
    ytQ: '',
    ytSort: 'spend',
    funnelStage: 'ALL',  // ALL | TOF | MOF | BOF
    funnelCh: 'ALL',
    funnelQ: '',
  };

  /* ---------- Local Persistence for Media Buyer's YouTube Inspiration Library ---------- */
  function loadNotes() {
    try { return JSON.parse(localStorage.getItem(YT_NOTES_KEY) || '{}') || {}; } catch { return {}; }
  }
  function saveNote(videoId, patch) {
    const map = loadNotes();
    map[videoId] = { ...(map[videoId] || {}), ...patch };
    try { localStorage.setItem(YT_NOTES_KEY, JSON.stringify(map)); } catch {}
    DellaApp.toast('YouTube 视频素材标签与灵感笔记已保存');
  }
  function bulkSaveNotes(updates) {
    const map = loadNotes();
    let cnt = 0;
    for (const u of updates) {
      if (!u.video_id) continue;
      map[u.video_id] = { ...(map[u.video_id] || {}), ...u.patch };
      cnt++;
    }
    try { localStorage.setItem(YT_NOTES_KEY, JSON.stringify(map)); } catch {}
    DellaApp.toast(`已从 CSV 批量更新 ${cnt} 条 YouTube 素材灵感记录`);
    return cnt;
  }
  function loadManualVideos() {
    try { return JSON.parse(localStorage.getItem(YT_MANUAL_KEY) || '[]') || []; } catch { return []; }
  }
  function addManualVideo(rec) {
    const arr = [rec, ...loadManualVideos()];
    try { localStorage.setItem(YT_MANUAL_KEY, JSON.stringify(arr)); } catch {}
    DellaApp.toast(`已新增 YouTube 灵感素材 ${rec.asset_code}`);
  }
  function deleteManualVideo(vid) {
    const arr = loadManualVideos().filter(x => x.video_id !== vid);
    try { localStorage.setItem(YT_MANUAL_KEY, JSON.stringify(arr)); } catch {}
    DellaApp.toast('已删除自定义视频灵感记录');
  }

  function getMergedVideos(state) {
    const notesMap = loadNotes();
    const apply = v => {
      const ov = notesMap[v.video_id];
      return ov ? { ...v, ...ov } : v;
    };
    const base = (state.data?.google?.youtube?.videos || []).map(apply);
    const manual = loadManualVideos().map(apply);
    return [...manual, ...base];
  }

  function fmtDur(sec) {
    if (!sec) return '—';
    const s = Math.round(Number(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m > 0 ? `${m}:${String(r).padStart(2, '0')}` : `${r}s`;
  }

  function parseCsv(text) {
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
          out.push(cur.trim()); cur = '';
        } else cur += ch;
      }
      out.push(cur.trim());
      return out;
    };
    const headers = splitRow(lines[0]);
    return lines.slice(1).map(l => {
      const cols = splitRow(l);
      const obj = {};
      headers.forEach((h, i) => { obj[h] = cols[i] ?? ''; });
      return obj;
    });
  }

  /* ==========================================================================
     VIEW 1: 08 YouTube 视频投放映射 & 投手可维护灵感素材库
     ========================================================================== */
  function renderYouTube(root, state) {
    const A = DellaApp;
    const YT = state.data?.google?.youtube;
    if (!YT) {
      root.innerHTML = `<div class="callout warn">当前数据包尚未包含 YouTube 视频素材库数据。</div>`;
      return;
    }

    const allVideos = getMergedVideos(state);
    const vidMap = {};
    for (const v of allVideos) vidMap[v.video_id] = v;

    const mapRows = (YT.campaign_video_map || []).map(r => {
      const v = vidMap[r.video_id] || {};
      return { ...r, product: v.product || '', format: v.format || '', angle: v.angle || '', hook_note: v.hook_note || '', notes: v.notes || '' };
    });

    // Filtered Campaign -> Video Map
    const fMap = mapRows.filter(r => {
      if (ui.ytCh !== 'ALL' && r.channel_type !== ui.ytCh) return false;
      if (ui.ytStatus === 'ENABLED' && !r.is_enabled) return false;
      if (ui.ytFunnel !== 'ALL' && r.funnel_stage !== ui.ytFunnel) return false;
      if (ui.ytQ) {
        const hay = `${r.asset_code} ${r.video_id} ${r.title} ${r.campaign} ${r.channel_owner} ${r.hook_note} ${r.notes}`.toLowerCase();
        if (!hay.includes(ui.ytQ.toLowerCase())) return false;
      }
      return true;
    }).sort((a, b) => {
      if (ui.ytSort === 'vtr') return (b.vtr ?? -1) - (a.vtr ?? -1);
      if (ui.ytSort === 'p100') return (b.p100 ?? -1) - (a.p100 ?? -1);
      if (ui.ytSort === 'ctr') return (b.ctr ?? -1) - (a.ctr ?? -1);
      if (ui.ytSort === 'imp') return (b.imp || 0) - (a.imp || 0);
      return (b.spend || 0) - (a.spend || 0) || (b.imp || 0) - (a.imp || 0);
    });

    // Filtered Unique Video Library
    const fVids = allVideos.filter(v => {
      if (ui.ytCh !== 'ALL' && !(v.channel_types || []).includes(ui.ytCh) && !v.is_manual) return false;
      if (ui.ytStatus === 'ENABLED' && !v.is_enabled) return false;
      if (ui.ytFunnel !== 'ALL' && !(v.funnel || '').startsWith(ui.ytFunnel)) return false;
      if (ui.ytFormat !== 'ALL' && v.format !== ui.ytFormat) return false;
      if (ui.ytAngle !== 'ALL' && v.angle !== ui.ytAngle) return false;
      if (ui.ytQ) {
        const hay = `${v.asset_code} ${v.video_id} ${v.title} ${v.channel_owner} ${v.product} ${v.format} ${v.angle} ${v.hook_note} ${v.notes} ${(v.campaigns || []).map(c => c.campaign).join(' ')}`.toLowerCase();
        if (!hay.includes(ui.ytQ.toLowerCase())) return false;
      }
      return true;
    }).sort((a, b) => {
      if (ui.ytSort === 'vtr') return (b.vtr ?? -1) - (a.vtr ?? -1);
      if (ui.ytSort === 'p100') return (b.p100 ?? -1) - (a.p100 ?? -1);
      if (ui.ytSort === 'ctr') return (b.ctr ?? -1) - (a.ctr ?? -1);
      if (ui.ytSort === 'imp') return (b.imp || 0) - (a.imp || 0);
      return (b.spend || 0) - (a.spend || 0) || (b.imp || 0) - (a.imp || 0);
    });

    // Summary KPIs
    const totSpend = allVideos.reduce((s, v) => s + (v.spend || 0), 0);
    const totImp = allVideos.reduce((s, v) => s + (v.imp || 0), 0);
    const totViews = allVideos.reduce((s, v) => s + (v.views || 0), 0);
    const vtrRows = allVideos.filter(v => v.vtr != null && v.imp >= 10000 && v.p100 != null && !(v.title || '').toLowerCase().includes('pmax video gen'));
    const bestVtr = [...(vtrRows.length ? vtrRows : allVideos.filter(v => v.vtr != null && v.imp >= 5000))].sort((a, b) => (b.vtr || 0) - (a.vtr || 0))[0];
    const notedCnt = allVideos.filter(v => (v.hook_note || v.notes || v.is_manual)).length;

    root.innerHTML = `
      <div class="stack">
        <!-- Top 4 YouTube Video KPIs -->
        <div class="grid-4">
          <div class="kpi-card">
            <div class="kpi-label"><span>YouTube 投放视频素材库</span><span class="pill pill-pos">当前在投 ${YT.enabled_videos_cnt} 条</span></div>
            <div class="kpi-val">${allVideos.length} <span class="muted" style="font-size:13px;font-weight:500">条视频 · ${YT.enabled_links_cnt} 组联动</span></div>
            <div class="kpi-sub">覆盖原生 Video · Demand Gen · PMax 视频素材</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>11–12月视频关联花费</span><span class="pill pill-info">${A.fmtNum(totImp)} 曝光</span></div>
            <div class="kpi-val">${A.fmtUsd(totSpend)}</div>
            <div class="kpi-sub">TrueView 观看 <b>${A.fmtNum(totViews)}</b> 次 · 均 CPV ${totViews > 0 ? '$' + (totSpend / totViews).toFixed(3) : '—'}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>最高观看率 (VTR) 标杆</span><span class="pill pill-pos">${bestVtr ? A.fmtPct(bestVtr.vtr, 1) : '—'}</span></div>
            <div class="kpi-val" style="font-size:16px">${bestVtr ? A.esc(bestVtr.asset_code + ' · ' + bestVtr.title.slice(0, 18)) : '—'}</div>
            <div class="kpi-sub">${bestVtr ? `完播(100%) ${bestVtr.p100 != null ? bestVtr.p100 + '%' : '—'} · 曝光 ${A.fmtNum(bestVtr.imp)}` : '点击下方素材查看四分位留存'}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label"><span>投手灵感沉淀记录</span><span class="pill pill-neutral">本地持久化</span></div>
            <div class="kpi-val">${notedCnt} <span class="muted" style="font-size:13px;font-weight:500">/ ${allVideos.length} 条已写笔记</span></div>
            <div class="kpi-sub">支持记录前5秒钩子、翻拍灵感与 CSV 双向同步</div>
          </div>
        </div>

        <div class="callout">
          <strong>口径与防重复统计提示：</strong>时间窗口 ${A.esc(YT.window_label)}。<b>原生 Video</b> 与 <b>Demand Gen</b> 含真实 TrueView 观看数/VTR/CPV 与 25/50/75/100% 四分位留存；<b>PMax 视频素材组</b>受 Google API 边界限制不含四分位且与 PMax 其他素材共享曝光，请勿跨渠道重复加总作账户总花费。点击任意行可查看高清缩略图、四分位留存曲线并记录灵感笔记。
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">YouTube 视频投放明细 &amp; 可维护灵感素材库</h2>
              <div class="panel-sub">看清「哪个系列在投哪条视频」与「哪类钩子/形式留存和转化最好」，长期沉淀可复用的爆款视频脚本库</div>
            </div>
            <div class="panel-tools">
              <div class="seg-tabs">
                <button class="seg-tab ${ui.ytView === 'map' ? 'active' : ''}" data-ytview="map">系列 → 视频映射 (${fMap.length})</button>
                <button class="seg-tab ${ui.ytView === 'library' ? 'active' : ''}" data-ytview="library">视频灵感库表 (${fVids.length})</button>
                <button class="seg-tab ${ui.ytView === 'gallery' ? 'active' : ''}" data-ytview="gallery">视频画廊预览</button>
              </div>
              <button id="btnAddYtIdea" class="btn btn-sm btn-primary">+ 新增视频灵感</button>
              <button id="btnImportYtCsv" class="btn btn-sm">导入 CSV</button>
              <button id="btnExportYtCsv" class="btn btn-sm">导出 CSV</button>
              <input id="ytCsvInput" type="file" accept=".csv,text/csv" style="display:none" />
            </div>
          </div>

          <div class="panel-body">
            <div class="filter-bar">
              <input id="ytQ" class="input input-xs" style="width:190px" placeholder="搜索视频ID、标题、系列或灵感..." value="${A.esc(ui.ytQ)}" />
              <select id="ytChSel" class="input input-xs">
                <option value="ALL" ${ui.ytCh === 'ALL' ? 'selected' : ''}>全部投放类型</option>
                <option value="VIDEO" ${ui.ytCh === 'VIDEO' ? 'selected' : ''}>原生 YouTube Video</option>
                <option value="DEMAND_GEN" ${ui.ytCh === 'DEMAND_GEN' ? 'selected' : ''}>Demand Gen 需求开发</option>
                <option value="PERFORMANCE_MAX" ${ui.ytCh === 'PERFORMANCE_MAX' ? 'selected' : ''}>PMax 视频素材组</option>
              </select>
              <select id="ytStSel" class="input input-xs">
                <option value="ALL" ${ui.ytStatus === 'ALL' ? 'selected' : ''}>全部投放状态</option>
                <option value="ENABLED" ${ui.ytStatus === 'ENABLED' ? 'selected' : ''}>仅当前启用中</option>
              </select>
              <select id="ytFunSel" class="input input-xs">
                <option value="ALL" ${ui.ytFunnel === 'ALL' ? 'selected' : ''}>全部漏斗层</option>
                <option value="TOF" ${ui.ytFunnel === 'TOF' ? 'selected' : ''}>TOF 种草</option>
                <option value="MOF" ${ui.ytFunnel === 'MOF' ? 'selected' : ''}>MOF 承接</option>
                <option value="BOF" ${ui.ytFunnel === 'BOF' ? 'selected' : ''}>BOF 收割</option>
              </select>
              ${ui.ytView !== 'map' ? `
                <select id="ytFmtSel" class="input input-xs">
                  <option value="ALL">全部视频形式</option>
                  ${YT_FORMATS.map(o => `<option value="${o}" ${ui.ytFormat === o ? 'selected' : ''}>${o}</option>`).join('')}
                </select>
                <select id="ytAngSel" class="input input-xs">
                  <option value="ALL">全部卖点</option>
                  ${YT_ANGLES.map(o => `<option value="${o}" ${ui.ytAngle === o ? 'selected' : ''}>${o}</option>`).join('')}
                </select>
              ` : ''}
              <select id="ytSortSel" class="input input-xs">
                <option value="spend" ${ui.ytSort === 'spend' ? 'selected' : ''}>按花费降序</option>
                <option value="imp" ${ui.ytSort === 'imp' ? 'selected' : ''}>按曝光量降序</option>
                <option value="vtr" ${ui.ytSort === 'vtr' ? 'selected' : ''}>按观看率 VTR 降序</option>
                <option value="p100" ${ui.ytSort === 'p100' ? 'selected' : ''}>按 100% 完播率降序</option>
                <option value="ctr" ${ui.ytSort === 'ctr' ? 'selected' : ''}>按 CTR 降序</option>
              </select>
            </div>

            ${ui.ytView === 'map' ? `
              <div class="table-wrap">
                <table class="dt compact">
                  <thead>
                    <tr>
                      <th>投放广告系列 / 类型 / 漏斗</th>
                      <th style="width:68px">画面</th>
                      <th>视频素材 / YouTube ID</th>
                      <th class="num">花费</th>
                      <th class="num">曝光 / 观看</th>
                      <th class="num">VTR / CPV</th>
                      <th class="num">25%→100%留存</th>
                      <th class="num">CTR / 转化·ROAS</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${fMap.map(r => {
                      const chCls = r.channel_type === 'VIDEO' ? 'pill-neg' : r.channel_type === 'DEMAND_GEN' ? 'pill-warn' : 'pill-info';
                      const qTxt = r.p25 != null ? `${r.p25}% → <b>${r.p100 != null ? r.p100 + '%' : '—'}</b>` : '<span class="muted">PMax无四分位</span>';
                      return `<tr class="clickable" data-open-yt="${A.esc(r.video_id)}">
                        <td style="max-width:240px;white-space:normal">
                          <div style="font-weight:700;font-size:11.5px;line-height:1.35">${A.esc(r.campaign)}</div>
                          <div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap">
                            <span class="pill ${chCls}" style="font-size:9.5px;padding:0 5px">${A.esc(r.channel_type)}</span>
                            <span class="pill pill-neutral" style="font-size:9.5px;padding:0 5px">${A.esc(r.funnel_stage)}</span>
                            ${r.is_enabled ? '<span class="pill pill-pos" style="font-size:9.5px;padding:0 5px">在投</span>' : ''}
                          </div>
                        </td>
                        <td><img src="${A.esc(r.thumb_url)}" alt="" loading="lazy" style="width:64px;height:36px;object-fit:cover;border-radius:4px;border:1px solid var(--border);display:block;background:#0f172a" /></td>
                        <td style="max-width:225px;white-space:normal">
                          <div style="font-weight:600;line-height:1.3">${A.esc(r.title)}</div>
                          <div class="muted mono" style="font-size:10px">${A.esc(r.asset_code)} · ${A.esc(r.video_id)} · ${fmtDur(r.duration_sec)} · ${A.esc(r.channel_owner)}</div>
                          ${r.hook_note ? `<div style="font-size:10.5px;color:var(--brand)">钩子：${A.esc(r.hook_note)}</div>` : ''}
                        </td>
                        <td class="num"><strong>${A.fmtUsd(r.spend)}</strong><div class="muted" style="font-size:10px">${r.active_days}天</div></td>
                        <td class="num">${A.fmtNum(r.imp)}<div class="muted" style="font-size:10px">观 ${A.fmtNum(r.views)}</div></td>
                        <td class="num"><strong>${r.vtr != null ? A.fmtPct(r.vtr, 1) : '—'}</strong><div class="muted" style="font-size:10px">${r.cpv != null ? '$' + r.cpv.toFixed(3) : '—'}</div></td>
                        <td class="num">${qTxt}</td>
                        <td class="num"><strong>${A.fmtPct(r.ctr, 2)}</strong><div class="muted" style="font-size:10px">${r.conv ? `${r.conv}单 · ${A.fmtRoas(r.roas)}` : '种草曝光'}</div></td>
                        <td><button class="btn btn-xs" type="button">详情/记灵感</button></td>
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            ` : ui.ytView === 'library' ? `
              <div class="table-wrap">
                <table class="dt compact">
                  <thead>
                    <tr>
                      <th style="width:74px">素材ID</th>
                      <th style="width:68px">画面</th>
                      <th>视频标题 / 频道 / 关联系列</th>
                      <th>商品 / 漏斗</th>
                      <th>形式 / 卖点</th>
                      <th class="num">花费</th>
                      <th class="num">VTR / CPV</th>
                      <th class="num">25%→100%</th>
                      <th class="num">CTR / 转化</th>
                      <th>钩子与翻拍灵感笔记</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${fVids.map(v => {
                      const qTxt = v.p25 != null ? `${v.p25}% → <b>${v.p100 != null ? v.p100 + '%' : '—'}</b>` : '<span class="muted">—</span>';
                      return `<tr class="clickable" data-open-yt="${A.esc(v.video_id)}">
                        <td class="mono"><strong>${A.esc(v.asset_code)}</strong>${v.is_enabled ? '<div><span class="pill pill-pos" style="font-size:9.5px;padding:0 4px">在投</span></div>' : v.is_manual ? '<div><span class="pill pill-info" style="font-size:9.5px;padding:0 4px">灵感</span></div>' : ''}</td>
                        <td><img src="${A.esc(v.thumb_url)}" alt="" loading="lazy" style="width:64px;height:36px;object-fit:cover;border-radius:4px;border:1px solid var(--border);display:block;background:#0f172a" /></td>
                        <td style="max-width:220px;white-space:normal">
                          <div style="font-weight:700;line-height:1.3">${A.esc(v.title)}</div>
                          <div class="muted" style="font-size:10px">${A.esc(v.channel_owner)} · ${fmtDur(v.duration_sec)} · 投放 <b>${v.camp_cnt || 0}</b> 个系列</div>
                        </td>
                        <td><strong>${A.esc(v.product)}</strong><div style="margin-top:2px"><span class="pill pill-neutral" style="font-size:9.5px;padding:0 5px">${A.esc(v.funnel)}</span></div></td>
                        <td><span class="tag-chip accent">${A.esc(v.format)}</span> <span class="tag-chip">${A.esc(v.angle)}</span></td>
                        <td class="num"><strong>${A.fmtUsd(v.spend)}</strong><div class="muted" style="font-size:10px">${A.fmtNum(v.imp)} 曝</div></td>
                        <td class="num"><strong>${v.vtr != null ? A.fmtPct(v.vtr, 1) : '—'}</strong><div class="muted" style="font-size:10px">${v.cpv != null ? '$' + v.cpv.toFixed(3) : '—'}</div></td>
                        <td class="num">${qTxt}</td>
                        <td class="num">${A.fmtPct(v.ctr, 2)}<div class="muted" style="font-size:10px">${v.conv ? v.conv + '单' : '—'}</div></td>
                        <td style="max-width:190px;white-space:normal;font-size:11px;color:${v.hook_note || v.notes ? 'var(--brand)' : 'var(--ink-3)'}">
                          ${v.hook_note ? `<div><b>钩子：</b>${A.esc(v.hook_note)}</div>` : ''}
                          ${v.notes ? `<div>${A.esc(v.notes)}</div>` : (!v.hook_note ? '点击记录钩子与翻拍灵感 →' : '')}
                        </td>
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            ` : `
              <div class="creative-grid">
                ${fVids.slice(0, 36).map((v, idx) => `
                  <article class="creative-card" data-open-yt="${A.esc(v.video_id)}">
                    <div class="creative-thumb-wrap" style="aspect-ratio:16/9">
                      <img src="${A.esc(v.thumb_url)}" alt="${A.esc(v.title)}" loading="${idx < 9 ? 'eager' : 'lazy'}" />
                      <span class="creative-type-badge">${A.esc(v.asset_code)} · ▶ YT</span>
                      <span class="creative-status-badge ${v.is_enabled ? 'ACTIVE' : 'PAUSED'}">${v.is_enabled ? '在投' : '历史'}</span>
                      ${v.duration_sec ? `<span class="creative-dur-badge">${fmtDur(v.duration_sec)}</span>` : ''}
                    </div>
                    <div class="creative-body">
                      <div style="font-size:11px;font-weight:700;color:var(--brand)">${A.esc(v.product)} · ${A.esc(v.funnel)}</div>
                      <div class="creative-name" title="${A.esc(v.title)}">${A.esc(v.title)}</div>
                      <div class="creative-kpis">
                        <div><div class="ck-lbl">花费</div><div class="ck-val">${A.fmtUsd(v.spend)}</div></div>
                        <div><div class="ck-lbl">VTR</div><div class="ck-val ${(v.vtr || 0) >= 25 ? 'pos' : ''}">${v.vtr != null ? A.fmtPct(v.vtr, 1) : '—'}</div></div>
                        <div><div class="ck-lbl">完播100%</div><div class="ck-val">${v.p100 != null ? A.fmtPct(v.p100, 0) : '—'}</div></div>
                        <div><div class="ck-lbl">关联系列</div><div class="ck-val">${v.camp_cnt || 0}个</div></div>
                      </div>
                      <div class="tag-chips">
                        <span class="tag-chip accent">${A.esc(v.format)}</span>
                        <span class="tag-chip accent">${A.esc(v.angle)}</span>
                        ${(v.channel_types || []).map(ct => `<span class="tag-chip">${A.esc(ct)}</span>`).join('')}
                      </div>
                      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-3);margin-top:auto">
                        <span>${A.esc(v.channel_owner)}</span>
                        <span style="color:var(--brand);font-weight:600">留存/记灵感 →</span>
                      </div>
                    </div>
                  </article>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    // Bind events
    root.querySelectorAll('[data-ytview]').forEach(b => b.addEventListener('click', () => { ui.ytView = b.dataset.ytview; renderYouTube(root, state); }));
    root.querySelector('#ytQ')?.addEventListener('input', e => { ui.ytQ = e.target.value; renderYouTube(root, state); });
    root.querySelector('#ytChSel')?.addEventListener('change', e => { ui.ytCh = e.target.value; renderYouTube(root, state); });
    root.querySelector('#ytStSel')?.addEventListener('change', e => { ui.ytStatus = e.target.value; renderYouTube(root, state); });
    root.querySelector('#ytFunSel')?.addEventListener('change', e => { ui.ytFunnel = e.target.value; renderYouTube(root, state); });
    root.querySelector('#ytFmtSel')?.addEventListener('change', e => { ui.ytFormat = e.target.value; renderYouTube(root, state); });
    root.querySelector('#ytAngSel')?.addEventListener('change', e => { ui.ytAngle = e.target.value; renderYouTube(root, state); });
    root.querySelector('#ytSortSel')?.addEventListener('change', e => { ui.ytSort = e.target.value; renderYouTube(root, state); });
    root.querySelectorAll('[data-open-yt]').forEach(el => el.addEventListener('click', () => {
      const vObj = vidMap[el.dataset.openYt];
      if (vObj) openYouTubeModal(vObj, state, () => renderYouTube(root, state));
    }));
    root.querySelector('#btnAddYtIdea')?.addEventListener('click', () => openAddYtModal(allVideos.length + 1, () => renderYouTube(root, state)));

    // Export CSV
    root.querySelector('#btnExportYtCsv')?.addEventListener('click', () => {
      const header = ['素材ID', 'YouTube_ID', '视频标题', '频道', '所属商品', '漏斗层级', '视频形式', '核心卖点', '花费', '曝光', '观看数', 'VTR(%)', 'CPV($)', '25%留存(%)', '100%完播(%)', 'CTR(%)', '关联系列数', '前5秒钩子拆解', '翻拍与投放灵感笔记', '视频链接'];
      const rows = fVids.map(v => [
        v.asset_code, v.video_id, v.title, v.channel_owner, v.product, v.funnel, v.format, v.angle,
        v.spend ?? 0, v.imp ?? 0, v.views ?? 0, v.vtr ?? '', v.cpv ?? '', v.p25 ?? '', v.p100 ?? '', v.ctr ?? 0,
        v.camp_cnt ?? 0, v.hook_note || '', v.notes || '', v.watch_url,
      ].map(x => `"${String(x ?? '').replace(/"/g, '""')}"`).join(','));
      const blob = new Blob(['\uFEFF' + [header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `DELLA_YouTube_Creative_Inspiration_Library_${state.dateEnd}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
      A.toast('已导出 YouTube 视频素材与灵感库 CSV');
    });

    // Import CSV
    const inp = root.querySelector('#ytCsvInput');
    root.querySelector('#btnImportYtCsv')?.addEventListener('click', () => inp?.click());
    inp?.addEventListener('change', e => {
      const f = e.target.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = parseCsv(String(reader.result || ''));
        const updates = [];
        for (const r of parsed) {
          const vid = (r.YouTube_ID || r.video_id || '').trim();
          if (!vid) continue;
          const patch = {};
          if (r['所属商品']) patch.product = r['所属商品'];
          if (r['漏斗层级']) patch.funnel = r['漏斗层级'];
          if (r['视频形式']) patch.format = r['视频形式'];
          if (r['核心卖点']) patch.angle = r['核心卖点'];
          if (r['前5秒钩子拆解'] != null) patch.hook_note = r['前5秒钩子拆解'];
          if (r['翻拍与投放灵感笔记'] != null) patch.notes = r['翻拍与投放灵感笔记'];
          updates.push({ video_id: vid, patch });
        }
        if (updates.length) {
          bulkSaveNotes(updates);
          renderYouTube(root, state);
        } else A.toast('未在 CSV 中找到有效的 YouTube_ID 列');
      };
      reader.readAsText(f, 'utf-8');
    });
  }

  /* ---------- YouTube Video Detail + Campaign List + Quartile Curve + Inspiration Editor Modal ---------- */
  function openYouTubeModal(v, state, onSaved) {
    const A = DellaApp;
    const hasQ = v.p25 != null;
    const camps = v.campaigns || [];
    const prodOpts = YT_PRODUCTS.includes(v.product) ? YT_PRODUCTS : [v.product, ...YT_PRODUCTS].filter(Boolean);

    const body = `
      <div class="grid-2" style="align-items:start">
        <div class="stack">
          <div style="border-radius:10px;overflow:hidden;border:1px solid var(--border);background:#0f172a;position:relative">
            <img src="${A.esc(v.thumb_url)}" alt="${A.esc(v.title)}" style="width:100%;aspect-ratio:16/9;object-fit:cover;display:block" />
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <span class="pill pill-info">${A.esc(v.asset_code)} · ${A.esc(v.video_id)}</span>
              <span class="pill pill-neutral">时长 ${fmtDur(v.duration_sec)}</span>
              ${v.declared_creator ? '<span class="pill pill-warn">达人付费植入</span>' : ''}
            </div>
            <a href="${A.esc(v.watch_url)}" target="_blank" rel="noopener" class="btn btn-xs btn-primary">在 YouTube 观看原片 ↗</a>
          </div>
          ${v.public_views != null ? `
            <div class="panel" style="padding:10px 12px;font-size:12px;display:flex;justify-content:space-between;color:var(--ink-2)">
              <span>频道：<b>${A.esc(v.channel_owner)}</b></span>
              <span>公开播放 <b>${A.fmtNum(v.public_views)}</b> · 赞 ${A.fmtNum(v.public_likes)} · 评 ${A.fmtNum(v.public_comments)}</span>
            </div>` : ''}

          ${hasQ ? `
            <div class="panel" style="padding:12px">
              <div style="font-size:12.5px;font-weight:700;margin-bottom:4px">原生视频广告 25% → 50% → 75% → 100% 播放留存曲线</div>
              <div id="ytModalQuartile" class="chart-box sm"></div>
            </div>
          ` : `<div class="callout">该视频主要在 PMax 素材组投放，Google Ads API 不提供 PMax 视频四分位留存数据。</div>`}

          ${camps.length ? `
            <div class="panel">
              <div class="panel-head"><h3 class="panel-title">投放该视频的广告系列明细（共 ${camps.length} 个）</h3></div>
              <div class="table-wrap" style="max-height:200px;overflow-y:auto">
                <table class="dt compact">
                  <thead><tr><th>系列名称</th><th>类型 / 漏斗</th><th class="num">花费</th><th class="num">VTR</th><th class="num">CTR</th><th class="num">转化/ROAS</th></tr></thead>
                  <tbody>
                    ${camps.map(c => `<tr>
                      <td style="max-width:190px;white-space:normal"><strong>${A.esc(c.campaign)}</strong></td>
                      <td><span class="pill pill-neutral" style="font-size:9.5px">${A.esc(c.channel_type)}</span> <span class="muted" style="font-size:10px">${A.esc(c.funnel_stage)}</span></td>
                      <td class="num"><strong>${A.fmtUsd(c.spend)}</strong></td>
                      <td class="num">${c.vtr != null ? A.fmtPct(c.vtr, 1) : '—'}</td>
                      <td class="num">${A.fmtPct(c.ctr, 2)}</td>
                      <td class="num">${c.conv ? `${c.conv} / ${A.fmtRoas(c.roas)}` : '—'}</td>
                    </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          ` : ''}
        </div>

        <div class="stack">
          <div class="grid-2" style="gap:8px">
            <div class="kpi-card"><div class="kpi-label">视频关联花费 / 曝光</div><div class="kpi-val" style="font-size:17px">${A.fmtUsd(v.spend)}</div><div class="kpi-sub">曝光 ${A.fmtNum(v.imp)} · 活跃 ${v.active_days || 0} 天</div></div>
            <div class="kpi-card"><div class="kpi-label">TrueView 观看率 / CPV</div><div class="kpi-val" style="font-size:17px">${v.vtr != null ? A.fmtPct(v.vtr, 1) : '—'}</div><div class="kpi-sub">观看 ${A.fmtNum(v.views)} · CPV ${v.cpv != null ? '$' + v.cpv.toFixed(3) : '—'}</div></div>
            <div class="kpi-card"><div class="kpi-label">25% / 100% 完播率</div><div class="kpi-val" style="font-size:17px">${v.p25 != null ? A.fmtPct(v.p25, 1) : '—'} / ${v.p100 != null ? A.fmtPct(v.p100, 1) : '—'}</div><div class="kpi-sub">CPM ${v.cpm != null ? A.fmtUsd(v.cpm, 2) : '—'}</div></div>
            <div class="kpi-card"><div class="kpi-label">点击率 CTR / 归因转化</div><div class="kpi-val" style="font-size:17px">${A.fmtPct(v.ctr, 2)}</div><div class="kpi-sub">点击 ${A.fmtNum(v.clicks)} · ${v.conv ? `${v.conv}单 (ROAS ${A.fmtRoas(v.roas)})` : '品牌种草'}</div></div>
          </div>

          <form id="ytNoteForm" class="panel" style="padding:14px">
            <div style="font-size:13px;font-weight:700;margin-bottom:10px">投手视频灵感库记录（长期沉淀爆款脚本、钩子与翻拍方向）</div>
            <div class="form-grid" style="gap:9px">
              <div>
                <label class="field-label">所属商品</label>
                <select name="product" class="input input-xs" style="width:100%">
                  ${prodOpts.map(o => `<option value="${A.esc(o)}" ${v.product === o ? 'selected' : ''}>${A.esc(o)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="field-label">漏斗定位</label>
                <select name="funnel" class="input input-xs" style="width:100%">
                  ${YT_FUNNELS.map(o => `<option value="${o}" ${v.funnel === o ? 'selected' : ''}>${o}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="field-label">视频形式</label>
                <select name="format" class="input input-xs" style="width:100%">
                  ${YT_FORMATS.map(o => `<option value="${o}" ${v.format === o ? 'selected' : ''}>${o}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="field-label">核心卖点</label>
                <select name="angle" class="input input-xs" style="width:100%">
                  ${YT_ANGLES.map(o => `<option value="${o}" ${v.angle === o ? 'selected' : ''}>${o}</option>`).join('')}
                </select>
              </div>
              <div style="grid-column:span 2">
                <label class="field-label">前 5 秒钩子拆解（为什么能留住观众 / 为何跳过率高）</label>
                <input name="hook_note" class="input input-xs" style="width:100%" value="${A.esc(v.hook_note || '')}" placeholder="例：开场直击夏天电费账单痛点+实拍电表对比，25%留存高达97%..." />
              </div>
              <div style="grid-column:span 2">
                <label class="field-label">投手复盘与下期灵感 / 翻拍建议</label>
                <textarea name="notes" class="input" style="height:82px;padding:8px;resize:vertical" placeholder="例：适合剪辑成 15s Shorts 放进 Demand Gen TOF 测新受众，并复用到 Meta UGC...">${A.esc(v.notes || '')}</textarea>
              </div>
            </div>
            <div style="margin-top:12px;display:flex;justify-content:space-between;gap:8px">
              ${v.is_manual ? `<button type="button" id="btnDelManualYt" class="btn btn-sm" style="color:var(--neg)">删除自建灵感</button>` : '<span></span>'}
              <button type="submit" class="btn btn-primary btn-sm">保存视频灵感记录</button>
            </div>
          </form>
        </div>
      </div>
    `;

    A.openModal(
      `${v.asset_code} · ${v.title}`,
      `YouTube ID: ${v.video_id} · 频道：${v.channel_owner} · 关联 ${camps.length} 个广告系列`,
      body,
      el => {
        if (hasQ) {
          DellaCharts.renderQuartileRetention('ytModalQuartile', v);
        }
        el.querySelector('#ytNoteForm')?.addEventListener('submit', e => {
          e.preventDefault();
          const fd = new FormData(e.target);
          saveNote(v.video_id, {
            product: String(fd.get('product') || ''),
            funnel: String(fd.get('funnel') || ''),
            format: String(fd.get('format') || ''),
            angle: String(fd.get('angle') || ''),
            hook_note: String(fd.get('hook_note') || '').trim(),
            notes: String(fd.get('notes') || '').trim(),
          });
          A.closeModal();
          if (onSaved) onSaved();
        });
        el.querySelector('#btnDelManualYt')?.addEventListener('click', () => {
          deleteManualVideo(v.video_id);
          A.closeModal();
          if (onSaved) onSaved();
        });
      }
    );
  }

  /* ---------- Add New YouTube Video Inspiration Modal ---------- */
  function openAddYtModal(nextIdx, onAdded) {
    const A = DellaApp;
    const defCode = `DL-YT${String(nextIdx).padStart(3, '0')}`;
    const body = `
      <form id="addYtForm" class="stack">
        <div class="callout">登记新上线或竞品/达人参考 YouTube 视频链接，粘贴完整 YouTube 链接即可自动解析缩略图并沉淀至团队视频灵感库。</div>
        <div class="form-grid" style="gap:10px">
          <div><label class="field-label">素材ID</label><input name="asset_code" class="input input-xs" style="width:100%" value="${defCode}" required /></div>
          <div><label class="field-label">YouTube 链接或 11 位 Video ID</label><input name="url_or_id" class="input input-xs" style="width:100%" placeholder="https://www.youtube.com/watch?v=..." required /></div>
          <div style="grid-column:span 2"><label class="field-label">视频标题 / 灵感主题</label><input name="title" class="input input-xs" style="width:100%" placeholder="例：竞品 Senville 车库 DIY 安装 30s 实拍参考" required /></div>
          <div><label class="field-label">所属商品</label><select name="product" class="input input-xs" style="width:100%">${YT_PRODUCTS.map(o => `<option>${o}</option>`).join('')}</select></div>
          <div><label class="field-label">漏斗层级</label><select name="funnel" class="input input-xs" style="width:100%">${YT_FUNNELS.map(o => `<option>${o}</option>`).join('')}</select></div>
          <div><label class="field-label">视频形式</label><select name="format" class="input input-xs" style="width:100%">${YT_FORMATS.map(o => `<option>${o}</option>`).join('')}</select></div>
          <div><label class="field-label">核心卖点</label><select name="angle" class="input input-xs" style="width:100%">${YT_ANGLES.map(o => `<option>${o}</option>`).join('')}</select></div>
          <div style="grid-column:span 2"><label class="field-label">前 5 秒钩子拆解</label><input name="hook_note" class="input input-xs" style="width:100%" placeholder="开场视觉钩子 / 台词痛点..." /></div>
          <div style="grid-column:span 2"><label class="field-label">翻拍与投放灵感笔记</label><textarea name="notes" class="input" style="height:70px;padding:8px"></textarea></div>
        </div>
        <div style="display:flex;justify-content:flex-end"><button type="submit" class="btn btn-primary btn-sm">加入视频灵感库</button></div>
      </form>
    `;
    A.openModal('新增 YouTube 视频灵感素材', '本地保存，可随时导出 CSV 与剪辑/创意团队共享', body, el => {
      el.querySelector('#addYtForm')?.addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const raw = String(fd.get('url_or_id') || '').trim();
        const m = raw.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/) || raw.match(/^([A-Za-z0-9_-]{11})$/);
        const vid = m ? m[1] : ('idea_' + Date.now());
        addManualVideo({
          asset_code: String(fd.get('asset_code') || defCode).trim(),
          video_id: vid,
          title: String(fd.get('title') || '').trim(),
          channel_owner: '投手灵感库录入',
          duration_sec: null,
          is_enabled: false,
          is_manual: true,
          spend: 0, imp: 0, clicks: 0, ctr: 0, views: 0, vtr: null, cpv: null, cpm: null,
          conv: 0, conv_val: 0, roas: null, p25: null, p50: null, p75: null, p100: null,
          active_days: 0, channel_types: ['INSPIRATION'], camp_cnt: 0, campaigns: [],
          thumb_url: m ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : '',
          watch_url: m ? `https://www.youtube.com/watch?v=${vid}` : raw,
          product: String(fd.get('product') || ''),
          funnel: String(fd.get('funnel') || ''),
          format: String(fd.get('format') || ''),
          angle: String(fd.get('angle') || ''),
          hook_note: String(fd.get('hook_note') || '').trim(),
          notes: String(fd.get('notes') || '').trim(),
        });
        A.closeModal();
        if (onAdded) onAdded();
      });
    });
  }

  /* ==========================================================================
     VIEW 2: 04 Google Ads 全漏斗结构分析（TOF / MOF / BOF）
     ========================================================================== */
  function renderFunnel(root, state) {
    const A = DellaApp;
    const F = state.data?.google?.funnel;
    if (!F) {
      root.innerHTML = `<div class="callout warn">当前数据包尚未包含漏斗分层数据。</div>`;
      return;
    }

    const stages = F.stages || [];
    const matrix = F.stage_channel_matrix || [];
    const daily = F.daily_trend || [];
    const allCamps = F.campaigns || [];

    const tof = stages.find(s => s.stage === 'TOF') || {};
    const mof = stages.find(s => s.stage === 'MOF') || {};
    const bof = stages.find(s => s.stage === 'BOF') || {};

    const fCamps = allCamps.filter(c => {
      if (ui.funnelStage !== 'ALL' && c.funnel_stage !== ui.funnelStage) return false;
      if (ui.funnelCh !== 'ALL' && c.channel !== ui.funnelCh) return false;
      if (ui.funnelQ && !c.name.toLowerCase().includes(ui.funnelQ.toLowerCase())) return false;
      return true;
    });

    const stageColors = { TOF: '#d97706', MOF: '#2563eb', BOF: '#059669' };
    const stageWidths = { TOF: 100, MOF: 78, BOF: 58 };

    root.innerHTML = `
      <div class="stack">
        <!-- Funnel Health Diagnosis Callout -->
        <div class="callout ${(tof.spend_share || 0) < 12 ? 'warn' : 'pos'}">
          <strong>DELLA Google 全漏斗结构健康度诊断（12月MTD）：</strong>
          当前三层花费配比为 <b>TOF 拉新 ${A.fmtPct(tof.spend_share, 1)}</b> · <b>MOF 承接 ${A.fmtPct(mof.spend_share, 1)}</b> · <b>BOF 收割 ${A.fmtPct(bof.spend_share, 1)}</b>。
          ${(mof.avg_bud_lost_is || 0) >= 15 ? `核心增长卡点在 <b>MOF 承接层</b>（ROAS 达 <b>${A.fmtRoas(mof.roas)}</b>，但平均预算损失 IS 高达 <b>${A.fmtPct(mof.avg_bud_lost_is, 1)}</b>，加预算立即可释出增量）；` : ''}
          ${(tof.spend_share || 0) < 15 ? `同时 <b>TOF 种草占比偏轻（${A.fmtPct(tof.spend_share, 1)}）</b>，建议将高 VTR / 高完播 YouTube 视频维持 15%–20% 拉新占比，持续为 BOF 品牌词蓄水。` : `TOF 种草蓄水与 BOF 收割配比均衡。`}
        </div>

        <!-- Visual 3-Tier Funnel Architecture Cards (Clickable Filter!) -->
        <div class="grid-3">
          ${stages.map(s => {
            const active = ui.funnelStage === s.stage;
            const col = stageColors[s.stage] || '#2563eb';
            return `<div class="kpi-card" style="cursor:pointer;border-top:4px solid ${col};${active ? 'box-shadow:0 0 0 2px var(--brand-soft);border-color:var(--brand);' : ''}" data-pick-fstage="${s.stage}">
              <div class="kpi-label">
                <strong style="font-size:13.5px;color:var(--ink-1)">${A.esc(s.label)}</strong>
                <span class="pill pill-neutral">占花费 ${A.fmtPct(s.spend_share, 1)}</span>
              </div>
              <div style="margin:8px 0 6px;height:10px;background:var(--bg-muted);border-radius:99px;overflow:hidden">
                <div style="width:${stageWidths[s.stage]}%;height:100%;background:${col};border-radius:99px;opacity:0.85"></div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:baseline;margin:4px 0">
                <span style="font-size:21px;font-weight:700">${A.fmtUsd(s.spend)}</span>
                <span style="font-size:15px;font-weight:700;color:${s.roas >= 5 ? 'var(--pos)' : 'var(--ink-1)'}">ROAS ${A.fmtRoas(s.roas)}</span>
              </div>
              <div class="muted" style="font-size:11.5px;margin-bottom:8px;min-height:32px">${A.esc(s.desc)}</div>
              <div style="border-top:1px solid var(--border);padding-top:7px;font-size:11.5px;display:flex;flex-direction:column;gap:3px;color:var(--ink-2)">
                <div style="display:flex;justify-content:space-between"><span>曝光 / 点击 / CTR</span><strong class="mono">${A.fmtNum(s.imp)} / ${A.fmtNum(s.clicks)} (${A.fmtPct(s.ctr, 2)})</strong></div>
                <div style="display:flex;justify-content:space-between"><span>转化 / CPA / CPC</span><strong class="mono">${A.fmtNum(s.conv, 1)} / ${s.cpa != null ? A.fmtUsd(s.cpa) : '—'} / ${s.cpc != null ? A.fmtUsd(s.cpc, 2) : '—'}</strong></div>
                <div style="display:flex;justify-content:space-between"><span>预算损失 IS / 排名损失 IS</span><strong class="mono ${(s.avg_bud_lost_is || 0) >= 15 ? 'neg' : ''}">${s.avg_bud_lost_is != null ? A.fmtPct(s.avg_bud_lost_is, 1) : '—'} / ${s.avg_rank_lost_is != null ? A.fmtPct(s.avg_rank_lost_is, 1) : '—'}</strong></div>
                <div style="display:flex;justify-content:space-between"><span>系列数 / 启用中</span><span><b>${s.camp_cnt}</b> 个（启用 ${s.enabled_cnt}）</span></div>
              </div>
            </div>`;
          }).join('')}
        </div>

        <!-- Stacked Daily Funnel Trend + Stage x Channel Cross Matrix -->
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">12 月每日 TOF / MOF / BOF 花费结构堆叠趋势</h2>
                <div class="panel-sub">监控大促与常态期拉新种草（TOF）与品牌收割（BOF）的预算配比波动</div>
              </div>
            </div>
            <div class="panel-body"><div id="gFunnelTrendChart" class="chart-box"></div></div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">漏斗层级 × 广告渠道（Channel Type）交叉结构</h2>
                <div class="panel-sub">核对每层漏斗由哪些渠道承载及各自的边际回报</div>
              </div>
            </div>
            <div class="table-wrap">
              <table class="dt compact">
                <thead><tr><th>漏斗层</th><th>渠道类型</th><th class="num">系列数</th><th class="num">12月花费</th><th class="num">占比</th><th class="num">曝光</th><th class="num">CTR</th><th class="num">转化</th><th class="num">ROAS</th></tr></thead>
                <tbody>
                  ${matrix.map(m => {
                    const stCls = m.stage === 'BOF' ? 'pill-pos' : m.stage === 'MOF' ? 'pill-info' : 'pill-warn';
                    return `<tr>
                      <td><span class="pill ${stCls}" style="font-size:10px">${m.stage}</span></td>
                      <td><strong>${A.esc(m.channel)}</strong></td>
                      <td class="num">${m.camps}</td>
                      <td class="num"><strong>${A.fmtUsd(m.spend)}</strong></td>
                      <td class="num">${A.fmtPct(m.spend_share, 1)}</td>
                      <td class="num">${A.fmtNum(m.imp)}</td>
                      <td class="num">${A.fmtPct(m.ctr, 2)}</td>
                      <td class="num">${A.fmtNum(m.conv, 1)}</td>
                      <td class="num ${m.roas >= 5 ? 'pos' : ''}"><strong>${A.fmtRoas(m.roas)}</strong></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Full Funnel Campaign Breakdown Table -->
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">全漏斗系列明细与展示份额瓶颈表（${fCamps.length} 个系列）</h2>
              <div class="panel-sub">官方漏斗标签取自全渠道账本，未命名系列按渠道与品牌角色透明补齐（标明「官方标记」或「规则补齐」）</div>
            </div>
            <div class="panel-tools">
              <input id="gFunQ" class="input input-xs" style="width:170px" placeholder="搜索系列名..." value="${A.esc(ui.funnelQ)}" />
              <select id="gFunStageSel" class="input input-xs">
                <option value="ALL" ${ui.funnelStage === 'ALL' ? 'selected' : ''}>全部漏斗层</option>
                <option value="TOF" ${ui.funnelStage === 'TOF' ? 'selected' : ''}>仅 TOF 种草层</option>
                <option value="MOF" ${ui.funnelStage === 'MOF' ? 'selected' : ''}>仅 MOF 承接层</option>
                <option value="BOF" ${ui.funnelStage === 'BOF' ? 'selected' : ''}>仅 BOF 收割层</option>
              </select>
              <select id="gFunChSel" class="input input-xs">
                <option value="ALL" ${ui.funnelCh === 'ALL' ? 'selected' : ''}>全部渠道类型</option>
                ${Array.from(new Set(allCamps.map(c => c.channel))).map(ch => `<option value="${ch}" ${ui.funnelCh === ch ? 'selected' : ''}>${ch}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="dt compact">
              <thead>
                <tr>
                  <th>漏斗层</th>
                  <th>广告系列</th>
                  <th>渠道 / 状态</th>
                  <th class="num">12月花费</th>
                  <th class="num">转化 / ROAS</th>
                  <th class="num">Search IS</th>
                  <th class="num">预算损失 IS</th>
                  <th class="num">排名损失 IS</th>
                  <th class="num">绝对页首%</th>
                  <th class="num">关联视频</th>
                </tr>
              </thead>
              <tbody>
                ${fCamps.map(c => {
                  const stCls = c.funnel_stage === 'BOF' ? 'pill-pos' : c.funnel_stage === 'MOF' ? 'pill-info' : 'pill-warn';
                  return `<tr>
                    <td><span class="pill ${stCls}" style="font-size:10px">${c.funnel_stage}</span><div class="muted" style="font-size:9.5px">${A.esc(c.funnel_source)}</div></td>
                    <td style="max-width:250px;white-space:normal"><strong>${A.esc(c.name)}</strong></td>
                    <td><span class="pill pill-neutral" style="font-size:9.5px">${A.esc(c.channel)}</span> <span class="muted" style="font-size:10px">${c.status === 'ENABLED' ? '启用' : '暂停'}</span></td>
                    <td class="num"><strong>${A.fmtUsd(c.spend)}</strong></td>
                    <td class="num"><strong>${A.fmtRoas(c.roas)}</strong><div class="muted" style="font-size:10px">${A.fmtNum(c.conv, 1)} 单</div></td>
                    <td class="num">${c.search_is != null ? A.fmtPct(c.search_is, 1) : '—'}</td>
                    <td class="num ${(c.budget_lost_is || 0) >= 15 ? 'neg' : ''}"><strong>${c.budget_lost_is != null ? A.fmtPct(c.budget_lost_is, 1) : '—'}</strong></td>
                    <td class="num ${(c.rank_lost_is || 0) >= 50 ? 'neg' : ''}">${c.rank_lost_is != null ? A.fmtPct(c.rank_lost_is, 1) : '—'}</td>
                    <td class="num">${c.abs_top_pct != null ? A.fmtPct(c.abs_top_pct, 1) : '—'}</td>
                    <td class="num">${c.video_cnt > 0 ? `<button class="btn btn-xs" data-goto-yt-camp="${A.esc(c.name.slice(0, 18))}">${c.video_cnt} 视频 →</button>` : '<span class="muted">—</span>'}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    DellaCharts.renderStackedFunnelTrend('gFunnelTrendChart', daily);

    root.querySelectorAll('[data-pick-fstage]').forEach(c => c.addEventListener('click', () => {
      ui.funnelStage = ui.funnelStage === c.dataset.pickFstage ? 'ALL' : c.dataset.pickFstage;
      renderFunnel(root, state);
    }));
    root.querySelector('#gFunQ')?.addEventListener('input', e => { ui.funnelQ = e.target.value; renderFunnel(root, state); });
    root.querySelector('#gFunStageSel')?.addEventListener('change', e => { ui.funnelStage = e.target.value; renderFunnel(root, state); });
    root.querySelector('#gFunChSel')?.addEventListener('change', e => { ui.funnelCh = e.target.value; renderFunnel(root, state); });
    root.querySelectorAll('[data-goto-yt-camp]').forEach(btn => btn.addEventListener('click', () => {
      ui.ytView = 'map';
      ui.ytQ = btn.dataset.gotoYtCamp;
      A.nav('google', 'g_youtube');
    }));
  }

  return { renderYouTube, renderFunnel };
})();
