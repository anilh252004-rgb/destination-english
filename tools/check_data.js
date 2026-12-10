// Kiểm tra dữ liệu bài học: node tools/check_data.js [thư_mục_ocr ...]
// - Đúng schema, đủ số lượng, đáp án hợp lệ.
// - Nếu truyền thư mục OCR của sách: báo các câu trùng >= 8 từ liên tiếp với sách (nghi chép bản quyền).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const EXPECT = {
  'b2_part1.js': { level: 'b2', nos: range(1, 14) },
  'b2_part2.js': { level: 'b2', nos: range(15, 28) },
  'c1c2_part1.js': { level: 'c1c2', nos: range(1, 13) },
  'c1c2_part2.js': { level: 'c1c2', nos: range(14, 26) },
};
function range(a, b) { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; }
const only = process.argv.slice(2).filter(a => a.endsWith('.js'));
const ocrDirs = process.argv.slice(2).filter(a => !a.endsWith('.js'));
let errors = 0, warns = 0;
const err = (f, m) => { errors++; console.log('LỖI  ' + f + ': ' + m); };
const warn = (f, m) => { warns++; console.log('CẢNH BÁO ' + f + ': ' + m); };

// N-gram 8 từ của sách
const BOOK = new Set();
const words = s => String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean);
for (const d of ocrDirs) {
  for (const f of fs.readdirSync(d).filter(f => f.endsWith('.txt'))) {
    const w = words(fs.readFileSync(path.join(d, f), 'utf8'));
    for (let i = 0; i + 8 <= w.length; i++) BOOK.add(w.slice(i, i + 8).join(' '));
  }
}
function copied(s) {
  const w = words(s);
  for (let i = 0; i + 8 <= w.length; i++) { const g = w.slice(i, i + 8).join(' '); if (BOOK.has(g)) return g; }
  return null;
}

const seenIds = new Set();
let total = { units: 0, ex: 0, vocab: 0 };
for (const file of Object.keys(EXPECT)) {
  if (only.length && !only.includes(file)) continue;
  const p = path.join(root, 'data', file);
  if (!fs.existsSync(p)) { err(file, 'chưa có file'); continue; }
  const ctx = { window: {} }; vm.createContext(ctx);
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: file }); }
  catch (e) { err(file, 'JS lỗi cú pháp: ' + e.message); continue; }
  const units = ctx.window.DEST_UNITS || [];
  const exp = EXPECT[file];
  const nos = units.map(u => u.no).sort((a, b) => a - b);
  if (JSON.stringify(nos) !== JSON.stringify(exp.nos)) err(file, 'số Unit phải là ' + exp.nos.join(',') + ' nhưng có ' + nos.join(','));
  for (const u of units) {
    const at = file + ' ' + (u.id || '?');
    total.units++;
    if (u.level !== exp.level) err(at, 'level phải là ' + exp.level);
    const idWant = exp.level + '-' + String(u.no).padStart(2, '0');
    if (u.id !== idWant) err(at, 'id phải là ' + idWant);
    if (seenIds.has(u.id)) err(at, 'trùng id'); seenIds.add(u.id);
    if (!['grammar', 'vocab'].includes(u.kind)) err(at, 'kind phải là grammar|vocab');
    const wantKind = (exp.level === 'b2' ? u.no % 2 === 1 : u.no % 2 === 1) ? 'grammar' : 'vocab';
    if (u.kind !== wantKind) err(at, 'Unit ' + u.no + ' phải là ' + wantKind);
    for (const k of ['title', 'titleVi', 'summary']) if (!u[k] || typeof u[k] !== 'string') err(at, 'thiếu ' + k);
    const L = u.lesson || [];
    if (L.length < 3) err(at, 'lesson cần >= 3 mục, có ' + L.length);
    L.forEach((s, i) => {
      if (!s.h || !s.vi) err(at, 'lesson[' + i + '] thiếu h hoặc vi');
      if (!Array.isArray(s.examples) || s.examples.length < 2) err(at, 'lesson[' + i + '] cần >= 2 examples');
      (s.examples || []).forEach((e, j) => { if (!e.en || !e.vi) err(at, 'lesson[' + i + '].examples[' + j + '] thiếu en/vi'); });
    });
    const X = u.exercises || [];
    total.ex += X.length;
    if (X.length < 12) err(at, 'cần >= 12 bài tập, có ' + X.length);
    const cnt = { mc: 0, gap: 0, rewrite: 0 }, qs = new Set();
    X.forEach((q, i) => {
      const a = at + ' ex[' + i + ']';
      cnt[q.t] = (cnt[q.t] || 0) + 1;
      if (!q.q) err(a, 'thiếu q'); if (qs.has(q.q)) err(a, 'câu hỏi trùng'); qs.add(q.q);
      if (!q.why) err(a, 'thiếu why (giải thích tiếng Việt)');
      if (q.t === 'mc') {
        if (!Array.isArray(q.opts) || q.opts.length < 3 || q.opts.length > 4) err(a, 'mc cần 3–4 opts');
        else if (new Set(q.opts).size !== q.opts.length) err(a, 'opts trùng nhau');
        if (!Number.isInteger(q.a) || q.a < 0 || q.a >= (q.opts || []).length) err(a, 'a phải là chỉ số đáp án đúng');
        if (q.q && !q.q.includes('___')) warn(a, 'mc nên có ___ trong câu');
      } else if (q.t === 'gap' || q.t === 'rewrite') {
        if (!Array.isArray(q.a) || !q.a.length || q.a.some(x => !x || typeof x !== 'string')) err(a, 'a phải là mảng chuỗi đáp án');
        if (q.t === 'gap' && q.q && !q.q.includes('___')) err(a, 'gap phải có ___');
        if (q.t === 'rewrite') {
          if (!q.key) err(a, 'rewrite thiếu key');
          if (!q.lead || !q.lead.includes('___')) err(a, 'rewrite thiếu lead có ___');
          (q.a || []).forEach(x => { if (q.key && !x.toLowerCase().includes(q.key.toLowerCase())) err(a, 'đáp án "' + x + '" không chứa từ khóa ' + q.key); });
        }
      } else err(a, 't phải là mc|gap|rewrite');
      const c = copied([q.q, q.lead, (q.opts || []).join(' ')].join(' '));
      if (c) err(a, 'TRÙNG SÁCH: "' + c + '"');
    });
    if (cnt.mc < 4 || cnt.gap < 4 || cnt.rewrite < 2) err(at, 'cần >= 4 mc, >= 4 gap, >= 2 rewrite; có ' + JSON.stringify(cnt));
    const V = u.vocab || [];
    total.vocab += V.length;
    if (u.kind === 'vocab' && V.length < 20) err(at, 'Unit từ vựng cần >= 20 từ, có ' + V.length);
    const vs = new Set();
    V.forEach((v, i) => {
      if (!v.en || !v.vi || !v.ex) err(at, 'vocab[' + i + '] thiếu en/vi/ex');
      if (vs.has((v.en || '').toLowerCase())) err(at, 'vocab trùng: ' + v.en); vs.add((v.en || '').toLowerCase());
      const c = copied(v.ex); if (c) err(at + ' vocab[' + i + ']', 'TRÙNG SÁCH: "' + c + '"');
    });
    L.forEach((s, i) => (s.examples || []).forEach(e => { const c = copied(e.en); if (c) err(at + ' lesson[' + i + ']', 'TRÙNG SÁCH: "' + c + '"'); }));
  }
}
console.log('\nTổng: ' + total.units + ' Unit, ' + total.ex + ' bài tập, ' + total.vocab + ' từ. ' +
  (BOOK.size ? 'Đã so với ' + BOOK.size + ' cụm 8 từ của sách. ' : 'Chưa so với sách. ') + errors + ' lỗi, ' + warns + ' cảnh báo.');
process.exit(errors ? 1 : 0);
