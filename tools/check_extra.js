// Kiểm tra file bài tập bổ sung: node tools/check_extra.js [extra_*.js ...] [thư_mục_ocr ...]
// - Mỗi Unit thêm >= (số câu gốc + 2) câu, đủ dạng, đúng schema, không trùng câu gốc hay câu khác.
// - Nếu truyền thư mục OCR của sách: báo câu trùng >= 8 từ liên tiếp với sách.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const BASE = ['b2_part1.js', 'b2_part2.js', 'c1c2_part1.js', 'c1c2_part2.js'];
const EXTRA = {
  'extra_b2_part1.js': u => u.level === 'b2' && u.no <= 14,
  'extra_b2_part2.js': u => u.level === 'b2' && u.no >= 15,
  'extra_c1c2_part1.js': u => u.level === 'c1c2' && u.no <= 13,
  'extra_c1c2_part2.js': u => u.level === 'c1c2' && u.no >= 14,
};
const args = process.argv.slice(2);
const only = args.filter(a => a.endsWith('.js'));
const ocrDirs = args.filter(a => !a.endsWith('.js'));
let errors = 0;
const err = (f, m) => { errors++; console.log('LỖI  ' + f + ': ' + m); };

const ctx = { window: {} }; vm.createContext(ctx);
for (const f of BASE) vm.runInContext(fs.readFileSync(path.join(root, 'data', f), 'utf8'), ctx, { filename: f });
const UNITS = ctx.window.DEST_UNITS;
const byId = {}; UNITS.forEach(u => { byId[u.id] = u; });

const words = s => String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean);
const norm = s => words(s).join(' ');
const BOOK = new Set();
for (const d of ocrDirs) for (const f of fs.readdirSync(d).filter(f => f.endsWith('.txt'))) {
  const w = words(fs.readFileSync(path.join(d, f), 'utf8'));
  for (let i = 0; i + 8 <= w.length; i++) BOOK.add(w.slice(i, i + 8).join(' '));
}
const copied = s => { const w = words(s); for (let i = 0; i + 8 <= w.length; i++) { const g = w.slice(i, i + 8).join(' '); if (BOOK.has(g)) return g; } return null; };

const allQ = new Map(); // câu đã thấy -> nơi
UNITS.forEach(u => u.exercises.forEach((q, i) => allQ.set(norm(q.q + ' ' + (q.lead || '')), u.id + ' gốc ' + i)));
let added = 0;
for (const file of Object.keys(EXTRA)) {
  if (only.length && !only.includes(file)) continue;
  const p = path.join(root, 'data', file);
  if (!fs.existsSync(p)) { err(file, 'chưa có file'); continue; }
  const c2 = { window: {} }; vm.createContext(c2);
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), c2, { filename: file }); } catch (e) { err(file, 'JS lỗi cú pháp: ' + e.message); continue; }
  const list = c2.window.DEST_EXTRA || [];
  const want = UNITS.filter(EXTRA[file]).map(u => u.id);
  const got = list.map(x => x.unit);
  for (const id of want) if (!got.includes(id)) err(file, 'thiếu Unit ' + id);
  for (const id of got) if (!want.includes(id)) err(file, 'Unit không thuộc file này: ' + id);
  if (new Set(got).size !== got.length) err(file, 'một Unit xuất hiện 2 lần');
  for (const x of list) {
    const u = byId[x.unit]; if (!u) continue;
    const at = file + ' ' + x.unit, X = x.exercises || [];
    const need = u.exercises.length + 2;
    if (X.length < need) err(at, 'cần >= ' + need + ' câu bổ sung, có ' + X.length);
    added += X.length;
    const cnt = { mc: 0, gap: 0, rewrite: 0 };
    X.forEach((q, i) => {
      const a = at + ' ex[' + i + ']';
      cnt[q.t] = (cnt[q.t] || 0) + 1;
      if (!q.q) err(a, 'thiếu q');
      if (!q.why) err(a, 'thiếu why');
      const k = norm(q.q + ' ' + (q.lead || ''));
      if (allQ.has(k)) err(a, 'trùng câu đã có (' + allQ.get(k) + ')'); else allQ.set(k, x.unit + ' bổ sung ' + i);
      if (q.t === 'mc') {
        if (!Array.isArray(q.opts) || q.opts.length < 3 || q.opts.length > 4) err(a, 'mc cần 3–4 opts');
        else if (new Set(q.opts).size !== q.opts.length) err(a, 'opts trùng nhau');
        if (!Number.isInteger(q.a) || q.a < 0 || q.a >= (q.opts || []).length) err(a, 'a phải là chỉ số đáp án đúng');
        if (q.q && !q.q.includes('___')) err(a, 'mc phải có ___');
      } else if (q.t === 'gap' || q.t === 'rewrite') {
        if (!Array.isArray(q.a) || !q.a.length || q.a.some(s => !s || typeof s !== 'string')) err(a, 'a phải là mảng chuỗi');
        if (q.t === 'gap' && q.q && (q.q.split('___').length !== 2)) err(a, 'gap phải có đúng 1 ___');
        if (q.t === 'rewrite') {
          if (!q.key) err(a, 'thiếu key');
          if (!q.lead || q.lead.split('___').length !== 2) err(a, 'lead phải có đúng 1 ___');
          (q.a || []).forEach(s => { if (q.key && !s.toLowerCase().includes(q.key.toLowerCase())) err(a, 'đáp án "' + s + '" không chứa ' + q.key); });
        }
      } else err(a, 't phải là mc|gap|rewrite');
      const cp = copied([q.q, q.lead, (q.opts || []).join(' ')].join(' '));
      if (cp) err(a, 'TRÙNG SÁCH: "' + cp + '"');
    });
    if (cnt.mc < 5 || cnt.gap < 5 || cnt.rewrite < 3) err(at, 'cần >= 5 mc, >= 5 gap, >= 3 rewrite; có ' + JSON.stringify(cnt));
  }
}
const base = UNITS.reduce((s, u) => s + u.exercises.length, 0);
console.log('\nBài tập gốc: ' + base + ' · bổ sung: ' + added + ' · tổng: ' + (base + added) + ' (' + (added / base * 100 + 100).toFixed(0) + '%). ' +
  (BOOK.size ? 'Đã so với sách. ' : 'Chưa so với sách. ') + errors + ' lỗi.');
process.exit(errors ? 1 : 0);
