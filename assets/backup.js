/* Sao lưu / Khôi phục: chuyển tiến độ học giữa máy tính và điện thoại bằng một file .json.
   - Sao lưu: tải toàn bộ S (localStorage destination.v1) thành file, bỏ khóa Gemini riêng tư.
   - Khôi phục: "Gộp" (giữ cái tốt hơn của cả hai máy) hoặc "Thay thế" (dùng y nguyên file).
   - Trước khi khôi phục luôn cất bản hiện tại vào destination.v1.truoc-khoi-phuc để hoàn tác. */
(function () {
  'use strict';
  var DP = window.DP; if (!DP) return;
  var KEY = 'destination.v1', UNDO = 'destination.v1.truoc-khoi-phuc', $ = DP.$, esc = DP.esc, toast = DP.toast;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function stripSecret(s) { if (s.ai && s.ai.prefs && s.ai.prefs.geminiKey) delete s.ai.prefs.geminiKey; return s; }
  function stats(s) {
    var u = s.units || {};
    return {
      units: Object.keys(u).filter(function (k) { var x = u[k]; return x && (x.tries || x.tries2 || x.tries3 || x.read); }).length,
      cards: Object.keys(s.cards || {}).length, notes: (s.notes || []).length,
      words: (s.myWords || []).length, wrong: Object.keys(s.wrong || {}).length
    };
  }
  function statLine(s) {
    var t = stats(s);
    return t.units + ' Unit đã học · ' + t.cards + ' thẻ · ' + t.words + ' từ của tôi · ' + t.notes + ' ghi chú · ' + t.wrong + ' câu trong sổ lỗi';
  }
  function stamp() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '_' + p(d.getHours()) + 'h' + p(d.getMinutes()); }

  function download() {
    var data = { app: 'destination-path', version: 1, at: new Date().toISOString(), state: stripSecret(clone(DP.S)) };
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    a.download = 'destination-sao-luu_' + stamp() + '.json'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    DP.S.lastBackup = Date.now(); DP.save();
    toast('Đã tải file sao lưu');
  }

  // Gộp: mỗi phần giữ kết quả tốt hơn của hai máy
  function merge(cur, inc) {
    var out = clone(cur);
    out.units = out.units || {};
    Object.keys(inc.units || {}).forEach(function (id) {
      var a = out.units[id] || {}, b = inc.units[id] || {}, m = {};
      Object.keys(a).concat(Object.keys(b)).forEach(function (k) {
        var x = a[k], y = b[k];
        if (typeof x === 'number' && typeof y === 'number') m[k] = /^last/.test(k) ? y : Math.max(x, y);
        else if (typeof x === 'boolean' || typeof y === 'boolean') m[k] = !!(x || y);
        else m[k] = x !== undefined ? x : y;
      });
      out.units[id] = m;
    });
    out.wrong = out.wrong || {};
    Object.keys(inc.wrong || {}).forEach(function (q) { var a = out.wrong[q], b = inc.wrong[q]; out.wrong[q] = !a ? b : ((b.n || 0) > (a.n || 0) ? b : a); });
    out.cards = out.cards || {};
    Object.keys(inc.cards || {}).forEach(function (k) { var a = out.cards[k], b = inc.cards[k]; if (!a || (b.box || 0) > (a.box || 0)) out.cards[k] = b; });
    out.plan = out.plan || {};
    Object.keys(inc.plan || {}).forEach(function (d) { if (inc.plan[d]) out.plan[d] = inc.plan[d]; });
    if (inc.start && (!out.start || inc.start < out.start)) out.start = inc.start;
    if (inc.streak && inc.streak.last && (!out.streak || !out.streak.last || inc.streak.last > out.streak.last ||
      (inc.streak.last === out.streak.last && inc.streak.n > out.streak.n))) out.streak = inc.streak;
    // Danh sách có id: ghép, không trùng
    ['notes', 'myWords'].forEach(function (f) {
      var list = (out[f] || []).slice(), ids = {}, ens = {};
      list.forEach(function (x) { ids[x.id] = 1; if (x.en) ens[String(x.en).toLowerCase().trim()] = 1; });
      (inc[f] || []).forEach(function (x) {
        if (!x || ids[x.id]) return;
        if (f === 'myWords' && ens[String(x.en).toLowerCase().trim()]) return;
        list.push(x); ids[x.id] = 1;
      });
      out[f] = list;
    });
    // Các phần khác (cài đặt giọng đọc, AI…): giữ của máy này, chỉ lấy thêm phần máy này chưa có
    Object.keys(inc).forEach(function (k) { if (out[k] === undefined) out[k] = inc[k]; });
    return out;
  }

  function apply(next) {
    var cur = DP.S, key = cur.ai && cur.ai.prefs && cur.ai.prefs.geminiKey;
    try { localStorage.setItem(UNDO, JSON.stringify({ at: Date.now(), state: cur })); } catch (e) {}
    next = stripSecret(clone(next));
    if (key) { next.ai = next.ai || {}; next.ai.prefs = next.ai.prefs || {}; next.ai.prefs.geminiKey = key; }
    try { localStorage.setItem(KEY, JSON.stringify(next)); }
    catch (e) { toast('Không lưu được: bộ nhớ trình duyệt đầy'); return; }
    sessionStorage.setItem('dp-restored', '1');
    location.reload();
  }

  function page() {
    var undo = null; try { undo = JSON.parse(localStorage.getItem(UNDO) || 'null'); } catch (e) {}
    var last = DP.S.lastBackup;
    $('#main').innerHTML = '<div class="narrow"><div class="crumbs"><a href="#/">Trang chủ</a> › Sao lưu</div>' +
      '<h1>💾 Sao lưu / Khôi phục</h1>' +
      '<p class="muted" style="margin-top:-6px">Tiến độ chỉ lưu trên trình duyệt của từng máy. Muốn học tiếp ở máy khác (máy tính ↔ điện thoại) thì <b>sao lưu</b> ở máy này rồi <b>khôi phục</b> ở máy kia.</p>' +
      (sessionStorage.getItem('dp-restored') ? '<div class="card bk-ok">✅ Đã khôi phục xong. Hiện có: ' + esc(statLine(DP.S)) + '</div>' : '') +
      '<div class="card"><h2>1. Sao lưu máy này</h2><p class="small muted">Đang có: ' + esc(statLine(DP.S)) + '</p>' +
        '<button class="btn" type="button" id="bkDown">⬇️ Tải file sao lưu (.json)</button>' +
        '<p class="small muted" style="margin-bottom:0">' + (last ? 'Lần sao lưu gần nhất: ' + new Date(last).toLocaleString('vi-VN') + '. ' : '') +
        'Gửi file sang máy kia qua Zalo "Cloud của tôi", Google Drive hoặc email cho chính mình. Khóa Gemini (nếu có) <b>không</b> nằm trong file.</p></div>' +
      '<div class="card"><h2>2. Khôi phục từ file</h2>' +
        '<label class="btn ghost" for="bkFile" style="cursor:pointer">📂 Chọn file sao lưu…</label><input type="file" id="bkFile" accept=".json,application/json" hidden>' +
        '<div id="bkPreview"></div></div>' +
      (undo ? '<div class="card"><h2>Hoàn tác lần khôi phục trước</h2><p class="small muted">Trạng thái trước khi khôi phục (' + new Date(undo.at).toLocaleString('vi-VN') + '): ' + esc(statLine(undo.state || {})) + '</p>' +
        '<button class="btn ghost sm" type="button" id="bkUndo">↩️ Quay về trạng thái đó</button></div>' : '') +
      '</div>';
    sessionStorage.removeItem('dp-restored');
    $('#bkDown').onclick = download;
    if (undo) $('#bkUndo').onclick = function () {
      if (confirm('Quay về trạng thái trước lần khôi phục? Tiến độ hiện tại sẽ được cất lại để có thể hoàn tác tiếp.')) apply(undo.state);
    };
    $('#bkFile').onchange = function () {
      var f = this.files[0], box = $('#bkPreview'); if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var d; try { d = JSON.parse(rd.result); } catch (e) { d = null; }
        var st = d && d.app === 'destination-path' && d.state;
        if (!st || typeof st !== 'object' || typeof st.cards !== 'object') { box.innerHTML = '<p class="bk-err">⚠️ File này không phải file sao lưu của Destination Path.</p>'; return; }
        box.innerHTML = '<p class="small">File <b>' + esc(f.name) + '</b>, tạo lúc ' + esc(new Date(d.at).toLocaleString('vi-VN')) + ':<br>' + esc(statLine(st)) + '</p>' +
          '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" type="button" id="bkMerge">🔀 Gộp với máy này (nên dùng)</button>' +
          '<button class="btn ghost" type="button" id="bkReplace">♻️ Thay thế toàn bộ</button></div>' +
          '<p class="small muted"><b>Gộp</b>: giữ điểm cao hơn, thẻ nhớ tốt hơn, ghép ghi chú và từ của cả hai máy. <b>Thay thế</b>: xóa tiến độ máy này, dùng y nguyên file. Cả hai đều hoàn tác được.</p>';
        $('#bkMerge').onclick = function () { apply(merge(DP.S, st)); };
        $('#bkReplace').onclick = function () {
          if (confirm('Thay toàn bộ tiến độ trên máy này bằng file? (Có thể hoàn tác ở cuối trang Sao lưu.)')) apply(st);
        };
      };
      rd.readAsText(f);
    };
  }
  DP.ROUTES.backup = page;
  DP.backup = { merge: merge, stats: stats };
})();
