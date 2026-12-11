// Kiểm tra toàn diện Hệ thống AI Ngữ pháp Thích ứng (data/grammar_ai_data.js, assets/grammar_engine.js, assets/adaptive_ui.js)
// Chạy: node tools/check_ai.js [../knowledge_base/destination_b2/ocr_pages ../knowledge_base/destination_c1_c2/ocr_pages]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ocrDirs = process.argv.slice(2);
let errors = 0;
const err = m => { errors++; console.log('LỖI  ' + m); };

// 1. Nạp n-gram 8 từ của sách OCR (nếu truyền vào) để kiểm tra bản quyền
const BOOK = new Set();
const words = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean);
for (const d of ocrDirs) {
  const full = path.resolve(root, d);
  if (!fs.existsSync(full)) continue;
  for (const f of fs.readdirSync(full).filter(x => x.endsWith('.txt'))) {
    const w = words(fs.readFileSync(path.join(full, f), 'utf8'));
    for (let i = 0; i + 8 <= w.length; i++) BOOK.add(w.slice(i, i + 8).join(' '));
  }
}
function checkCopy(label, text) {
  if (!BOOK.size || !text) return;
  const w = words(text);
  for (let i = 0; i + 8 <= w.length; i++) {
    const g = w.slice(i, i + 8).join(' ');
    if (BOOK.has(g)) { err(label + ' TRÙNG SÁCH >=8 từ: "' + g + '"'); return; }
  }
}

// 2. Giả lập môi trường trình duyệt tối giản để chạy thật toàn bộ Engine + UI
function makeEl(tag) {
  return {
    tagName: (tag || 'DIV').toUpperCase(),
    innerHTML: '', textContent: '', value: '', hidden: false, disabled: false,
    style: {}, dataset: {}, attributes: {},
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); },
      toggle(c, on) { if (on === undefined) on = !this._s.has(c); if (on) this._s.add(c); else this._s.delete(c); },
      contains(c) { return this._s.has(c); }
    },
    setAttribute(k, v) { this.attributes[k] = String(v); },
    getAttribute(k) { return this.attributes[k]; },
    appendChild() {}, remove() {}, focus() {}, scrollIntoView() {},
    insertAdjacentElement() {},
    addEventListener() {}, removeEventListener() {},
    querySelector() { return makeEl('div'); },
    querySelectorAll() { return []; },
    closest() { return null; }
  };
}
const els = { '#main': makeEl('main'), '#themeBtn': makeEl('button') };
const store = {};
const sandbox = {
  console, setTimeout: () => 1, clearTimeout: () => {}, Math, Date, JSON, RegExp, Array, Object, String, Number, Boolean,
  encodeURIComponent, decodeURIComponent, confirm: () => true,
  localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = String(v); } },
  location: { hash: '#/' },
  navigator: {},
  addEventListener() {}, removeEventListener() {}, scrollTo() {},
  matchMedia: () => ({ matches: false }),
  window: null,
  document: {
    readyState: 'complete',
    documentElement: { dataset: {} },
    body: makeEl('body'),
    createElement: tag => makeEl(tag),
    getElementById: id => els['#' + id] || makeEl('div'),
    querySelector: sel => els[sel] || (els[sel] = makeEl('div')),
    querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {}
  }
};
sandbox.window = sandbox;
vm.createContext(sandbox);

const SCRIPTS = [
  'data/b2_part1.js', 'data/b2_part2.js', 'data/c1c2_part1.js', 'data/c1c2_part2.js',
  'data/extra_b2_part1.js', 'data/extra_b2_part2.js', 'data/extra_c1c2_part1.js', 'data/extra_c1c2_part2.js',
  'data/extra3.js', 'data/dialogues.js', 'data/grammar_ai_data.js',
  'assets/app.js', 'assets/talk.js', 'assets/notes.js', 'assets/grammar_engine.js', 'assets/adaptive_ui.js'
];
for (const rel of SCRIPTS) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) { err('Thiếu file ' + rel); continue; }
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), sandbox, { filename: rel }); }
  catch (e) { err(rel + ' lỗi thực thi: ' + e.stack); }
}

const DP = sandbox.DP, AI = DP && DP.AI, G = sandbox.DEST_GRAMMAR_AI;
if (!DP || !AI || !G) { err('DP.AI hoặc DEST_GRAMMAR_AI chưa khởi tạo'); process.exit(1); }

// 3. Kiểm tra độ phủ 27 Unit ngữ pháp & các cạnh Đồ thị Tri thức
const gUnits = AI.GRAMMAR_UNITS;
if (gUnits.length !== 27) err('Phải có đúng 27 Unit ngữ pháp, hiện có ' + gUnits.length);
for (const u of gUnits) {
  const m = G.UNIT_META[u.id];
  if (!m) err('UNIT_META thiếu ' + u.id);
  else {
    if (!m.formula || !m.trapWrong || !m.trapRight) err('UNIT_META ' + u.id + ' thiếu formula/trap');
    checkCopy(u.id + ' trapWrong', m.trapWrong);
    checkCopy(u.id + ' trapRight', m.trapRight);
  }
}
for (const e of G.EDGES) {
  if (!G.UNIT_META[e.from] || !G.UNIT_META[e.to]) err('Cạnh đồ thị trỏ tới Unit không tồn tại: ' + e.from + ' -> ' + e.to);
}

// 4. Kiểm tra các mẫu câu tự sinh (BLUEPRINTS), Xưởng lắp câu (SENTENCE_BUILDER), Ứng dụng thực tế (REAL_LIFE), SRS
const pick0 = arr => arr[0];
for (const bp of G.BLUEPRINTS) {
  for (const th of ['logistics', 'business', 'general']) {
    const q = bp.make(th, pick0);
    if (!q || !q.q || !q.why) err('Blueprint ' + bp.unit + ' (' + th + ') thiếu dữ liệu');
    checkCopy('Blueprint ' + bp.unit + ' ' + th, [q.q, q.lead, (q.opts || []).join(' ')].join(' '));
  }
}
for (const sb of G.SENTENCE_BUILDER) {
  if (sb.chunks.length !== sb.slots.length) err('SentenceBuilder ' + sb.id + ': số chunks khác số slots');
  checkCopy('SentenceBuilder ' + sb.id, sb.chunks.join(' '));
}
for (const up of G.REAL_LIFE.upgrades) {
  checkCopy('Upgrade ' + up.id, up.raw + ' ' + up.opts.join(' '));
}
for (const cl of G.REAL_LIFE.clinics) {
  checkCopy('Clinic ' + cl.id, cl.body);
}
for (const gc of G.GRAMMAR_CARDS_SEED) {
  if (!G.UNIT_META[gc.unit]) err('Thẻ SRS ' + gc.id + ' gắn sai Unit: ' + gc.unit);
  checkCopy('GrammarSRS ' + gc.id, gc.front + ' ' + gc.ans);
}

// 5. Kiểm tra hoạt động của ErrorAnalyzer, AdaptiveQuizGenerator, Tutor & Routes
const freeIssues = AI.analyzeFreeSentence('Despite of the delay, we will pay as soon as the vessel will arrive.');
if (freeIssues.length < 2) err('analyzeFreeSentence cần bắt được >=2 lỗi trong câu test, bắt được ' + freeIssues.length);

for (const th of ['logistics', 'business', 'general']) {
  const qz = AI.generateAdaptiveQuiz({ mode: 'weakness', theme: th, count: 6 });
  if (qz.items.length !== 6) err('generateAdaptiveQuiz (' + th + ') cần 6 câu, sinh được ' + qz.items.length);
}

let tutorOk = false;
AI.askTutor('Phân biệt needn\'t have và didn\'t need to', r => { tutorOk = !!(r && r.html && r.html.includes('c1c2-09')); });
if (!tutorOk) err('askTutor không trả về đúng bài giải thích c1c2-09');

if (typeof DP.ROUTES.map !== 'function' || typeof DP.ROUTES.tutor !== 'function') {
  err('Chưa đăng ký route #/map hoặc #/tutor vào DP.ROUTES');
} else {
  for (const fn of [
    () => DP.ROUTES.map(),
    () => DP.ROUTES.map('mindmap', 'c1c2-11'),
    () => DP.ROUTES.tutor('chat'),
    () => DP.ROUTES.tutor('drill'),
    () => DP.ROUTES.tutor('builder'),
    () => DP.ROUTES.tutor('srs')
  ]) {
    els['#main'].innerHTML = '';
    fn();
    if (!els['#main'].innerHTML || els['#main'].innerHTML.length < 100) err('Một màn hình AI render ra HTML rỗng');
  }
}

// Kiểm tra không lộ thông tin cá nhân nhạy cảm trong dữ liệu mới
const rawNew = ['data/grammar_ai_data.js', 'assets/grammar_engine.js', 'assets/adaptive_ui.js']
  .map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
if (/huỳnh bội ngọc|2004|giao thông vận tải/i.test(rawNew)) {
  err('Phát hiện thông tin cá nhân người học trong mã nguồn công khai!');
}

const sum = AI.getLearnerSummary();
console.log(
  `AI Check OK: ${gUnits.length} Unit ngữ pháp · ${G.DOMAINS.length} cụm · ${G.EDGES.length} cạnh đồ thị · ` +
  `${G.ERROR_RULES.length} quy tắc bắt lỗi · ${G.BLUEPRINTS.length} khung sinh đề · ${G.SENTENCE_BUILDER.length} bài lắp câu · ` +
  `${G.REAL_LIFE.upgrades.length + G.REAL_LIFE.clinics.length} bài thực chiến · ${G.GRAMMAR_CARDS_SEED.length} thẻ SRS gốc · ` +
  `${Object.keys(AI.Q_BY_ID).length} câu ngữ pháp được lập chỉ mục. ` +
  (BOOK.size ? `Đã quét ${BOOK.size} cụm 8 từ sách OCR. ` : '') + `${errors} lỗi.`
);
process.exit(errors ? 1 : 0);
