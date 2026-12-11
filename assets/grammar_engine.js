/* Destination Path – Động cơ AI Ngữ pháp Thích ứng (Adaptive Grammar AI Engine).
   Quản lý: Hồ sơ năng lực người học, Đồ thị Mastery & Đường cong quên Ebbinghaus,
   Chẩn đoán lỗi sâu 18 nhóm bẫy, Sinh bài giảng & đề luyện cá nhân hóa, SRS Ngữ pháp & Gia sư AI.
   Lưu chung vào khóa S.ai trong localStorage "destination.v1", bảo toàn 100% dữ liệu cũ. */
(function () {
  'use strict';
  var DP = window.DP, GDATA = window.DEST_GRAMMAR_AI;
  if (!DP || !GDATA) return;

  var S = DP.S, norm = DP.norm, esc = DP.esc, today = DP.today;
  var INTERVAL = [0, 1, 3, 7, 16, 35];

  // ---------- 1. Khởi tạo trạng thái S.ai an toàn ----------
  function initState() {
    S.ai = S.ai || {};
    var A = S.ai;
    A.prefs = A.prefs || { theme: 'logistics', goal: 'c1', quizLen: 6, geminiKey: '' };
    if (!A.prefs.theme) A.prefs.theme = 'logistics';
    if (!A.prefs.quizLen) A.prefs.quizLen = 6;
    A.concepts = A.concepts || {};     // "b2-01#2" -> { r:0, w:0, ts:0 }
    A.unitDrill = A.unitDrill || {};   // "b2-01" -> { r:0, w:0, ts:0 }
    A.errorStats = A.errorStats || {}; // ruleId -> { n:0, ts:0, samples:[{q,given,ans,unit}] }
    A.attempts = A.attempts || [];     // lịch sử gần nhất (tối đa 300 lượt)
    A.gcards = A.gcards || {};         // cardId -> { box:0..5, due:'YYYY-MM-DD', custom?:{...} }
    A.builder = A.builder || {};       // sbId -> { tries, ok }
    A.real = A.real || {};             // upId / clId -> true
    A.syncedWrong = A.syncedWrong || {};

    // Khởi tạo 27 thẻ SRS ngữ pháp cốt lõi nếu người học chưa có thẻ ngữ pháp nào
    if (!Object.keys(A.gcards).length) {
      GDATA.GRAMMAR_CARDS_SEED.slice(0, 8).forEach(function (c) {
        A.gcards[c.id] = { box: 0, due: today() };
      });
    }
  }
  initState();

  // ---------- 2. Lập chỉ mục toàn bộ 27 Unit Ngữ pháp, 127 Tiểu mục & 1.000+ Câu hỏi ----------
  var ALL_UNITS = (window.DEST_UNITS || []).slice().sort(function (a, b) {
    return a.level === b.level ? a.no - b.no : (a.level === 'b2' ? -1 : 1);
  });
  var GRAMMAR_UNITS = ALL_UNITS.filter(function (u) { return u.kind === 'grammar'; });
  var BY_ID = {};
  ALL_UNITS.forEach(function (u) { BY_ID[u.id] = u; });

  var EXTRA_MAP = {}, EXTRA3_MAP = {};
  (window.DEST_EXTRA || []).forEach(function (x) { EXTRA_MAP[x.unit] = (EXTRA_MAP[x.unit] || []).concat(x.exercises || []); });
  (window.DEST_EXTRA3 || []).forEach(function (x) { EXTRA3_MAP[x.unit] = (EXTRA3_MAP[x.unit] || []).concat(x.exercises || []); });

  var DOMAIN_BY_ID = {};
  GDATA.DOMAINS.forEach(function (d) { DOMAIN_BY_ID[d.id] = d; });

  function tokenize(s) {
    return String(s || '').toLowerCase()
      .replace(/[^a-z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ' -]+/g, ' ')
      .split(/\s+/).filter(function (w) { return w.length > 2; });
  }

  // Tự động gắn mỗi bài tập ngữ pháp (Bộ 1, 2, 3) vào đúng nhánh kiến thức (lesson[secIdx]) của Unit đó
  var QUESTION_BANK = []; // [{ qid, unit, level, domain, secIdx, set, q }]
  var Q_BY_ID = {};

  function matchSection(u, q) {
    var secs = u.lesson || [];
    if (!secs.length) return 0;
    var qTokens = tokenize((q.q || '') + ' ' + (q.why || '') + ' ' + (q.key || '') + ' ' + (q.lead || ''));
    var bestIdx = 0, bestScore = -1;
    secs.forEach(function (sec, idx) {
      var hText = (sec.h || '').toLowerCase();
      var bodyText = ((sec.vi || '') + ' ' + (sec.points || []).join(' ') + ' ' + (sec.tip || '')).toLowerCase();
      var score = 0;
      qTokens.forEach(function (tk) {
        if (tk.length < 4) return;
        if (hText.indexOf(tk) >= 0) score += 4;
        else if (bodyText.indexOf(tk) >= 0) score += 1;
      });
      if (score > bestScore) { bestScore = score; bestIdx = idx; }
    });
    return bestIdx;
  }

  function buildQuestionBank() {
    QUESTION_BANK = [];
    Q_BY_ID = {};
    GRAMMAR_UNITS.forEach(function (u) {
      var meta = GDATA.UNIT_META[u.id] || { domain: 'tenses' };
      function pushSet(arr, prefix, setNo) {
        (arr || []).forEach(function (q, i) {
          var qid = u.id + ':' + prefix + i;
          var item = {
            qid: qid, unit: u.id, level: u.level, domain: meta.domain,
            secIdx: matchSection(u, q), set: setNo, q: q
          };
          QUESTION_BANK.push(item);
          Q_BY_ID[qid] = item;
        });
      }
      pushSet(u.exercises, '', 1);
      pushSet(EXTRA_MAP[u.id], 'x', 2);
      pushSet(EXTRA3_MAP[u.id], 'y', 3);
    });
  }
  buildQuestionBank();

  // ---------- 3. Đồng bộ dữ liệu S.wrong sẵn có sang Bộ Chẩn đoán AI ----------
  function syncExistingMistakes() {
    var changed = false;
    Object.keys(S.wrong || {}).forEach(function (qid) {
      var w = S.wrong[qid], item = Q_BY_ID[qid];
      if (!w || !item) return;
      var stamp = w.n + '@' + (w.given || '');
      if (S.ai.syncedWrong[qid] === stamp) return;
      S.ai.syncedWrong[qid] = stamp;
      diagnoseAttempt(item.q, w.given || '', item.unit, item.secIdx, true);
      changed = true;
    });
    if (changed) DP.save();
  }

  // ---------- 4. Động cơ Chẩn đoán Lỗi Sâu (Deep AI Error Analyzer) ----------
  function editDistance(a, b) {
    a = norm(a); b = norm(b);
    var m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    if (Math.abs(m - n) > 12) return Math.abs(m - n);
    var dp = [];
    for (var i = 0; i <= m; i++) { dp[i] = [i]; }
    for (var j = 1; j <= n; j++) { dp[0][j] = j; }
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        dp[i][j] = a.charAt(i - 1) === b.charAt(j - 1)
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
      }
    }
    return dp[m][n];
  }

  function makePersonalCardId(ruleId, unitId) {
    return 'err-' + (ruleId || 'gen').toLowerCase() + '-' + (unitId || 'mix');
  }

  function ensureErrorCard(rule, q, ans, unitId) {
    var cid = makePersonalCardId(rule ? rule.id : 'unit', unitId);
    if (S.ai.gcards[cid]) {
      // Đưa thẻ lỗi tái diễn về ôn sớm hôm nay
      if (S.ai.gcards[cid].box > 1) S.ai.gcards[cid].box = 1;
      S.ai.gcards[cid].due = today();
      return cid;
    }
    var promptText = q.t === 'rewrite'
      ? (q.q + ' [' + q.key + '] → ' + q.lead)
      : q.q;
    S.ai.gcards[cid] = {
      box: 0,
      due: today(),
      custom: {
        id: cid,
        unit: unitId || (rule && rule.unit) || 'b2-01',
        front: promptText,
        key: rule ? rule.title.split('(')[0].trim() : 'BẪY CÁ NHÂN HAY SAI',
        ans: ans,
        rule: (q.why ? q.why.replace(/\*\*/g, '') : '') + (rule ? ' 💡 ' + rule.fixTip : '')
      }
    };
    return cid;
  }

  function diagnoseAttempt(q, given, unitId, secIdx, silent) {
    var ans = q.t === 'mc' ? q.opts[q.a] : (q.a && q.a[0]) || '';
    var givenStr = String(given || '').trim();
    var matchedRule = null;

    // Kiểm tra quy tắc từ khóa & giới hạn từ Cambridge trước nếu là dạng rewrite
    if (q.t === 'rewrite' && q.key && givenStr) {
      if (givenStr.toLowerCase().indexOf(q.key.toLowerCase()) < 0) {
        matchedRule = GDATA.ERROR_RULES.filter(function (r) { return r.id === 'CAMBRIDGE_KEYWORD_MISSING'; })[0];
      }
    }

    if (!matchedRule) {
      for (var i = 0; i < GDATA.ERROR_RULES.length; i++) {
        var r = GDATA.ERROR_RULES[i];
        r._why = q.why || '';
        var fullTry = (q.lead || q.q || '').replace('___', givenStr);
        if ((givenStr && r.checkFree && r.checkFree(fullTry)) || (r.matchAttempt && r.matchAttempt(q.q || '', givenStr, ans, q))) {
          matchedRule = r;
          break;
        }
      }
    }

    // Kiểm tra lỗi gần đúng (chính tả / chia đuôi -s/-ed) hoặc dư số từ
    var nearNote = '';
    if (givenStr && q.t !== 'mc') {
      var dist = editDistance(givenStr, ans);
      if (dist > 0 && dist <= 2) {
        nearNote = 'Bạn đã nắm rất sát cấu trúc! Đáp án của bạn chỉ lệch **' + dist + ' ký tự** (chú ý chính tả hoặc đuôi *-s / -ed / mạo từ*).';
      } else if (q.t === 'rewrite') {
        var wc = givenStr.split(/\s+/).filter(Boolean).length;
        var lim = /^c1c2/.test(unitId || '') ? [3, 8] : [2, 5];
        if (wc < lim[0] || wc > lim[1]) {
          nearNote = 'Lưu ý quy tắc phòng thi Cambridge: phần điền của bạn có **' + wc + ' từ**, trong khi giới hạn cho cấp độ này là **' + lim[0] + '–' + lim[1] + ' từ** (tính cả từ khóa).';
        }
      }
    }

    var u = BY_ID[unitId] || null;
    var cKey = (unitId || 'gen') + '#' + (secIdx != null ? secIdx : (u ? matchSection(u, q) : 0));
    if (!silent) {
      var cs = S.ai.concepts[cKey] = S.ai.concepts[cKey] || { r: 0, w: 0, ts: 0 };
      cs.w++; cs.ts = Date.now();
      if (unitId) {
        var ud = S.ai.unitDrill[unitId] = S.ai.unitDrill[unitId] || { r: 0, w: 0, ts: 0 };
        ud.w++; ud.ts = Date.now();
      }
    }

    var ruleKey = matchedRule ? matchedRule.id : ('UNIT_' + (unitId || 'GEN').toUpperCase());
    var st = S.ai.errorStats[ruleKey] = S.ai.errorStats[ruleKey] || {
      n: 0, ts: 0,
      title: matchedRule ? matchedRule.title : ('Nhầm quy tắc trong ' + (u ? u.titleVi : 'ngữ pháp B2–C2')),
      unit: (unitId || (matchedRule && matchedRule.unit) || 'b2-01'),
      samples: []
    };
    st.n++; st.ts = Date.now();
    if (givenStr && st.samples.length < 5) {
      var dup = st.samples.some(function (s) { return s.q === q.q; });
      if (!dup) st.samples.unshift({ q: q.q, given: givenStr, ans: ans, unit: unitId });
    }

    // Tự động tạo thẻ SRS Ngữ pháp cá nhân hóa khi lỗi lặp lại từ 2 lần trở lên
    var autoCard = null;
    if (st.n >= 2) {
      autoCard = ensureErrorCard(matchedRule, q, ans, unitId);
    }
    if (!silent) DP.save();

    return {
      ruleId: ruleKey,
      title: matchedRule ? matchedRule.title : ('Điểm ngữ pháp cần củng cố · ' + (u ? u.titleVi : '')),
      desc: matchedRule ? matchedRule.desc : (GDATA.UNIT_META[unitId] ? GDATA.UNIT_META[unitId].trapNote : 'Xem kỹ dấu hiệu thì, thể chủ động/bị động và từ loại xung quanh chỗ trống.'),
      fixTip: matchedRule ? matchedRule.fixTip : (GDATA.UNIT_META[unitId] ? ('Công thức chuẩn: ' + GDATA.UNIT_META[unitId].formula) : ''),
      nearNote: nearNote,
      unit: unitId || (matchedRule && matchedRule.unit) || 'b2-01',
      secIdx: secIdx != null ? secIdx : (u ? matchSection(u, q) : 0),
      given: givenStr,
      ans: ans,
      autoCard: autoCard
    };
  }

  function recordResult(q, ok, given, unitId, secIdx) {
    var u = BY_ID[unitId] || null;
    var sIdx = secIdx != null ? secIdx : (u ? matchSection(u, q) : 0);
    var cKey = (unitId || 'gen') + '#' + sIdx;
    var diag = null;
    if (ok) {
      var cs = S.ai.concepts[cKey] = S.ai.concepts[cKey] || { r: 0, w: 0, ts: 0 };
      cs.r++; cs.ts = Date.now();
      if (unitId) {
        var ud = S.ai.unitDrill[unitId] = S.ai.unitDrill[unitId] || { r: 0, w: 0, ts: 0 };
        ud.r++; ud.ts = Date.now();
      }
    } else {
      diag = diagnoseAttempt(q, given, unitId, sIdx, false);
    }
    S.ai.attempts.unshift({
      unit: unitId, sec: sIdx, ok: !!ok,
      err: diag ? diag.ruleId : null, ts: Date.now()
    });
    if (S.ai.attempts.length > 300) S.ai.attempts.length = 300;
    DP.save();
    return diag;
  }

  // Phân tích câu tiếng Anh tự do người học nhập vào AI Tutor / Sentence Checker
  function analyzeFreeSentence(text) {
    var s = String(text || '').trim();
    var findings = [];
    if (!s) return findings;

    GDATA.ERROR_RULES.forEach(function (r) {
      if (!r.checkFree) return;
      var hit = r.checkFree(s);
      if (hit) {
        findings.push({
          ruleId: r.id,
          title: r.title,
          hit: hit.hit,
          fix: hit.fix,
          tip: r.fixTip,
          unit: r.unit
        });
      }
    });

    // Bổ sung các bộ dò ngữ pháp phổ biến khác cho người Việt
    if (/\b(because|since|as)\b[^.?!]+,\s*so\b/i.test(s)) {
      findings.push({
        ruleId: 'DOUBLE_CONJUNCTION_SO',
        title: 'Dùng thừa cặp liên từ "Because ... so ..."',
        hit: 'Because/Since ..., so ...',
        fix: 'Tiếng Anh chỉ dùng MỘT liên từ nối hai mệnh đề: giữ "Because/Since" hoặc giữ "so", không dùng cả hai như tiếng Việt ("Vì... nên...").',
        tip: 'Nâng cấp C1: có thể đổi sang "Owing to / Due to + cụm danh từ, S + V".',
        unit: 'c1c2-17'
      });
    }
    var sva = s.match(/\b(he|she|it|every\s+[a-z]+|each\s+[a-z]+|nobody|everyone|somebody)\s+(have|do|are|were|need|require|arrive|work|make|take)\b/i);
    if (sva && !/\b(insist|demand|recommend|essential|vital|suggest)\s+that\b/i.test(s)) {
      findings.push({
        ruleId: 'SUBJECT_VERB_AGREEMENT',
        title: 'Chưa hòa hợp Chủ ngữ số ít – Động từ',
        hit: sva[0],
        fix: 'Chủ ngữ "' + sva[1] + '" là ngôi thứ ba số ít nên động từ "' + sva[2] + '" cần chia số ít (has / does / is / was / V-s/es).',
        tip: 'Luôn xác định danh từ chính đứng trước cụm giới từ để chia động từ cho chuẩn.',
        unit: 'b2-01'
      });
    }
    var dblComp = s.match(/\bmore\s+([a-z]+er)\b/i);
    if (dblComp && !/^(more\s+(?:over|under|water|power|order|number|member|matter|letter|offer|buffer|carrier|broker|buyer))/i.test(dblComp[0])) {
      findings.push({
        ruleId: 'DOUBLE_COMPARATIVE',
        title: 'So sánh hơn kép thừa "more"',
        hit: dblComp[0],
        fix: 'Tính từ ngắn đã có đuôi "-er" ("' + dblComp[1] + '") thì không dùng thêm "more" phía trước (nếu muốn nhấn mạnh hãy dùng "much / far ' + dblComp[1] + '").',
        tip: 'Nhấn mạnh so sánh hơn: far / much / significantly / considerably + adj-er / more adj.',
        unit: 'b2-11'
      });
    }
    // Thêm các lỗi người Việt rất hay mắc (bổ sung khi nghiệm thu)
    var EXTRA_FREE = [
      { re: /\b(?:the\s+|these\s+|those\s+|our\s+|all\s+(?:the\s+)?)?(goods|people|police|containers|shipments|orders|prices|products|items|documents|suppliers|customers)\s+(was|is|has|does)\b/i,
        id: 'PLURAL_NOUN_SINGULAR_VERB', title: 'Danh từ số nhiều đi với động từ số ít', unit: 'b2-07',
        fix: function (m) { return '"' + m[1] + '" là danh từ số nhiều nên dùng ' + ({ was: 'were', is: 'are', has: 'have', does: 'do' })[m[2].toLowerCase()] + ' thay cho "' + m[2] + '".'; },
        tip: 'Goods, people, police luôn là số nhiều; news, information, equipment luôn là số ít.' },
      { re: /\b(am|is|are|was|were)\s+(agree|disagree)\b/i, id: 'BE_AGREE', title: 'Thêm "to be" trước "agree"', unit: 'b2-01',
        fix: function (m) { return '"Agree" là động từ, không cần "' + m[1] + '": nói "I agree / We disagree".'; },
        tip: 'Dịch từng chữ "tôi đồng ý" dễ thành "I am agree". Chỉ dùng "be" khi là "be agreed" (đã được thống nhất).' },
      { re: /\b(discuss(?:es|ed|ing)?)\s+about\b/i, id: 'DISCUSS_ABOUT', title: 'Thừa giới từ sau "discuss"', unit: 'c1c2-23',
        fix: function (m) { return '"Discuss" đi thẳng với tân ngữ: "' + m[1] + ' the price", không có "about".'; },
        tip: 'Tương tự: mention (không about), emphasise (không on), approach (không to), contact (không with).' },
      { re: /\b(mention(?:s|ed|ing)?)\s+about\b|\b(emphasi[sz]e[sd]?|emphasi[sz]ing)\s+on\b/i, id: 'VERB_EXTRA_PREP', title: 'Thừa giới từ sau động từ', unit: 'c1c2-23',
        fix: function (m) { return 'Bỏ giới từ sau "' + (m[1] || m[2]) + '": động từ này đi thẳng với tân ngữ.'; },
        tip: 'Danh từ thì khác: a discussion about, an emphasis on.' },
      { re: /\b(suggest(?:s|ed|ing)?|recommend(?:s|ed|ing)?)\s+(me|him|her|us|them|you)\s+to\s+(?!(?:the|a|an|our|your|their|his|her|my|its|this|that|these|those|me|him|us|them|you)\b)([a-z]+)/i, id: 'SUGGEST_SB_TO', title: '"Suggest/recommend + ai + to V" chưa đúng', unit: 'b2-17',
        fix: function (m) { return 'Dùng "' + m[1] + ' (that) ' + ({ me: 'I', him: 'he', her: 'she', us: 'we', them: 'they', you: 'you' })[m[2].toLowerCase()] + ' ' + m[3] + '" hoặc "' + m[1] + ' ' + m[3] + 'ing".'; },
        tip: 'Advise / encourage / ask + ai + to V thì đúng; suggest và recommend thì không.' },
      { re: /\b(although|though|even though)\b[^.?!]*,\s*but\b/i, id: 'ALTHOUGH_BUT', title: 'Dùng thừa cặp "Although ... but ..."', unit: 'b2-25',
        fix: function () { return 'Chỉ giữ một liên từ: "Although ..., ..." hoặc "..., but ...". Không dùng cả hai như "Mặc dù ... nhưng ...".'; },
        tip: 'Muốn nhấn mạnh: "..., yet ..." hoặc "Despite + V-ing / danh từ".' },
      { re: /\blook(?:s|ed|ing)?\s+forward\s+to\s+(meet|hear|see|receive|work|discuss|speak|welcome|visit|talk)\b/i, id: 'LOOK_FORWARD_TO_V', title: '"Look forward to" + V-ing', unit: 'b2-17',
        fix: function (m) { return '"To" ở đây là giới từ nên dùng "' + m[1].replace(/e$/, '') + 'ing" thay cho "' + m[1] + '".'; },
        tip: 'Câu kết email chuẩn: "We look forward to hearing from you."' },
      { re: /\bexplain(?:s|ed|ing)?\s+(me|him|her|us|them)\b/i, id: 'EXPLAIN_ME', title: '"Explain" cần "to" trước người nghe', unit: 'c1c2-23',
        fix: function (m) { return 'Nói "explain (something) to ' + m[1] + '", không nói "explain ' + m[1] + '".'; },
        tip: 'Ví dụ: Could you explain the new tariff to us?' }
    ];
    EXTRA_FREE.forEach(function (r) {
      var m = s.match(r.re);
      if (m && !findings.some(function (f) { return f.ruleId === r.id; })) findings.push({ ruleId: r.id, title: r.title, hit: m[0], fix: r.fix(m), tip: r.tip, unit: r.unit });
    });
    return findings;
  }

  // ---------- 5. Tính toán Mastery, Retention (Ebbinghaus Decay) & Trạng thái Node ----------
  function getUnitStats(uid) {
    var u = BY_ID[uid], meta = GDATA.UNIT_META[uid] || {};
    var ur = (S.units && S.units[uid]) || {};
    var ud = S.ai.unitDrill[uid] || { r: 0, w: 0, ts: 0 };

    // Điểm từ các bộ bài tập sẵn có (Bộ 1, Bộ 2, Bộ 3)
    var scores = [ur.best, ur.best2, ur.best3].filter(function (v) { return v != null; });
    var quizAvg = scores.length ? Math.round(scores.reduce(function (a, b) { return a + b; }, 0) / scores.length) : null;

    // Điểm từ bài luyện thích ứng AI
    var drillTotal = ud.r + ud.w;
    var drillPct = drillTotal ? Math.round(ud.r / drillTotal * 100) : null;

    // Số câu đang sai chưa sửa trong Sổ lỗi sai của Unit này
    var activeWrong = Object.keys(S.wrong || {}).filter(function (k) { return k.indexOf(uid + ':') === 0; }).length;

    var rawMastery = 0, practiced = false;
    if (quizAvg != null && drillPct != null) { rawMastery = Math.round(quizAvg * 0.65 + drillPct * 0.35); practiced = true; }
    else if (quizAvg != null) { rawMastery = quizAvg; practiced = true; }
    else if (drillPct != null) { rawMastery = drillPct; practiced = true; }
    else if (ur.read) { rawMastery = 25; practiced = true; }

    if (activeWrong > 0 && practiced) {
      rawMastery = Math.max(15, rawMastery - Math.min(30, activeWrong * 8));
    }

    // Đường cong quên Ebbinghaus dựa trên thời điểm luyện gần nhất
    var lastTs = ud.ts || 0;
    var retention = 100;
    if (practiced && lastTs > 0) {
      var days = Math.max(0, (Date.now() - lastTs) / 864e5);
      var stability = 7 + (rawMastery / 100) * 28 + scores.length * 6; // 7..53 ngày
      retention = Math.round(100 * Math.exp(-days / stability));
    }
    var effectiveMastery = practiced ? Math.round(rawMastery * (0.7 + 0.3 * (retention / 100))) : 0;

    // Xác định trạng thái sư phạm trên Đồ thị Tri thức
    var prereqs = GDATA.EDGES.filter(function (e) { return e.to === uid && e.type === 'prereq'; });
    var prereqMet = prereqs.every(function (e) {
      var pUr = (S.units && S.units[e.from]) || {}, pUd = S.ai.unitDrill[e.from] || { r: 0, w: 0 };
      var pSc = Math.max(pUr.best || 0, pUr.best2 || 0, pUr.best3 || 0, (pUd.r + pUd.w) ? Math.round(pUd.r / (pUd.r + pUd.w) * 100) : 0);
      return pSc >= 65;
    });

    var status = 'unstarted';
    if (!practiced) {
      status = (u && u.level === 'c1c2' && prereqs.length && !prereqMet) ? 'prereq_needed' : 'ready';
    } else if (activeWrong >= 2 || effectiveMastery < 55) {
      status = 'weak';
    } else if (retention < 72) {
      status = 'decayed';
    } else if (effectiveMastery >= 82) {
      status = 'mastered';
    } else {
      status = 'learning';
    }

    // Thống kê từng nhánh bài học (sub-concepts)
    var sections = ((u && u.lesson) || []).map(function (sec, idx) {
      var cs = S.ai.concepts[uid + '#' + idx] || { r: 0, w: 0 };
      var tot = cs.r + cs.w;
      // Đếm thêm câu đang nằm trong S.wrong thuộc nhánh này
      var secWrong = Object.keys(S.wrong || {}).filter(function (qid) {
        return Q_BY_ID[qid] && Q_BY_ID[qid].unit === uid && Q_BY_ID[qid].secIdx === idx;
      }).length;
      var acc = tot ? Math.round(cs.r / tot * 100) : (quizAvg != null ? Math.max(30, quizAvg - secWrong * 15) : null);
      return { idx: idx, h: sec.h, r: cs.r, w: cs.w + secWrong, acc: acc };
    });

    return {
      id: uid, unit: u, meta: meta, domain: DOMAIN_BY_ID[meta.domain] || GDATA.DOMAINS[0],
      mastery: effectiveMastery, rawMastery: rawMastery, retention: retention,
      practiced: practiced, activeWrong: activeWrong, prereqMet: prereqMet,
      setsCompleted: scores.length, status: status, sections: sections
    };
  }

  function getDomainStats() {
    return GDATA.DOMAINS.map(function (d) {
      var uIds = GRAMMAR_UNITS.filter(function (u) {
        return (GDATA.UNIT_META[u.id] || {}).domain === d.id;
      }).map(function (u) { return u.id; });
      var stats = uIds.map(getUnitStats);
      var practiced = stats.filter(function (s) { return s.practiced; });
      var avg = stats.length ? Math.round(stats.reduce(function (a, s) { return a + s.mastery; }, 0) / stats.length) : 0;
      var activeMastery = practiced.length ? Math.round(practiced.reduce(function (a, s) { return a + s.mastery; }, 0) / practiced.length) : 0;
      var weakCount = stats.filter(function (s) { return s.status === 'weak'; }).length;
      return {
        domain: d, units: stats, coverageMastery: avg, activeMastery: activeMastery,
        practicedCount: practiced.length, totalCount: stats.length, weakCount: weakCount
      };
    });
  }

  function getLearnerSummary() {
    syncExistingMistakes();
    var allStats = GRAMMAR_UNITS.map(function (u) { return getUnitStats(u.id); });
    var b2Stats = allStats.filter(function (s) { return s.unit.level === 'b2'; });
    var c1Stats = allStats.filter(function (s) { return s.unit.level === 'c1c2'; });
    var b2Avg = Math.round(b2Stats.reduce(function (a, s) { return a + s.mastery; }, 0) / (b2Stats.length || 1));
    var c1Avg = Math.round(c1Stats.reduce(function (a, s) { return a + s.mastery; }, 0) / (c1Stats.length || 1));
    var practiced = allStats.filter(function (s) { return s.practiced; });
    var activeAvg = practiced.length ? Math.round(practiced.reduce(function (a, s) { return a + s.mastery; }, 0) / practiced.length) : 0;

    var estBand = 'B1+ → B2 Khởi đầu';
    if (b2Avg >= 75 && c1Avg >= 70) estBand = 'C1 Vững → Chinh phục C2';
    else if (b2Avg >= 65 && c1Avg >= 35) estBand = 'C1 Đang phát triển (Upper B2 → C1)';
    else if (b2Avg >= 45 || (practiced.length >= 4 && activeAvg >= 75)) estBand = 'B2 Vững (Sẵn sàng cầu nối C1)';
    else if (practiced.length >= 1) estBand = 'B2 Đang xây nền tảng';

    var topErrors = Object.keys(S.ai.errorStats).map(function (k) {
      var e = S.ai.errorStats[k];
      return { id: k, title: e.title, n: e.n, unit: e.unit, samples: e.samples || [] };
    }).sort(function (a, b) { return b.n - a.n; });

    var domains = getDomainStats();
    var strengths = domains.filter(function (d) { return d.practicedCount > 0 && d.activeMastery >= 75; })
      .sort(function (a, b) { return b.activeMastery - a.activeMastery; });
    var weaknesses = domains.filter(function (d) { return d.weakCount > 0 || (d.practicedCount > 0 && d.activeMastery < 70); })
      .sort(function (a, b) { return a.activeMastery - b.activeMastery; });

    return {
      estBand: estBand, b2Avg: b2Avg, c1Avg: c1Avg, activeAvg: activeAvg,
      practicedUnits: practiced.length, totalGrammarUnits: allStats.length,
      masteredUnits: allStats.filter(function (s) { return s.status === 'mastered'; }).length,
      weakUnits: allStats.filter(function (s) { return s.status === 'weak'; }),
      dueGrammarCards: getDueGrammarCards().length,
      totalGrammarCards: Object.keys(S.ai.gcards).length,
      topErrors: topErrors, strengths: strengths, weaknesses: weaknesses,
      domains: domains, units: allStats
    };
  }

  // ---------- 6. Động cơ Đề xuất Lộ trình Thích ứng (Dynamic Next-Step Recommender) ----------
  function getRecommendations() {
    var sum = getLearnerSummary();
    var recs = [];

    // Ưu tiên 1: Lỗi ngữ pháp tái diễn hoặc Unit đang yếu (<55% / có nhiều câu sai)
    if (sum.topErrors.length && sum.topErrors[0].n >= 2) {
      var topE = sum.topErrors[0], eu = BY_ID[topE.unit];
      recs.push({
        kind: 'remediate', badge: '🔥 Vá lỗi tái diễn', priority: 1,
        title: topE.title,
        reason: 'Bạn đã vấp bẫy này ' + topE.n + ' lần' + (eu ? ' (liên quan ' + eu.titleVi + ')' : '') + '. Làm 6 câu khắc phục chuyên sâu để dứt điểm ngay.',
        href: '#/tutor/drill?mode=weakness&unit=' + (topE.unit || 'b2-01'),
        cta: 'Luyện khắc phục ngay ▸', unit: topE.unit
      });
    } else if (sum.weakUnits.length) {
      var wu = sum.weakUnits[0];
      recs.push({
        kind: 'weak_unit', badge: '⚠️ Cần củng cố', priority: 1,
        title: 'Unit ' + wu.unit.no + ' (' + wu.unit.level.toUpperCase() + '): ' + wu.unit.titleVi,
        reason: 'Mức làm chủ hiện tại đạt ' + wu.mastery + '%' + (wu.activeWrong ? ' và còn ' + wu.activeWrong + ' câu sai cần ôn' : '') + '.',
        href: '#/tutor/drill?mode=unit&unit=' + wu.id,
        cta: 'Tạo đề ôn tập riêng ▸', unit: wu.id
      });
    }

    // Ưu tiên 2: Thẻ SRS cấu trúc ngữ pháp đến hạn ôn hôm nay
    if (sum.dueGrammarCards > 0) {
      recs.push({
        kind: 'srs', badge: '🧠 Chống quên SRS', priority: 2,
        title: 'Ôn ' + sum.dueGrammarCards + ' thẻ công thức & bẫy ngữ pháp đến hạn',
        reason: 'Lặp lại ngắt quãng chủ động (Active Recall) giúp chuyển công thức B2–C2 vào trí nhớ dài hạn.',
        href: '#/tutor/srs',
        cta: 'Lật thẻ SRS (' + sum.dueGrammarCards + ') ▸'
      });
    }

    // Ưu tiên 3: Cầu nối B2 -> C1–C2 (khi B2 đã vững >= 70% mà Unit C1 tương ứng chưa vững)
    var bridge = sum.units.filter(function (s) {
      if (s.unit.level !== 'b2' || s.mastery < 70 || !s.meta.twin) return false;
      var tw = getUnitStats(s.meta.twin);
      return tw && tw.mastery < 75;
    })[0];
    if (bridge) {
      var twU = BY_ID[bridge.meta.twin];
      recs.push({
        kind: 'bridge', badge: '🚀 Cầu nối lên C1–C2', priority: 3,
        title: 'Nâng cấp từ ' + bridge.unit.titleVi + ' → ' + (twU ? twU.titleVi : bridge.meta.twin),
        reason: 'Bạn đã nắm tốt nền tảng B2 (' + bridge.mastery + '%). Đây là thời điểm vàng để mở khóa các cấu trúc nâng cao C1–C2 cùng trục!',
        href: '#/map?focus=' + bridge.meta.twin,
        cta: 'Xem Mind Map & Học C1 ▸', unit: bridge.meta.twin
      });
    }

    // Ưu tiên 4: Node nền tảng tiếp theo trên Đồ thị Tri thức
    var nextReady = sum.units.filter(function (s) { return !s.practiced && s.status === 'ready'; })[0];
    if (nextReady) {
      recs.push({
        kind: 'next', badge: '🧭 Lộ trình kế tiếp', priority: 4,
        title: 'Unit ' + nextReady.unit.no + ' (' + (nextReady.unit.level === 'b2' ? 'B2' : 'C1–C2') + '): ' + nextReady.unit.titleVi,
        reason: 'Thuộc cụm ' + nextReady.domain.short + ' — mở khóa nhiều nhánh biến đổi câu quan trọng phía sau trên Đồ thị Tri thức.',
        href: '#/unit/' + nextReady.id + '/mindmap',
        cta: 'Khám phá Mind Map ▸', unit: nextReady.id
      });
    }

    // Luôn có gợi ý Xưởng lắp câu thực chiến nếu danh sách còn dưới 3 mục
    if (recs.length < 3) {
      recs.push({
        kind: 'builder', badge: '🧩 Thực hành cấu trúc', priority: 5,
        title: 'Xưởng lắp câu đảo ngữ, câu chẻ & nâng cấp email công việc',
        reason: 'Chuyển từ nhận diện thụ động sang tự lắp ráp mệnh đề B2–C2 và biên tập email Thu mua – Logistics.',
        href: '#/tutor/builder',
        cta: 'Vào Xưởng lắp câu ▸'
      });
    }
    return recs.slice(0, 4);
  }

  // ---------- 7. Sinh Bài giảng Cá nhân hóa & Liên kết Hội thoại Thực tế ----------
  function findDialogueMatches(uid) {
    var D = window.DEST_DIALOGUES;
    if (!D || !D.dialogues) return [];
    var patterns = {
      'b2-01': /\b(have|has)\s+(already|just|yet|[a-z]+ed)\b|\bis\s+[a-z]+ing\b/i,
      'c1c2-01': /\b(do|does)\s+(appreciate|understand|send|have)\b|\bincreasingly\b/i,
      'b2-03': /\bhad\s+[a-z]+ed\b|\bused\s+to\b/i,
      'c1c2-03': /\bwondering\b|\bhoping\b|\babout\s+to\b/i,
      'b2-05': /\b(as soon as|once|until)\b|\bwill\s+have\b/i,
      'c1c2-05': /\bdue\s+to\b|\bbound\s+to\b|\bis\s+to\b/i,
      'b2-07': /\b(much|many|few|little|plenty|quantity|quantities)\b/i,
      'b2-09': /\b(if|unless|in case|as long as|provided)\b/i,
      'c1c2-11': /\b(should you|were we|had we|otherwise|without)\b/i,
      'b2-11': /\b(more|lower|higher|better|enough|too\s+[a-z]+)\b/i,
      'b2-13': /\b(could|should|must|might|have to)\b/i,
      'b2-15': /\b(was|were|is|are|been)\s+(rolled|delayed|selected|approved|discharged|unloaded|spelled)\b/i,
      'b2-17': /\b(look forward to|thinking of|willing to|plan to|avoid|commit to)\b/i,
      'b2-19': /\b(could you|would you|can you|do you think)\b/i,
      'b2-25': /\b(although|though|despite|even though)\b/i
    };
    var re = patterns[uid] || patterns[(GDATA.UNIT_META[uid] || {}).twin];
    if (!re) return [];
    var hits = [];
    for (var i = 0; i < D.dialogues.length && hits.length < 3; i++) {
      var dlg = D.dialogues[i];
      for (var j = 0; j < dlg.lines.length; j++) {
        if (re.test(dlg.lines[j].en)) {
          hits.push({ dlgId: dlg.id, titleVi: dlg.titleVi, en: dlg.lines[j].en });
          break;
        }
      }
    }
    return hits;
  }

  function generatePersonalizedExplanation(uid, secIdx) {
    var st = getUnitStats(uid);
    if (!st.unit) return null;
    var u = st.unit, meta = st.meta;
    var sec = u.lesson[secIdx || 0] || u.lesson[0];
    var twin = meta.twin ? BY_ID[meta.twin] : null;
    var userErrors = Object.keys(S.wrong || {}).filter(function (k) { return k.indexOf(uid + ':') === 0; }).map(function (k) {
      var item = Q_BY_ID[k], w = S.wrong[k];
      return item ? { q: item.q.q, given: w.given, ans: item.q.t === 'mc' ? item.q.opts[item.q.a] : item.q.a[0], why: item.q.why } : null;
    }).filter(Boolean);

    return {
      unit: u, stats: st, section: sec, secIdx: secIdx || 0,
      formula: meta.formula,
      trapWrong: meta.trapWrong, trapRight: meta.trapRight, trapNote: meta.trapNote,
      signals: meta.signals || [],
      twinUnit: twin,
      userErrors: userErrors.slice(0, 3),
      dialogueHits: findDialogueMatches(uid)
    };
  }

  // ---------- 8. Bộ Sinh Đề Luyện Thích Ứng Cá Nhân Hóa (Adaptive Quiz Generator) ----------
  function pickRand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffleArr(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }

  function generateAdaptiveQuiz(opts) {
    opts = opts || {};
    var mode = opts.mode || 'weakness'; // 'weakness' | 'unit' | 'domain' | 'bridge' | 'decay'
    var count = opts.count || S.ai.prefs.quizLen || 6;
    var theme = opts.theme || S.ai.prefs.theme || 'logistics';
    var targetUnit = opts.unit || null;
    var targetSec = opts.secIdx != null ? +opts.secIdx : null;
    var targetDomain = opts.domain || null;

    var chosen = [], seenQ = {};
    function addItem(it) {
      var key = norm((it.q.q || '') + ' ' + (it.q.lead || ''));
      if (!key || seenQ[key]) return false;
      seenQ[key] = true;
      chosen.push(it);
      return true;
    }

    // Bước A: Sinh câu hỏi động mới từ BLUEPRINTS khớp chủ đề & bối cảnh ưu tiên (Logistics / Business / General)
    var matchingBps = GDATA.BLUEPRINTS.filter(function (bp) {
      if (targetUnit) return bp.unit === targetUnit || (GDATA.UNIT_META[targetUnit] && bp.domain === GDATA.UNIT_META[targetUnit].domain);
      if (targetDomain) return bp.domain === targetDomain;
      if (mode === 'bridge') return bp.level === 'c1c2';
      return true;
    });
    shuffleArr(matchingBps).forEach(function (bp) {
      if (chosen.length >= Math.ceil(count * 0.4)) return;
      if (targetUnit && targetSec != null) return; // Luyện riêng 1 nhánh cụ thể thì ưu tiên đúng câu của nhánh đó
      var genQ = bp.make(theme, pickRand);
      addItem({
        qid: 'ai-gen-' + bp.unit + '-' + Math.random().toString(36).slice(2, 6),
        unit: bp.unit, level: bp.level, domain: bp.domain, secIdx: 0,
        sourceLabel: '✨ AI sinh theo ngữ cảnh ' + ({ logistics: 'Logistics & Thu mua', business: 'Kinh doanh', general: 'Tổng hợp' }[theme]),
        q: genQ
      });
    });

    // Bước B: Tuyển chọn thông minh có trọng số từ ngân hàng 1.000+ câu ngữ pháp (Bộ 1 + Bộ 2 + Bộ 3)
    var sum = getLearnerSummary();
    var weakUnitSet = {};
    sum.weakUnits.forEach(function (w) { weakUnitSet[w.id] = true; });
    sum.topErrors.forEach(function (e) { if (e.unit) weakUnitSet[e.unit] = true; });

    var pool = QUESTION_BANK.filter(function (it) {
      if (targetUnit) {
        if (it.unit !== targetUnit) return false;
        if (targetSec != null && it.secIdx !== targetSec) return false;
        return true;
      }
      if (targetDomain) return it.domain === targetDomain;
      if (mode === 'bridge') return it.level === 'c1c2' || (GDATA.UNIT_META[it.unit] && GDATA.UNIT_META[it.unit].twin);
      return true;
    });

    // Chấm điểm ưu tiên thích ứng cho từng câu
    var scored = pool.map(function (it) {
      var w = 10 + Math.random() * 6;
      if (S.wrong && S.wrong[it.qid]) w += 45; // Câu đã từng làm sai cần kiểm tra lại
      if (weakUnitSet[it.unit]) w += 25;
      var cs = S.ai.concepts[it.unit + '#' + it.secIdx];
      if (cs && cs.w > cs.r) w += 22;
      else if (!cs) w += 8; // Ưu tiên nhánh chưa chạm tới
      if (theme === 'logistics' && /\b(ship|cargo|vessel|port|customs|supplier|vendor|invoice|order|warehouse|freight|price|contract|delivery|container|quote)\b/i.test(it.q.q)) w += 12;
      if (it.set === 3) w += 6; // Ưu tiên câu kiểu đề thi Cambridge Bộ 3
      return { it: it, w: w };
    }).sort(function (a, b) { return b.w - a.w; });

    for (var i = 0; i < scored.length && chosen.length < count; i++) {
      var x = scored[i].it, u = BY_ID[x.unit];
      addItem({
        qid: x.qid, unit: x.unit, level: x.level, domain: x.domain, secIdx: x.secIdx,
        sourceLabel: (u ? 'Unit ' + u.no + ' ' + u.level.toUpperCase() : x.unit) + ' · Bộ ' + x.set + (S.wrong && S.wrong[x.qid] ? ' (Từng sai)' : ''),
        q: x.q
      });
    }

    // Nếu lọc theo 1 nhánh quá hẹp chưa đủ số câu thì lấy thêm câu cùng Unit
    if (chosen.length < count && targetUnit) {
      shuffleArr(QUESTION_BANK.filter(function (it) { return it.unit === targetUnit; })).forEach(function (x) {
        if (chosen.length >= count) return;
        var u = BY_ID[x.unit];
        addItem({
          qid: x.qid, unit: x.unit, level: x.level, domain: x.domain, secIdx: x.secIdx,
          sourceLabel: (u ? 'Unit ' + u.no + ' ' + u.level.toUpperCase() : x.unit) + ' · Bộ ' + x.set,
          q: x.q
        });
      });
    }

    return {
      title: targetUnit && BY_ID[targetUnit]
        ? ('Đề luyện thích ứng: ' + BY_ID[targetUnit].titleVi + (targetSec != null && BY_ID[targetUnit].lesson[targetSec] ? ' › ' + BY_ID[targetUnit].lesson[targetSec].h : ''))
        : targetDomain && DOMAIN_BY_ID[targetDomain]
        ? ('Đề luyện chuyên đề: ' + DOMAIN_BY_ID[targetDomain].name)
        : ({ weakness: 'Đề luyện Khắc phục Điểm yếu Cá nhân', bridge: 'Đề luyện Cầu nối B2 → C1–C2', decay: 'Đề luyện Ôn tập Chống quên' }[mode] || 'Đề luyện Thích ứng AI'),
      items: chosen
    };
  }

  // ---------- 9. Thẻ SRS Ngữ Pháp Chủ Động (Grammar Spaced Repetition) ----------
  function allGrammarCards() {
    var map = {};
    GDATA.GRAMMAR_CARDS_SEED.forEach(function (c) { map[c.id] = c; });
    Object.keys(S.ai.gcards).forEach(function (k) {
      if (S.ai.gcards[k].custom) map[k] = S.ai.gcards[k].custom;
    });
    return Object.keys(map).map(function (k) {
      return { id: k, card: map[k], state: S.ai.gcards[k] || null };
    });
  }

  function getDueGrammarCards() {
    var t = today();
    return allGrammarCards().filter(function (x) { return x.state && x.state.due <= t; });
  }

  function addUnitGrammarCard(uid) {
    var added = 0;
    GDATA.GRAMMAR_CARDS_SEED.forEach(function (c) {
      if (!uid || c.unit === uid) {
        if (!S.ai.gcards[c.id]) { S.ai.gcards[c.id] = { box: 0, due: today() }; added++; }
      }
    });
    DP.save();
    return added;
  }

  function gradeGrammarCard(cid, g) {
    var st = S.ai.gcards[cid] = S.ai.gcards[cid] || { box: 0, due: today() };
    if (g === 0) {
      st.box = 0; st.due = today();
    } else {
      st.box = Math.min(5, st.box + (g === 2 ? 1 : 0) || 1);
      var d = new Date(); d.setDate(d.getDate() + INTERVAL[st.box]);
      var m = d.getMonth() + 1, day = d.getDate();
      st.due = d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
    }
    DP.save(); DP.touchStreak();
  }

  // ---------- 10. Gia sư AI Hội thoại & Hỏi đáp Ngữ pháp (Conversational AI Tutor) ----------
  function searchGrammarConcepts(query) {
    var qNorm = norm(query);
    var tks = tokenize(query);
    var results = [];
    GRAMMAR_UNITS.forEach(function (u) {
      var meta = GDATA.UNIT_META[u.id] || {};
      (u.lesson || []).forEach(function (sec, idx) {
        var score = 0;
        var hLow = norm(sec.h + ' ' + u.title + ' ' + u.titleVi);
        var bodyLow = norm((sec.vi || '') + ' ' + (sec.points || []).join(' ') + ' ' + (meta.formula || '') + ' ' + (meta.signals || []).join(' '));
        if (qNorm.length >= 4 && hLow.indexOf(qNorm) >= 0) score += 25;
        tks.forEach(function (tk) {
          if (tk.length < 3) return;
          if (hLow.indexOf(tk) >= 0) score += 7;
          else if (bodyLow.indexOf(tk) >= 0) score += 2;
        });
        if (score > 0) results.push({ unit: u, meta: meta, sec: sec, secIdx: idx, score: score });
      });
    });
    return results.sort(function (a, b) { return b.score - a.score; }).slice(0, 3);
  }

  function looksLikeEnglishSentence(txt) {
    var clean = txt.replace(/^(check|kiểm tra|sửa câu|sửa giúp|chấm câu|xem câu này)\s*[:\-]?\s*/i, '').trim();
    var words = clean.split(/\s+/);
    if (words.length < 4) return null;
    var asciiWords = words.filter(function (w) { return /^[a-zA-Z'.,?!;-]+$/.test(w); }).length;
    if (asciiWords / words.length >= 0.8) return clean;
    return null;
  }

  function askLocalTutor(rawInput) {
    var txt = String(rawInput || '').trim();
    var low = norm(txt);
    var sum = getLearnerSummary();

    // Ý định 1: Chẩn đoán năng lực / Điểm yếu / Lộ trình học tiếp
    if (/(điểm yếu|yếu phần nào|chẩn đoán|trình độ|nên học gì|lộ trình|hồ sơ|đánh giá mình)/.test(low)) {
      var recs = getRecommendations();
      var errHtml = sum.topErrors.length
        ? '<ul>' + sum.topErrors.slice(0, 3).map(function (e) {
            return '<li><b>' + esc(e.title) + '</b> (' + e.n + ' lần) — <a href="#/tutor/drill?mode=weakness&unit=' + esc(e.unit) + '">Luyện khắc phục ▸</a></li>';
          }).join('') + '</ul>'
        : '<p>Hiện chưa ghi nhận lỗi lặp lại nghiêm trọng. Hãy làm thử một đề thích ứng để mình đo chính xác hơn nhé!</p>';
      return {
        html: '<p>📊 <b>Báo cáo chẩn đoán năng lực hiện tại của bạn:</b></p>' +
          '<ul><li>Ước tính mức ngữ pháp: <b>' + esc(sum.estBand) + '</b> (Độ phủ B2: <b>' + sum.b2Avg + '%</b> · C1–C2: <b>' + sum.c1Avg + '%</b> · Đã học: <b>' + sum.practicedUnits + '/' + sum.totalGrammarUnits + ' Unit ngữ pháp</b>).</li>' +
          (sum.strengths.length ? '<li>Điểm mạnh nổi bật: <b>' + sum.strengths.slice(0, 2).map(function (d) { return esc(d.domain.short) + ' (' + d.activeMastery + '%)'; }).join(', ') + '</b>.</li>' : '') +
          '</ul><p>🔍 <b>Các bẫy ngữ pháp cần ưu tiên xử lý:</b></p>' + errHtml +
          (recs[0] ? '<p>🎯 <b>Bước tiếp theo tốt nhất ngay lúc này:</b> <a class="btn sm" href="' + esc(recs[0].href) + '">' + esc(recs[0].cta) + '</a> — ' + esc(recs[0].title) + '</p>' : ''),
        drillUnit: recs[0] && recs[0].unit ? recs[0].unit : null
      };
    }

    // Ý định 2: Yêu cầu tạo bài tập / quiz ngay trong khung chat
    if (/(tạo bài|cho mình.*câu|luyện tập về|bài tập về|quiz|test thử)/.test(low)) {
      var hits = searchGrammarConcepts(txt);
      var targetU = hits[0] ? hits[0].unit.id : (sum.weakUnits[0] ? sum.weakUnits[0].id : 'b2-09');
      var uObj = BY_ID[targetU];
      return {
        html: '<p>🎯 Mình đã chuẩn bị ngay một bộ câu hỏi thích ứng bám sát <b>' + esc(uObj ? uObj.titleVi : 'điểm yếu của bạn') + '</b> (ưu tiên ngữ cảnh <b>' +
          ({ logistics: 'Thu mua & Logistics', business: 'Kinh doanh', general: 'Tổng hợp' }[S.ai.prefs.theme]) + '</b>):</p>',
        inlineQuiz: generateAdaptiveQuiz({ mode: 'unit', unit: targetU, count: 4 })
      };
    }

    // Ý định 3: Kiểm tra & sửa lỗi câu tiếng Anh người học tự viết
    var engSent = /^(check|kiểm tra|sửa câu|sửa giúp)/i.test(txt)
      ? txt.replace(/^(check|kiểm tra|sửa câu|sửa giúp)[^:]*[:\-]?\s*/i, '').trim()
      : looksLikeEnglishSentence(txt);

    if (engSent && !/^(what is|difference between|explain|how to use)\b/i.test(engSent)) {
      var issues = analyzeFreeSentence(engSent);
      if (issues.length) {
        return {
          html: '<p>🔎 <b>Phân tích ngữ pháp cho câu của bạn:</b><br><code>' + esc(engSent) + '</code></p>' +
            issues.map(function (is) {
              var u = BY_ID[is.unit];
              return '<div class="ai-diag-box"><b>⚠️ ' + esc(is.title) + '</b> (phát hiện ở: <span class="err-part">' + esc(is.hit) + '</span>)<br>' +
                '✔ <b>Cách sửa:</b> ' + esc(is.fix) + '<br>' +
                '<span class="small muted">💡 ' + esc(is.tip) + (u ? ' · <a href="#/unit/' + u.id + '/mindmap">Xem Mind Map Unit ' + u.no + ' (' + u.level.toUpperCase() + ')</a>' : '') + '</span></div>';
            }).join('') +
            '<p style="margin-top:10px"><a class="btn sm" href="#/tutor/drill?mode=unit&unit=' + esc(issues[0].unit || 'b2-01') + '">⚡ Luyện 6 câu khắc phục lỗi này</a></p>',
          drillUnit: issues[0].unit
        };
      }
      return {
        html: '<p>🔎 Bộ kiểm tra tự động <b>chưa thấy</b> lỗi nào quen thuộc trong câu <code>' + esc(engSent) + '</code>.</p>' +
          '<p class="small muted">Bộ này chỉ dò khoảng 25 lỗi hay gặp nên <b>không bảo đảm câu đúng hoàn toàn</b>. Hãy tự soát thêm: thì của động từ, số ít/số nhiều, mạo từ a/an/the, giới từ.</p>' +
          '<p class="small muted">💡 <b>Mẹo nâng cấp C1–C2:</b> Nếu đây là câu trong email công việc hoặc bài luận, bạn có thể thử chuyển mệnh đề trạng ngữ thành <b>mệnh đề phân từ</b> (<a href="#/unit/c1c2-17/mindmap">Unit 17 C1–C2</a>), dùng <b>đảo ngữ điều kiện Should/Were/Had</b> (<a href="#/unit/c1c2-11/mindmap">Unit 11 C1–C2</a>), hoặc thử sức ở mục <a href="#/tutor/builder">💼 Nâng cấp câu B1 → C1</a>.</p>'
      };
    }

    // Ý định 4: Giải thích chuyên sâu / Phân biệt chủ điểm ngữ pháp từ kho Destination B2 & C1–C2
    var matches = searchGrammarConcepts(txt);
    if (matches.length) {
      var top = matches[0], u = top.unit, sec = top.sec, meta = top.meta;
      var st = getUnitStats(u.id);
      var exHtml = (sec.examples || []).slice(0, 2).map(function (e) {
        return '<li><b>' + esc(e.en) + '</b> ' + DP.sayBtn(e.en) + '<br><span class="small muted">' + esc(e.vi) + '</span></li>';
      }).join('');
      var personalNote = st.activeWrong > 0
        ? '<p class="ai-warn-pill">📌 <b>Lưu ý cá nhân cho bạn:</b> Bạn đang có <b>' + st.activeWrong + ' câu cần ôn</b> ở Unit này (Mastery hiện tại: ' + st.mastery + '%). Hãy chú ý thật kỹ bẫy bên dưới!</p>'
        : '';
      return {
        html: '<p>📘 <b>' + esc(sec.h) + '</b> <span class="badge g">' + esc(u.level.toUpperCase() + ' · Unit ' + u.no + ': ' + u.titleVi) + '</span></p>' +
          personalNote +
          '<p>' + DP.rich(sec.vi || u.summary) + '</p>' +
          (sec.points && sec.points.length ? '<ul>' + sec.points.slice(0, 4).map(function (p) { return '<li>' + DP.rich(p) + '</li>'; }).join('') + '</ul>' : '') +
          (meta.trapWrong ? '<div class="ai-contrast"><div class="bad-line">✘ <b>Bẫy hay sai:</b> ' + esc(meta.trapWrong) + '</div><div class="ok-line">✔ <b>Chuẩn B2–C2:</b> ' + esc(meta.trapRight) + '</div><div class="small muted">' + esc(meta.trapNote) + '</div></div>' : '') +
          (exHtml ? '<ul class="ex-list" style="margin-top:8px">' + exHtml + '</ul>' : '') +
          (meta.twin && BY_ID[meta.twin] ? '<p class="small">🔗 <b>Liên kết Đồ thị Tri thức:</b> Xem đối chiếu cùng trục ở <a href="#/unit/' + meta.twin + '/mindmap">' + esc(BY_ID[meta.twin].level.toUpperCase() + ' Unit ' + BY_ID[meta.twin].no + ': ' + BY_ID[meta.twin].titleVi) + '</a>.</p>' : '') +
          '<div class="row" style="margin-top:10px"><a class="btn sm" href="#/tutor/drill?mode=unit&unit=' + u.id + '&sec=' + top.secIdx + '">✍️ Làm 5 câu về nhánh này</a>' +
          '<a class="btn ghost sm" href="#/unit/' + u.id + '/mindmap">🧠 Mở Mind Map Unit ' + u.no + '</a></div>',
        drillUnit: u.id
      };
    }

    // Mặc định: Hướng dẫn nhanh thông minh
    return {
      html: '<p>Mình có thể hỗ trợ bạn ngay 4 việc dựa trên dữ liệu học thật của bạn:</p>' +
        '<ol><li><b>Hỏi bất kỳ chủ điểm ngữ pháp B2–C2 nào</b> (ví dụ: <i>"Phân biệt needn\'t have và didn\'t need to"</i>, <i>"Đảo ngữ Not until"</i>, <i>"Thức giả định subjunctive"</i>, <i>"Wish và It\'s high time"</i>).</li>' +
        '<li><b>Kiểm tra lỗi câu tiếng Anh bạn tự viết:</b> gõ <code>Sửa câu: ...</code> rồi dán câu tiếng Anh vào.</li>' +
        '<li><b>Chẩn đoán điểm yếu & đề xuất lộ trình:</b> gõ <i>"Điểm yếu của mình là gì?"</i>.</li>' +
        '<li><b>Sinh bài tập ngay trong chat:</b> gõ <i>"Tạo bài tập về câu điều kiện / bị động / đảo ngữ"</i>.</li></ol>'
    };
  }

  // Hỗ trợ tùy chọn nâng cao: nếu người học tự nhập Gemini API Key cá nhân (chỉ lưu localStorage máy cá nhân)
  function askTutor(rawInput, cb) {
    var localReply = askLocalTutor(rawInput);
    var apiKey = (S.ai.prefs && S.ai.prefs.geminiKey || '').trim();
    if (!apiKey || localReply.inlineQuiz) {
      cb(localReply);
      return;
    }
    var sum = getLearnerSummary();
    var sysPrompt = 'Bạn là Gia sư Ngữ pháp tiếng Anh B2–C2 (Destination B2 & C1-C2) cho người Việt làm ngành Thu mua - Chuỗi cung ứng - Logistics. ' +
      'Trả lời ngắn gọn bằng tiếng Việt, thuật ngữ kèm tiếng Anh, luôn nêu công thức, bẫy người Việt hay sai (✘ Sai vs ✔ Đúng) và 2 ví dụ thực tế. ' +
      'Hồ sơ hiện tại của học viên: Mức ' + sum.estBand + ', B2=' + sum.b2Avg + '%, C1-C2=' + sum.c1Avg + '%. ' +
      'Lỗi hay mắc nhất: ' + (sum.topErrors.slice(0, 3).map(function (e) { return e.title + ' (' + e.n + ' lần)'; }).join('; ') || 'chưa nhiều') + '.';

    fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: sysPrompt }] },
        contents: [{ role: 'user', parts: [{ text: rawInput }] }]
      })
    }).then(function (r) { return r.json(); }).then(function (d) {
      var text = d && d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts && d.candidates[0].content.parts[0].text;
      if (!text) { cb(localReply); return; }
      var formatted = DP.rich(text).replace(/\n\n+/g, '</p><p>').replace(/\n/g, '<br>');
      cb({ html: '<p><span class="badge g">✨ Gemini AI + Hồ sơ cá nhân</span></p><p>' + formatted + '</p>' });
    }).catch(function () {
      cb(localReply);
    });
  }

  // Xuất API sang window.DP.AI
  DP.AI = {
    DATA: GDATA,
    GRAMMAR_UNITS: GRAMMAR_UNITS,
    BY_ID: BY_ID,
    Q_BY_ID: Q_BY_ID,
    getUnitStats: getUnitStats,
    getDomainStats: getDomainStats,
    getLearnerSummary: getLearnerSummary,
    getRecommendations: getRecommendations,
    diagnoseAttempt: diagnoseAttempt,
    recordResult: recordResult,
    analyzeFreeSentence: analyzeFreeSentence,
    generatePersonalizedExplanation: generatePersonalizedExplanation,
    generateAdaptiveQuiz: generateAdaptiveQuiz,
    allGrammarCards: allGrammarCards,
    getDueGrammarCards: getDueGrammarCards,
    addUnitGrammarCard: addUnitGrammarCard,
    gradeGrammarCard: gradeGrammarCard,
    askTutor: askTutor,
    findDialogueMatches: findDialogueMatches
  };
})();
