/* Ghi chú cá nhân: trang #/notes + nút 📝 ghi nhanh trên mọi trang.
   Lưu trong S.notes (localStorage destination.v1), không gửi đi đâu. */
(function () {
  'use strict';
  var DP = window.DP; if (!DP) return;
  var S = DP.S, esc = DP.esc, $ = DP.$, $all = DP.$all, toast = DP.toast;
  S.notes = S.notes || [];   // [{id, text, src:{kind,label,href}|null, pin, at, upd}]

  var UNITS = {}; (window.DEST_UNITS || []).forEach(function (u) { UNITS[u.id] = u; });
  var DLG = {}; ((window.DEST_DIALOGUES || {}).dialogues || []).forEach(function (d) { DLG[d.id] = d; });
  var LV = { b2: 'B2', c1c2: 'C1–C2' };

  // Trang hiện tại là bài nào (để gắn ghi chú vào đó)
  function currentSrc() {
    var p = location.hash.replace(/^#\/?/, '').split('/');
    if (p[0] === 'unit' && UNITS[p[1]]) {
      var u = UNITS[p[1]];
      return { kind: 'unit', label: 'Unit ' + u.no + ' ' + (LV[u.level] || '') + ' · ' + u.titleVi, href: '#/unit/' + u.id };
    }
    if (p[0] === 'talk' && DLG[p[1]]) {
      var d = DLG[p[1]];
      return { kind: 'talk', label: 'Hội thoại ' + d.id + ' · ' + d.titleVi, href: '#/talk/' + d.id };
    }
    return null;
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function fmt(t) { var d = new Date(t); return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
  function body(t) { return DP.rich(t).replace(/\n/g, '<br>'); }
  function sorted(list) { return list.slice().sort(function (a, b) { return (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.upd - a.upd; }); }
  function addNote(text, src) {
    text = text.trim(); if (!text) return false;
    var n = Date.now();
    S.notes.push({ id: uid(), text: text, src: src || null, pin: false, at: n, upd: n });
    DP.save(); badge(); return true;
  }
  function byId(id) { return S.notes.filter(function (n) { return n.id === id; })[0]; }
  function remove(id) { S.notes = S.notes.filter(function (n) { return n.id !== id; }); DP.S.notes = S.notes; DP.save(); badge(); }

  // Một ghi chú trong danh sách (dùng ở trang Ghi chú và trong khung ghi nhanh)
  function item(n, showSrc) {
    return '<article class="note' + (n.pin ? ' pinned' : '') + '" data-id="' + n.id + '">' +
      '<div class="note-body">' + body(n.text) + '</div>' +
      '<div class="note-meta">' +
        (showSrc && n.src ? '<a href="' + esc(n.src.href) + '">' + (n.src.kind === 'talk' ? '🗣️ ' : '📖 ') + esc(n.src.label) + '</a>' : '') +
        '<span class="muted">' + fmt(n.upd) + '</span>' +
        '<span class="note-acts">' +
          '<button class="btn ghost sm" type="button" data-n="pin" title="Ghim lên đầu">' + (n.pin ? '📌 Bỏ ghim' : '📌 Ghim') + '</button>' +
          '<button class="btn ghost sm" type="button" data-n="edit">✏️ Sửa</button>' +
          '<button class="btn ghost sm" type="button" data-n="del">🗑️ Xóa</button>' +
        '</span>' +
      '</div></article>';
  }
  // Gắn xử lý Ghim / Sửa / Xóa cho một vùng chứa ghi chú
  function wire(box, redraw) {
    box.onclick = function (e) {
      var b = e.target.closest('[data-n]'); if (!b) return;
      var art = b.closest('.note'), n = byId(art.dataset.id); if (!n) return;
      var act = b.dataset.n;
      if (act === 'pin') { n.pin = !n.pin; DP.save(); redraw(); }
      else if (act === 'del') {
        if (confirm('Xóa ghi chú này? Không khôi phục lại được.')) { remove(n.id); redraw(); toast('Đã xóa ghi chú'); }
      } else if (act === 'edit') {
        art.querySelector('.note-body').innerHTML = '<textarea class="note-input" rows="4">' + esc(n.text) + '</textarea>' +
          '<div class="row" style="margin-top:6px"><button class="btn sm" type="button" data-n="ok">💾 Lưu</button><button class="btn ghost sm" type="button" data-n="cancel">Hủy</button></div>';
        art.querySelector('.note-acts').hidden = true;
        var ta = art.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
      } else if (act === 'ok') {
        var v = art.querySelector('textarea').value.trim();
        if (!v) return toast('Ghi chú đang trống');
        n.text = v; n.upd = Date.now(); DP.save(); redraw(); toast('Đã lưu');
      } else if (act === 'cancel') redraw();
    };
  }

  // ---------- Trang #/notes ----------
  var F = { q: '', f: 'all' };
  function notesPage() {
    var main = $('#main');
    main.innerHTML = '<div class="narrow"><div class="crumbs"><a href="#/">Trang chủ</a> › Ghi chú</div>' +
      '<h1>📝 Ghi chú của tôi</h1>' +
      '<p class="muted" style="margin-top:-6px">Ghi lại điều cần nhớ: mẹo ngữ pháp, cụm từ hay, lỗi hay mắc. Ghi chú chỉ lưu trên trình duyệt của máy này.</p>' +
      '<div class="card note-new">' +
        '<textarea id="newNote" class="note-input" rows="3" placeholder="Viết ghi chú… (ví dụ: **in charge of** = phụ trách; dùng *of*, không dùng *for*)"></textarea>' +
        '<div class="row" style="justify-content:space-between;margin-top:8px">' +
          '<span class="muted small">Mẹo: **chữ đậm**, *nghiêng*. Ctrl + Enter để lưu nhanh.</span>' +
          '<button class="btn" type="button" id="saveNew">💾 Lưu ghi chú</button>' +
        '</div></div>' +
      '<div class="row" style="margin-top:16px;gap:8px;flex-wrap:wrap">' +
        '<input id="nq" class="search" type="search" placeholder="🔍 Tìm trong ghi chú…" value="' + esc(F.q) + '" style="flex:1 1 220px;margin:0">' +
        '<button class="btn ghost sm" type="button" id="exportNotes">⬇️ Tải về (.txt)</button>' +
      '</div>' +
      '<div class="filters" id="nf" style="margin-top:10px"></div>' +
      '<div id="nlist" style="margin-top:12px"></div></div>';
    var list = $('#nlist'), chips = $('#nf');
    function draw() {
      var q = DP.norm(F.q), all = S.notes;
      var groups = [['all', 'Tất cả', all.length], ['pin', '📌 Đã ghim'], ['unit', '📖 Bài học'], ['talk', '🗣️ Hội thoại'], ['free', '✏️ Tự do']];
      function inF(n, f) { return f === 'all' || (f === 'pin' ? n.pin : f === 'free' ? !n.src : n.src && n.src.kind === f); }
      chips.innerHTML = groups.map(function (g) {
        var c = all.filter(function (n) { return inF(n, g[0]); }).length;
        return '<button class="chip' + (F.f === g[0] ? ' on' : '') + '" type="button" data-f="' + g[0] + '">' + g[1] + ' (' + c + ')</button>';
      }).join('');
      var shown = sorted(all.filter(function (n) {
        return inF(n, F.f) && (!q || DP.norm(n.text + ' ' + (n.src ? n.src.label : '')).indexOf(q) >= 0);
      }));
      list.innerHTML = shown.length ? shown.map(function (n) { return item(n, true); }).join('') :
        '<p class="empty">' + (all.length ? 'Không có ghi chú nào khớp.' : 'Chưa có ghi chú nào. Viết ghi chú đầu tiên ở ô bên trên, hoặc bấm nút 📝 ở góc màn hình khi đang học một bài.') + '</p>';
    }
    chips.onclick = function (e) { var b = e.target.closest('[data-f]'); if (b) { F.f = b.dataset.f; draw(); } };
    $('#nq').oninput = function () { F.q = this.value; draw(); };
    var ta = $('#newNote');
    function saveNew() { if (addNote(ta.value, null)) { ta.value = ''; F.f = 'all'; draw(); toast('Đã lưu ghi chú'); } else toast('Ghi chú đang trống'); }
    $('#saveNew').onclick = saveNew;
    ta.onkeydown = function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); saveNew(); } };
    $('#exportNotes').onclick = exportTxt;
    wire(list, draw);
    draw();
  }
  function exportTxt() {
    if (!S.notes.length) return toast('Chưa có ghi chú để tải về');
    var txt = 'GHI CHÚ – Destination Path (' + fmt(Date.now()) + ')\n\n' + sorted(S.notes).map(function (n) {
      return (n.pin ? '[Ghim] ' : '') + (n.src ? '[' + n.src.label + '] ' : '') + fmt(n.upd) + '\n' + n.text;
    }).join('\n\n---\n\n') + '\n';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + txt], { type: 'text/plain;charset=utf-8' }));
    a.download = 'ghi-chu-destination.txt'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  DP.ROUTES.notes = notesPage;

  // ---------- Nút 📝 ghi nhanh trên mọi trang ----------
  var fab = document.createElement('button');
  fab.className = 'note-fab'; fab.type = 'button'; fab.setAttribute('aria-label', 'Ghi chú nhanh'); fab.title = 'Ghi chú nhanh (bôi đen chữ trước để trích lại)';
  fab.innerHTML = '📝<b class="note-count" hidden></b>';
  document.body.appendChild(fab);
  var sel = '';
  // Lưu đoạn chữ đang bôi đen trước khi bấm nút (bấm nút sẽ làm mất vùng chọn)
  fab.addEventListener('pointerdown', function () { sel = String(window.getSelection ? window.getSelection() : '').trim().slice(0, 400); });
  function here(src) { return S.notes.filter(function (n) { return src && n.src && n.src.href === src.href; }); }
  function badge() {
    var src = currentSrc(), c = here(src).length, b = fab.querySelector('.note-count');
    b.hidden = !c; b.textContent = c;
    fab.hidden = /^#\/notes/.test(location.hash);
  }
  window.addEventListener('hashchange', function () { closeSheet(); setTimeout(badge, 0); });

  var sheet = null;
  function closeSheet() { if (sheet) { sheet.remove(); sheet = null; fab.focus && fab.setAttribute('aria-expanded', 'false'); } }
  fab.onclick = function () {
    if (sheet) return closeSheet();
    var src = currentSrc(), quote = sel; sel = '';
    sheet = document.createElement('div'); sheet.className = 'note-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Ghi chú nhanh');
    sheet.innerHTML = '<div class="row" style="justify-content:space-between"><b>📝 Ghi chú nhanh</b><button class="icon-btn" type="button" data-x aria-label="Đóng">✕</button></div>' +
      (src ? '<label class="tog small" style="margin:6px 0"><input type="checkbox" id="nsSrc" checked> Gắn với: ' + esc(src.label) + '</label>' : '<p class="muted small" style="margin:6px 0">Ghi chú tự do</p>') +
      '<textarea id="nsText" class="note-input" rows="4" placeholder="Điều cần nhớ…">' + (quote ? esc('“' + quote + '”\n') : '') + '</textarea>' +
      '<div class="row" style="justify-content:space-between;margin-top:8px"><a class="small" href="#/notes">Xem tất cả ghi chú ›</a>' +
      '<button class="btn sm" type="button" id="nsSave">💾 Lưu</button></div>' +
      '<div id="nsHere"></div>';
    document.body.appendChild(sheet); fab.setAttribute('aria-expanded', 'true');
    var ta = $('#nsText', sheet), hereBox = $('#nsHere', sheet);
    function drawHere() {
      var h = sorted(here(src));
      hereBox.innerHTML = h.length ? '<p class="muted small" style="margin:12px 0 6px">Ghi chú của bài này (' + h.length + ')</p>' + h.map(function (n) { return item(n, false); }).join('') : '';
      badge();
    }
    wire(hereBox, drawHere); drawHere();
    function saveIt() {
      var useSrc = src && $('#nsSrc', sheet) && $('#nsSrc', sheet).checked;
      if (!addNote(ta.value, useSrc ? src : null)) return toast('Ghi chú đang trống');
      ta.value = ''; drawHere(); toast('Đã lưu ghi chú');
    }
    $('#nsSave', sheet).onclick = saveIt;
    ta.onkeydown = function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); saveIt(); }
    };
    sheet.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeSheet(); fab.focus(); } });
    $('[data-x]', sheet).onclick = closeSheet;
    ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  };
  badge();
  DP.notesCount = function () { return S.notes.length; };
})();
