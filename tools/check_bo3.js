// Kiểm tra Bộ 3 (data/extra3.js): node tools/check_bo3.js [thư_mục_ocr ...]
// - Mỗi Unit ngữ pháp (số lẻ) có đúng 12 câu: 4 rewrite, 2 gap điền một từ, 2 gap "Sửa lỗi:", 4 mc.
// - Đúng schema; rewrite có từ khóa trong đáp án, đúng giới hạn số từ (B2 2–5, C1–C2 3–8).
// - Không trùng Bộ 1, Bộ 2 hay câu khác trong Bộ 3; không trùng >= 8 từ liên tiếp với sách (nếu truyền OCR).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = { window: {} }; vm.createContext(ctx);
for (const f of fs.readdirSync(path.join(root, 'data')).filter(f => /^(b2|c1c2|extra_)/.test(f) || f === 'extra3.js'))
  vm.runInContext(fs.readFileSync(path.join(root, 'data', f), 'utf8'), ctx, { filename: f });
const W = ctx.window, UNITS = W.DEST_UNITS, B3 = W.DEST_EXTRA3 || [];
let errors = 0, warns = 0;
const err = (u, i, m) => { errors++; console.log('LỖI  ' + u + (i != null ? ' câu ' + (i + 1) : '') + ': ' + m); };
const warn = (u, i, m) => { warns++; console.log('CHÚ Ý ' + u + ' câu ' + (i + 1) + ': ' + m); };

const words = s => String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean);
const norm = s => words(s).join(' ');
const BOOK = new Set();
for (const d of process.argv.slice(2)) for (const f of fs.readdirSync(d).filter(f => f.endsWith('.txt'))) {
  const w = words(fs.readFileSync(path.join(d, f), 'utf8'));
  for (let i = 0; i + 8 <= w.length; i++) BOOK.add(w.slice(i, i + 8).join(' '));
}
const copied = s => { const w = words(s); for (let i = 0; i + 8 <= w.length; i++) { const g = w.slice(i, i + 8).join(' '); if (BOOK.has(g)) return g; } return null; };

const seen = new Map();
UNITS.forEach(u => u.exercises.forEach((q, i) => seen.set(norm(q.q + ' ' + (q.lead || '')), u.id + ' Bộ 1 câu ' + (i + 1))));
(W.DEST_EXTRA || []).forEach(x => x.exercises.forEach((q, i) => seen.set(norm(q.q + ' ' + (q.lead || '')), x.unit + ' Bộ 2 câu ' + (i + 1))));

const byUnit = {}; B3.forEach(x => { if (byUnit[x.unit]) err(x.unit, null, 'Unit lặp'); byUnit[x.unit] = x.exercises; });
const grammar = UNITS.filter(u => u.no % 2 === 1);
let total = 0;
for (const u of grammar) {
  const ex = byUnit[u.id];
  if (!ex) { err(u.id, null, 'chưa có Bộ 3'); continue; }
  total += ex.length;
  const c = { rewrite: 0, one: 0, fix: 0, mc: 0 };
  const [lo, hi] = u.level === 'b2' ? [2, 5] : [3, 8];
  ex.forEach((q, i) => {
    const id = u.id;
    if (!q.why || q.why.length < 15) err(id, i, 'giải thích quá ngắn');
    const k = norm(q.q + ' ' + (q.lead || ''));
    if (seen.has(k)) err(id, i, 'trùng ' + seen.get(k)); else seen.set(k, id + ' Bộ 3 câu ' + (i + 1));
    const cp = copied([q.q, q.lead || '', (q.opts || []).join(' ')].join(' ')) || (q.a.map ? q.a.map(a => copied(q.q.replace('___', a))).find(Boolean) : null);
    if (cp) err(id, i, 'trùng sách: "' + cp + '"');
    if (q.t === 'mc') {
      c.mc++;
      if (!Array.isArray(q.opts) || q.opts.length !== 4) err(id, i, 'mc cần 4 lựa chọn');
      else if (new Set(q.opts.map(o => o.trim().toLowerCase())).size !== 4) err(id, i, 'mc có lựa chọn trùng');
      if (!(q.a >= 0 && q.a <= 3)) err(id, i, 'đáp án mc sai');
      if ((q.q.match(/___/g) || []).length !== 1) warn(id, i, 'mc nên có đúng một ___');
    } else {
      if (!Array.isArray(q.a) || !q.a.length) { err(id, i, 'thiếu đáp án'); return; }
      if (new Set(q.a.map(norm)).size !== q.a.length) err(id, i, 'đáp án lặp');
      q.a.forEach(a => { if (/[\/()\[\]…]|\.\.\./.test(a)) err(id, i, 'đáp án có ký tự lạ: ' + a); });
      if (q.t === 'rewrite') {
        c.rewrite++;
        if (!/^[A-Z][A-Z' -]*$/.test(q.key)) err(id, i, 'từ khóa phải IN HOA');
        if ((q.lead.match(/___/g) || []).length !== 1) err(id, i, 'câu mới cần đúng một ___');
        q.a.forEach(a => {
          const n = a.trim().split(/\s+/).length;
          if (!new RegExp('(^|[^a-z])' + q.key.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])').test(a.toLowerCase())) err(id, i, 'đáp án không có từ khóa ' + q.key + ': ' + a);
          if (n < lo || n > hi) err(id, i, 'đáp án "' + a + '" có ' + n + ' từ, cần ' + lo + '–' + hi);
        });
      } else if (q.t === 'gap') {
        if (/^Sửa lỗi:/.test(q.q)) {
          c.fix++;
          const m = q.q.match(/\[([^\]]+)\]/g) || [];
          if (m.length !== 1) err(id, i, 'câu sửa lỗi cần đúng một cặp [ ]');
          else if (q.a.some(a => norm(a) === norm(m[0]))) err(id, i, 'đáp án trùng phần sai');
          if (/___/.test(q.q)) err(id, i, 'câu sửa lỗi không dùng ___');
        } else {
          c.one++;
          if ((q.q.match(/___/g) || []).length !== 1) err(id, i, 'câu điền cần đúng một ___');
          q.a.forEach(a => { if (a.trim().split(/\s+/).length !== 1) err(id, i, 'điền một từ nhưng đáp án "' + a + '" nhiều từ'); });
        }
      } else err(id, i, 'dạng lạ ' + q.t);
    }
  });
  const want = { rewrite: 4, one: 2, fix: 2, mc: 4 };
  for (const t in want) if (c[t] !== want[t]) err(u.id, null, t + ' có ' + c[t] + ' câu, cần ' + want[t]);
}
for (const id in byUnit) if (!grammar.some(u => u.id === id)) err(id, null, 'không phải Unit ngữ pháp');
console.log('Bộ 3: ' + Object.keys(byUnit).length + '/' + grammar.length + ' Unit, ' + total + ' câu.' + (BOOK.size ? ' Đã so với sách.' : '') + ' ' + errors + ' lỗi, ' + warns + ' chú ý.');
process.exit(errors ? 1 : 0);
