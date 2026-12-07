/* الشيت الذكي — الشبكة والواجهة */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var ROWS = 30, COLS = 10;
  var raw = {};
  var sel = { r: 1, c: 1 };
  var state = { lang: 'ar', last: null };

  var UI = {
    ar: {
      title: 'الشيت الذكي',
      subtitle: 'شبكة خلايا بتحسب معادلاتك وتشرحها جزء جزء — من غير نت',
      explain: 'اشرح المعادلة',
      clear: 'مسح الجدول',
      tpl: 'القالب',
      supported: 'الدوال المتاحة دلوقتي: SUM · AVERAGE · MIN · MAX · COUNT · IF · ROUND',
      hint: 'اضغط على أي خلية، واكتب في الشريط اللي فوقها. Enter يحفظ وينزل للخلية اللي تحت، و Esc يلغي.',
      h1: 'المعادلة بتعمل إيه',
      h2: 'الخطوات من جوّه لبرّه',
      h3: 'أجزاء المعادلة',
      h4: 'ملاحظة عن النتيجة',
      copy: 'انسخ الشرح',
      copied: 'اتنسخ ✓',
      foot: 'كل حاجة بتتحسب جوّه جهازك. مفيش نت، ومفيش أي بيانات بتطلع بره.',
      langBtn: 'EN',
      level: 'مستوى',
      stepWord: 'خطوة',
      formula: 'المعادلة',
      parts: 'أجزاء المعادلة',
      result: 'ملاحظة عن النتيجة',
      note: 'ملاحظة',
      noFormula: 'الخلية دي فاضية. اختار خلية فيها معادلة الأول.',
      notFormula: 'الخلية دي فيها رقم أو نص بس، مش معادلة. المعادلة لازم تبدأ بـ =',
      clearAsk: 'هتمسح كل الخلايا. متأكد؟'
    },
    en: {
      title: 'Smart Sheet',
      subtitle: 'A small sheet that calculates your formulas and explains them part by part — offline',
      explain: 'Explain the formula',
      clear: 'Clear the sheet',
      tpl: 'Style',
      supported: 'Available functions: SUM · AVERAGE · MIN · MAX · COUNT · IF · ROUND',
      hint: 'Click any cell and type in the bar above it. Enter saves and moves down, Esc cancels.',
      h1: 'What the formula does',
      h2: 'Step by step, inside out',
      h3: 'Every part of the formula',
      h4: 'About the result',
      copy: 'Copy explanation',
      copied: 'Copied ✓',
      foot: 'Everything runs on your own device. No network, nothing leaves the page.',
      langBtn: 'عربي',
      level: 'level',
      stepWord: 'Step',
      formula: 'Formula',
      parts: 'Parts',
      result: 'About the result',
      note: 'Note',
      noFormula: 'This cell is empty. Pick a cell that holds a formula first.',
      notFormula: 'This cell holds a number or text, not a formula. A formula starts with =',
      clearAsk: 'This clears every cell. Are you sure?'
    }
  };

  var SAMPLE = {
    'A1': 'الاسم', 'B1': 'أعمال (10)', 'C1': 'تحريري (40)', 'D1': 'المجموع (50)', 'E1': 'النسبة %', 'F1': 'النتيجة',
    'A2': 'أحمد خالد', 'B2': '8', 'C2': '34', 'D2': '=SUM(B2:C2)', 'E2': '=ROUND(D2/50*100,1)', 'F2': '=IF(D2>=25,"ناجح","راسب")',
    'A3': 'محمد سمير', 'B3': '9', 'C3': '29', 'D3': '=SUM(B3:C3)', 'E3': '=ROUND(D3/50*100,1)', 'F3': '=IF(D3>=25,"ناجح","راسب")',
    'A4': 'سارة إبراهيم', 'B4': '7', 'C4': '38', 'D4': '=SUM(B4:C4)', 'E4': '=ROUND(D4/50*100,1)', 'F4': '=IF(D4>=25,"ناجح","راسب")',
    'A5': 'يوسف حسن', 'B5': '10', 'C5': '31', 'D5': '=SUM(B5:C5)', 'E5': '=ROUND(D5/50*100,1)', 'F5': '=IF(D5>=25,"ناجح","راسب")',
    'A6': 'مريم عادل', 'B6': '4', 'C6': '15', 'D6': '=SUM(B6:C6)', 'E6': '=ROUND(D6/50*100,1)', 'F6': '=IF(D6>=25,"ناجح","راسب")',
    'A8': 'إحصائيات الفصل',
    'A9': 'أعلى مجموع', 'B9': '=MAX(D2:D6)',
    'A10': 'أقل مجموع', 'B10': '=MIN(D2:D6)',
    'A11': 'المتوسط', 'B11': '=ROUND(AVERAGE(D2:D6),1)',
    'A12': 'عدد الطلاب', 'B12': '=COUNT(D2:D6)'
  };

  function sampleAsRaw() {
    var o = {};
    Object.keys(SAMPLE).forEach(function (a) {
      var m = /^([A-Z]+)([0-9]+)$/.exec(a);
      if (!m) return;
      var c = 0;
      for (var i = 0; i < m[1].length; i++) c = c * 26 + (m[1].charCodeAt(i) - 64);
      o[m[2] + ':' + c] = SAMPLE[a];
    });
    return o;
  }

  function t() { return UI[state.lang]; }
  function key(r, c) { return r + ':' + c; }
  function getRaw(r, c) { var v = raw[key(r, c)]; return v === undefined ? '' : v; }

  var engine = window.SS.createEngine({ rows: ROWS, cols: COLS, get: getRaw });
  var cells = [];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function buildGrid() {
    var table = $('grid');
    var headRow = table.tHead.rows[0];
    var corner = headRow.cells[0];
    corner.textContent = '';
    for (var c = 1; c <= COLS; c++) {
      var th = el('th', null, engine.colName(c));
      headRow.appendChild(th);
    }
    var tbody = table.tBodies[0];
    for (var r = 1; r <= ROWS; r++) {
      var tr = el('tr');
      var rh = el('th', null, String(r));
      tr.appendChild(rh);
      var row = [];
      for (var c2 = 1; c2 <= COLS; c2++) {
        var td = el('td', 'cell');
        td.dataset.r = r;
        td.dataset.c = c2;
        var v = el('div', 'v');
        td.appendChild(v);
        tr.appendChild(td);
        row.push(td);
      }
      cells.push(row);
      tbody.appendChild(tr);
    }
    table.addEventListener('mousedown', function (e) {
      var td = e.target.closest ? e.target.closest('td.cell') : null;
      if (!td) return;
      e.preventDefault();
      commit();
      select(parseInt(td.dataset.r, 10), parseInt(td.dataset.c, 10), true);
    });
  }

  function recalc() {
    var all = engine.all();
    for (var r = 1; r <= ROWS; r++) {
      for (var c = 1; c <= COLS; c++) {
        var td = cells[r - 1][c - 1];
        var vdiv = td.firstChild;
        var k = key(r, c);
        var rec = all[engine.addrOf(r, c)];
        var src = getRaw(r, c).trim();
        if (!rec) {
          vdiv.textContent = '';
          td.className = 'cell';
        } else {
          vdiv.textContent = rec.text;
          var cls = 'cell';
          if (src.charAt(0) === '=') cls += ' hasf';
          if (rec.err) cls += ' err';
          else if (/^-?[0-9]+(\.[0-9]+)?$/.test(rec.text)) cls += ' num';
          td.className = cls;
        }
      }
    }
    markSel();
  }

  function markSel() {
    for (var r = 1; r <= ROWS; r++) {
      for (var c = 1; c <= COLS; c++) {
        cells[r - 1][c - 1].classList.remove('sel');
      }
    }
    cells[sel.r - 1][sel.c - 1].classList.add('sel');
  }

  function select(r, c, focusBar) {
    if (r < 1 || r > ROWS || c < 1 || c > COLS) return;
    sel = { r: r, c: c };
    markSel();
    $('addr').textContent = engine.addrOf(r, c);
    var input = $('finput');
    input.value = getRaw(r, c);
    if (focusBar) { input.focus(); input.select(); }
  }

  function commit() {
    var input = $('finput');
    var v = input.value;
    var k = key(sel.r, sel.c);
    if (v.trim() === '') delete raw[k];
    else raw[k] = v;
    recalc();
    input.value = getRaw(sel.r, sel.c);
    try { localStorage.setItem('ss-data', JSON.stringify(raw)); } catch (e) {}
  }

  function clearSheet() {
    if (!window.confirm(t().clearAsk)) return;
    raw = {};
    recalc();
    select(1, 1, false);
    $('finput').value = '';
    hideExplain();
  }

  function hideExplain() {
    $('explainPanel').hidden = true;
    $('explainBody').hidden = true;
    $('explainErr').hidden = true;
    state.last = null;
  }

  function showMsg(msg) {
    $('explainPanel').hidden = false;
    $('explainBody').hidden = true;
    $('headline').textContent = '';
    $('unkBanner').hidden = true;
    var e = $('explainErr');
    e.hidden = false;
    e.textContent = msg;
  }

  function codeSpan(text) {
    var s = el('code', null, text);
    s.setAttribute('dir', 'ltr');
    return s;
  }

  function render(res) {
    state.last = res;
    $('explainErr').hidden = true;
    $('explainPanel').hidden = false;
    $('explainBody').hidden = false;
    $('headline').textContent = res.headline;

    var banner = $('unkBanner');
    if (res.unknown && res.unknown.length) {
      banner.hidden = false;
      banner.textContent = res.unknownNote;
    } else {
      banner.hidden = true;
      banner.textContent = '';
    }

    var stepsBox = $('steps');
    stepsBox.textContent = '';
    res.steps.forEach(function (st, idx) {
      var box = el('div', 'step');
      var top = el('div', 'top');
      top.appendChild(el('span', 'num', String(idx + 1)));
      if (st.name) {
        var nm = el('span', 'fname');
        nm.appendChild(codeSpan(st.name));
        top.appendChild(nm);
      } else {
        top.appendChild(el('span', 'fname', t().stepWord));
      }
      top.appendChild(el('span', 'lvl', t().level + ' ' + st.level));
      box.appendChild(top);
      box.appendChild(el('p', st.unknown ? 'unknown' : null, st.text));
      if (st.args && st.args.length) {
        var ul = el('ul');
        st.args.forEach(function (a) { ul.appendChild(el('li', null, a)); });
        box.appendChild(ul);
      }
      stepsBox.appendChild(box);
    });

    var partsBox = $('parts');
    partsBox.textContent = '';
    res.parts.forEach(function (pt) {
      var li = el('li', 'd' + Math.min(pt.depth, 3));
      li.appendChild(el('span', 'lbl', pt.label + ': '));
      if (pt.code) {
        li.appendChild(codeSpan(pt.code));
        li.appendChild(document.createTextNode(' '));
      }
      li.appendChild(el('span', 'txt', pt.text));
      partsBox.appendChild(li);
    });

    $('result').textContent = res.result || '';
    var tip = $('tip');
    if (res.tip) { tip.hidden = false; tip.textContent = res.tip; }
    else { tip.hidden = true; tip.textContent = ''; }
  }

  function explain() {
    var v = getRaw(sel.r, sel.c);
    if (!v.trim()) { showMsg(t().noFormula); return; }
    if (v.trim().charAt(0) !== '=') { showMsg(t().notFormula); return; }
    var res = window.SS.explain(v, state.lang, window.SS.SUPPORTED);
    if (!res.ok) { showMsg(res.error); return; }
    render(res);
    try { $('explainPanel').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  function copyText() {
    var res = state.last;
    if (!res) return '';
    var u = t();
    var out = [];
    out.push(u.formula + ': ' + res.formula);
    out.push('');
    out.push(u.h1 + ':');
    out.push(res.headline);
    if (res.unknown && res.unknown.length) out.push(res.unknownNote);
    out.push('');
    out.push(u.h2 + ':');
    res.steps.forEach(function (st, i) {
      out.push((i + 1) + ') ' + (st.name ? st.name + ' — ' : '') + st.text);
      (st.args || []).forEach(function (a) { out.push('   - ' + a); });
    });
    out.push('');
    out.push(u.parts + ':');
    res.parts.forEach(function (p) {
      out.push('- ' + p.label + (p.code ? ' (' + p.code + ')' : '') + ': ' + p.text);
    });
    out.push('');
    out.push(u.result + ':');
    out.push(res.result);
    if (res.tip) out.push(u.note + ': ' + res.tip);
    return out.join('\n');
  }

  function doCopy() {
    var text = copyText();
    if (!text) return;
    var btn = $('copyBtn');
    var done = function () {
      btn.textContent = t().copied;
      setTimeout(function () { btn.textContent = t().copy; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) {}
    document.body.removeChild(ta);
  }

  function fillTemplates() {
    var sel = $('tplSel');
    if (!sel || !window.SS.FORMAT) return;
    var current = sel.value || 'plain';
    sel.textContent = '';
    window.SS.FORMAT.templates.forEach(function (tp) {
      var o = document.createElement('option');
      o.value = tp.id;
      o.textContent = state.lang === 'en' ? tp.en : tp.ar;
      sel.appendChild(o);
    });
    sel.value = current;
  }

  function applyTemplate(id) {
    if (window.SS.FORMAT) window.SS.FORMAT.apply($('grid'), id);
    try { localStorage.setItem('ss-tpl', id); } catch (e) {}
  }

  function applyLang() {
    var u = t();
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = u.title;
    $('title').textContent = u.title;
    $('subtitle').textContent = u.subtitle;
    $('explainBtn').textContent = u.explain;
    $('clearBtn').textContent = u.clear;
    $('supported').textContent = u.supported;
    $('gridHint').textContent = u.hint;
    $('h1').textContent = u.h1;
    $('h2').textContent = u.h2;
    $('h3').textContent = u.h3;
    $('h4').textContent = u.h4;
    $('copyBtn').textContent = u.copy;
    $('foot').textContent = u.foot;
    $('langBtn').textContent = u.langBtn;
    $('tplSel').setAttribute('aria-label', u.tpl);
    fillTemplates();
    try { localStorage.setItem('ss-lang', state.lang); } catch (e) {}
    if (state.last) {
      var v = getRaw(sel.r, sel.c);
      if (v.trim().charAt(0) === '=') {
        var res = window.SS.explain(v, state.lang, window.SS.SUPPORTED);
        if (res.ok) render(res);
      }
    }
  }

  // ---- wiring ----
  buildGrid();

  $('finput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      var r = sel.r, c = sel.c;
      commit();
      if (r < ROWS) select(r + 1, c, true);
      else select(r, c, true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      $('finput').value = getRaw(sel.r, sel.c);
      $('finput').blur();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      var rr = sel.r, cc = sel.c;
      commit();
      if (cc < COLS) select(rr, cc + 1, true);
      else if (rr < ROWS) select(rr + 1, 1, true);
    }
  });
  $('finput').addEventListener('blur', function () { commit(); });
  $('explainBtn').addEventListener('click', explain);
  $('clearBtn').addEventListener('click', clearSheet);
  $('tplSel').addEventListener('change', function () { applyTemplate(this.value); });
  $('copyBtn').addEventListener('click', doCopy);
  $('langBtn').addEventListener('click', function () {
    state.lang = state.lang === 'ar' ? 'en' : 'ar';
    applyLang();
  });

  try {
    var savedLang = localStorage.getItem('ss-lang');
    if (savedLang === 'en' || savedLang === 'ar') state.lang = savedLang;
    var saved = localStorage.getItem('ss-data');
    var savedTpl = localStorage.getItem('ss-tpl');
    if (savedTpl) applyTemplate(savedTpl);
    if (saved) raw = JSON.parse(saved);
    else raw = sampleAsRaw();
  } catch (e) {
    raw = sampleAsRaw();
  }

  applyLang();
  recalc();
  select(1, 1, false);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
