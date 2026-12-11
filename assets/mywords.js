/* Từ của tôi: người học tự thêm từ mới → tự vào bộ thẻ ôn (khóa "my#<id>").
   - Trang #/words: thêm, sửa, xóa, tìm, nhập nhiều từ một lúc, tải về.
   - DP.myWords.open(en, ex, src): mở khung thêm nhanh (dùng từ ô bôi đen tra từ).
   Lưu ở S.myWords trong localStorage destination.v1 (khóa mới, không đụng dữ liệu cũ). */
(function () {
  'use strict';
  var DP = window.DP; if (!DP) return;
  var S = DP.S, esc = DP.esc, $ = DP.$, toast = DP.toast;
  S.myWords = S.myWords || [];   // [{id, en, vi, pos, ex, src, at}]

  var POS = ['', 'noun', 'verb', 'adjective', 'adverb', 'phrasal verb', 'idiom', 'phrase', 'preposition', 'conjunction', 'abbreviation'];
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function key(s) { return String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim(); }
  function find(en) { var k = key(en); return S.myWords.filter(function (w) { return key(w.en) === k; })[0]; }
  // Từ đã có sẵn trong bài học / hội thoại của web?
  function builtIn(en) {
    var k = key(en);
    return DP.allCards().filter(function (c) { return c.key.indexOf('my#') !== 0 && key(c.v.en.split('/')[0].replace(/\(.*?\)/g, '')) === k; })[0];
  }
  function add(o) {
    var w = { id: uid(), en: o.en.trim(), vi: o.vi.trim(), pos: o.pos || '', ex: (o.ex || '').trim(), src: o.src || '', at: Date.now() };
    S.myWords.push(w);
    S.cards['my#' + w.id] = { box: 0, due: DP.today() };  // vào thẻ ngay, ôn từ hôm nay
    DP.save(); return w;
  }
  function remove(id) {
    S.myWords = S.myWords.filter(function (w) { return w.id !== id; });
    DP.S.myWords = S.myWords; delete S.cards['my#' + id]; DP.save();
  }
  function boxOf(w) { var c = S.cards['my#' + w.id]; return c ? c.box : null; }
  function dictUrl(en) { return 'https://dictionary.cambridge.org/search/direct/?datasetsearch=english-vietnamese&q=' + encodeURIComponent(key(en.split('/')[0].replace(/\(.*?\)/g, ''))); }

  // Ô nhập một từ (dùng cho trang và khung thêm nhanh)
  function formHtml(w, idp) {
    w = w || {};
    return '<div class="mw-form">' +
      '<label>Từ / cụm từ tiếng Anh <input id="' + idp + 'en" class="note-input" maxlength="80" value="' + esc(w.en || '') + '" placeholder="vd: bill of lading" autocomplete="off" spellcheck="false"></label>' +
      '<label>Nghĩa tiếng Việt <input id="' + idp + 'vi" class="note-input" maxlength="160" value="' + esc(w.vi || '') + '" placeholder="vd: vận đơn" autocomplete="off"></label>' +
      '<div class="mw-row"><label>Từ loại <select id="' + idp + 'pos">' + POS.map(function (p) { return '<option value="' + p + '"' + (p === (w.pos || '') ? ' selected' : '') + '>' + (p || '— không chọn —') + '</option>'; }).join('') + '</select></label>' +
      '<a class="small" id="' + idp + 'dict" href="#" target="_blank" rel="noopener noreferrer">📖 Tra Cambridge</a></div>' +
      '<label>Câu ví dụ (không bắt buộc) <textarea id="' + idp + 'ex" class="note-input" rows="2" maxlength="300" placeholder="Câu bạn gặp từ này, giúp nhớ lâu hơn">' + esc(w.ex || '') + '</textarea></label>' +
      '<p class="small mw-msg" id="' + idp + 'msg" aria-live="polite"></p></div>';
  }
  // Gắn kiểm tra trùng + liên kết Cambridge; trả về hàm đọc giá trị (null nếu chưa hợp lệ)
  function wireForm(root, idp, editingId) {
    var en = $('#' + idp + 'en', root), msg = $('#' + idp + 'msg', root), dict = $('#' + idp + 'dict', root);
    function check() {
      var v = en.value.trim(); dict.href = v ? dictUrl(v) : 'https://dictionary.cambridge.org/';
      var mine = v && find(v), bi = v && builtIn(v);
      msg.innerHTML = mine && mine.id !== editingId ? '⚠️ Từ này đã có trong <b>Từ của tôi</b>.' :
        bi ? 'ℹ️ Web đã có từ này (' + esc(bi.src) + ', nghĩa: ' + esc(bi.v.vi) + '). <button type="button" class="btn ghost sm" data-addbi="' + esc(bi.key) + '">Thêm thẻ có sẵn</button>' : '';
    }
    en.addEventListener('input', check); check();
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-addbi]'); if (!b) return;
      toast(DP.addCardKeys([b.dataset.addbi]) ? 'Đã thêm thẻ vào bộ ôn' : 'Thẻ này đã có trong bộ ôn');
    });
    return function () {
      var o = { en: en.value.trim(), vi: $('#' + idp + 'vi', root).value.trim(), pos: $('#' + idp + 'pos', root).value, ex: $('#' + idp + 'ex', root).value.trim() };
      if (!o.en || !/[a-z]/i.test(o.en)) { toast('Nhập từ tiếng Anh'); en.focus(); return null; }
      if (!o.vi) { toast('Nhập nghĩa tiếng Việt'); $('#' + idp + 'vi', root).focus(); return null; }
      var mine = find(o.en); if (mine && mine.id !== editingId) { toast('Từ này đã có trong Từ của tôi'); return null; }
      return o;
    };
  }

  // ---------- Trang #/words ----------
  var Q = '';
  function page() {
    var main = $('#main');
    main.innerHTML = '<div class="narrow"><div class="crumbs"><a href="#/">Trang chủ</a> › Từ của tôi</div>' +
      '<h1>🗂️ Từ của tôi</h1>' +
      '<p class="muted" style="margin-top:-6px">Gặp từ mới ở đâu cũng thêm vào đây: từ tự vào <a href="#/cards">bộ thẻ</a> và được nhắc ôn theo lịch lặp lại ngắt quãng. Mẹo: trên web, <b>bôi đen một từ</b> rồi bấm <b>＋ Thêm thẻ</b>.</p>' +
      '<div class="card">' + formHtml(null, 'p') +
        '<div class="row" style="justify-content:space-between"><span class="small muted">Enter để lưu</span><button class="btn" type="button" id="pSave">＋ Thêm vào thẻ</button></div></div>' +
      '<details class="card mw-bulk"><summary><b>📋 Nhập nhiều từ một lúc</b></summary>' +
        '<p class="small muted">Mỗi dòng một từ: <code>từ tiếng Anh | nghĩa tiếng Việt | câu ví dụ</code> (câu ví dụ có thể bỏ). Dấu <code>|</code>, Tab hoặc <code> - </code> đều được.</p>' +
        '<textarea id="bulk" class="note-input" rows="5" placeholder="lead time | thời gian chờ hàng\nfreight forwarder | công ty giao nhận | Our freight forwarder booked the vessel.\ndemurrage - phí lưu container tại bãi"></textarea>' +
        '<div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn sm" type="button" id="bulkSave">Thêm các từ này</button></div></details>' +
      '<div class="row" style="margin-top:16px;gap:8px;flex-wrap:wrap">' +
        '<input id="mq" class="search" type="search" placeholder="🔍 Tìm từ hoặc nghĩa…" value="' + esc(Q) + '" style="flex:1 1 220px;margin:0">' +
        '<a class="btn ghost sm" href="#/cards">🃏 Ôn thẻ</a><button class="btn ghost sm" type="button" id="mExport">⬇️ Tải về (.csv)</button></div>' +
      '<div id="mlist" style="margin-top:12px"></div></div>';
    var get = wireForm(main, 'p', null), list = $('#mlist');
    function save() {
      var o = get(); if (!o) return;
      add(o); ['pen', 'pvi', 'pex'].forEach(function (i) { $('#' + i).value = ''; }); $('#ppos').value = '';
      $('#pmsg').innerHTML = ''; $('#pen').focus(); draw(); toast('Đã thêm “' + o.en + '” vào thẻ');
    }
    $('#pSave').onclick = save;
    ['pen', 'pvi'].forEach(function (i) { $('#' + i).onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); save(); } }; });
    $('#bulkSave').onclick = function () {
      var lines = $('#bulk').value.split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean), ok = 0, skip = [];
      lines.forEach(function (l) {
        var p = l.split(/\s*\|\s*|\t|\s+[-–—]\s+/);
        if (p.length < 2 || !p[0] || !p[1] || !/[a-z]/i.test(p[0])) { skip.push(l); return; }
        if (find(p[0])) { skip.push(l + ' (đã có)'); return; }
        add({ en: p[0], vi: p[1], ex: p.slice(2).join(' ') }); ok++;
      });
      $('#bulk').value = skip.join('\n');
      draw(); toast('Đã thêm ' + ok + ' từ' + (skip.length ? ', còn ' + skip.length + ' dòng chưa thêm được (xem trong ô)' : ''));
    };
    $('#mq').oninput = function () { Q = this.value; draw(); };
    $('#mExport').onclick = exportCsv;
    function draw() {
      var q = key(Q), all = S.myWords.slice().sort(function (a, b) { return b.at - a.at; });
      var shown = all.filter(function (w) { return !q || key(w.en + ' ' + w.vi + ' ' + w.ex).indexOf(q) >= 0; });
      list.innerHTML = '<p class="small muted">' + all.length + ' từ' + (q ? ' · ' + shown.length + ' khớp' : '') + '</p>' +
        (shown.length ? shown.map(function (w) {
          var b = boxOf(w);
          return '<article class="note mw-item" data-id="' + w.id + '"><div class="mw-head"><b class="w">' + esc(w.en) + '</b> ' + DP.sayBtn(w.en) +
            ' <a class="dict-link" href="' + esc(dictUrl(w.en)) + '" target="_blank" rel="noopener noreferrer" title="Tra Cambridge">📖</a>' +
            (w.pos ? ' <span class="pos">' + esc(w.pos) + '</span>' : '') +
            '<span class="mw-box" title="Hộp càng cao càng nhớ lâu">' + (b == null ? 'chưa có thẻ' : 'Hộp ' + b + '/5') + '</span></div>' +
            '<div>' + esc(w.vi) + '</div>' + (w.ex ? '<div class="small muted mw-ex">“' + esc(w.ex) + '” ' + DP.sayBtn(w.ex) + '</div>' : '') +
            '<div class="note-meta">' + (w.src ? '<span class="muted">' + esc(w.src) + '</span>' : '') +
            '<span class="note-acts"><button class="btn ghost sm" type="button" data-m="edit">✏️ Sửa</button><button class="btn ghost sm" type="button" data-m="del">🗑️ Xóa</button></span></div></article>';
        }).join('') : '<p class="empty">' + (all.length ? 'Không có từ nào khớp.' : 'Chưa có từ nào. Thêm từ đầu tiên ở ô bên trên nhé!') + '</p>');
    }
    list.onclick = function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return;
      var art = b.closest('.mw-item'), w = S.myWords.filter(function (x) { return x.id === art.dataset.id; })[0]; if (!w) return;
      if (b.dataset.m === 'del') {
        if (confirm('Xóa “' + w.en + '” và thẻ ôn của từ này? Không khôi phục lại được.')) { remove(w.id); draw(); toast('Đã xóa'); }
      } else if (b.dataset.m === 'edit') {
        art.innerHTML = formHtml(w, 'e') + '<div class="row"><button class="btn sm" type="button" data-m="ok">💾 Lưu</button><button class="btn ghost sm" type="button" data-m="cancel">Hủy</button></div>';
        art._get = wireForm(art, 'e', w.id); $('#een', art).focus();
      } else if (b.dataset.m === 'ok') {
        var o = art._get(); if (!o) return;
        w.en = o.en; w.vi = o.vi; w.pos = o.pos; w.ex = o.ex; DP.save(); draw(); toast('Đã lưu');
      } else if (b.dataset.m === 'cancel') draw();
    };
    draw();
  }
  function exportCsv() {
    if (!S.myWords.length) return toast('Chưa có từ để tải về');
    var cell = function (s) { return '"' + String(s || '').replace(/"/g, '""') + '"'; };
    var csv = 'English,Tiếng Việt,Từ loại,Ví dụ,Nguồn\n' + S.myWords.map(function (w) { return [w.en, w.vi, w.pos, w.ex, w.src].map(cell).join(','); }).join('\n') + '\n';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'tu-cua-toi.csv'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  DP.ROUTES.words = page;

  // ---------- Khung thêm nhanh (gọi từ ô bôi đen) ----------
  var sheet = null;
  function close() { if (sheet) { sheet.remove(); sheet = null; } }
  function open(en, ex, src) {
    close();
    var mine = find(en);
    sheet = document.createElement('div'); sheet.className = 'note-sheet mw-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Thêm thẻ từ');
    sheet.innerHTML = '<div class="row" style="justify-content:space-between"><b>🗂️ Thêm vào Từ của tôi</b><button class="icon-btn" type="button" data-x aria-label="Đóng">✕</button></div>' +
      (mine ? '<p class="small">“' + esc(mine.en) + '” đã có: <b>' + esc(mine.vi) + '</b>. <a href="#/words">Xem Từ của tôi ›</a></p>' :
        formHtml({ en: en, ex: ex }, 'q') + '<div class="row" style="justify-content:space-between"><a class="small" href="#/words">Từ của tôi ›</a><button class="btn sm" type="button" id="qSave">＋ Thêm vào thẻ</button></div>');
    document.body.appendChild(sheet);
    $('[data-x]', sheet).onclick = close;
    sheet.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    if (mine) return;
    var get = wireForm(sheet, 'q', null);
    function save() { var o = get(); if (!o) return; o.src = src || ''; add(o); close(); toast('Đã thêm “' + o.en + '” vào thẻ 🃏'); }
    $('#qSave', sheet).onclick = save;
    ['qen', 'qvi'].forEach(function (i) { $('#' + i, sheet).onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); save(); } }; });
    $('#qvi', sheet).focus();
  }
  window.addEventListener('hashchange', close);
  DP.myWords = { open: open, add: add, find: find, list: function () { return S.myWords; } };
})();
