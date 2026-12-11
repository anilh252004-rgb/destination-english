/* Destination Path – toàn bộ logic. JS thuần, không build.
   Dữ liệu: window.DEST_UNITS (các file data/*.js push vào).
   Tiến độ: localStorage "destination.v1". */
(function () {
  'use strict';

  // ---------- Danh mục cấp độ và khung Unit ----------
  var LEVELS = {
    b2: { id: 'b2', name: 'B2', full: 'B2 – Upper-Intermediate', color: 'var(--b2)',
      desc: '28 Unit xen kẽ ngữ pháp và từ vựng theo chủ đề, trình độ B2 (FCE).' },
    c1c2: { id: 'c1c2', name: 'C1–C2', full: 'C1–C2 – Advanced & Proficiency', color: 'var(--c1)',
      desc: '26 Unit nâng cao: cấu trúc câu phức, đảo ngữ, cụm danh từ, thành ngữ (CAE/CPE).' }
  };

  var UNITS = (window.DEST_UNITS || []).slice().sort(function (a, b) {
    return a.level === b.level ? a.no - b.no : (a.level === 'b2' ? -1 : 1);
  });
  var BY_ID = {};
  UNITS.forEach(function (u) { BY_ID[u.id] = u; u.extra = []; u.extra3 = []; });
  // Bộ 2 – bài tập mở rộng (data/extra_*.js). Không đụng vào u.exercises để giữ khóa Sổ lỗi sai cũ.
  (window.DEST_EXTRA || []).forEach(function (x) { var u = BY_ID[x.unit]; if (u) u.extra = u.extra.concat(x.exercises || []); });
  // Bộ 3 – bài tập kiểu đề thi (data/extra3.js, sinh từ bai_tap_bo3/*.md), khóa "b2-01:y3"
  (window.DEST_EXTRA3 || []).forEach(function (x) { var u = BY_ID[x.unit]; if (u) u.extra3 = u.extra3.concat(x.exercises || []); });
  // Lấy câu theo khóa: "b2-01:3" (Bộ 1), "b2-01:x3" (Bộ 2), "b2-01:y3" (Bộ 3)
  function getQ(id) {
    var p = id.split(':'), u = BY_ID[p[0]]; if (!u || p[1] == null) return null;
    var c = p[1].charAt(0), q = c === 'x' ? u.extra[+p[1].slice(1)] : c === 'y' ? u.extra3[+p[1].slice(1)] : (u.exercises || [])[+p[1]];
    return q ? { u: u, q: q } : null;
  }

  // Kế hoạch 30 ngày: B2 ngày 1–14 (2 Unit/ngày), ôn ngày 15, C1–C2 ngày 16–28, ôn 29–30.
  function buildPlan() {
    var plan = [], b2 = UNITS.filter(function (u) { return u.level === 'b2'; }),
      c = UNITS.filter(function (u) { return u.level === 'c1c2'; });
    for (var d = 1; d <= 14; d++) plan.push({ day: d, units: b2.slice((d - 1) * 2, d * 2).map(id), task: 'Học bài + làm bài tập, ôn thẻ từ 10 phút' });
    plan.push({ day: 15, units: [], task: 'Ôn tập B2: làm lại Sổ lỗi sai, ôn hết thẻ từ đến hạn, làm lại 3 Unit điểm thấp nhất', review: 'b2' });
    for (var k = 0; k < 13; k++) plan.push({ day: 16 + k, units: c.slice(k * 2, k * 2 + 2).map(id), task: 'Học bài + làm bài tập, ôn thẻ từ 15 phút' });
    plan.push({ day: 29, units: [], task: 'Ôn tập C1–C2: làm lại Sổ lỗi sai, ôn thẻ từ, làm lại các Unit dưới 80%', review: 'c1c2' });
    plan.push({ day: 30, units: [], task: 'Tổng ôn: mỗi Unit làm lại 5 câu sai nhiều nhất, tự viết đoạn văn 150 từ dùng 10 từ mới', review: 'all' });
    return plan;
    function id(u) { return u.id; }
  }
  var PLAN = buildPlan();

  // ---------- Trạng thái ----------
  var KEY = 'destination.v1';
  var S = load();
  function load() {
    var s;
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { s = {}; }
    s.units = s.units || {};      // id -> {best, last, tries, read}
    s.wrong = s.wrong || {};      // qid -> {n, at}
    s.cards = s.cards || {};      // cardKey -> {box, due}
    s.plan = s.plan || {};        // day -> true
    s.start = s.start || today();
    s.streak = s.streak || { last: null, n: 0 };
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayDiff(a, b) { return Math.round((new Date(b) - new Date(a)) / 864e5); }
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function touchStreak() {
    var t = today(), last = S.streak.last;
    if (last === t) return;
    S.streak.n = last && dayDiff(last, t) === 1 ? S.streak.n + 1 : 1;
    S.streak.last = t; save();
  }

  // ---------- Tiện ích ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // **đậm** trong nội dung bài học
  function rich(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\w)/g, '$1<em>$2</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function norm(s) {
    return String(s || '').toLowerCase().replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"')
      .replace(/[.,!?;:]+$/g, '').replace(/\s+/g, ' ').trim();
  }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status');
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2200);
  }
  // ---------- Đọc to (Web Speech) – dùng chung cho cả web ----------
  // Xử lý các lỗi hay gặp: giọng online im lặng, Chrome bỏ câu khi cancel() rồi speak() ngay,
  // utterance bị dọn rác nên không có onend, trình duyệt trong app (Zalo/Facebook) không có TTS.
  var TTS = (function () {
    var ok = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
    var synth = ok ? window.speechSynthesis : null;
    var voices = [], bad = {}, keep = [], seq = 0, helped = false;
    function load() { if (ok) voices = synth.getVoices().filter(function (v) { return /^en([-_]|$)/i.test(v.lang); }); }
    if (ok) { load(); if (synth.addEventListener) synth.addEventListener('voiceschanged', load); else synth.onvoiceschanged = load; }
    function rank(v) {
      var s = 0;
      if (/Microsoft.*Natural/i.test(v.name)) s += 12;   // giọng tự nhiên của Edge: hay, ổn định
      else if (v.localService) s += 10;                 // giọng có sẵn trên máy: không cần mạng
      else if (/Google/i.test(v.name)) s += 5;           // giọng online của Chrome: đôi khi im lặng
      if (/GB/i.test(v.lang)) s += 3; else if (/US/i.test(v.lang)) s += 2;
      return s;
    }
    function list() { return voices.filter(function (v) { return !bad[v.name]; }).sort(function (a, b) { return rank(b) - rank(a); }); }
    function byName(n) { return list().filter(function (v) { return v.name === n; })[0]; }
    function pick(who) {
      var L = list(), a = (S.voice && byName(S.voice)) || L[0] || null;
      if (who !== 'B') return a;
      var diff = L.filter(function (v) { return a && v.name !== a.name; });
      // Vai B: ưu tiên giọng khác giọng A, khác giọng vùng (Anh/Mỹ) nếu có
      return diff.filter(function (v) { return a && v.lang !== a.lang; })[0] || diff[0] || a;
    }
    function help(kind) {
      if (helped) return; helped = true;
      var box = document.createElement('div'); box.className = 'tts-help'; box.setAttribute('role', 'alert');
      box.innerHTML = '<b>' + (kind === 'none' ? 'Trình duyệt này không có chức năng đọc to.' : 'Máy chưa phát được giọng đọc tiếng Anh.') + '</b>' +
        '<ul>' + (kind === 'none' ? '<li>Nếu bạn mở link từ <b>Zalo, Facebook, Messenger</b>: bấm ⋮ hoặc ⋯ → <b>Mở bằng Chrome / Safari</b>.</li>' : '') +
        '<li>Kiểm tra âm lượng, tắt chế độ im lặng; dùng <b>Chrome</b> hoặc <b>Edge</b> bản mới.</li>' +
        '<li><b>Windows:</b> Cài đặt → Thời gian và ngôn ngữ → Giọng nói → Thêm giọng → English.</li>' +
        '<li><b>Android:</b> Cài đặt → Hệ thống → Ngôn ngữ → Đầu ra chuyển văn bản thành lời nói → chọn Google, tải dữ liệu tiếng Anh.</li>' +
        '<li><b>iPhone:</b> Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → English.</li>' +
        (kind === 'none' ? '' : '<li>Hoặc chọn giọng khác ở mục <b>Giọng đọc</b> trong trang Hội thoại.</li>') +
        '</ul><button class="btn sm" type="button">Đã hiểu</button>';
      document.body.appendChild(box);
      box.querySelector('button').onclick = function () { box.remove(); helped = false; };
    }
    function speak(text, opt) {
      opt = opt || {};
      if (!ok) { help('none'); if (opt.onend) opt.onend('fail'); return; }
      var my = ++seq;
      function go(attempt) {
        if (my !== seq) return;
        var u = new SpeechSynthesisUtterance(text), v = attempt < 2 ? pick(opt.who) : null, a = pick('A');
        if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
        u.rate = opt.rate || 0.92;
        u.pitch = opt.who === 'B' && v && a && v.name === a.name ? 1.25 : 1;
        var started = false, over = false, wd, fb;
        function clean() { over = true; clearTimeout(wd); clearTimeout(fb); var k = keep.indexOf(u); if (k >= 0) keep.splice(k, 1); }
        function fin(r) { if (over) return; clean(); if (my === seq && opt.onend) opt.onend(r); }
        function retry() {
          if (over) return; clean(); if (my !== seq) return;
          if (v) bad[v.name] = 1;
          if (attempt < 2) { synth.cancel(); setTimeout(function () { go(attempt + 1); }, 150); }
          else { help('fail'); if (opt.onend) opt.onend('fail'); }
        }
        u.onstart = function () {
          started = true;
          // Dự phòng khi trình duyệt không gọi onend: tính từ lúc BẮT ĐẦU nói
          fb = setTimeout(function () { fin(); }, 2500 + text.split(/\s+/).length * 750 / u.rate);
        };
        u.onend = function () { fin(); };
        u.onerror = function (e) { if (e.error === 'interrupted' || e.error === 'canceled') fin('stopped'); else retry(); };
        wd = setTimeout(function () { if (!started) retry(); }, attempt === 0 ? 3500 : 2500);
        keep.push(u); // giữ tham chiếu để Chrome không dọn rác utterance
        if (synth.paused) synth.resume();
        synth.speak(u);
      }
      if (synth.speaking || synth.pending) { synth.cancel(); setTimeout(function () { go(0); }, 80); }
      else go(0);
    }
    function stop() { seq++; if (ok) synth.cancel(); }
    return { ok: ok, speak: speak, stop: stop, pick: pick, voices: function () { return list(); } };
  })();
  function say(text) { TTS.speak(text, { rate: 0.92 }); }
  function sayBtn(text) { return '<button class="say" type="button" data-say="' + esc(text) + '" aria-label="Nghe phát âm">🔊</button>'; }
  function kindBadge(u) { return u.kind === 'grammar' ? '<span class="badge g">Ngữ pháp</span>' : '<span class="badge v">Từ vựng</span>'; }
  function unitPct(u) { var r = S.units[u.id]; return r && r.best != null ? r.best : r && r.best2 != null ? r.best2 : r && r.best3 != null ? r.best3 : null; }

  // ---------- Thẻ từ (Leitner 5 hộp) ----------
  var INTERVAL = [0, 1, 3, 7, 16, 35];
  function allCards() {
    var out = [];
    UNITS.forEach(function (u) { (u.vocab || []).forEach(function (v, i) { out.push({ key: u.id + '#' + i, u: u, v: v, src: 'Unit ' + u.no + ' · ' + u.titleVi }); }); });
    var D = window.DEST_DIALOGUES;
    if (D) {
      D.dialogues.forEach(function (d) {
        d.keyPhrases.forEach(function (k, i) { out.push({ key: 'dlg' + d.id + '#' + i, v: { en: k.en, vi: k.vi, ex: exampleFor(d, k.en) }, src: 'Hội thoại ' + d.id + ' · ' + d.titleVi }); });
      });
      D.words.forEach(function (w, i) {
        var d = w.d && w.d[0] ? D.dialogues[w.d[0] - 1] : null;
        out.push({ key: 'dlgw#' + i, v: { en: w.en, pos: w.pos, vi: w.vi, ex: d ? exampleFor(d, w.en) : '' }, src: d ? 'Hội thoại ' + d.id + ' · ' + d.titleVi : 'Từ vựng hội thoại' });
      });
    }
    // Từ của tôi (assets/mywords.js): người học tự thêm, khóa thẻ "my#<id>"
    (S.myWords || []).forEach(function (w) { out.push({ key: 'my#' + w.id, v: { en: w.en, pos: w.pos, vi: w.vi, ex: w.ex }, src: '🗂️ Từ của tôi' + (w.src ? ' · ' + w.src : '') }); });
    return out;
  }
  function dueCards() {
    var t = today();
    return allCards().filter(function (c) { var s = S.cards[c.key]; return s && s.due <= t; });
  }
  // Câu trong hội thoại chứa cụm từ (để làm ví dụ cho thẻ)
  function exampleFor(d, phrase) {
    var p = phrase.toLowerCase().replace(/\(.*?\)/g, '').split('/')[0].trim();
    var hit = d.lines.filter(function (l) { return l.en.toLowerCase().indexOf(p) >= 0; })[0];
    return hit ? hit.en : '';
  }
  function addCardKeys(keys) {
    var n = 0;
    keys.forEach(function (k) { if (!S.cards[k]) { S.cards[k] = { box: 0, due: today() }; n++; } });
    save(); return n;
  }
  function addUnitCards(u) {
    var n = 0;
    (u.vocab || []).forEach(function (v, i) { var k = u.id + '#' + i; if (!S.cards[k]) { S.cards[k] = { box: 0, due: today() }; n++; } });
    save(); return n;
  }

  // ---------- Router ----------
  var ROUTES = {
    '': home, 'level': levelPage, 'unit': unitPage, 'cards': cardsPage, 'plan': planPage, 'mistakes': mistakesPage
  };
  // Cho phép file khác (assets/talk.js) đăng ký trang mới
  window.DP = {
    ROUTES: null, S: S, save: save, esc: esc, rich: rich, $: $, $all: $all, norm: norm, toast: toast, say: say, sayBtn: sayBtn, tts: TTS,
    today: today, touchStreak: touchStreak, addCardKeys: addCardKeys, allCards: function () { return allCards(); }, renderQ: function (q, n, id) { return renderQ(q, n, id); },
    nav: {}
  };
  function route() {
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    var fn = ROUTES[parts[0]] || home;
    var main = $('#main');
    main.innerHTML = '';
    fn.apply(null, parts.slice(1).map(decodeURIComponent));
    var navKey = parts[0] === 'level' ? parts[1] : parts[0] === 'unit' ? ((BY_ID[parts[1]] || {}).level) : (parts[0] || 'home');
    $all('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.dataset.nav === navKey); });
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', route);

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-say]');
    if (b) { e.preventDefault(); e.stopPropagation(); say(b.dataset.say); }
  });
  $('#themeBtn').addEventListener('click', function () {
    var cur = document.documentElement.dataset.theme ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    S.theme = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = S.theme; save();
  });

  // ---------- Trang chủ ----------
  function home() {
    var main = $('#main');
    var dayNo = Math.min(30, Math.max(1, dayDiff(S.start, today()) + 1));
    var nextDay = PLAN.filter(function (p) { return !S.plan[p.day]; })[0];
    var done = UNITS.filter(function (u) { return unitPct(u) != null; }).length;
    var due = dueCards().length;
    var target = nextDay && nextDay.units[0] ? BY_ID[nextDay.units[0]] : null;
    main.innerHTML =
      '<section class="hero">' +
        '<div class="card"><p class="muted small">Ngày ' + dayNo + ' / 30 · Chuỗi học ' + S.streak.n + ' ngày 🔥</p>' +
        '<h1>Chào bạn! Hôm nay học gì?</h1>' +
        (nextDay ? '<p><b>Ngày ' + nextDay.day + ':</b> ' + (nextDay.units.length ? nextDay.units.map(function (i) { var u = BY_ID[i]; return u ? esc(u.titleVi || u.title) : ''; }).join(' · ') : esc(nextDay.task)) + '</p>' : '<p>Bạn đã xong kế hoạch 30 ngày. Tuyệt vời! 🎉</p>') +
        '<div class="row">' +
          (target ? '<a class="btn" href="#/unit/' + target.id + '">Học tiếp ▸</a>' : '<a class="btn" href="#/mistakes">Ôn lỗi sai ▸</a>') +
          '<a class="btn ghost" href="#/cards">Ôn thẻ từ' + (due ? ' (' + due + ')' : '') + '</a>' +
        '</div></div>' +
        '<div class="card"><div class="kpis">' +
          '<div class="kpi"><b>' + done + '/' + UNITS.length + '</b><span>Unit đã làm</span></div>' +
          '<div class="kpi"><b>' + Object.keys(S.cards).length + '</b><span>Thẻ đang học</span></div>' +
          '<div class="kpi"><b>' + Object.keys(S.wrong).length + '</b><span>Câu cần ôn</span></div>' +
        '</div><p class="small muted" style="margin:12px 0 0">Mẹo: học đều 45–60 phút mỗi ngày hiệu quả hơn học dồn 5 tiếng cuối tuần.</p></div>' +
      '</section>' +
      '<h2>Chọn cấp độ</h2><div class="grid">' +
        Object.keys(LEVELS).map(function (k) {
          var L = LEVELS[k], us = UNITS.filter(function (u) { return u.level === k; }),
            d = us.filter(function (u) { return unitPct(u) != null; }).length, pct = us.length ? Math.round(d / us.length * 100) : 0;
          return '<a class="card unit-card" href="#/level/' + k + '" style="border-top:4px solid ' + L.color + '">' +
            '<h3>' + L.full + '</h3><p class="muted small" style="margin:0">' + L.desc + '</p>' +
            '<div class="bar" aria-label="Tiến độ ' + pct + '%"><i style="width:' + pct + '%"></i></div>' +
            '<span class="small muted">' + d + '/' + us.length + ' Unit · ' + pct + '%</span></a>';
        }).join('') +
      '</div>' +
      (window.DEST_DIALOGUES ? '<a class="card home-talk" href="#/talk"><span class="big">🗣️</span><span><b>Hội thoại công việc · Shadowing</b><br><span class="small muted">' + window.DEST_DIALOGUES.dialogues.length + ' đoạn hội thoại kinh tế, logistics, thu mua: nghe, nhại theo, nhập vai, chấm phát âm.</span></span></a>' : '') +
      '<a class="card home-notes" href="#/notes"><span class="big">📝</span><span><b>Ghi chú của tôi</b><br><span class="small muted">' + ((S.notes || []).length ? (S.notes.length + ' ghi chú. Mở ra ôn lại điều cần nhớ.') : 'Ghi lại mẹo, cụm từ, lỗi hay mắc. Bấm nút 📝 ở góc màn hình khi đang học.') + '</span></span></a>' +
      '<div class="row home-links"><a class="btn ghost sm" href="#/plan">📅 Kế hoạch 30 ngày</a><a class="btn ghost sm" href="#/mistakes">📕 Sổ lỗi sai' + (Object.keys(S.wrong).length ? ' (' + Object.keys(S.wrong).length + ')' : '') + '</a><a class="btn ghost sm" href="#/notes">📝 Ghi chú</a><a class="btn ghost sm" href="#/words">🗂️ Từ của tôi' + ((S.myWords || []).length ? ' (' + S.myWords.length + ')' : '') + '</a><a class="btn ghost sm" href="#/backup">💾 Sao lưu</a></div>' +
      (UNITS.length ? '' : '<div class="card empty" style="margin-top:16px">Chưa có dữ liệu bài học. Kiểm tra thư mục <code>data/</code>.</div>');
  }

  // ---------- Danh sách Unit ----------
  function levelPage(lv) {
    var L = LEVELS[lv]; if (!L) return home();
    var main = $('#main'), filter = 'all';
    function draw() {
      var us = UNITS.filter(function (u) { return u.level === lv && (filter === 'all' || u.kind === filter); });
      main.innerHTML = '<div class="crumbs"><a href="#/">Trang chủ</a> › ' + L.name + '</div>' +
        '<h1>' + L.full + '</h1><p class="muted">' + L.desc + '</p>' +
        '<div class="filters" role="group" aria-label="Lọc">' +
          [['all', 'Tất cả'], ['grammar', 'Ngữ pháp'], ['vocab', 'Từ vựng']].map(function (f) {
            return '<button class="chip' + (filter === f[0] ? ' on' : '') + '" data-f="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + '</button>';
          }).join('') + '</div>' +
        '<div class="grid">' + us.map(function (u) {
          var p = unitPct(u);
          return '<a class="card unit-card" href="#/unit/' + u.id + '">' +
            '<div class="row" style="justify-content:space-between"><span class="no">UNIT ' + u.no + '</span>' + kindBadge(u) + '</div>' +
            '<h3>' + esc(u.titleVi) + '</h3><span class="muted small">' + esc(u.title) + '</span>' +
            '<div class="row small muted"><span>' + ((u.exercises || []).length + u.extra.length + u.extra3.length) + ' câu</span>' +
            (u.vocab && u.vocab.length ? '<span>· ' + u.vocab.length + ' từ</span>' : '') +
            (p != null ? '<span class="badge done" style="margin-left:auto">' + p + '%</span>' : '') + '</div></a>';
        }).join('') + '</div>';
      $all('[data-f]', main).forEach(function (b) { b.onclick = function () { filter = b.dataset.f; draw(); }; });
    }
    draw();
  }

  // ---------- Trang Unit ----------
  function unitPage(uid, tab, set) {
    var u = BY_ID[uid]; if (!u) return home();
    var L = LEVELS[u.level], main = $('#main');
    var idx = UNITS.indexOf(u), prev = UNITS[idx - 1], next = UNITS[idx + 1];
    tab = tab || 'lesson';
    var tabs = [['lesson', '📖 Bài học'], ['practice', '✍️ Luyện tập (' + ((u.exercises || []).length + u.extra.length + u.extra3.length) + ')']];
    if (u.vocab && u.vocab.length) tabs.push(['vocab', '🗂️ Từ vựng (' + u.vocab.length + ')']);
    main.innerHTML = '<div class="narrow"><div class="crumbs"><a href="#/">Trang chủ</a> › <a href="#/level/' + L.id + '">' + L.name + '</a> › Unit ' + u.no + '</div>' +
      '<div class="row">' + kindBadge(u) + '<span class="muted small">Unit ' + u.no + ' · ' + L.name + '</span></div>' +
      '<h1 style="margin-top:8px">' + esc(u.titleVi) + '</h1><p class="muted" style="margin-top:-6px">' + esc(u.title) + '</p>' +
      (u.summary ? '<p>' + rich(u.summary) + '</p>' : '') +
      '<div class="tabs" role="tablist">' + tabs.map(function (t) {
        return '<button role="tab" aria-selected="' + (t[0] === tab) + '" class="' + (t[0] === tab ? 'on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div><div id="pane"></div>' +
      '<div class="row" style="justify-content:space-between;margin-top:28px">' +
        (prev ? '<a class="btn ghost sm" href="#/unit/' + prev.id + '">‹ ' + esc(prev.titleVi) + '</a>' : '<span></span>') +
        (next ? '<a class="btn ghost sm" href="#/unit/' + next.id + '">' + esc(next.titleVi) + ' ›</a>' : '') +
      '</div></div>';
    $all('[data-tab]', main).forEach(function (b) { b.onclick = function () { location.hash = '#/unit/' + u.id + '/' + b.dataset.tab; }; });
    var pane = $('#pane');
    if (tab === 'practice') practice(u, pane, set);
    else if (tab === 'vocab') vocabPane(u, pane);
    else lessonPane(u, pane);
  }

  function lessonPane(u, pane) {
    var r = S.units[u.id] = S.units[u.id] || {}; r.read = true; save(); touchStreak();
    pane.innerHTML = '<div class="stack">' + (u.lesson || []).map(function (s) {
      return '<section class="card lesson-sec"><h2>' + esc(s.h) + '</h2>' +
        (s.vi ? '<p>' + rich(s.vi) + '</p>' : '') +
        (s.points && s.points.length ? '<ul>' + s.points.map(function (p) { return '<li>' + rich(p) + '</li>'; }).join('') + '</ul>' : '') +
        (s.examples && s.examples.length ? '<ul class="ex-list">' + s.examples.map(function (e) {
          return '<li><div class="en">' + esc(e.en) + ' ' + sayBtn(e.en) + '</div>' + (e.vi ? '<div class="vi">' + esc(e.vi) + '</div>' : '') + '</li>';
        }).join('') + '</ul>' : '') +
        (s.tip ? '<p class="tip">' + rich(s.tip) + '</p>' : '') + '</section>';
    }).join('') + '</div>' +
    '<div class="row" style="margin-top:18px"><a class="btn" href="#/unit/' + u.id + '/practice">Làm bài tập ▸</a>' +
    (u.vocab && u.vocab.length ? '<a class="btn ghost" href="#/unit/' + u.id + '/vocab">Xem từ vựng</a>' : '') + '</div>';
  }

  function vocabPane(u, pane) {
    pane.innerHTML = '<div class="row" style="justify-content:space-between;margin-bottom:12px"><p class="muted" style="margin:0">Bấm 🔊 để nghe. Thêm vào bộ thẻ để ôn theo lịch lặp lại ngắt quãng.</p>' +
      '<button class="btn sm" id="addCards">＋ Thêm ' + u.vocab.length + ' từ vào thẻ</button></div>' +
      '<div class="card" style="padding:8px 16px"><table class="vtable"><thead><tr><th>Từ / cụm từ</th><th>Nghĩa</th><th>Ví dụ</th></tr></thead><tbody>' +
      u.vocab.map(function (v) {
        return '<tr><td><span class="w">' + esc(v.en) + '</span> ' + sayBtn(v.en) + (v.pos ? '<br><span class="pos">' + esc(v.pos) + '</span>' : '') + '</td>' +
          '<td>' + esc(v.vi) + '</td><td>' + esc(v.ex || '') + (v.ex ? ' ' + sayBtn(v.ex) : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    $('#addCards').onclick = function () { var n = addUnitCards(u); toast(n ? 'Đã thêm ' + n + ' thẻ mới' : 'Các từ này đã có trong bộ thẻ'); };
  }

  // ---------- Bài tập ----------
  function qid(u, i) { return u.id + ':' + i; }
  function renderQ(q, n, id) {
    var h = '<div class="q" data-qid="' + id + '"><div class="qn">Câu ' + n + ' · ' + (q.t === 'gap' && /^Sửa lỗi:/.test(q.q) ? 'Tìm và sửa lỗi' : { mc: 'Chọn đáp án', gap: 'Điền vào chỗ trống', rewrite: 'Viết lại câu' }[q.t] || '') + '</div>';
    if (q.t === 'mc') {
      h += '<div class="qt">' + esc(q.q) + '</div><div class="opts">' + q.opts.map(function (o, i) {
        return '<button class="opt" type="button" data-i="' + i + '">' + String.fromCharCode(65 + i) + '. ' + esc(o) + '</button>';
      }).join('') + '</div>';
    } else if (q.t === 'rewrite') {
      h += '<div class="qt">' + esc(q.q) + '</div><div>Dùng từ: <span class="keyword">' + esc(q.key) + '</span></div>' +
        '<div class="lead">' + esc(q.lead) + '</div>' +
        '<form class="gapline"><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Phần điền vào chỗ trống" placeholder="Nhập phần còn thiếu…"><button class="btn sm">Kiểm tra</button></form>';
    } else {
      var fix = /^Sửa lỗi:/.test(q.q);
      h += '<div class="qt">' + (fix ? esc(q.q.replace(/^Sửa lỗi:\s*/, '')).replace(/\[([^\]]+)\]/, '<span class="err-part">$1</span>') : esc(q.q)) + '</div>' +
        '<form class="gapline"><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Đáp án" placeholder="' + (fix ? 'Gõ phần đúng thay cho phần gạch chân…' : 'Nhập đáp án…') + '"><button class="btn sm">Kiểm tra</button></form>';
    }
    return h + '<div class="fbwrap" aria-live="polite"></div></div>';
  }

  // set: '1' = Bộ 1 (cơ bản, câu gốc), '2' = Bộ 2 (mở rộng), 'mix' = trộn 10 câu ngẫu nhiên từ cả hai bộ
  function practice(u, pane, set) {
    var base = (u.exercises || []).map(function (q, i) { return { q: q, id: qid(u, i) }; });
    var ext = u.extra.map(function (q, i) { return { q: q, id: u.id + ':x' + i }; });
    var ext3 = u.extra3.map(function (q, i) { return { q: q, id: u.id + ':y' + i }; });
    if (!(set === '2' && ext.length) && !(set === '3' && ext3.length) && !(set === 'mix' && (ext.length || ext3.length))) set = '1';
    var items = set === '1' ? base : set === '2' ? ext : set === '3' ? ext3 : shuffle(base.concat(ext, ext3)).slice(0, 10);
    var r0 = S.units[u.id] || {};
    var res = {}; // index -> true/false
    var sets = [['1', 'Bộ 1 · cơ bản (' + base.length + ')', r0.best], ['2', 'Bộ 2 · mở rộng (' + ext.length + ')', r0.best2], ['3', '🎓 Bộ 3 · kiểu đề thi (' + ext3.length + ')', r0.best3], ['mix', '🔀 Trộn 10 câu', null]]
      .filter(function (s) { return (s[0] !== '2' || ext.length) && (s[0] !== '3' || ext3.length); });
    pane.innerHTML = (ext.length || ext3.length ? '<div class="filters" role="group" aria-label="Chọn bộ bài tập">' + sets.map(function (s) {
        return '<a class="chip' + (s[0] === set ? ' on' : '') + '" href="#/unit/' + u.id + '/practice/' + s[0] + '"' + (s[0] === set ? ' aria-current="true"' : '') + '>' + s[1] +
          (s[2] != null ? ' · ' + s[2] + '%' : '') + '</a>';
      }).join('') + '</div>' : '') +
      '<p class="muted">' + (set === 'mix' ? 'Mỗi lần vào là một bộ 10 câu khác nhau, trộn từ tất cả các bộ: cách tốt để kiểm tra trí nhớ.' : set === '3' ?
        'Dạng bài như đề Cambridge: <b>viết lại câu có từ khóa</b> (giữ nguyên từ in hoa, điền cả từ khóa), <b>điền một từ</b>, <b>tìm và sửa lỗi</b> (gõ phần đúng thay cho phần trong [ngoặc]), chọn đáp án.' :
        'Làm lần lượt từng câu, đáp án và giải thích hiện ngay.') + ' Câu sai tự vào <a href="#/mistakes">Sổ lỗi sai</a>.</p>' +
      items.map(function (it, i) { return renderQ(it.q, i + 1, it.id); }).join('') +
      '<div class="card scorebar"><div><b id="sc">0</b> / ' + items.length + ' câu đúng · đã làm <span id="dn">0</span></div>' +
      '<button class="btn ghost sm" id="redo">' + (set === 'mix' ? 'Trộn bộ khác' : 'Làm lại') + '</button></div>';
    function mark(i, ok, q, given) {
      if (res[i] != null) return; res[i] = ok;
      var id = items[i].id;
      var box = $('.fbwrap', $all('.q', pane)[i]);
      var ans = q.t === 'mc' ? q.opts[q.a] : q.a[0];
      box.innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '">' + (ok ? '✔ Chính xác!' : '✘ Chưa đúng. Đáp án: <b>' + esc(ans) + '</b>') +
        (q.why ? '<span class="why">' + rich(q.why) + '</span>' : '') + '</div>';
      if (ok) { if (S.wrong[id]) delete S.wrong[id]; }
      else S.wrong[id] = { n: ((S.wrong[id] || {}).n || 0) + 1, at: today(), given: given };
      var done = Object.keys(res).length, right = Object.keys(res).filter(function (k) { return res[k]; }).length;
      $('#sc').textContent = right; $('#dn').textContent = done;
      if (done === items.length) {
        var pct = Math.round(right / items.length * 100), r = S.units[u.id] = S.units[u.id] || {};
        if (set === '1') { r.last = pct; r.best = Math.max(r.best || 0, pct); r.tries = (r.tries || 0) + 1; }
        else if (set === '2') { r.last2 = pct; r.best2 = Math.max(r.best2 || 0, pct); r.tries2 = (r.tries2 || 0) + 1; }
        else if (set === '3') { r.last3 = pct; r.best3 = Math.max(r.best3 || 0, pct); r.tries3 = (r.tries3 || 0) + 1; }
        else r.mix = (r.mix || 0) + 1;
        var more = set === '1' && ext.length ? ' Làm tiếp Bộ 2 để nhớ lâu hơn.' : set === '2' && ext3.length ? ' Thử sức Bộ 3 kiểu đề thi nhé.' : '';
        toast(pct >= 80 ? 'Hoàn thành ' + pct + '%! Rất tốt 🎉' + more : 'Hoàn thành ' + pct + '%. Xem lại các câu sai nhé.');
        if (u.vocab && u.vocab.length) addUnitCards(u);
      }
      save(); touchStreak();
    }
    $all('.q', pane).forEach(function (el, i) {
      var q = items[i].q;
      if (q.t === 'mc') {
        $all('.opt', el).forEach(function (b) {
          b.onclick = function () {
            var pick = +b.dataset.i;
            $all('.opt', el).forEach(function (x) { x.disabled = true; if (+x.dataset.i === q.a) x.classList.add('right'); });
            if (pick !== q.a) b.classList.add('wrong');
            mark(i, pick === q.a, q, q.opts[pick]);
          };
        });
      } else {
        var f = $('form', el), inp = $('input', f);
        f.onsubmit = function (e) {
          e.preventDefault();
          if (!inp.value.trim()) { inp.focus(); return; }
          var ok = q.a.some(function (a) { return norm(a) === norm(inp.value); });
          inp.classList.add(ok ? 'right' : 'wrong'); inp.readOnly = true; $('button', f).disabled = true;
          mark(i, ok, q, inp.value);
          var nx = $all('.q', pane)[i + 1]; if (nx) { var ni = $('input', nx); if (ni) ni.focus({ preventScroll: false }); }
        };
      }
    });
    $('#redo').onclick = function () { practice(u, pane, set); window.scrollTo(0, pane.offsetTop - 80); };
  }

  // ---------- Thẻ từ ----------
  function cardsPage() {
    var main = $('#main'), queue = shuffle(dueCards()), total = Object.keys(S.cards).length;
    function draw() {
      if (!total) {
        main.innerHTML = '<div class="narrow"><h1>Thẻ từ</h1><div class="card empty"><p>Bạn chưa có thẻ nào.</p><p>Vào tab <b>Từ vựng</b> của một Unit và bấm <b>Thêm vào thẻ</b>, hoặc làm xong bài tập của Unit từ vựng (thẻ tự được thêm). Gặp từ mới ở bất cứ đâu? Thêm ở <a href="#/words">🗂️ Từ của tôi</a>.</p>' +
          '<a class="btn" href="#/level/b2">Chọn Unit B2</a></div></div>';
        return;
      }
      if (!queue.length) {
        var boxes = [0, 0, 0, 0, 0, 0]; Object.keys(S.cards).forEach(function (k) { boxes[S.cards[k].box]++; });
        main.innerHTML = '<div class="narrow"><h1>Thẻ từ</h1><div class="card empty"><p style="font-size:2rem;margin:0">✅</p><p>Hôm nay đã ôn hết thẻ đến hạn. Quay lại vào ngày mai nhé!</p>' +
          '<p class="small">Phân bố theo hộp (hộp càng cao càng nhớ lâu): ' + boxes.map(function (b, i) { return 'Hộp ' + i + ': ' + b; }).join(' · ') + '</p></div></div>';
        return;
      }
      var c = queue[0], v = c.v;
      main.innerHTML = '<div class="narrow"><h1>Thẻ từ</h1><p class="muted">Còn <b>' + queue.length + '</b> thẻ hôm nay · Bấm thẻ (hoặc phím Space) để lật.</p>' +
        '<div class="flash"><div class="flash-inner" id="fc" tabindex="0" role="button" aria-label="Lật thẻ">' +
          '<div class="face"><div class="big">' + esc(v.en) + '</div><div class="muted">' + esc(v.pos || '') + '</div><div style="margin-top:10px">' + sayBtn(v.en) + '</div></div>' +
          '<div class="face back"><div class="big" style="font-size:1.4rem">' + esc(v.vi) + '</div>' + (v.ex ? '<p style="margin-top:12px">' + esc(v.ex) + ' ' + sayBtn(v.ex) + '</p>' : '') +
          '<div class="small muted">' + esc(c.src) + '</div></div>' +
        '</div></div>' +
        '<div class="grade"><button class="btn bad" data-g="0">Chưa nhớ<small>phím 1</small></button><button class="btn ghost" data-g="1">Hơi nhớ<small>phím 2</small></button><button class="btn ok" data-g="2">Nhớ rõ<small>phím 3</small></button></div></div>';
      var fc = $('#fc');
      fc.onclick = function (e) { if (!e.target.closest('[data-say], a')) fc.classList.toggle('flip'); };
      $all('[data-g]', main).forEach(function (b) { b.onclick = function () { grade(+b.dataset.g); }; });
    }
    function grade(g) {
      var c = queue.shift(), s = S.cards[c.key];
      if (g === 0) { s.box = 0; s.due = today(); queue.push(c); }
      else { s.box = Math.min(5, s.box + (g === 2 ? 1 : 0) || 1); s.due = addDays(INTERVAL[s.box]); }
      save(); touchStreak(); draw();
    }
    function onKey(e) {
      if (!document.getElementById('fc')) { document.removeEventListener('keydown', onKey); return; }
      if (e.target.tagName === 'INPUT') return;
      if (e.key === ' ') { e.preventDefault(); $('#fc').classList.toggle('flip'); }
      if (e.key === '1' || e.key === '2' || e.key === '3') grade(+e.key - 1);
    }
    document.addEventListener('keydown', onKey);
    draw();
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---------- Kế hoạch 30 ngày ----------
  function planPage() {
    var main = $('#main'), dayNo = Math.min(30, Math.max(1, dayDiff(S.start, today()) + 1));
    var doneN = Object.keys(S.plan).length;
    main.innerHTML = '<div class="narrow"><h1>Kế hoạch 30 ngày</h1>' +
      '<p class="muted">Mỗi ngày 45–75 phút: đọc bài học → làm bài tập → ôn thẻ từ. Bắt đầu từ ' + S.start.split('-').reverse().join('/') + '.</p>' +
      '<div class="bar"><i style="width:' + Math.round(doneN / 30 * 100) + '%"></i></div><p class="small muted">' + doneN + '/30 ngày đã xong</p>' +
      PLAN.map(function (p) {
        var wk = p.day === 1 ? 'Tuần 1–2 · B2' : p.day === 15 ? 'Ôn tập giữa kỳ' : p.day === 16 ? 'Tuần 3–4 · C1–C2' : p.day === 29 ? 'Tổng ôn' : '';
        var links = p.units.map(function (i) { var u = BY_ID[i]; return u ? '<a href="#/unit/' + u.id + '">Unit ' + u.no + ': ' + esc(u.titleVi) + '</a>' + (unitPct(u) != null ? ' <span class="badge done">' + unitPct(u) + '%</span>' : '') : ''; }).join('<br>');
        return (wk ? '<h2 class="week-h">' + wk + '</h2>' : '') +
          '<label class="day' + (S.plan[p.day] ? ' done' : '') + (p.day === dayNo ? ' today' : '') + '"><input type="checkbox" data-day="' + p.day + '"' + (S.plan[p.day] ? ' checked' : '') + '>' +
          '<span class="dn">Ngày ' + p.day + '</span><span>' + (links ? links + '<br>' : '') + '<span class="small muted">' + esc(p.task) + '</span></span></label>';
      }).join('') +
      '<div class="row" style="margin-top:20px"><button class="btn ghost sm" id="restart">Đặt lại ngày bắt đầu là hôm nay</button></div></div>';
    $all('[data-day]', main).forEach(function (c) {
      c.onchange = function () { if (c.checked) S.plan[c.dataset.day] = true; else delete S.plan[c.dataset.day]; save(); touchStreak(); planPage(); };
    });
    $('#restart').onclick = function () { if (confirm('Đặt ngày bắt đầu kế hoạch là hôm nay? (Không xóa điểm đã làm)')) { S.start = today(); save(); planPage(); } };
  }

  // ---------- Sổ lỗi sai ----------
  function mistakesPage() {
    var main = $('#main');
    var items = Object.keys(S.wrong).map(function (id) {
      var g = getQ(id);
      return g ? { id: id, u: g.u, q: g.q, w: S.wrong[id] } : null;
    }).filter(Boolean).sort(function (a, b) { return b.w.n - a.w.n; });
    if (!items.length) {
      main.innerHTML = '<div class="narrow"><h1>Sổ lỗi sai</h1><div class="card empty"><p style="font-size:2rem;margin:0">🎯</p><p>Chưa có câu sai nào. Câu bạn làm sai sẽ tự xuất hiện ở đây để ôn lại.</p></div></div>';
      return;
    }
    main.innerHTML = '<div class="narrow"><h1>Sổ lỗi sai</h1><p class="muted">' + items.length + ' câu cần ôn, câu sai nhiều lần ở trên cùng. Làm đúng thì câu tự biến mất khỏi sổ.</p><div id="ml"></div></div>';
    var ml = $('#ml');
    ml.innerHTML = items.map(function (x, k) {
      return '<div class="small muted" style="margin:16px 0 4px">Unit ' + x.u.no + ' ' + LEVELS[x.u.level].name + ' · ' + esc(x.u.titleVi) + ' · sai ' + x.w.n + ' lần' +
        (x.w.given ? ' · lần trước bạn chọn: “' + esc(x.w.given) + '”' : '') + '</div>' + renderQ(x.q, k + 1, x.id);
    }).join('');
    $all('.q', ml).forEach(function (el, k) {
      var x = items[k], q = x.q;
      function fin(ok, given) {
        var box = $('.fbwrap', el), ans = q.t === 'mc' ? q.opts[q.a] : q.a[0];
        box.innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '">' + (ok ? '✔ Đúng rồi! Đã xóa khỏi sổ.' : '✘ Đáp án: <b>' + esc(ans) + '</b>') + (q.why ? '<span class="why">' + rich(q.why) + '</span>' : '') + '</div>';
        if (ok) delete S.wrong[x.id]; else { S.wrong[x.id].n++; S.wrong[x.id].given = given; }
        save(); touchStreak();
      }
      if (q.t === 'mc') $all('.opt', el).forEach(function (b) {
        b.onclick = function () { var p = +b.dataset.i; $all('.opt', el).forEach(function (o) { o.disabled = true; if (+o.dataset.i === q.a) o.classList.add('right'); }); if (p !== q.a) b.classList.add('wrong'); fin(p === q.a, q.opts[p]); };
      });
      else { var f = $('form', el), inp = $('input', f); f.onsubmit = function (e) { e.preventDefault(); if (!inp.value.trim()) return; var ok = q.a.some(function (a) { return norm(a) === norm(inp.value); }); inp.classList.add(ok ? 'right' : 'wrong'); inp.readOnly = true; $('button', f).disabled = true; fin(ok, inp.value); }; }
    });
  }

  window.DP.ROUTES = ROUTES;
  // Chạy router sau khi các file khác (talk.js) đã đăng ký xong
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', route); else route();
})();
