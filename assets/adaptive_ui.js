/* Destination Path – Giao diện Đồ thị Tri thức (Knowledge Graph), Mind Map Cấu trúc,
   Gia sư AI (AI Tutor), Đề luyện Thích ứng, Xưởng lắp câu (Sentence Builder),
   Ứng dụng thực tế & Thẻ SRS Ngữ pháp.
   Tích hợp mượt với app.js qua window.DP mà không làm thay đổi bất kỳ chức năng cũ nào. */
(function () {
  'use strict';
  var DP = window.DP;
  if (!DP || !DP.AI) return;
  var AI = DP.AI, G = AI.DATA, S = DP.S, esc = DP.esc, rich = DP.rich, $ = DP.$, $all = DP.$all, norm = DP.norm, toast = DP.toast;

  function parseQuery(qs) {
    var out = {};
    String(qs || '').replace(/^\?/, '').split('&').forEach(function (p) {
      if (!p) return;
      var kv = p.split('=');
      out[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
    });
    return out;
  }

  function statusLabel(st) {
    return {
      mastered: ['Làm chủ', 'done'],
      learning: ['Đang học', 'g'],
      weak: ['Cần củng cố', 'v'],
      decayed: ['Cần ôn lại', 'v'],
      ready: ['Sẵn sàng học', 'g'],
      prereq_needed: ['Nên học B2 trước', 'v'],
      unstarted: ['Chưa học', 'g']
    }[st] || ['Sẵn sàng', 'g'];
  }

  function statusColor(st) {
    return {
      mastered: 'var(--ok)',
      learning: 'var(--accent)',
      weak: 'var(--bad)',
      decayed: 'var(--warn)',
      ready: 'var(--muted)',
      prereq_needed: 'var(--muted)'
    }[st] || 'var(--muted)';
  }

  // =========================================================================
  // 1. TRANG ĐỒ THỊ TRI THỨC & MIND MAP NGỮ PHÁP (#/map)
  // =========================================================================
  function mapPage(sub, uidParam) {
    var main = $('#main');
    var hashRaw = location.hash.replace(/^#\/map\/?/, '');
    var qIdx = hashRaw.indexOf('?');
    var query = qIdx >= 0 ? parseQuery(hashRaw.slice(qIdx + 1)) : {};
    var viewMode = (sub && sub.split('?')[0] === 'mindmap') ? 'mindmap' : (query.view === 'mindmap' ? 'mindmap' : 'graph');
    var selectedId = (uidParam && uidParam.split('?')[0]) || query.focus || (AI.getRecommendations()[0] && AI.getRecommendations()[0].unit) || 'b2-09';
    if (!G.UNIT_META[selectedId]) selectedId = 'b2-09';

    var filter = 'all', domFilter = 'all', zoom = 1;

    function drawShell() {
      var sum = AI.getLearnerSummary();
      main.innerHTML =
        '<div class="crumbs"><a href="#/">Trang chủ</a> › Sơ đồ Ngữ pháp AI</div>' +
        '<div class="row" style="justify-content:space-between;align-items:flex-end">' +
          '<div><h1>🗺️ Đồ thị Tri thức & Mind Map Ngữ pháp B2 → C2</h1>' +
          '<p class="muted" style="margin-bottom:6px">Trực quan hóa toàn bộ <b>27 Unit ngữ pháp</b>, mối liên hệ nền tảng – biến đổi câu và mức độ làm chủ thực tế của riêng bạn.</p></div>' +
          '<div class="row"><span class="ai-pill">🧭 ' + esc(sum.estBand) + '</span></div>' +
        '</div>' +
        '<div class="tabs" role="tablist">' +
          '<button role="tab" class="' + (viewMode === 'graph' ? 'on' : '') + '" data-v="graph">🕸️ Đồ thị Tri thức B2 → C2 (27 Unit)</button>' +
          '<button role="tab" class="' + (viewMode === 'mindmap' ? 'on' : '') + '" data-v="mindmap">🧠 Mind Map Cấu trúc Chi tiết</button>' +
        '</div>' +
        '<div id="mapBody"></div>';

      $all('[data-v]', main).forEach(function (b) {
        b.onclick = function () { viewMode = b.dataset.v; drawShell(); };
      });
      if (viewMode === 'mindmap') renderUnitMindMap($('#mapBody'), selectedId, true);
      else renderKnowledgeGraph($('#mapBody'));
    }

    function renderKnowledgeGraph(box) {
      var allStats = AI.GRAMMAR_UNITS.map(function (u) { return AI.getUnitStats(u.id); });
      var byId = {}; allStats.forEach(function (s) { byId[s.id] = s; });

      function visible(st) {
        if (domFilter !== 'all' && st.meta.domain !== domFilter) return false;
        if (filter === 'b2') return st.unit.level === 'b2';
        if (filter === 'c1c2') return st.unit.level === 'c1c2';
        if (filter === 'weak') return st.status === 'weak' || st.status === 'decayed' || st.activeWrong > 0;
        if (filter === 'bridge') return (st.unit.level === 'b2' && st.mastery >= 65) || st.unit.level === 'c1c2';
        return true;
      }

      var NW = 156, NH = 64;
      var edgesSvg = G.EDGES.map(function (e, idx) {
        var a = G.UNIT_META[e.from], b = G.UNIT_META[e.to];
        if (!a || !b) return '';
        var x1 = a.x + NW / 2, y1 = a.y;
        var x2 = b.x - NW / 2, y2 = b.y;
        if (Math.abs(a.x - b.x) < 40) {
          x1 = a.x; y1 = a.y + (b.y > a.y ? NH / 2 : -NH / 2);
          x2 = b.x; y2 = b.y + (b.y > a.y ? -NH / 2 : NH / 2);
        } else if (a.x > b.x) {
          x1 = a.x - NW / 2; x2 = b.x + NW / 2;
        }
        var dx = Math.max(45, Math.abs(x2 - x1) * 0.45);
        var d = Math.abs(a.x - b.x) < 40
          ? ('M' + x1 + ',' + y1 + ' C' + (x1 + 36) + ',' + ((y1 + y2) / 2) + ' ' + (x2 + 36) + ',' + ((y1 + y2) / 2) + ' ' + x2 + ',' + y2)
          : ('M' + x1 + ',' + y1 + ' C' + (x1 + (a.x <= b.x ? dx : -dx)) + ',' + y1 + ' ' + (x2 + (a.x <= b.x ? -dx : dx)) + ',' + y2 + ' ' + x2 + ',' + y2);
        var rel = e.from === selectedId || e.to === selectedId;
        var showBoth = visible(byId[e.from]) && visible(byId[e.to]);
        var cls = 'kg-edge ' + e.type + (rel ? ' hi' : '') + (!showBoth ? ' dim' : '');
        var marker = e.type === 'prereq' ? 'url(#arr-p)' : e.type === 'transform' ? 'url(#arr-t)' : 'url(#arr-e)';
        return '<path class="' + cls + '" data-from="' + e.from + '" data-to="' + e.to + '" d="' + d + '" marker-end="' + marker + '"><title>' + esc(e.label) + '</title></path>';
      }).join('');

      var nodesSvg = allStats.map(function (st) {
        var m = st.meta, u = st.unit, vis = visible(st);
        var x = m.x - NW / 2, y = m.y - NH / 2;
        var isSel = st.id === selectedId;
        var pctText = st.practiced ? (st.mastery + '%') : (u.level === 'b2' ? 'Mới' : (st.prereqMet ? 'Mở' : 'Khóa mềm'));
        var barW = Math.round((NW - 20) * (st.mastery / 100));
        var shortTitle = u.titleVi.length > 21 ? u.titleVi.slice(0, 20) + '…' : u.titleVi;
        return '<g class="kg-node st-' + st.status + (isSel ? ' sel' : '') + (vis ? '' : ' dim') + '" data-uid="' + st.id + '" transform="translate(' + x + ',' + y + ')" tabindex="0" role="button" aria-label="' + esc(u.level.toUpperCase() + ' Unit ' + u.no + ' ' + u.titleVi) + '">' +
          '<rect class="box" width="' + NW + '" height="' + NH + '"></rect>' +
          '<rect x="10" y="49" width="' + (NW - 20) + '" height="5" rx="2.5" fill="var(--surface-2)"></rect>' +
          (barW > 0 ? '<rect x="10" y="49" width="' + barW + '" height="5" rx="2.5" fill="' + statusColor(st.status) + '"></rect>' : '') +
          '<circle cx="16" cy="16" r="5" fill="' + st.domain.color + '"></circle>' +
          '<text x="26" y="20" class="nd-lv">' + esc((u.level === 'b2' ? 'B2' : 'C1–C2') + ' · U' + u.no) + '</text>' +
          '<text x="' + (NW - 10) + '" y="20" text-anchor="end" class="nd-pct">' + esc(pctText) + '</text>' +
          '<text x="10" y="39" class="nd-title">' + esc(shortTitle) + '</text>' +
        '</g>';
      }).join('');

      box.innerHTML =
        '<div class="filters" style="align-items:center">' +
          [['all', 'Tất cả (27)'], ['weak', '⚠️ Cần củng cố'], ['bridge', '🚀 Cầu nối B2→C1'], ['b2', '📘 B2 (14)'], ['c1c2', '📕 C1–C2 (13)']].map(function (f) {
            return '<button class="chip' + (filter === f[0] ? ' on' : '') + '" data-f="' + f[0] + '">' + f[1] + '</button>';
          }).join('') +
          '<select id="domSel" class="chip" aria-label="Lọc theo cụm chuyên đề" style="padding:5px 10px">' +
            '<option value="all">📂 Mọi cụm chuyên đề (11)</option>' +
            G.DOMAINS.map(function (d) { return '<option value="' + d.id + '"' + (domFilter === d.id ? ' selected' : '') + '>' + d.icon + ' ' + esc(d.short) + '</option>'; }).join('') +
          '</select>' +
        '</div>' +
        '<div class="kg-wrap">' +
          '<div class="kg-stage">' +
            '<div class="kg-toolbar">' +
              '<div class="kg-legend">' +
                '<span><i class="kg-dot" style="background:var(--ok)"></i>Làm chủ (≥82%)</span>' +
                '<span><i class="kg-dot" style="background:var(--accent)"></i>Đang học</span>' +
                '<span><i class="kg-dot" style="background:var(--bad)"></i>Cần củng cố</span>' +
                '<span>── Cầu nối B2→C1</span>' +
                '<span>┄┄ Biến đổi đề thi</span>' +
              '</div>' +
              '<div class="row" style="gap:4px">' +
                '<button class="btn ghost sm" type="button" id="zOut" aria-label="Thu nhỏ">−</button>' +
                '<button class="btn ghost sm" type="button" id="zReset">100%</button>' +
                '<button class="btn ghost sm" type="button" id="zIn" aria-label="Phóng to">＋</button>' +
              '</div>' +
            '</div>' +
            '<div class="kg-viewport" id="kgVp">' +
              '<svg class="kg-svg" id="kgSvg" viewBox="0 0 1100 695" style="width:' + Math.round(zoom * 100) + '%">' +
                '<defs>' +
                  '<marker id="arr-p" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)"/></marker>' +
                  '<marker id="arr-e" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--muted)"/></marker>' +
                  '<marker id="arr-t" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--warn)"/></marker>' +
                '</defs>' +
                '<text x="120" y="26" text-anchor="middle" font-size="12" font-weight="800" fill="var(--muted)">TRỤC THỜI GIAN & DANH TỪ (B2)</text>' +
                '<text x="350" y="26" text-anchor="middle" font-size="12" font-weight="800" fill="var(--muted)">NÂNG CẤP C1–C2</text>' +
                '<text x="560" y="26" text-anchor="middle" font-size="12" font-weight="800" fill="var(--muted)">CẤU TRÚC CỐT LÕI (B2)</text>' +
                '<text x="770" y="26" text-anchor="middle" font-size="12" font-weight="800" fill="var(--muted)">BIẾN ĐỔI C1–C2</text>' +
                '<text x="980" y="26" text-anchor="middle" font-size="12" font-weight="800" fill="var(--muted)">ĐẢO NGỮ & MỆNH ĐỀ PHỨC</text>' +
                '<g id="kgEdges">' + edgesSvg + '</g>' +
                '<g id="kgNodes">' + nodesSvg + '</g>' +
              '</svg>' +
            '</div>' +
          '</div>' +
          '<aside class="card kg-inspector" id="kgInsp"></aside>' +
        '</div>';

      function drawInspector() {
        var st = byId[selectedId];
        if (!st) return;
        var u = st.unit, m = st.meta, sl = statusLabel(st.status);
        var incoming = G.EDGES.filter(function (e) { return e.to === st.id; });
        var outgoing = G.EDGES.filter(function (e) { return e.from === st.id; });

        $('#kgInsp').innerHTML =
          '<div class="row" style="justify-content:space-between">' +
            '<span class="badge ' + sl[1] + '">' + sl[0] + '</span>' +
            '<span class="small muted">' + esc(st.domain.icon + ' ' + st.domain.short) + '</span>' +
          '</div>' +
          '<h2 style="margin:8px 0 2px">' + esc((u.level === 'b2' ? 'B2' : 'C1–C2') + ' · Unit ' + u.no + ': ' + u.titleVi) + '</h2>' +
          '<p class="small muted" style="margin:0 0 10px">' + esc(u.title) + '</p>' +
          '<div class="kpis" style="margin-bottom:12px">' +
            '<div class="kpi"><b style="font-size:1.2rem">' + st.mastery + '%</b><span>Làm chủ</span></div>' +
            '<div class="kpi"><b style="font-size:1.2rem">' + (st.practiced ? st.retention + '%' : '—') + '</b><span>Độ nhớ</span></div>' +
            '<div class="kpi"><b style="font-size:1.2rem">' + st.activeWrong + '</b><span>Câu sai</span></div>' +
          '</div>' +
          (m.formula ? '<div class="small" style="margin-bottom:8px"><b>📐 Công thức cốt lõi:</b><br><code>' + esc(m.formula) + '</code></div>' : '') +
          (m.trapWrong ? '<div class="ai-contrast" style="font-size:.86rem"><div class="bad-line">✘ ' + esc(m.trapWrong) + '</div><div class="ok-line">✔ ' + esc(m.trapRight) + '</div></div>' : '') +
          (incoming.length ? '<div class="small" style="margin-top:10px"><b>⬅️ Kiến thức nền tảng liên quan:</b><ul style="margin:4px 0 8px;padding-left:1.2em">' +
            incoming.map(function (e) {
              var fu = AI.BY_ID[e.from];
              return '<li><a href="#/map?focus=' + e.from + '" data-jump="' + e.from + '"><b>' + esc((fu ? fu.level.toUpperCase() + ' U' + fu.no : e.from)) + '</b></a>: ' + esc(e.label) + '</li>';
            }).join('') + '</ul></div>' : '') +
          (outgoing.length ? '<div class="small" style="margin-top:8px"><b>➡️ Mở khóa & Biến đổi nâng cao:</b><ul style="margin:4px 0 10px;padding-left:1.2em">' +
            outgoing.map(function (e) {
              var tu = AI.BY_ID[e.to];
              return '<li><a href="#/map?focus=' + e.to + '" data-jump="' + e.to + '"><b>' + esc((tu ? tu.level.toUpperCase() + ' U' + tu.no : e.to)) + '</b></a>: ' + esc(e.label) + '</li>';
            }).join('') + '</ul></div>' : '') +
          '<div class="stack" style="margin-top:12px">' +
            '<button class="btn" type="button" id="openMm" style="width:100%">🧠 Mở Mind Map Cấu trúc (' + (u.lesson || []).length + ' nhánh)</button>' +
            '<div class="row" style="gap:8px">' +
              '<a class="btn ghost sm" style="flex:1" href="#/tutor/drill?mode=unit&unit=' + u.id + '">🎯 Luyện thích ứng</a>' +
              '<a class="btn ghost sm" style="flex:1" href="#/unit/' + u.id + '">📖 Vào Unit</a>' +
            '</div>' +
          '</div>';

        $('#openMm').onclick = function () { viewMode = 'mindmap'; drawShell(); };
        $all('[data-jump]', $('#kgInsp')).forEach(function (a) {
          a.onclick = function (ev) { ev.preventDefault(); selectNode(a.dataset.jump); };
        });
      }

      function selectNode(uid) {
        selectedId = uid;
        $all('.kg-node', box).forEach(function (g) { g.classList.toggle('sel', g.dataset.uid === uid); });
        $all('.kg-edge', box).forEach(function (p) {
          p.classList.toggle('hi', p.dataset.from === uid || p.dataset.to === uid);
        });
        drawInspector();
      }

      $all('[data-f]', box).forEach(function (b) { b.onclick = function () { filter = b.dataset.f; renderKnowledgeGraph(box); }; });
      $('#domSel', box).onchange = function () { domFilter = this.value; renderKnowledgeGraph(box); };
      $all('.kg-node', box).forEach(function (g) {
        g.onclick = function () { selectNode(g.dataset.uid); };
        g.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectNode(g.dataset.uid); } };
      });
      $('#zIn', box).onclick = function () { zoom = Math.min(1.6, +(zoom + 0.2).toFixed(1)); $('#kgSvg', box).style.width = Math.round(zoom * 100) + '%'; };
      $('#zOut', box).onclick = function () { zoom = Math.max(0.8, +(zoom - 0.2).toFixed(1)); $('#kgSvg', box).style.width = Math.round(zoom * 100) + '%'; };
      $('#zReset', box).onclick = function () { zoom = 1; $('#kgSvg', box).style.width = '100%'; };

      // Kéo chuột để cuộn khung đồ thị mượt trên máy tính
      var vp = $('#kgVp', box), drag = null;
      vp.addEventListener('mousedown', function (e) {
        if (e.target.closest('.kg-node')) return;
        drag = { x: e.clientX, y: e.clientY, sl: vp.scrollLeft, st: vp.scrollTop };
      });
      window.addEventListener('mousemove', function (e) {
        if (!drag) return;
        vp.scrollLeft = drag.sl - (e.clientX - drag.x);
        vp.scrollTop = drag.st - (e.clientY - drag.y);
      });
      window.addEventListener('mouseup', function () { drag = null; });

      drawInspector();
    }

    drawShell();
  }

  // Hàm vẽ Mind Map Cấu trúc Chi tiết (dùng chung cho cả trang #/map và tab 🧠 Mind Map & AI trong từng Unit!)
  function renderUnitMindMap(container, uid, showPicker) {
    var activeSec = 0;
    function draw() {
      var exp = AI.generatePersonalizedExplanation(uid, activeSec);
      if (!exp) { container.innerHTML = '<div class="card empty">Unit này là bài Từ vựng. Hãy chọn một Unit Ngữ pháp để xem Mind Map cấu trúc!</div>'; return; }
      var u = exp.unit, st = exp.stats, sec = exp.section;

      // Vẽ sơ đồ tia SVG trực quan ở đầu bảng Mind Map
      var secs = st.sections;
      var svgH = Math.max(230, Math.ceil(secs.length / 2) * 86 + 60);
      var cx = 420, cy = Math.round(svgH / 2);
      var svgLines = '', svgNodes = '';
      secs.forEach(function (s, idx) {
        var leftSide = idx % 2 === 0;
        var row = Math.floor(idx / 2);
        var totalRows = Math.ceil((secs.length - (leftSide ? 0 : 1)) / 2) || 1;
        var ny = Math.round((svgH / (totalRows + 1)) * (row + 1));
        var nx = leftSide ? 135 : 705;
        var isAct = idx === activeSec;
        var edgeX1 = leftSide ? cx - 95 : cx + 95;
        var edgeX2 = leftSide ? nx + 115 : nx - 115;
        var midX = Math.round((edgeX1 + edgeX2) / 2);
        var col = s.acc == null ? 'var(--accent)' : s.acc >= 80 ? 'var(--ok)' : s.acc < 60 ? 'var(--bad)' : 'var(--warn)';
        svgLines += '<path d="M' + edgeX1 + ',' + cy + ' C' + midX + ',' + cy + ' ' + midX + ',' + ny + ' ' + edgeX2 + ',' + ny + '" fill="none" stroke="' + col + '" stroke-width="' + (isAct ? '3.2' : '1.8') + '" stroke-opacity="' + (isAct ? '1' : '.48') + '"/>';
        var label = s.h.replace(/^\d+\.\s*/, '');
        if (label.length > 27) label = label.slice(0, 26) + '…';
        svgNodes += '<g class="kg-node' + (isAct ? ' sel' : '') + '" data-sidx="' + idx + '" transform="translate(' + (nx - 115) + ',' + (ny - 24) + ')" style="cursor:pointer">' +
          '<rect class="box" width="230" height="48" rx="10" ry="10"></rect>' +
          '<text x="12" y="19" class="nd-lv" fill="var(--accent)">NHÁNH ' + (idx + 1) + (s.acc != null ? ' · ' + s.acc + '%' : '') + (s.w ? ' · ⚠️ ' + s.w + ' lỗi' : '') + '</text>' +
          '<text x="12" y="36" class="nd-title">' + esc(label) + '</text>' +
        '</g>';
      });

      container.innerHTML =
        (showPicker ? '<div class="row" style="margin-bottom:14px;justify-content:space-between">' +
          '<label class="row" style="gap:8px"><b>Chọn Unit Ngữ pháp:</b>' +
            '<select id="mmUnitPick" class="chip" style="padding:6px 12px;font-weight:600">' +
              AI.GRAMMAR_UNITS.map(function (gu) {
                return '<option value="' + gu.id + '"' + (gu.id === uid ? ' selected' : '') + '>' +
                  esc((gu.level === 'b2' ? 'B2' : 'C1–C2') + ' · Unit ' + gu.no + ': ' + gu.titleVi) + '</option>';
              }).join('') +
            '</select></label>' +
          (exp.twinUnit ? '<button class="btn ghost sm" type="button" id="mmTwin">🔄 Đối chiếu với ' + esc((exp.twinUnit.level === 'b2' ? 'B2' : 'C1–C2') + ' Unit ' + exp.twinUnit.no) + ' ▸</button>' : '') +
        '</div>' : '') +

        '<div class="mm-board">' +
          '<div style="overflow-x:auto;margin-bottom:12px">' +
            '<svg viewBox="0 0 840 ' + svgH + '" style="width:100%;min-width:640px;height:auto;display:block">' +
              svgLines +
              '<g transform="translate(' + (cx - 95) + ',' + (cy - 34) + ')">' +
                '<rect width="190" height="68" rx="16" fill="var(--accent-2)" stroke="var(--accent)" stroke-width="2.5"></rect>' +
                '<text x="95" y="23" text-anchor="middle" font-size="11" font-weight="800" fill="var(--accent)">' + esc((u.level === 'b2' ? 'B2' : 'C1–C2') + ' · UNIT ' + u.no + ' · ' + st.mastery + '%') + '</text>' +
                '<text x="95" y="43" text-anchor="middle" font-size="13" font-weight="800" fill="var(--text)">' + esc(u.titleVi.length > 22 ? u.titleVi.slice(0, 21) + '…' : u.titleVi) + '</text>' +
                '<text x="95" y="58" text-anchor="middle" font-size="10.5" fill="var(--muted)">Bấm vào từng nhánh để mổ xẻ</text>' +
              '</g>' +
              svgNodes +
            '</svg>' +
          '</div>' +

          '<div class="mm-branches">' +
            st.sections.map(function (s, idx) {
              return '<button type="button" class="mm-branch' + (idx === activeSec ? ' active' : '') + '" data-bidx="' + idx + '">' +
                '<div class="row" style="justify-content:space-between;width:100%">' +
                  '<span class="br-num">Nhánh ' + (idx + 1) + '</span>' +
                  '<span class="badge ' + (s.acc == null ? 'g' : s.acc >= 80 ? 'done' : 'v') + '">' + (s.acc != null ? s.acc + '%' : 'Khám phá') + '</span>' +
                '</div>' +
                '<div class="br-h">' + esc(s.h) + '</div>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>' +

        // Chi tiết nhánh đang chọn + Giải thích thích ứng cá nhân hóa
        '<div class="card">' +
          '<div class="row" style="justify-content:space-between">' +
            '<span class="ai-pill">🔍 Giải thích Thích ứng · Nhánh ' + (activeSec + 1) + '/' + st.sections.length + '</span>' +
            '<div class="row" style="gap:6px">' +
              '<button class="btn ghost sm" type="button" id="addMmSrs">＋ Thẻ SRS Ngữ pháp</button>' +
              '<a class="btn sm" href="#/tutor/drill?mode=unit&unit=' + u.id + '&sec=' + activeSec + '">⚡ Luyện 5 câu nhánh này</a>' +
            '</div>' +
          '</div>' +
          '<h2 style="margin-top:10px">' + esc(sec.h) + '</h2>' +
          (exp.userErrors.length ? '<div class="ai-warn-pill" style="margin-bottom:12px"><b>🎯 Cảnh báo từ lịch sử làm bài của riêng bạn:</b> Bạn đang có <b>' + exp.userErrors.length + ' câu sai</b> ở Unit này (ví dụ bạn từng chọn/điền <code>' + esc(exp.userErrors[0].given || 'sai') + '</code> thay vì <b>' + esc(exp.userErrors[0].ans) + '</b>). Hãy đối chiếu kỹ bảng Bẫy bên dưới!</div>' : '') +
          '<p>' + rich(sec.vi || '') + '</p>' +
          (sec.points && sec.points.length ? '<ul>' + sec.points.map(function (p) { return '<li>' + rich(p) + '</li>'; }).join('') + '</ul>' : '') +
          (sec.examples && sec.examples.length ? '<ul class="ex-list">' + sec.examples.map(function (e) {
            return '<li><div class="en">' + esc(e.en) + ' ' + DP.sayBtn(e.en) + '</div>' + (e.vi ? '<div class="vi">' + esc(e.vi) + '</div>' : '') + '</li>';
          }).join('') + '</ul>' : '') +
          (sec.tip ? '<p class="tip" style="margin-top:10px">' + rich(sec.tip) + '</p>' : '') +

          '<div class="mm-meta-grid">' +
            '<div class="ai-contrast" style="margin:0">' +
              '<b>📐 Công thức & Dấu hiệu nhận diện đề thi:</b>' +
              '<p class="small" style="margin:6px 0"><code>' + esc(exp.formula || '') + '</code></p>' +
              (exp.signals.length ? '<div class="row" style="gap:5px">' + exp.signals.map(function (sg) { return '<span class="badge g">' + esc(sg) + '</span>'; }).join('') + '</div>' : '') +
            '</div>' +
            (exp.trapWrong ? '<div class="ai-contrast" style="margin:0">' +
              '<b>🪤 Bẫy người Việt hay mất điểm nhất:</b>' +
              '<div class="bad-line small" style="margin-top:5px">✘ <b>Sai:</b> ' + esc(exp.trapWrong) + '</div>' +
              '<div class="ok-line small">✔ <b>Chuẩn:</b> ' + esc(exp.trapRight) + '</div>' +
              '<div class="small muted">' + esc(exp.trapNote) + '</div>' +
            '</div>' : '') +
          '</div>' +

          (exp.dialogueHits.length ? '<div style="margin-top:14px"><b class="small">🗣️ Bắt gặp cấu trúc này trong Hội thoại công việc thực tế:</b>' +
            '<ul class="ex-list" style="margin-top:6px">' + exp.dialogueHits.map(function (dh) {
              return '<li><div class="en">“' + esc(dh.en) + '” ' + DP.sayBtn(dh.en) + '</div><div class="vi"><a href="#/talk/' + dh.dlgId + '">Hội thoại #' + dh.dlgId + ': ' + esc(dh.titleVi) + ' ▸</a></div></li>';
            }).join('') + '</ul></div>' : '') +
        '</div>';

      if ($('#mmUnitPick', container)) {
        $('#mmUnitPick', container).onchange = function () { uid = this.value; activeSec = 0; draw(); };
      }
      if ($('#mmTwin', container)) {
        $('#mmTwin', container).onclick = function () {
          if (showPicker) { uid = exp.twinUnit.id; activeSec = 0; draw(); }
          else location.hash = '#/unit/' + exp.twinUnit.id + '/mindmap';
        };
      }
      $all('[data-bidx]', container).forEach(function (b) { b.onclick = function () { activeSec = +b.dataset.bidx; draw(); }; });
      $all('[data-sidx]', container).forEach(function (g) { g.onclick = function () { activeSec = +g.dataset.sidx; draw(); }; });
      $('#addMmSrs', container).onclick = function () {
        var n = AI.addUnitGrammarCard(u.id);
        toast(n ? 'Đã thêm thẻ SRS ngữ pháp của Unit này!' : 'Thẻ SRS của Unit này đã có trong bộ ôn của bạn.');
      };
    }
    draw();
  }

  // =========================================================================
  // 2. TRUNG TÂM GIA SƯ AI & LUYỆN TẬP THÍCH ỨNG (#/tutor)
  // =========================================================================
  var CHAT_HISTORY = [];

  function tutorPage(rawSub) {
    var main = $('#main');
    var hashPart = location.hash.replace(/^#\/tutor\/?/, '');
    var qPos = hashPart.indexOf('?');
    var query = qPos >= 0 ? parseQuery(hashPart.slice(qPos + 1)) : {};
    var sub = (rawSub || 'chat').split('?')[0];
    if (['chat', 'drill', 'builder', 'srs'].indexOf(sub) < 0) sub = 'chat';

    var sum = AI.getLearnerSummary();
    main.innerHTML =
      '<div class="crumbs"><a href="#/">Trang chủ</a> › Gia sư AI</div>' +
      '<div class="row" style="justify-content:space-between;align-items:flex-end">' +
        '<div><h1>🤖 Gia sư AI & Thực hành Ngữ pháp Thích ứng</h1>' +
        '<p class="muted" style="margin-bottom:4px">Hiểu trình độ, sở thích ngữ cảnh và lỗi sai lặp lại của riêng bạn để giải thích, ra đề và rèn phản xạ đặt câu B2–C2.</p></div>' +
        '<a class="btn ghost sm" href="#/map">🗺️ Mở Đồ thị Tri thức</a>' +
      '</div>' +
      '<div class="tabs" role="tablist">' +
        '<button role="tab" class="' + (sub === 'chat' ? 'on' : '') + '" data-t="chat">💬 Gia sư & Chẩn đoán</button>' +
        '<button role="tab" class="' + (sub === 'drill' ? 'on' : '') + '" data-t="drill">🎯 Đề luyện Thích ứng</button>' +
        '<button role="tab" class="' + (sub === 'builder' ? 'on' : '') + '" data-t="builder">🧩 Xưởng lắp câu & Thực tế</button>' +
        '<button role="tab" class="' + (sub === 'srs' ? 'on' : '') + '" data-t="srs">🧠 SRS Ngữ pháp' + (sum.dueGrammarCards ? ' (' + sum.dueGrammarCards + ')' : '') + '</button>' +
      '</div>' +
      '<div id="tutorPane"></div>';

    $all('[data-t]', main).forEach(function (b) {
      b.onclick = function () { location.hash = '#/tutor/' + b.dataset.t; };
    });

    var pane = $('#tutorPane');
    if (sub === 'drill') renderAdaptiveDrill(pane, query);
    else if (sub === 'builder') renderBuilderAndRealLife(pane, query);
    else if (sub === 'srs') renderGrammarSRS(pane);
    else renderTutorChat(pane);
  }

  // ---------- 2A. Tab Gia sư AI Hội thoại + Rada 11 Cụm Chuyên đề ----------
  function renderTutorChat(pane) {
    var sum = AI.getLearnerSummary();
    if (!CHAT_HISTORY.length) {
      var recs = AI.getRecommendations();
      CHAT_HISTORY.push({
        who: 'bot',
        html: '<p>Chào bạn! Mình là <b>Gia sư Ngữ pháp AI</b> đồng hành cùng bộ <i>Destination B2 & C1–C2</i> của bạn.</p>' +
          '<p>📌 Hồ sơ hiện tại: <b>' + esc(sum.estBand) + '</b> · Đã luyện <b>' + sum.practicedUnits + '/27 Unit ngữ pháp</b>' +
          (sum.topErrors.length ? ' · Bẫy cần lưu ý nhất: <b>' + esc(sum.topErrors[0].title) + '</b>.' : '.') + '</p>' +
          (recs[0] ? '<p>👉 Gợi ý sát nhất lúc này: <a href="' + esc(recs[0].href) + '"><b>' + esc(recs[0].title) + '</b></a></p>' : '') +
          '<p class="small muted" style="margin-bottom:0">Bạn có thể hỏi bất kỳ cấu trúc ngữ pháp nào, dán một câu tiếng Anh để mình bắt lỗi & nâng cấp lên C1, hoặc bấm gợi ý bên dưới nhé!</p>'
      });
    }

    pane.innerHTML =
      '<div class="tutor-grid">' +
        '<div class="stack">' +
          '<div class="card">' +
            '<span class="ai-pill">📊 Hồ sơ Thích ứng Cá nhân</span>' +
            '<h3 style="margin:10px 0 4px">' + esc(sum.estBand) + '</h3>' +
            '<p class="small muted">B2 trung bình: <b>' + sum.b2Avg + '%</b> · C1–C2: <b>' + sum.c1Avg + '%</b></p>' +
            '<label class="small" style="display:block;margin-bottom:10px"><b>🎯 Ngữ cảnh ví dụ & bài tập ưa thích:</b>' +
              '<select id="prefTheme" class="chip" style="width:100%;margin-top:4px;padding:6px 10px">' +
                '<option value="logistics"' + (S.ai.prefs.theme === 'logistics' ? ' selected' : '') + '>🚢 Thu mua, Chuỗi cung ứng & Logistics</option>' +
                '<option value="business"' + (S.ai.prefs.theme === 'business' ? ' selected' : '') + '>💼 Kinh doanh & Văn phòng</option>' +
                '<option value="general"' + (S.ai.prefs.theme === 'general' ? ' selected' : '') + '>🌍 Đời sống & Học thuật tổng hợp</option>' +
              '</select></label>' +
            '<b class="small" style="display:block;margin-bottom:6px">Độ vững 11 cụm ngữ pháp (bấm để luyện):</b>' +
            sum.domains.map(function (d) {
              var pct = d.practicedCount ? d.activeMastery : 0;
              var col = !d.practicedCount ? 'var(--muted)' : pct >= 80 ? 'var(--ok)' : pct < 60 ? 'var(--bad)' : 'var(--accent)';
              return '<div class="radar-row">' +
                '<div class="radar-head"><span>' + d.domain.icon + ' <a href="#/tutor/drill?domain=' + d.domain.id + '">' + esc(d.domain.short) + '</a></span>' +
                '<span class="muted">' + (d.practicedCount ? pct + '%' : 'Mới') + '</span></div>' +
                '<div class="radar-bar" data-dom="' + d.domain.id + '" title="Bấm để luyện chuyên đề ' + esc(d.domain.name) + '"><i style="width:' + Math.max(4, pct) + '%;background:' + col + '"></i></div>' +
              '</div>';
            }).join('') +
          '</div>' +

          '<div class="card">' +
            '<h3 style="margin-top:0">🪤 Bẫy lỗi định kỳ của bạn</h3>' +
            (sum.topErrors.length
              ? '<div class="stack">' + sum.topErrors.slice(0, 4).map(function (e) {
                  return '<div class="small" style="border-bottom:1px solid var(--line);padding-bottom:6px">' +
                    '<b>' + esc(e.title) + '</b> <span class="badge v">' + e.n + ' lần</span><br>' +
                    '<a href="#/tutor/drill?mode=unit&unit=' + esc(e.unit) + '">Tạo đề khắc phục ▸</a></div>';
                }).join('') + '</div>'
              : '<p class="small muted" style="margin:0">Khi bạn làm sai câu hỏi ở bất kỳ Unit nào, AI sẽ tự động bóc tách nguyên nhân gốc và thống kê tại đây.</p>') +
            '<details style="margin-top:12px" class="small">' +
              '<summary class="muted" style="cursor:pointer">⚙️ Tùy chọn nâng cao (Gemini API cá nhân)</summary>' +
              '<p class="muted" style="margin:6px 0">Gia sư AI đã hoạt động <b>100% offline không cần khóa</b>. Nếu muốn kết nối thêm Gemini Flash cho câu hỏi tự do, dán API Key cá nhân (chỉ lưu trên trình duyệt máy bạn):</p>' +
              '<div class="row" style="gap:6px"><input id="gemKey" type="password" class="search" style="border-radius:8px" placeholder="AIza..." value="' + esc(S.ai.prefs.geminiKey || '') + '"><button class="btn ghost sm" type="button" id="saveKey">Lưu</button></div>' +
            '</details>' +
          '</div>' +
        '</div>' +

        '<div class="card tutor-box">' +
          '<div class="tutor-log" id="tLog" aria-live="polite"></div>' +
          '<div class="tutor-prompts">' +
            [
              ['📊 Chẩn đoán điểm yếu', 'Điểm yếu của mình là gì và hôm nay nên học gì?'],
              ['🔀 Needn’t have vs Didn’t need to', 'Phân biệt needn\'t have và didn\'t need to'],
              ['⚡ Đảo ngữ Not until & No sooner', 'Giải thích đảo ngữ Not until và No sooner'],
              ['📜 Thức giả định Subjunctive C1', 'Giải thích thức giả định mandative subjunctive'],
              ['🔎 Thử bắt lỗi câu mẫu', 'Sửa câu: Despite of the port congestion, no sooner the vessel arrived when we unloaded it.'],
              ['✍️ Tạo 4 câu điều kiện nâng cao', 'Tạo bài tập về câu điều kiện nâng cao']
            ].map(function (p) {
              return '<button class="chip" type="button" data-ask="' + esc(p[1]) + '">' + p[0] + '</button>';
            }).join('') +
          '</div>' +
          '<form class="tutor-form" id="tForm">' +
            '<input id="tInp" autocomplete="off" placeholder="Hỏi ngữ pháp B2–C2 hoặc gõ \'Sửa câu: <câu tiếng Anh của bạn>\'…">' +
            '<button class="btn" type="submit">Gửi ▸</button>' +
          '</form>' +
        '</div>' +
      '</div>';

    var logBox = $('#tLog', pane);

    function renderLog() {
      logBox.innerHTML = CHAT_HISTORY.map(function (m, idx) {
        if (m.who === 'usr') return '<div class="t-msg usr">' + esc(m.text) + '</div>';
        return '<div class="t-msg bot" data-midx="' + idx + '">' + m.html + (m.inlineQuiz ? '<div class="inline-q-box" style="margin-top:10px"></div>' : '') + '</div>';
      }).join('');

      CHAT_HISTORY.forEach(function (m, idx) {
        if (m.inlineQuiz) {
          var qContainer = $('[data-midx="' + idx + '"] .inline-q-box', logBox);
          if (qContainer) mountQuizItems(qContainer, m.inlineQuiz.items);
        }
      });
      logBox.scrollTop = logBox.scrollHeight;
    }

    function sendQuery(text) {
      text = String(text || '').trim();
      if (!text) return;
      CHAT_HISTORY.push({ who: 'usr', text: text });
      renderLog();
      AI.askTutor(text, function (reply) {
        CHAT_HISTORY.push({ who: 'bot', html: reply.html, inlineQuiz: reply.inlineQuiz || null });
        renderLog();
      });
    }

    $('#prefTheme', pane).onchange = function () {
      S.ai.prefs.theme = this.value; DP.save();
      toast('Đã đổi ngữ cảnh ưu tiên sang ' + this.options[this.selectedIndex].text);
    };
    $('#saveKey', pane).onclick = function () {
      S.ai.prefs.geminiKey = $('#gemKey', pane).value.trim(); DP.save();
      toast(S.ai.prefs.geminiKey ? 'Đã lưu khóa Gemini trên trình duyệt máy này' : 'Đã tắt khóa Gemini, dùng bộ AI nội bộ');
    };
    $all('.radar-bar', pane).forEach(function (b) {
      b.onclick = function () { location.hash = '#/tutor/drill?domain=' + b.dataset.dom; };
    });
    $all('[data-ask]', pane).forEach(function (b) {
      b.onclick = function () { sendQuery(b.dataset.ask); };
    });
    $('#tForm', pane).onsubmit = function (e) {
      e.preventDefault();
      var inp = $('#tInp', pane);
      var val = inp.value; inp.value = '';
      sendQuery(val);
    };

    renderLog();
  }

  // Hàm gắn tương tác chấm điểm + Chẩn đoán AI cho một danh sách câu hỏi thích ứng
  function mountQuizItems(box, items, onDoneAll) {
    var res = {};
    box.innerHTML = items.map(function (it, i) {
      return '<div class="small muted" style="margin:' + (i ? '14px' : '4px') + ' 0 4px">' + esc(it.sourceLabel || '') + '</div>' +
        DP.renderQ(it.q, i + 1, it.qid);
    }).join('');

    function finishOne(i, ok, given) {
      if (res[i] != null) return;
      res[i] = ok;
      var it = items[i], q = it.q, el = $all('.q', box)[i];
      var fbWrap = $('.fbwrap', el);
      var ans = q.t === 'mc' ? q.opts[q.a] : q.a[0];
      var diag = AI.recordResult(q, ok, given, it.unit, it.secIdx);

      // Nếu câu này nằm trong Sổ lỗi sai cũ và nay làm đúng -> xóa khỏi Sổ lỗi sai!
      if (ok && S.wrong && S.wrong[it.qid]) { delete S.wrong[it.qid]; DP.save(); }

      var diagHtml = '';
      if (!ok && diag) {
        diagHtml = '<div class="ai-diag-box">' +
          '<b>🤖 Chẩn đoán lỗi AI: ' + esc(diag.title) + '</b><br>' +
          (diag.nearNote ? '<span>' + rich(diag.nearNote) + '</span><br>' : '') +
          '<span>' + esc(diag.desc) + '</span>' +
          (diag.fixTip ? '<br><span class="small muted">💡 ' + esc(diag.fixTip) + '</span>' : '') +
          (diag.autoCard ? '<br><span class="badge v" style="margin-top:4px">🧠 Đã tự động tạo Thẻ SRS Ngữ pháp chống lặp lỗi này</span>' : '') +
        '</div>';
      }

      fbWrap.innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '">' +
        (ok ? '✔ Chính xác!' : '✘ Chưa đúng. Đáp án chuẩn: <b>' + esc(ans) + '</b>') +
        (q.why ? '<span class="why">' + rich(q.why) + '</span>' : '') +
        diagHtml + '</div>';

      DP.touchStreak();
      if (onDoneAll) onDoneAll(res);
    }

    $all('.q', box).forEach(function (el, i) {
      var q = items[i].q;
      if (q.t === 'mc') {
        $all('.opt', el).forEach(function (b) {
          b.onclick = function () {
            var pick = +b.dataset.i;
            $all('.opt', el).forEach(function (x) { x.disabled = true; if (+x.dataset.i === q.a) x.classList.add('right'); });
            if (pick !== q.a) b.classList.add('wrong');
            finishOne(i, pick === q.a, q.opts[pick]);
          };
        });
      } else {
        var f = $('form', el), inp = $('input', f);
        f.onsubmit = function (e) {
          e.preventDefault();
          if (!inp.value.trim()) { inp.focus(); return; }
          var ok = q.a.some(function (a) { return norm(a) === norm(inp.value); });
          inp.classList.add(ok ? 'right' : 'wrong'); inp.readOnly = true; $('button', f).disabled = true;
          finishOne(i, ok, inp.value);
        };
      }
    });
  }

  // ---------- 2B. Tab Bộ Sinh Đề Luyện Thích Ứng Cá Nhân Hóa ----------
  function renderAdaptiveDrill(pane, query) {
    var mode = query.mode || (query.domain ? 'domain' : query.unit ? 'unit' : 'weakness');
    var selUnit = query.unit || '';
    var selSec = query.sec != null && query.sec !== '' ? +query.sec : null;
    var selDom = query.domain || '';
    var theme = S.ai.prefs.theme || 'logistics';

    function buildAndRender() {
      var quiz = AI.generateAdaptiveQuiz({
        mode: mode, unit: selUnit || null, secIdx: selSec, domain: selDom || null, theme: theme, count: 6
      });
      var brief = selUnit && G.UNIT_META[selUnit] ? AI.generatePersonalizedExplanation(selUnit, selSec || 0) : null;

      pane.innerHTML =
        '<div class="narrow">' +
          '<div class="card" style="margin-bottom:16px">' +
            '<div class="row" style="justify-content:space-between;margin-bottom:10px">' +
              '<b>🎛️ Cấu hình Đề luyện Thích ứng AI</b>' +
              '<button class="btn sm" type="button" id="regenBtn">✨ Sinh bộ đề mới</button>' +
            '</div>' +
            '<div class="filters" style="margin-bottom:10px">' +
              [['weakness', '🔥 Vá điểm yếu cá nhân'], ['bridge', '🚀 Cầu nối B2 → C1–C2'], ['domain', '📂 Theo cụm chuyên đề'], ['unit', '📘 Theo Unit cụ thể']].map(function (m) {
                return '<button class="chip' + (mode === m[0] ? ' on' : '') + '" type="button" data-m="' + m[0] + '">' + m[1] + '</button>';
              }).join('') +
            '</div>' +
            '<div class="row" style="gap:8px">' +
              (mode === 'domain' ? '<select id="drDom" class="chip" style="padding:6px 10px">' +
                G.DOMAINS.map(function (d) { return '<option value="' + d.id + '"' + (selDom === d.id ? ' selected' : '') + '>' + d.icon + ' ' + esc(d.name) + '</option>'; }).join('') +
              '</select>' : '') +
              (mode === 'unit' ? '<select id="drUnit" class="chip" style="padding:6px 10px">' +
                AI.GRAMMAR_UNITS.map(function (u) { return '<option value="' + u.id + '"' + (selUnit === u.id ? ' selected' : '') + '>' + esc(u.level.toUpperCase() + ' U' + u.no + ': ' + u.titleVi) + '</option>'; }).join('') +
              '</select>' : '') +
              '<select id="drTheme" class="chip" style="padding:6px 10px">' +
                '<option value="logistics"' + (theme === 'logistics' ? ' selected' : '') + '>🚢 Ngữ cảnh Logistics & Thu mua</option>' +
                '<option value="business"' + (theme === 'business' ? ' selected' : '') + '>💼 Ngữ cảnh Kinh doanh</option>' +
                '<option value="general"' + (theme === 'general' ? ' selected' : '') + '>🌍 Ngữ cảnh Tổng hợp</option>' +
              '</select>' +
            '</div>' +
          '</div>' +

          (brief ? '<div class="card" style="margin-bottom:16px;border-left:4px solid var(--accent)">' +
            '<div class="row" style="justify-content:space-between"><b>💡 Tóm tắt nhanh trước khi làm bài: ' + esc(brief.section.h) + '</b>' +
            '<a class="small" href="#/unit/' + brief.unit.id + '/mindmap">Mở Mind Map ▸</a></div>' +
            '<p class="small" style="margin:6px 0"><code>' + esc(brief.formula || '') + '</code></p>' +
            (brief.trapNote ? '<p class="small muted" style="margin:0">🪤 <b>Tránh bẫy:</b> ' + esc(brief.trapNote) + '</p>' : '') +
          '</div>' : '') +

          '<h2>' + esc(quiz.title) + '</h2>' +
          '<div id="drillQs"></div>' +
          '<div class="card scorebar" id="drillScore"><div>Đúng <b id="dsc">0</b> / ' + quiz.items.length + ' · Đã làm <span id="ddn">0</span></div>' +
          '<button class="btn ghost sm" type="button" id="nextAdaptive">Đề thích ứng kế tiếp ▸</button></div>' +
        '</div>';

      mountQuizItems($('#drillQs', pane), quiz.items, function (res) {
        var dn = Object.keys(res).length, okN = Object.keys(res).filter(function (k) { return res[k]; }).length;
        $('#dsc', pane).textContent = okN;
        $('#ddn', pane).textContent = dn;
        if (dn === quiz.items.length) {
          var pct = Math.round(okN / dn * 100);
          toast('Hoàn thành đề thích ứng: ' + pct + '%! Đồ thị Tri thức đã được cập nhật.');
        }
      });

      $all('[data-m]', pane).forEach(function (b) {
        b.onclick = function () {
          mode = b.dataset.m; selSec = null;
          if (mode === 'domain' && !selDom) selDom = 'conditionals';
          if (mode === 'unit' && !selUnit) selUnit = 'b2-09';
          if (mode !== 'unit') selUnit = '';
          if (mode !== 'domain') selDom = '';
          buildAndRender();
        };
      });
      if ($('#drDom', pane)) $('#drDom', pane).onchange = function () { selDom = this.value; buildAndRender(); };
      if ($('#drUnit', pane)) $('#drUnit', pane).onchange = function () { selUnit = this.value; selSec = null; buildAndRender(); };
      $('#drTheme', pane).onchange = function () { theme = this.value; S.ai.prefs.theme = theme; DP.save(); buildAndRender(); };
      $('#regenBtn', pane).onclick = buildAndRender;
      $('#nextAdaptive', pane).onclick = function () { buildAndRender(); window.scrollTo(0, 0); };
    }
    buildAndRender();
  }

  // ---------- 2C. Tab Xưởng Lắp Câu (Sentence Builder) & Ứng dụng Thực tế ----------
  function renderBuilderAndRealLife(pane) {
    var mode = 'sb', sbIdx = 0, clIdx = 0;

    function draw() {
      pane.innerHTML =
        '<div class="narrow">' +
          '<div class="filters">' +
            '<button class="chip' + (mode === 'sb' ? ' on' : '') + '" data-bm="sb">🧩 Xưởng lắp câu B2–C2 (' + G.SENTENCE_BUILDER.length + ')</button>' +
            '<button class="chip' + (mode === 'up' ? ' on' : '') + '" data-bm="up">🚀 Nâng cấp câu B1 → C1 (' + G.REAL_LIFE.upgrades.length + ')</button>' +
            '<button class="chip' + (mode === 'cl' ? ' on' : '') + '" data-bm="cl">📝 Biên tập Email & Báo cáo (' + G.REAL_LIFE.clinics.length + ')</button>' +
          '</div>' +
          '<div id="bmContent"></div>' +
        '</div>';

      $all('[data-bm]', pane).forEach(function (b) { b.onclick = function () { mode = b.dataset.bm; draw(); }; });
      var box = $('#bmContent', pane);
      if (mode === 'up') drawUpgrades(box);
      else if (mode === 'cl') drawClinics(box);
      else drawSentenceBuilder(box);
    }

    function drawSentenceBuilder(box) {
      var item = G.SENTENCE_BUILDER[sbIdx];
      var pool = item.chunks.concat(item.distractors || []).map(function (t, i) {
        return { text: t, idx: i, isDist: i >= item.chunks.length };
      });
      // Xáo trộn có kiểm soát nhưng ổn định khi chọn lại
      for (var i = pool.length - 1; i > 0; i--) { var j = (i * 7 + sbIdx * 3) % (i + 1), tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
      var picked = [];

      function paint() {
        var doneCount = Object.keys(S.ai.builder).filter(function (k) { return S.ai.builder[k].ok; }).length;
        box.innerHTML =
          '<div class="card">' +
            '<div class="row" style="justify-content:space-between">' +
              '<span class="badge g">' + esc(item.level + ' · ' + item.unit.toUpperCase()) + '</span>' +
              '<span class="small muted">Bài ' + (sbIdx + 1) + '/' + G.SENTENCE_BUILDER.length + ' · Đã hoàn thành ' + doneCount + '/' + G.SENTENCE_BUILDER.length + '</span>' +
            '</div>' +
            '<h2 style="margin:8px 0 4px">' + esc(item.goal) + '</h2>' +
            '<p class="muted" style="margin-bottom:8px">🇻🇳 <i>“' + esc(item.vi) + '”</i></p>' +
            '<div class="sb-role-list">' + item.slots.map(function (sl, k) {
              return '<span class="sb-role' + (k < picked.length ? ' filled' : '') + '">' + (k + 1) + '. ' + esc(sl) + '</span>';
            }).join('') + '</div>' +
            '<div class="sb-slots" id="sbTarget" aria-label="Câu đang lắp">' +
              (picked.length ? picked.map(function (p, k) {
                return '<button type="button" class="sb-chunk picked" data-rm="' + k + '" title="Bấm để gỡ mảnh này">' + esc(p.text) + '</button>';
              }).join('') : '<span class="muted small">👆 Bấm chọn từng mảnh cấu trúc bên dưới theo đúng thứ tự ngữ pháp (chú ý có mảnh gây nhiễu!)…</span>') +
            '</div>' +
            '<div class="sb-pool">' + pool.map(function (p, k) {
              var used = picked.indexOf(p) >= 0;
              return '<button type="button" class="sb-chunk' + (used ? ' used' : '') + '" data-add="' + k + '"' + (used ? ' disabled' : '') + '>' + esc(p.text) + '</button>';
            }).join('') + '</div>' +
            '<div class="row" style="justify-content:space-between;margin-top:14px">' +
              '<div class="row" style="gap:8px">' +
                '<button class="btn" type="button" id="sbCheck">✔ Kiểm tra cấu trúc</button>' +
                '<button class="btn ghost sm" type="button" id="sbClear">↺ Xếp lại</button>' +
              '</div>' +
              '<div class="row" style="gap:6px">' +
                '<button class="btn ghost sm" type="button" id="sbPrev"' + (sbIdx === 0 ? ' disabled' : '') + '>‹ Trước</button>' +
                '<button class="btn ghost sm" type="button" id="sbNext"' + (sbIdx === G.SENTENCE_BUILDER.length - 1 ? ' disabled' : '') + '>Tiếp ›</button>' +
              '</div>' +
            '</div>' +
            '<div id="sbFb" aria-live="polite"></div>' +
          '</div>';

        $all('[data-add]', box).forEach(function (b) {
          b.onclick = function () { picked.push(pool[+b.dataset.add]); paint(); };
        });
        $all('[data-rm]', box).forEach(function (b) {
          b.onclick = function () { picked.splice(+b.dataset.rm, 1); paint(); };
        });
        $('#sbClear', box).onclick = function () { picked = []; paint(); };
        $('#sbPrev', box).onclick = function () { if (sbIdx > 0) { sbIdx--; drawSentenceBuilder(box); } };
        $('#sbNext', box).onclick = function () { if (sbIdx < G.SENTENCE_BUILDER.length - 1) { sbIdx++; drawSentenceBuilder(box); } };

        $('#sbCheck', box).onclick = function () {
          var targetSent = item.chunks.join(' ');
          var userSent = picked.map(function (p) { return p.text; }).join(' ');
          var usedDist = picked.filter(function (p) { return p.isDist; });
          var ok = userSent === targetSent;
          var st = S.ai.builder[item.id] = S.ai.builder[item.id] || { tries: 0, ok: false };
          st.tries++; if (ok) st.ok = true;
          AI.recordResult({ t: 'gap', q: item.goal, a: [targetSent], why: item.why }, ok, userSent, item.unit, 0);

          var hintErr = '';
          if (!ok) {
            if (usedDist.length) {
              hintErr = '🪤 Bạn đã chọn nhầm mảnh bẫy <code>' + esc(usedDist[0].text) + '</code>! ';
            } else if (picked.length !== item.chunks.length) {
              hintErr = 'Câu chuẩn gồm <b>' + item.chunks.length + ' mảnh</b> (bạn mới ghép ' + picked.length + ' mảnh). ';
            } else {
              for (var k = 0; k < item.chunks.length; k++) {
                if (picked[k].text !== item.chunks[k]) {
                  hintErr = 'Lệch trật tự từ ở vị trí số <b>' + (k + 1) + ' (' + esc(item.slots[k]) + ')</b>: cần đặt <b>“' + esc(item.chunks[k]) + '”</b> trước! ';
                  break;
                }
              }
            }
          }
          $('#sbFb', box).innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '">' +
            (ok ? '✔ Tuyệt vời! Cấu trúc chuẩn xác 100%: <b>' + esc(targetSent) + '</b> ' + DP.sayBtn(targetSent)
                : '✘ ' + hintErr + '<br>Câu chuẩn: <b>' + esc(targetSent) + '</b> ' + DP.sayBtn(targetSent)) +
            '<span class="why">' + rich(item.why) + ' · <a href="#/unit/' + item.unit + '/mindmap">Xem Mind Map ' + item.unit.toUpperCase() + ' ▸</a></span></div>';
        };
      }
      paint();
    }

    function drawUpgrades(box) {
      box.innerHTML = '<p class="muted">Biến câu tiếng Anh B1 thẳng/thô thành câu giao tiếp thương mại & báo cáo chuẩn B2–C2 bằng chính các chủ điểm trong Destination:</p>' +
        '<div class="stack">' + G.REAL_LIFE.upgrades.map(function (up, idx) {
          return '<div class="card" data-upid="' + up.id + '">' +
            '<div class="row" style="justify-content:space-between"><span class="badge v">' + esc(up.context) + '</span>' +
            '<span class="small muted">' + up.targetUnits.map(function (u) { return '<a href="#/unit/' + u + '/mindmap">' + u.toUpperCase() + '</a>'; }).join(' + ') + '</span></div>' +
            '<div class="ai-contrast" style="margin:10px 0">' +
              '<div class="bad-line">📝 <b>Bản nháp B1:</b> “' + esc(up.raw) + '”</div>' +
              '<div class="small muted">⚠️ Hạn chế: ' + esc(up.issue) + '</div>' +
            '</div>' +
            '<p style="margin-bottom:8px">' + rich(up.q) + '</p>' +
            '<div class="opts">' + up.opts.map(function (o, oi) {
              return '<button type="button" class="opt" data-u="' + idx + '" data-o="' + oi + '">' + String.fromCharCode(65 + oi) + '. ' + esc(o) + '</button>';
            }).join('') + '</div>' +
            '<div class="fbwrap"></div>' +
          '</div>';
        }).join('') + '</div>';

      $all('.opt', box).forEach(function (btn) {
        btn.onclick = function () {
          var up = G.REAL_LIFE.upgrades[+btn.dataset.u], pick = +btn.dataset.o;
          var card = btn.closest('.card');
          $all('.opt', card).forEach(function (x) { x.disabled = true; if (+x.dataset.o === up.a) x.classList.add('right'); });
          if (pick !== up.a) btn.classList.add('wrong');
          var ok = pick === up.a;
          if (ok) { S.ai.real[up.id] = true; DP.save(); }
          AI.recordResult({ t: 'mc', q: up.q, opts: up.opts, a: up.a, why: up.why }, ok, up.opts[pick], up.targetUnits[0], 0);
          $('.fbwrap', card).innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '">' +
            (ok ? '✔ Chuẩn phong thái chuyên nghiệp! ' + DP.sayBtn(up.opts[up.a]) : '✘ Chưa tối ưu. Bản chuẩn là đáp án ' + String.fromCharCode(65 + up.a) + '. ' + DP.sayBtn(up.opts[up.a])) +
            '<span class="why">' + rich(up.why) + '</span></div>';
        };
      });
    }

    function drawClinics(box) {
      var cl = G.REAL_LIFE.clinics[clIdx];
      var fixed = {};

      function paintClinic() {
        var docHtml = esc(cl.body).replace(/`\[(\d+):\s*([^\]]+)\]`/g, function (_, tag, wrong) {
          if (fixed[tag]) return '<span class="clinic-tag fixed">✔ ' + esc(fixed[tag]) + '</span>';
          return '<span class="clinic-tag">[' + tag + '] ' + wrong + '</span>';
        });

        box.innerHTML =
          '<div class="row" style="justify-content:space-between;margin-bottom:10px">' +
            '<div class="filters" style="margin:0">' + G.REAL_LIFE.clinics.map(function (c, i) {
              return '<button class="chip' + (i === clIdx ? ' on' : '') + '" data-ci="' + i + '">Văn bản ' + (i + 1) + '</button>';
            }).join('') + '</div>' +
          '</div>' +
          '<div class="card">' +
            '<span class="ai-pill">💼 Tình huống thực tế</span>' +
            '<h2 style="margin:8px 0 4px">' + esc(cl.title) + '</h2>' +
            '<p class="small muted">' + esc(cl.role) + '</p>' +
            '<p>' + rich(cl.intro) + '</p>' +
            '<div class="clinic-doc">' + docHtml + '</div>' +
            '<div class="stack">' + cl.items.map(function (it) {
              var isOk = !!fixed[it.tag];
              return '<div class="q" data-tag="' + it.tag + '">' +
                '<div class="qn">Lỗi [' + it.tag + '] · <span class="err-part">' + esc(it.wrong) + '</span> · Gợi ý: ' + esc(it.hint) + '</div>' +
                (isOk
                  ? '<div class="fb ok" style="margin-top:6px">✔ Đã sửa thành: <b>' + esc(fixed[it.tag]) + '</b><span class="why">' + rich(it.why) + ' · <a href="#/unit/' + it.unit + '/mindmap">Unit ' + it.unit.toUpperCase() + '</a></span></div>'
                  : '<form class="gapline" style="margin-top:8px"><input autocomplete="off" spellcheck="false" placeholder="Gõ cụm đúng thay cho \'' + esc(it.wrong) + '\'…"><button class="btn sm">Sửa lỗi [' + it.tag + ']</button></form><div class="fbwrap"></div>') +
              '</div>';
            }).join('') + '</div>' +
          '</div>';

        $all('[data-ci]', box).forEach(function (b) { b.onclick = function () { clIdx = +b.dataset.ci; drawClinics(box); }; });
        cl.items.forEach(function (it) {
          var qEl = $('[data-tag="' + it.tag + '"]', box);
          var form = $('form', qEl);
          if (!form) return;
          form.onsubmit = function (e) {
            e.preventDefault();
            var val = $('input', form).value.trim();
            if (!val) return;
            var ok = it.a.some(function (a) { return norm(a) === norm(val); });
            AI.recordResult({ t: 'gap', q: 'Sửa lỗi: [' + it.wrong + ']', a: it.a, why: it.why }, ok, val, it.unit, 0);
            if (ok) {
              fixed[it.tag] = it.a[0];
              if (Object.keys(fixed).length === cl.items.length) {
                S.ai.real[cl.id] = true; DP.save();
                toast('Xuất sắc! Bạn đã biên tập hoàn chỉnh toàn bộ văn bản 🎉');
              }
              paintClinic();
            } else {
              $('.fbwrap', qEl).innerHTML = '<div class="fb no">✘ Chưa khớp. Gợi ý chuẩn: <b>' + esc(it.a[0]) + '</b><span class="why">' + rich(it.why) + '</span></div>';
            }
          };
        });
      }
      paintClinic();
    }

    draw();
  }

  // ---------- 2D. Tab Thẻ SRS Ngữ pháp Chủ động (Active-Recall Grammar Spaced Repetition) ----------
  function renderGrammarSRS(pane) {
    var queue = AI.getDueGrammarCards();

    function draw() {
      var all = AI.allGrammarCards();
      var activeTotal = all.filter(function (x) { return !!x.state; }).length;

      if (!queue.length) {
        var boxes = [0, 0, 0, 0, 0, 0];
        all.forEach(function (x) { if (x.state) boxes[x.state.box || 0]++; });
        pane.innerHTML =
          '<div class="narrow"><div class="card empty">' +
            '<p style="font-size:2.2rem;margin:0">🧠✅</p>' +
            '<h2>Đã ôn hết thẻ SRS Ngữ pháp hôm nay!</h2>' +
            '<p class="muted">Đang theo dõi <b>' + activeTotal + '/' + all.length + '</b> thẻ cấu trúc & bẫy cá nhân (' +
            boxes.map(function (b, i) { return 'Hộp ' + i + ': ' + b; }).join(' · ') + ').</p>' +
            '<div class="row" style="justify-content:center;margin-top:12px">' +
              (activeTotal < all.length ? '<button class="btn" type="button" id="unlockAllSrs">＋ Mở khóa toàn bộ 27 thẻ cốt lõi B2–C2</button>' : '') +
              '<a class="btn ghost" href="#/tutor/drill">🎯 Làm đề luyện thích ứng</a>' +
            '</div>' +
          '</div></div>';
        if ($('#unlockAllSrs', pane)) {
          $('#unlockAllSrs', pane).onclick = function () {
            var n = AI.addUnitGrammarCard(null);
            toast('Đã thêm ' + n + ' thẻ cấu trúc ngữ pháp vào lịch ôn SRS!');
            queue = AI.getDueGrammarCards();
            draw();
          };
        }
        return;
      }

      var cur = queue[0], c = cur.card, u = AI.BY_ID[c.unit];
      pane.innerHTML =
        '<div class="narrow">' +
          '<div class="row" style="justify-content:space-between;margin-bottom:10px">' +
            '<span class="muted">Còn <b>' + queue.length + '</b> thẻ cấu trúc cần ôn hôm nay · Hộp hiện tại: <b>' + (cur.state.box || 0) + '/5</b></span>' +
            (activeTotal < all.length ? '<button class="btn ghost sm" type="button" id="addMoreSrs">＋ Mở đủ 27 thẻ Unit</button>' : '') +
          '</div>' +
          '<div class="card" style="text-align:center;padding:24px">' +
            '<span class="keyword">' + esc(c.key) + '</span> ' +
            (u ? '<span class="badge g">' + esc(u.level.toUpperCase() + ' · Unit ' + u.no) + '</span>' : '') +
            '<p style="font-size:1.18rem;font-weight:600;margin:16px 0">' + esc(c.front) + '</p>' +
            '<form id="srsTry" class="gapline" style="max-width:460px;margin:0 auto 12px">' +
              '<input id="srsInp" autocomplete="off" spellcheck="false" placeholder="Gõ nhanh đáp án để tự nhớ chủ động (hoặc bấm Lật đáp án)…">' +
              '<button class="btn ghost sm" type="submit">So đáp án</button>' +
            '</form>' +
            '<div id="srsBack" hidden style="text-align:left;margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">' +
              '<div class="fb ok"><b>✔ Đáp án chuẩn:</b> ' + esc(c.ans) + ' ' + DP.sayBtn(c.ans.split('/')[0].split('·')[0]) +
              '<span class="why">📐 <b>Quy tắc cốt lõi:</b> ' + esc(c.rule) +
              (u ? ' · <a href="#/unit/' + u.id + '/mindmap">Mind Map Unit ' + u.no + ' ▸</a>' : '') + '</span></div>' +
              '<p class="small muted" style="text-align:center;margin:12px 0 6px">Bạn nhớ quy tắc này ở mức nào?</p>' +
              '<div class="grade">' +
                '<button class="btn bad" type="button" data-sg="0">Chưa nhớ<small>Ôn lại ngay</small></button>' +
                '<button class="btn ghost" type="button" data-sg="1">Hơi ngập ngừng<small>Ôn sớm</small></button>' +
                '<button class="btn ok" type="button" data-sg="2">Nhớ chắc công thức<small>Tăng bậc hộp</small></button>' +
              '</div>' +
            '</div>' +
            '<button class="btn" type="button" id="srsFlip">👁️ Lật xem đáp án & quy tắc</button>' +
          '</div>' +
        '</div>';

      function reveal() {
        $('#srsBack', pane).hidden = false;
        $('#srsFlip', pane).hidden = true;
      }
      $('#srsFlip', pane).onclick = reveal;
      $('#srsTry', pane).onsubmit = function (e) { e.preventDefault(); reveal(); };
      if ($('#addMoreSrs', pane)) {
        $('#addMoreSrs', pane).onclick = function () {
          var n = AI.addUnitGrammarCard(null);
          toast('Đã mở thêm ' + n + ' thẻ!');
          queue = AI.getDueGrammarCards(); draw();
        };
      }
      $all('[data-sg]', pane).forEach(function (b) {
        b.onclick = function () {
          var g = +b.dataset.sg;
          AI.gradeGrammarCard(cur.id, g);
          var item = queue.shift();
          if (g === 0) queue.push(item);
          draw();
        };
      });
    }
    draw();
  }

  // Đăng ký 2 route mới vào hệ thống Router của app.js
  DP.ROUTES.map = mapPage;
  DP.ROUTES.tutor = tutorPage;

  // =========================================================================
  // 3. TÍCH HỢP THÍCH ỨNG TRỰC TIẾP VÀO TRANG CHỦ, TRANG UNIT & BÀI TẬP SẴN CÓ
  // =========================================================================
  function enhanceExistingViews() {
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    var page = parts[0] || '';

    // 3A. Nâng cấp Trang chủ (#/): chèn Bảng điều khiển Lộ trình AI Thích ứng ngay dưới Hero
    if (page === '' && !$('#aiHomeHub')) {
      var hero = $('.hero');
      if (hero) {
        var sum = AI.getLearnerSummary();
        var recs = AI.getRecommendations().slice(0, 3);
        var hub = document.createElement('section');
        hub.id = 'aiHomeHub';
        hub.className = 'card ai-home-hub';
        hub.innerHTML =
          '<div class="ai-home-top">' +
            '<div><span class="ai-pill">🧠 Động cơ Ngữ pháp Thích ứng AI</span>' +
            '<h2 style="margin:8px 0 2px">Lộ trình cá nhân hóa hôm nay · ' + esc(sum.estBand) + '</h2>' +
            '<p class="small muted" style="margin:0">Độ phủ ngữ pháp B2: <b>' + sum.b2Avg + '%</b> · C1–C2: <b>' + sum.c1Avg + '%</b> · Thẻ SRS ngữ pháp đến hạn: <b>' + sum.dueGrammarCards + '</b></p></div>' +
            '<div class="row" style="gap:8px">' +
              '<a class="btn sm" href="#/map">🗺️ Đồ thị Tri thức</a>' +
              '<a class="btn ghost sm" href="#/tutor">🤖 Hỏi Gia sư AI</a>' +
            '</div>' +
          '</div>' +
          '<div class="ai-rec-grid">' + recs.map(function (r) {
            return '<div class="ai-rec-card">' +
              '<div><span class="badge ' + (r.priority === 1 ? 'v' : 'g') + '">' + esc(r.badge) + '</span>' +
              '<h3>' + esc(r.title) + '</h3>' +
              '<p class="small muted" style="margin:0">' + esc(r.reason) + '</p></div>' +
              '<a class="btn ghost sm" href="' + esc(r.href) + '">' + esc(r.cta) + '</a>' +
            '</div>';
          }).join('') + '</div>';
        hero.insertAdjacentElement('afterend', hub);
      }
    }

    // 3B. Nâng cấp Trang Unit Ngữ pháp (#/unit/<id>): gắn thêm tab "🧠 Mind Map & AI"
    if (page === 'unit' && parts[1] && G.UNIT_META[parts[1]]) {
      var uid = parts[1], subTab = parts[2] || 'lesson';
      var tabsBar = $('.tabs');
      if (tabsBar && !$('[data-tab="mindmap"]', tabsBar)) {
        var btn = document.createElement('button');
        btn.setAttribute('role', 'tab');
        btn.dataset.tab = 'mindmap';
        btn.textContent = '🧠 Mind Map & AI';
        btn.onclick = function () { location.hash = '#/unit/' + uid + '/mindmap'; };
        tabsBar.appendChild(btn);
      }
      if (subTab === 'mindmap' && $('#pane')) {
        $all('[data-tab]', tabsBar).forEach(function (b) {
          var on = b.dataset.tab === 'mindmap';
          b.classList.toggle('on', on);
          b.setAttribute('aria-selected', String(on));
        });
        renderUnitMindMap($('#pane'), uid, false);
      }
    }
  }

  // 3C. Theo dõi tức thì mọi câu trả lời ở trang Luyện tập Unit & Sổ lỗi sai để Chẩn đoán lỗi AI trực tiếp!
  function watchExistingQuizFeedback() {
    var main = $('#main');
    if (!main || typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        if (!m.target || !m.target.classList || !m.target.classList.contains('fbwrap')) return;
        var qEl = m.target.closest('.q');
        if (!qEl || !qEl.dataset.qid || qEl.dataset.qid.indexOf('ai-gen-') === 0) return;
        if ($('.ai-diag-box', m.target)) return; // Đã gắn chẩn đoán rồi
        var fb = $('.fb', m.target);
        if (!fb) return;

        var qid = qEl.dataset.qid;
        var item = AI.Q_BY_ID[qid];
        if (!item) return;
        var isOk = fb.classList.contains('ok');
        var given = '';
        if (!isOk) {
          var wEntry = S.wrong && S.wrong[qid];
          var inp = $('input', qEl);
          var wrongBtn = $('.opt.wrong', qEl);
          given = (inp && inp.value) || (wrongBtn && wrongBtn.textContent.replace(/^[A-D]\.\s*/, '')) || (wEntry && wEntry.given) || '';
        }
        var diag = AI.recordResult(item.q, isOk, given, item.unit, item.secIdx);
        if (!isOk && diag) {
          var box = document.createElement('div');
          box.className = 'ai-diag-box';
          box.innerHTML = '<b>🤖 Phân tích lỗi sâu từ AI: ' + esc(diag.title) + '</b><br>' +
            (diag.nearNote ? '<span>' + rich(diag.nearNote) + '</span><br>' : '') +
            '<span>' + esc(diag.desc) + '</span> ' +
            '<a href="#/tutor/drill?mode=unit&unit=' + esc(item.unit) + '&sec=' + item.secIdx + '" style="font-weight:600;white-space:nowrap">⚡ Luyện nhánh này ▸</a>';
          fb.appendChild(box);
        }
      });
    });
    obs.observe(main, { childList: true, subtree: true });
  }

  window.addEventListener('hashchange', function () { setTimeout(enhanceExistingViews, 0); });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      setTimeout(enhanceExistingViews, 0);
      watchExistingQuizFeedback();
    });
  } else {
    setTimeout(enhanceExistingViews, 0);
    watchExistingQuizFeedback();
  }
})();
