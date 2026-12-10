/* Destination Path – Hội thoại công việc & Shadowing.
   Dữ liệu: window.DEST_DIALOGUES (data/dialogues.js). Dùng API window.DP do app.js mở ra.
   Tiến độ: S.talk[id] = { runs, done, best } trong localStorage "destination.v1". */
(function () {
  'use strict';
  var D = window.DEST_DIALOGUES, DP = window.DP;
  if (!D || !DP) return;
  var S = DP.S, esc = DP.esc, $ = DP.$, $all = DP.$all, norm = DP.norm, toast = DP.toast;
  S.talk = S.talk || {};
  S.talkPrefs = S.talkPrefs || { rate: 0.85, gap: 1.3, hide: false };

  var CATS = [['all', 'Tất cả'], ['economy', 'Kinh tế'], ['logistics', 'Vận tải'], ['supply-chain', 'Chuỗi cung ứng'],
    ['procurement', 'Thu mua & đàm phán'], ['import-export', 'Xuất nhập khẩu'],
    ['@trucking', '🚚 Xe tải'], ['@cost', '💰 Chi phí'], ['@negotiation', '🤝 Đàm phán nâng cao']];
  var SUB_VI = { trucking: 'Xe tải', cost: 'Chi phí', negotiation: 'Đàm phán nâng cao' };
  // Nhãn chủ đề: ưu tiên chủ đề con (subtopic) của bản v2
  function topic(d) { return d.subtopic && SUB_VI[d.subtopic] ? (CAT_VI[d.category] || d.categoryVi) + ' · ' + SUB_VI[d.subtopic] : (CAT_VI[d.category] || d.categoryVi); }
  var CAT_VI = {}; CATS.forEach(function (c) { CAT_VI[c[0]] = c[1]; });
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var CAN_REC = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

  // ---------- Giọng đọc: dùng bộ đọc chung DP.tts (app.js), vai B tự lấy giọng khác vai A ----------
  var voiceUI = null;
  if (DP.tts.ok && window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', function () { if (voiceUI) voiceUI(); });
  var TOKEN = 0; // mỗi lần dừng/đổi trang tăng lên để hủy chuỗi đang phát
  function stopAll() { TOKEN++; DP.tts.stop(); clearCountdown(); }
  // cb(lyDo): lyDo = undefined (đọc xong) | 'fail' (không phát được) ; bị dừng thì không gọi cb
  function speak(text, who, rate, cb) {
    var my = TOKEN;
    DP.tts.speak(text, { who: who, rate: rate, onend: function (r) { if (r !== 'stopped' && my === TOKEN && cb) cb(r); } });
  }
  function wordsOf(s) { return norm(s).replace(/[^a-z0-9' %-]+/g, ' ').split(/\s+/).filter(Boolean); }
  function turnMs(text) { return Math.max(1600, wordsOf(text).length * 480 / S.talkPrefs.rate) * S.talkPrefs.gap; }

  var cdTimer = null;
  function clearCountdown() { if (cdTimer) { clearTimeout(cdTimer); cdTimer = null; } $all('.turn-bar').forEach(function (b) { b.remove(); }); }
  function countdown(row, ms, cb) {
    var my = TOKEN, bar = document.createElement('div');
    bar.className = 'turn-bar'; bar.innerHTML = '<span>🗣️ Đến lượt bạn nói</span><i style="animation-duration:' + ms + 'ms"></i>';
    row.appendChild(bar);
    cdTimer = setTimeout(function () { bar.remove(); if (my === TOKEN && cb) cb(); }, ms);
  }

  // ---------- Chấm phát âm: so từ nghe được với câu mẫu ----------
  function scoreWords(target, heard) {
    var t = wordsOf(target), h = wordsOf(heard), j = 0, ok = 0, marks = [];
    t.forEach(function (w) {
      var k = h.indexOf(w, j);
      if (k >= 0 && k - j <= 3) { ok++; j = k + 1; marks.push([w, true]); } else marks.push([w, false]);
    });
    return { pct: t.length ? Math.round(ok / t.length * 100) : 0, marks: marks };
  }

  // ---------- Trang danh sách ----------
  function talkIndex() {
    var main = $('#main'), cat = 'all', q = '';
    function draw() {
      var list = D.dialogues.filter(function (d) {
        return (cat === 'all' || d.category === cat || (cat.charAt(0) === '@' && d.subtopic === cat.slice(1))) &&
          (!q || (d.titleEn + ' ' + d.titleVi + ' ' + d.lines.map(function (l) { return l.en; }).join(' ')).toLowerCase().indexOf(q) >= 0);
      });
      var done = D.dialogues.filter(function (d) { return S.talk[d.id] && S.talk[d.id].done; }).length;
      main.innerHTML = '<div class="crumbs"><a href="#/">Trang chủ</a> › Hội thoại</div>' +
        '<h1>Hội thoại công việc · Shadowing</h1>' +
        '<p class="muted">' + D.dialogues.length + ' đoạn hội thoại ngắn về kinh tế, vận tải, xe tải, chi phí, chuỗi cung ứng, thu mua, đàm phán và xuất nhập khẩu (B1–B2). ' +
        'Luyện nói theo phương pháp <b>shadowing</b>: nghe câu mẫu rồi nhại lại ngay, đúng nhịp và ngữ điệu.</p>' +
        '<div class="card how"><b>Cách luyện một đoạn (10–15 phút):</b><ol>' +
          '<li><b>Nghe</b> cả đoạn 2 lần, nhìn chữ, đoán nghĩa các cụm tô màu.</li>' +
          '<li><b>Shadowing</b>: máy đọc từng câu, bạn nhại lại trong khoảng dừng. Làm 2–3 lượt, giảm tốc độ nếu cần.</li>' +
          '<li><b>Ẩn chữ</b> và shadowing lại chỉ bằng tai.</li>' +
          '<li><b>Nhập vai A rồi B</b>: tự nói phần của mình. Bấm 🎙️ ghi âm hoặc 🗣️ chấm để kiểm tra từng câu.</li>' +
          '<li>Làm <b>Luyện cụm từ</b> và thêm cụm từ vào thẻ để ôn lại theo lịch.</li></ol></div>' +
        '<div class="row" style="margin:14px 0 6px"><div class="bar" style="flex:1;min-width:160px"><i style="width:' + Math.round(done / D.dialogues.length * 100) + '%"></i></div>' +
          '<span class="small muted">' + done + '/' + D.dialogues.length + ' đoạn đã luyện</span>' +
          '<a class="btn ghost sm" href="#/talk/phrases">💬 ' + D.phrases.reduce(function (s, g) { return s + g.items.length; }, 0) + ' mẫu câu</a>' +
          '<a class="btn ghost sm" href="#/talk/words">🗂️ ' + D.words.length + ' từ vựng mới</a></div>' +
        '<div class="filters" role="group" aria-label="Lọc chủ đề">' + CATS.map(function (c) {
          return '<button class="chip' + (cat === c[0] ? ' on' : '') + '" data-c="' + c[0] + '" aria-pressed="' + (cat === c[0]) + '">' + c[1] + '</button>';
        }).join('') + '<input class="search" type="search" placeholder="Tìm: freight, MOQ, invoice…" aria-label="Tìm hội thoại" value="' + esc(q) + '"></div>' +
        '<div class="grid">' + list.map(function (d) {
          var t = S.talk[d.id];
          return '<a class="card unit-card" href="#/talk/' + d.id + '">' +
            '<div class="row" style="justify-content:space-between"><span class="no">HỘI THOẠI ' + d.id + '</span><span class="badge v">' + esc(topic(d)) + '</span></div>' +
            '<h3>' + esc(d.titleVi) + '</h3><span class="muted small">' + esc(d.titleEn) + '</span>' +
            '<div class="row small muted"><span>' + d.lines.length + ' câu · ' + d.keyPhrases.length + ' cụm từ</span>' +
            (t && t.done ? '<span class="badge done" style="margin-left:auto">✓ ' + (t.best != null ? t.best + '%' : 'đã luyện') + '</span>' : '') + '</div></a>';
        }).join('') + '</div>' + (list.length ? '' : '<div class="card empty">Không tìm thấy đoạn nào.</div>');
      $all('[data-c]', main).forEach(function (b) { b.onclick = function () { cat = b.dataset.c; draw(); }; });
      var s = $('.search', main);
      s.oninput = function () { q = s.value.trim().toLowerCase(); var pos = s.selectionStart; draw(); var n = $('.search', main); n.focus(); n.setSelectionRange(pos, pos); };
    }
    draw();
  }

  // Tô màu cụm từ chính trong câu
  function highlight(text, kps) {
    // Tìm vị trí trên chữ gốc (không trên HTML) để cụm sau không khớp nhầm vào thẻ của cụm trước
    var low = text.toLowerCase(), spans = [];
    kps.forEach(function (k) {
      var p = k.en.replace(/\(.*?\)/g, '').split('/')[0].trim().toLowerCase();
      if (p.length < 3) return;
      var at = low.indexOf(p);
      while (at >= 0 && spans.some(function (s) { return at < s.b && at + p.length > s.a; })) at = low.indexOf(p, at + 1);
      if (at >= 0) spans.push({ a: at, b: at + p.length, vi: k.vi });
    });
    spans.sort(function (x, y) { return x.a - y.a; });
    var html = '', pos = 0;
    spans.forEach(function (s) {
      html += esc(text.slice(pos, s.a)) + '<mark title="' + esc(s.vi) + '" tabindex="0">' + esc(text.slice(s.a, s.b)) + '</mark>';
      pos = s.b;
    });
    return html + esc(text.slice(pos));
  }

  // ---------- Trang một đoạn hội thoại ----------
  function talkPage(id) {
    if (id === 'phrases') return phrasesPage();
    if (id === 'words') return wordsPage();
    var d = D.dialogues.filter(function (x) { return String(x.id) === String(id); })[0];
    if (!d) { location.hash = '#/talk'; return; }
    stopAll();
    var main = $('#main'), P = S.talkPrefs, scores = {}, recUrls = {};
    var prev = D.dialogues[d.id - 2], next = D.dialogues[d.id];
    main.innerHTML = '<div class="narrow">' +
      '<div class="crumbs"><a href="#/">Trang chủ</a> › <a href="#/talk">Hội thoại</a> › ' + d.id + '</div>' +
      '<div class="row"><span class="badge v">' + esc(topic(d)) + '</span><span class="muted small">Hội thoại ' + d.id + ' · ' + esc(d.level) + '</span></div>' +
      '<h1 style="margin-top:8px">' + esc(d.titleVi) + '</h1><p class="muted" style="margin-top:-6px">' + esc(d.titleEn) + '</p>' +
      '<div class="card shadow-ctl">' +
        '<div class="ctl-row" role="group" aria-label="Chế độ luyện">' +
          '<button class="btn" data-mode="listen">▶ Nghe cả đoạn</button>' +
          '<button class="btn" data-mode="shadow">🔁 Shadowing</button>' +
          '<button class="btn ghost" data-mode="A">🎭 Tôi là A</button>' +
          '<button class="btn ghost" data-mode="B">🎭 Tôi là B</button>' +
          '<button class="btn ghost" id="stopBtn" disabled>■ Dừng</button>' +
        '</div>' +
        '<div class="ctl-row small">' +
          '<label>Tốc độ <select id="rate">' + [[0.7, 'Chậm 0.7'], [0.85, 'Vừa 0.85'], [1, 'Thường 1.0']].map(function (o) { return '<option value="' + o[0] + '"' + (+P.rate === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
          '<label>Khoảng dừng <select id="gap">' + [[1, 'Ngắn'], [1.3, 'Vừa'], [1.8, 'Dài']].map(function (o) { return '<option value="' + o[0] + '"' + (+P.gap === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
          '<label class="tog"><input type="checkbox" id="hide"' + (P.hide ? ' checked' : '') + '> Ẩn chữ (chỉ nghe)</label>' +
        '</div>' +
        '<div class="ctl-row small">' +
          '<label>Giọng đọc <select id="voice"></select></label>' +
          '<button class="btn ghost sm" type="button" id="testVoice">🔊 Thử giọng</button>' +
        '</div>' +
        '<p class="small muted" id="status" aria-live="polite" style="margin:0">Chọn một chế độ để bắt đầu. Cụm từ <mark>tô màu</mark> là cụm cần nhớ: rê chuột hoặc chạm để xem nghĩa.</p>' +
      '</div>' +
      '<div class="chat' + (P.hide ? ' blind' : '') + '" id="chat">' + d.lines.map(function (l, i) {
        return '<div class="line ' + l.speaker + '" data-i="' + i + '">' +
          '<div class="who">' + esc(l.speaker) + '</div><div class="bubble">' +
            '<div class="en">' + highlight(l.en, d.keyPhrases) + '</div>' +
            '<button class="reveal" type="button">Hiện chữ</button>' +
            '<div class="tools">' +
              '<button type="button" data-act="play" title="Nghe câu này" aria-label="Nghe câu này">🔊</button>' +
              '<button type="button" data-act="slow" title="Nghe chậm" aria-label="Nghe chậm">🐢</button>' +
              (CAN_REC ? '<button type="button" data-act="rec" title="Ghi âm giọng bạn" aria-label="Ghi âm giọng bạn">🎙️</button><button type="button" data-act="mine" title="Nghe lại giọng bạn" aria-label="Nghe lại giọng bạn" hidden>▶ của tôi</button>' : '') +
              (SR ? '<button type="button" data-act="score" title="Nói để chấm" aria-label="Nói để chấm phát âm">🗣️ Chấm</button>' : '') +
            '</div><div class="result"></div>' +
          '</div></div>';
      }).join('') + '</div>' +
      (!SR ? '<p class="small muted">Mẹo: mở bằng Chrome hoặc Edge để dùng nút 🗣️ chấm phát âm tự động.</p>' : '') +
      '<section class="card" style="margin-top:18px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Cụm từ cần nhớ</h2>' +
        '<button class="btn sm" id="addKp">＋ Thêm ' + d.keyPhrases.length + ' cụm vào thẻ</button></div>' +
        '<table class="vtable"><tbody>' + d.keyPhrases.map(function (k) {
          return '<tr><td><span class="w">' + esc(k.en) + '</span> ' + DP.sayBtn(k.en) + '</td><td>' + esc(k.vi) + '</td></tr>';
        }).join('') + '</tbody></table></section>' +
      '<section style="margin-top:18px"><h2>Luyện cụm từ</h2><p class="muted small">Điền cụm từ còn thiếu vào câu trong hội thoại (gợi ý nghĩa tiếng Việt trong ngoặc). Làm lại sau khi shadowing để kiểm tra trí nhớ.</p><div id="cloze"></div></section>' +
      '<div class="row" style="margin-top:18px"><button class="btn ok" id="doneBtn">✓ Đánh dấu đã luyện xong</button></div>' +
      '<div class="row" style="justify-content:space-between;margin-top:24px">' +
        (prev ? '<a class="btn ghost sm" href="#/talk/' + prev.id + '">‹ ' + esc(prev.titleVi) + '</a>' : '<span></span>') +
        (next ? '<a class="btn ghost sm" href="#/talk/' + next.id + '">' + esc(next.titleVi) + ' ›</a>' : '') +
      '</div></div>';

    var chat = $('#chat'), rows = $all('.line', chat), status = $('#status'), stopBtn = $('#stopBtn');
    function setStatus(s) { status.textContent = s; }
    // Chạm / Enter vào cụm tô màu để xem nghĩa (title không hiện trên điện thoại)
    function showMeaning(e) { var m = e.target.closest && e.target.closest('mark[title]'); if (m && (e.type === 'click' || e.key === 'Enter')) toast(m.textContent + ' = ' + m.title); }
    chat.addEventListener('click', showMeaning); chat.addEventListener('keydown', showMeaning);
    function active(i) { rows.forEach(function (r, k) { r.classList.toggle('now', k === i); }); if (rows[i]) rows[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    function finish(mode) {
      active(-1); stopBtn.disabled = true;
      if (mode !== 'listen') { var t = S.talk[d.id] = S.talk[d.id] || {}; t.runs = (t.runs || 0) + 1; DP.save(); DP.touchStreak(); }
      setStatus(mode === 'listen' ? 'Đã nghe xong. Thử 🔁 Shadowing nhé.' : 'Xong một lượt! Lặp lại 2–3 lượt, rồi thử ẩn chữ hoặc nhập vai.');
    }
    function run(mode) {
      stopAll(); var my = TOKEN; stopBtn.disabled = false;
      var rate = +P.rate, i = 0;
      setStatus({ listen: 'Đang phát cả đoạn…', shadow: 'Shadowing: nghe câu mẫu, nhại lại ngay trong khoảng dừng.', A: 'Bạn là A: máy đọc phần B, bạn nói phần A.', B: 'Bạn là B: máy đọc phần A, bạn nói phần B.' }[mode]);
      (function step() {
        if (my !== TOKEN) return;
        if (i >= d.lines.length) return finish(mode);
        var l = d.lines[i], row = rows[i]; active(i);
        var nextStep = function () { i++; setTimeout(step, 350); };
        // Không phát được tiếng: dừng chuỗi và báo rõ thay vì chạy tiếp trong im lặng
        var spoke = function (then) { return function (r) { if (r === 'fail') { stopAll(); active(-1); stopBtn.disabled = true; setStatus('Không phát được giọng đọc. Xem hướng dẫn ở cuối màn hình hoặc chọn giọng khác.'); return; } then(); }; };
        if (mode === 'A' || mode === 'B') {
          if (l.speaker === mode) countdown(row, turnMs(l.en) * 1.15, nextStep);
          else speak(l.en, l.speaker, rate, spoke(nextStep));
        } else if (mode === 'shadow') {
          speak(l.en, l.speaker, rate, spoke(function () { countdown(row, turnMs(l.en), nextStep); }));
        } else speak(l.en, l.speaker, rate, spoke(nextStep));
      })();
    }
    $all('[data-mode]', main).forEach(function (b) { b.onclick = function () { run(b.dataset.mode); }; });
    stopBtn.onclick = function () { stopAll(); active(-1); stopBtn.disabled = true; setStatus('Đã dừng.'); };
    // Danh sách giọng tiếng Anh trên máy (Chrome nạp giọng chậm nên vẽ lại khi có sự kiện voiceschanged)
    function fillVoices() {
      var sel = $('#voice'); if (!sel) return;
      var vs = DP.tts.voices(), cur = S.voice || '';
      sel.innerHTML = '<option value="">Tự động' + (DP.tts.pick('A') ? ' (' + esc(DP.tts.pick('A').name.replace(/ - English.*$/, '')) + ')' : '') + '</option>' +
        vs.map(function (v) { return '<option value="' + esc(v.name) + '"' + (v.name === cur ? ' selected' : '') + '>' + esc(v.name.replace(/ - English.*$/, '')) + ' · ' + esc(v.lang) + (v.localService ? '' : ' · online') + '</option>'; }).join('');
      if (!DP.tts.ok) sel.innerHTML = '<option>Trình duyệt không hỗ trợ</option>';
    }
    fillVoices(); voiceUI = fillVoices;
    $('#voice').onchange = function () { S.voice = this.value || undefined; DP.save(); speak('This is the voice you selected.', 'A', +P.rate); };
    $('#testVoice').onclick = function () {
      stopAll(); setStatus('Đang thử giọng A rồi giọng B…');
      speak('Hello, I am speaker A.', 'A', +P.rate, function (r) {
        if (r === 'fail') return setStatus('Không phát được giọng đọc. Xem hướng dẫn ở cuối màn hình.');
        speak('And I am speaker B.', 'B', +P.rate, function (r2) { setStatus(r2 === 'fail' ? 'Giọng B không phát được.' : 'Nghe được cả hai giọng? Vậy là sẵn sàng luyện rồi!'); });
      });
    };
    $('#rate').onchange = function () { P.rate = +this.value; DP.save(); };
    $('#gap').onchange = function () { P.gap = +this.value; DP.save(); };
    $('#hide').onchange = function () { P.hide = this.checked; chat.classList.toggle('blind', P.hide); rows.forEach(function (r) { r.classList.remove('shown'); }); DP.save(); };

    rows.forEach(function (row, i) {
      var l = d.lines[i], res = $('.result', row), rec = null, chunks = [];
      $('.reveal', row).onclick = function () { row.classList.add('shown'); };
      $all('[data-act]', row).forEach(function (b) {
        b.onclick = function () {
          var act = b.dataset.act;
          if (act === 'play' || act === 'slow') { stopAll(); active(i); speak(l.en, l.speaker, act === 'slow' ? 0.65 : +P.rate, function () { active(-1); }); }
          if (act === 'mine' && recUrls[i]) { stopAll(); new Audio(recUrls[i]).play(); }
          if (act === 'rec') {
            if (rec && rec.state === 'recording') { rec.stop(); return; }
            stopAll();
            navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
              chunks = []; rec = new MediaRecorder(stream);
              rec.ondataavailable = function (e) { chunks.push(e.data); };
              rec.onstop = function () {
                stream.getTracks().forEach(function (t) { t.stop(); });
                if (recUrls[i]) URL.revokeObjectURL(recUrls[i]);
                recUrls[i] = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
                b.textContent = '🎙️'; b.classList.remove('live');
                var mine = $('[data-act="mine"]', row); mine.hidden = false;
                res.innerHTML = '<span class="small muted">Đã ghi. Bấm 🔊 nghe mẫu rồi ▶ nghe giọng bạn để so.</span>';
              };
              rec.start(); b.textContent = '⏹'; b.classList.add('live');
              res.innerHTML = '<span class="small">● Đang ghi… nói câu này rồi bấm ⏹.</span>';
              setTimeout(function () { if (rec && rec.state === 'recording') rec.stop(); }, turnMs(l.en) + 4000);
            }).catch(function () { toast('Chưa được phép dùng micro'); });
          }
          if (act === 'score') {
            stopAll();
            var r = new SR(); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 3;
            b.classList.add('live'); res.innerHTML = '<span class="small">🎧 Đang nghe… hãy đọc câu này.</span>';
            r.onresult = function (e) {
              var best = null;
              for (var k = 0; k < e.results[0].length; k++) { var s = scoreWords(l.en, e.results[0][k].transcript); if (!best || s.pct > best.pct) best = s; }
              scores[i] = best.pct;
              res.innerHTML = '<div class="score ' + (best.pct >= 80 ? 'ok' : best.pct >= 50 ? 'mid' : 'no') + '"><b>' + best.pct + '%</b> ' +
                best.marks.map(function (m) { return '<span class="' + (m[1] ? 'hit' : 'miss') + '">' + esc(m[0]) + '</span>'; }).join(' ') +
                '</div><span class="small muted">Từ màu đỏ máy chưa nghe rõ: bấm 🐢 nghe chậm rồi thử lại.</span>';
              var vals = Object.keys(scores).map(function (k) { return scores[k]; });
              if (vals.length) { var t = S.talk[d.id] = S.talk[d.id] || {}; var avg = Math.round(vals.reduce(function (a, c) { return a + c; }, 0) / vals.length); if (vals.length === d.lines.length) { t.best = Math.max(t.best || 0, avg); t.done = true; } DP.save(); }
            };
            r.onerror = function (e) { res.innerHTML = '<span class="small muted">' + (e.error === 'not-allowed' ? 'Chưa được phép dùng micro.' : 'Không nghe được, thử lại nhé.') + '</span>'; };
            r.onend = function () { b.classList.remove('live'); };
            r.start();
          }
        };
      });
    });

    $('#addKp').onclick = function () {
      var n = DP.addCardKeys(d.keyPhrases.map(function (k, i) { return 'dlg' + d.id + '#' + i; }));
      toast(n ? 'Đã thêm ' + n + ' thẻ mới' : 'Các cụm này đã có trong bộ thẻ');
    };
    $('#doneBtn').onclick = function () {
      var t = S.talk[d.id] = S.talk[d.id] || {}; t.done = true; DP.save(); DP.touchStreak();
      DP.addCardKeys(d.keyPhrases.map(function (k, i) { return 'dlg' + d.id + '#' + i; }));
      toast('Đã lưu tiến độ và thêm cụm từ vào thẻ ✓');
    };
    cloze(d, $('#cloze'));
  }

  // Bài điền cụm từ: mỗi cụm từ có trong câu → một câu hỏi
  function cloze(d, box) {
    var qs = [];
    d.keyPhrases.forEach(function (k, ki) {
      var p = k.en.replace(/\(.*?\)/g, '').split('/')[0].trim();
      for (var i = 0; i < d.lines.length; i++) {
        var idx = d.lines[i].en.toLowerCase().indexOf(p.toLowerCase());
        if (p.length >= 3 && idx >= 0) {
          var orig = d.lines[i].en.substr(idx, p.length);
          qs.push({ t: 'gap', q: d.lines[i].en.slice(0, idx) + '___' + d.lines[i].en.slice(idx + p.length) + ' (' + k.vi + ')', a: [orig], why: '**' + orig + '** = ' + k.vi + '.', id: 'dlg' + d.id + ':' + ki });
          break;
        }
      }
    });
    if (!qs.length) { box.innerHTML = '<p class="muted small">Đoạn này không có câu điền cụm từ.</p>'; return; }
    box.innerHTML = qs.map(function (q, n) { return DP.renderQ(q, n + 1, q.id); }).join('');
    $all('.q', box).forEach(function (el, n) {
      var q = qs[n], f = $('form', el), inp = $('input', f);
      f.onsubmit = function (e) {
        e.preventDefault(); if (!inp.value.trim()) return;
        var ok = norm(inp.value) === norm(q.a[0]);
        inp.classList.add(ok ? 'right' : 'wrong'); inp.readOnly = true; $('button', f).disabled = true;
        $('.fbwrap', el).innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '">' + (ok ? '✔ Chính xác!' : '✘ Đáp án: <b>' + esc(q.a[0]) + '</b>') + '<span class="why">' + DP.rich(q.why) + '</span></div>';
        DP.touchStreak();
      };
    });
  }

  // ---------- Mẫu câu theo chức năng ----------
  function phrasesPage() {
    $('#main').innerHTML = '<div class="narrow"><div class="crumbs"><a href="#/">Trang chủ</a> › <a href="#/talk">Hội thoại</a> › Mẫu câu</div>' +
      '<h1>Mẫu câu theo chức năng</h1><p class="muted">Bấm 🔊 để nghe rồi nói theo 3 lần. Số # dẫn tới hội thoại có câu đó.</p>' +
      D.phrases.map(function (g) {
        return '<section class="card" style="margin-bottom:14px"><h2>' + esc(g.h) + '</h2><table class="vtable"><tbody>' + g.items.map(function (p) {
          return '<tr><td><span class="w" style="white-space:normal">' + esc(p.en) + '</span> ' + DP.sayBtn(p.en.replace(/\.\.\./g, '')) + '</td><td>' + esc(p.vi) + '</td><td class="small">' +
            p.d.map(function (n) { return '<a href="#/talk/' + n + '">#' + n + '</a>'; }).join(' ') + '</td></tr>';
        }).join('') + '</tbody></table></section>';
      }).join('') + '</div>';
  }

  // ---------- Từ vựng mới từ hội thoại ----------
  function wordsPage() {
    var main = $('#main'), cat = 'all';
    var cats = [['all', 'Tất cả']].concat(CATS.slice(1)).concat([['abbr', 'Viết tắt']]);
    function draw() {
      var list = D.words.map(function (w, i) { return { w: w, i: i }; }).filter(function (x) { return cat === 'all' || x.w.cat === cat; });
      main.innerHTML = '<div class="narrow"><div class="crumbs"><a href="#/">Trang chủ</a> › <a href="#/talk">Hội thoại</a> › Từ vựng</div>' +
        '<h1>Từ vựng hội thoại</h1><p class="muted">' + D.words.length + ' từ/cụm từ chưa có trong các Unit B2–C2 và trong cụm từ chính của hội thoại.</p>' +
        '<div class="filters">' + cats.map(function (c) { return '<button class="chip' + (cat === c[0] ? ' on' : '') + '" data-c="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
        '<div class="row" style="margin-bottom:10px"><button class="btn sm" id="addW">＋ Thêm ' + list.length + ' từ đang lọc vào thẻ</button></div>' +
        '<div class="card" style="padding:8px 16px"><table class="vtable"><thead><tr><th>Từ</th><th>Nghĩa</th><th>Hội thoại</th></tr></thead><tbody>' +
        list.map(function (x) {
          return '<tr><td><span class="w">' + esc(x.w.en) + '</span> ' + DP.sayBtn(x.w.en) + '<br><span class="pos">' + esc(x.w.pos) + '</span></td><td>' + esc(x.w.vi) + '</td><td class="small">' +
            (x.w.d || []).map(function (n) { return '<a href="#/talk/' + n + '">#' + n + '</a>'; }).join(' ') + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
      $all('[data-c]', main).forEach(function (b) { b.onclick = function () { cat = b.dataset.c; draw(); }; });
      $('#addW').onclick = function () { var n = DP.addCardKeys(list.map(function (x) { return 'dlgw#' + x.i; })); toast(n ? 'Đã thêm ' + n + ' thẻ mới' : 'Các từ này đã có trong bộ thẻ'); };
    }
    draw();
  }

  DP.ROUTES.talk = function (id) { stopAll(); if (id) talkPage(id); else talkIndex(); };
  window.addEventListener('hashchange', function () { if (!/^#\/talk\/\d+/.test(location.hash)) stopAll(); });
})();
