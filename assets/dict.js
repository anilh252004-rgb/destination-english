/* Tra từ Cambridge Dictionary: mở trang của Cambridge ở tab mới (không nhúng, không sao chép nội dung).
   - Bôi đen 1–5 từ tiếng Anh bất kỳ trên web → hiện nút "📖 Anh–Việt / Anh–Anh".
   - Nút 📖 cạnh từ trong bảng từ vựng (Unit, hội thoại) và mặt sau thẻ từ. */
(function () {
  'use strict';
  var DP = window.DP; if (!DP) return;
  var esc = DP.esc;
  var BASE = 'https://dictionary.cambridge.org/search/direct/?datasetsearch=';

  // "tail-lift truck / liftgate" → "tail-lift truck"; "trim (the unit cost)" → "trim"; "sb/sth" bỏ đi
  function clean(w) {
    return String(w || '').split('/')[0].replace(/\(.*?\)/g, ' ').replace(/\b(sb|sth|somebody|something)\b/gi, ' ')
      .replace(/[^A-Za-z' -]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function url(w, set) { return BASE + (set || 'english-vietnamese') + '&q=' + encodeURIComponent(clean(w)); }
  function link(w, cls) {
    var q = clean(w); if (!q) return '';
    return '<a class="dict-link' + (cls ? ' ' + cls : '') + '" href="' + esc(url(q)) + '" target="_blank" rel="noopener noreferrer" title="Tra “' + esc(q) + '” trên Cambridge Dictionary (Anh–Việt)" aria-label="Tra Cambridge Dictionary">📖</a>';
  }
  DP.dictLink = link;

  // Gắn nút 📖 vào các từ vựng sau mỗi lần trang vẽ lại
  function enhance(root) {
    (root || document).querySelectorAll('.vtable td > .w:not([data-dict])').forEach(function (el) {
      el.setAttribute('data-dict', '1');
      el.insertAdjacentHTML('afterend', ' ' + link(el.textContent));
    });
    var back = document.querySelector('#fc .face.back:not([data-dict])'), front = document.querySelector('#fc .face:not(.back) .big');
    if (back && front) {
      back.setAttribute('data-dict', '1');
      back.insertAdjacentHTML('beforeend', '<div style="margin-top:10px"><a class="btn ghost sm" href="' + esc(url(front.textContent)) + '" target="_blank" rel="noopener noreferrer">📖 Xem trên Cambridge</a></div>');
    }
  }
  var main = document.getElementById('main');
  if (main && window.MutationObserver) new MutationObserver(function () { enhance(main); }).observe(main, { childList: true, subtree: true });
  enhance();

  // ---------- Bôi đen để tra ----------
  var pop = document.createElement('div');
  pop.className = 'dict-pop'; pop.hidden = true; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Tra từ Cambridge');
  document.body.appendChild(pop);
  function hide() { pop.hidden = true; }
  function show() {
    var sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return hide();
    var node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    if (!node || node.closest('input, textarea, .dict-pop, .note-sheet, [contenteditable]')) return hide();
    var t = String(sel).trim();
    // Chỉ tra cụm tiếng Anh ngắn (1–5 từ, không dấu tiếng Việt)
    if (!t || t.length > 60 || !/^[A-Za-z][A-Za-z' -]*$/.test(t.replace(/[.,;:!?"“”()]+$/g, '').replace(/^["“(]+/, '')) || t.split(/\s+/).length > 5) return hide();
    var q = clean(t); if (!q) return hide();
    var r = sel.getRangeAt(0).getBoundingClientRect();
    pop.innerHTML = '<span class="small muted">📖 “' + esc(q) + '”</span>' +
      '<a class="btn sm" href="' + esc(url(q)) + '" target="_blank" rel="noopener noreferrer">Anh–Việt</a>' +
      '<a class="btn ghost sm" href="' + esc(url(q, 'english')) + '" target="_blank" rel="noopener noreferrer">Anh–Anh</a>' +
      (DP.myWords ? '<button class="btn ghost sm" type="button" data-addword>＋ Thêm thẻ</button>' : '');
    pop._word = t.replace(/[.,;:!?"“”()]+$/g, '').replace(/^["“(]+/, '');
    pop._ex = sentenceOf(node, pop._word);
    pop.hidden = false;
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
    var y = r.top - h - 8; if (y < 60) y = r.bottom + 8;
    y = Math.min(Math.max(60, y), window.innerHeight - h - 76); // không đè lên thanh menu dưới
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  }
  var t0;
  function later() { clearTimeout(t0); t0 = setTimeout(show, 250); }
  document.addEventListener('mouseup', function (e) { if (!pop.contains(e.target)) later(); });
  document.addEventListener('touchend', function (e) { if (!pop.contains(e.target)) later(); });
  document.addEventListener('keyup', function (e) { if (e.key === 'Escape') hide(); else if (e.shiftKey) later(); });
  document.addEventListener('selectionchange', function () { var s = window.getSelection(); if (!s || s.isCollapsed) { clearTimeout(t0); setTimeout(function () { if (window.getSelection().isCollapsed) hide(); }, 200); } });
  window.addEventListener('scroll', hide, { passive: true });
  window.addEventListener('hashchange', hide);
  pop.addEventListener('click', function (e) {
    if (e.target.closest('a')) setTimeout(hide, 100);
    if (e.target.closest('[data-addword]') && DP.myWords) {
      var h = document.querySelector('#main h1');
      DP.myWords.open(pop._word, pop._ex, h ? h.textContent.trim().slice(0, 60) : '');
      hide(); window.getSelection().removeAllRanges();
    }
  });
  // Câu tiếng Anh chứa từ được bôi đen (làm câu ví dụ cho thẻ)
  function sentenceOf(node, word) {
    var block = node.closest('p, li, td, .qt, .lead, .bubble, .en, .face, blockquote, h2, h3') || node;
    var txt = block.textContent.replace(/\s+/g, ' ').trim();
    var parts = txt.match(/[^.!?]+[.!?]?/g) || [txt], w = word.toLowerCase();
    var hit = parts.filter(function (p) { return p.toLowerCase().indexOf(w) >= 0; })[0] || '';
    hit = hit.replace(/[🔊🐢📖]/g, '').trim();
    // Bỏ nếu là câu tiếng Việt hoặc quá dài
    return hit && hit.length <= 250 && !/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(hit) ? hit : '';
  }
})();
