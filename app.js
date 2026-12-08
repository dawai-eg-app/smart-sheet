/* الشيت الذكي — الشبكة والواجهة (شبكة كبيرة + رسم الصفوف اللي في الشاشة بس) */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var ROWS = 2000, COLS = 26;
  var ROW_H = 33, OVERSCAN = 8;
  var raw = {}, fmtMap = {};
  var sel = { r: 1, c: 1 };
  var state = { lang: 'ar', last: null };
  var win = { start: 0, end: 0 };
  var cellMap = {};

  var UI = {
    ar: {
      title: 'الشيت الذكي',
      subtitle: 'شبكة خلايا بتحسب معادلاتك وتشرحها جزء جزء — من غير نت',
      explain: 'اشرح المعادلة',
      clear: 'مسح الجدول',
      pct: '٪ نسبة',
      fns: 'الدوال',
      exp: 'تصدير',
      bak: 'نسخة',
      imp: 'استيراد',
      impDone: 'اتحمّل ✓',
      impAsk: 'الاستيراد هيمسح اللي في الجدول الحالي ويحط محتوى الملف. نكمل؟',
      impErr: 'الملف ده مش مقروء. استورد ملف xlsx اللي التطبيق صدّره، أو نسخة json، أو csv.',
      fnsOther: 'أخرى',
      gCalc: 'حساب وأرقام',
      gCond: 'شروط وعدّ',
      gLook: 'بحث وجداول',
      gText: 'نصوص',
      tpl: 'القالب',
      supported: 'الدوال المتاحة: ' + ((window.SS && window.SS.SUPPORTED) ? window.SS.SUPPORTED.join(' · ') : ''),
      hint: 'اضغط على أي خلية، واكتب في الشريط اللي فوقها. Enter يحفظ وينزل للخلية اللي تحت، و Esc يلغي. الشبكة ٢٠٠٠ صف × ٢٦ عمود.',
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
      pct: '% percent',
      fns: 'Functions',
      exp: 'Export',
      bak: 'Backup',
      imp: 'Import',
      impDone: 'Loaded ✓',
      impAsk: 'Importing clears the current sheet and loads this file instead. Continue?',
      impErr: 'This file could not be read. Import an xlsx this app exported, a json backup, or a csv.',
      fnsOther: 'Other',
      gCalc: 'Math and numbers',
      gCond: 'Conditions and counting',
      gLook: 'Lookup and tables',
      gText: 'Text',
      tpl: 'Style',
      supported: 'Available functions: ' + ((window.SS && window.SS.SUPPORTED) ? window.SS.SUPPORTED.join(' · ') : ''),
      hint: 'Click any cell and type in the bar above it. Enter saves and moves down, Esc cancels. The grid is 2000 rows × 26 columns.',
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
    'A12': 'عدد الطلاب', 'B12': '=COUNT(D2:D6)',
    'A13': 'عدد الناجحين', 'B13': '=COUNTIF(F2:F6,"ناجح")',
    'A14': 'عدد الراسبين', 'B14': '=COUNTIF(F2:F6,"راسب")',
    'A15': 'نسبة النجاح', 'B15': '=COUNTIF(F2:F6,"ناجح")/COUNTA(F2:F6)',
    'A16': 'ناجحين ومجموعهم فوق ٤٠', 'B16': '=COUNTIFS(F2:F6,"ناجح",D2:D6,">40")',
    'A17': 'مجموع درجات الناجحين', 'B17': '=SUMIF(F2:F6,"ناجح",D2:D6)',
    'A18': 'متوسط درجات الناجحين', 'B18': '=ROUND(AVERAGEIF(F2:F6,"ناجح",D2:D6),1)'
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
  function addrOf(r, c) { return engine.addrOf(r, c); }

  var ID_HEAD = /الرقم\s*القوم|national\s*id/i;
  var idColCache = {}, idColVersion = 0, idColSeen = -1;
  function normHead(x) {
    return String(x == null ? '' : x).replace(/[\u064B-\u0652]/g, '').replace(/\u0649/g, 'ي').replace(/\s+/g, ' ').trim();
  }
  function isIdColumn(c) {
    if (idColSeen !== idColVersion) { idColCache = {}; idColSeen = idColVersion; }
    if (c in idColCache) return idColCache[c];
    var res = ID_HEAD.test(normHead(getRaw(1, c)));
    idColCache[c] = res;
    return res;
  }
  function bumpIdCols() { idColVersion++; syncColWidths(); }
  function syncColWidths() {
    var headRow = $('grid').tHead.rows[0];
    if (!headRow) return;
    for (var c = 1; c <= COLS; c++) {
      var th = headRow.cells[c];
      if (!th) continue;
      th.style.width = isIdColumn(c) ? '152px' : '';
    }
  }

  var engine = window.SS.createEngine({ rows: ROWS, cols: COLS, get: getRaw, textAt: function (r, c) { return isIdColumn(c); } });

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- الشبكة: بنرسم بس الصفوف اللي في الشاشة ---------- */
  function buildGrid() {
    var table = $('grid');
    var headRow = table.tHead.rows[0];
    headRow.cells[0].textContent = '';
    for (var c = 1; c <= COLS; c++) headRow.appendChild(el('th', null, engine.colName(c)));
    syncColWidths();

    table.addEventListener('mousedown', function (e) {
      var td = e.target.closest ? e.target.closest('td.cell') : null;
      if (!td) return;
      e.preventDefault();
      commit();
      select(parseInt(td.dataset.r, 10), parseInt(td.dataset.c, 10), true);
    });
    $('gridwrap').addEventListener('scroll', function () { updateWindow(false); });
    updateWindow(true);
  }

  function padRow(px) {
    var tr = el('tr', 'pad');
    var td = el('td', 'pad');
    td.colSpan = COLS + 1;
    td.style.height = Math.max(0, px) + 'px';
    tr.appendChild(td);
    return tr;
  }

  function renderWindow(start, end) {
    var tbody = $('grid').tBodies[0];
    tbody.textContent = '';
    tbody.appendChild(padRow((start - 1) * ROW_H));
    cellMap = {};
    for (var r = start; r <= end; r++) {
      var tr = el('tr');
      tr.appendChild(el('th', null, String(r)));
      for (var c = 1; c <= COLS; c++) {
        var td = el('td', 'cell');
        td.dataset.r = r;
        td.dataset.c = c;
        td.appendChild(el('div', 'v'));
        tr.appendChild(td);
        cellMap[key(r, c)] = td;
      }
      tbody.appendChild(tr);
    }
    tbody.appendChild(padRow((ROWS - end) * ROW_H));
    win.start = start;
    win.end = end;
  }

  function updateWindow(force) {
    var wrap = $('gridwrap');
    var viewH = wrap.clientHeight || 420;
    var first = Math.floor(wrap.scrollTop / ROW_H) + 1;
    var visible = Math.ceil(viewH / ROW_H) + 1;
    var start = Math.max(1, first - OVERSCAN);
    var end = Math.min(ROWS, first + visible + OVERSCAN);
    if (!force && start === win.start && end === win.end) return;
    renderWindow(start, end);
    recalc();
  }

  function displayText(rec, addr) {
    if (!rec) return '';
    var txt = rec.text;
    if (fmtMap[addr] === 'pct' && !rec.err) {
      var n = parseFloat(txt);
      if (!isNaN(n)) {
        var p = n * 100;
        txt = (Math.round(p * 10) / 10).toFixed(1).replace(/\.0$/, '') + '%';
      }
    }
    return txt;
  }

  function recalc() {
    var list = [];
    Object.keys(cellMap).forEach(function (k) {
      var p = k.split(':');
      list.push({ r: parseInt(p[0], 10), c: parseInt(p[1], 10) });
    });
    var all = engine.values(list);
    Object.keys(cellMap).forEach(function (k) {
      var td = cellMap[k];
      var p = k.split(':');
      var r = parseInt(p[0], 10), c = parseInt(p[1], 10);
      var addr = addrOf(r, c);
      var rec = all[addr];
      var vdiv = td.firstChild;
      var src = getRaw(r, c).trim();
      var cls = 'cell';
      if (!rec || (!rec.raw && rec.text === '')) {
        vdiv.textContent = '';
      } else {
        vdiv.textContent = displayText(rec, addr);
        if (src.charAt(0) === '=') cls += ' hasf';
        if (rec.err) cls += ' err';
        else if (/^-?[0-9]+(\.[0-9]+)?$/.test(rec.text)) cls += ' num';
        if (/^[0-9]{9,}$/.test(rec.text || '')) cls += ' longid';
      }
      if (fmtMap[addr] === 'pct') cls += ' pct';
      if (r === sel.r && c === sel.c) cls += ' sel';
      td.className = cls;
    });
  }

  function markSel() {
    Object.keys(cellMap).forEach(function (k) {
      var td = cellMap[k];
      var p = k.split(':');
      if (parseInt(p[0], 10) === sel.r && parseInt(p[1], 10) === sel.c) td.classList.add('sel');
      else td.classList.remove('sel');
    });
  }

  function ensureVisible(r) {
    var wrap = $('gridwrap');
    var top = (r - 1) * ROW_H;
    var bot = top + ROW_H;
    var viewH = wrap.clientHeight || 420;
    if (top < wrap.scrollTop) wrap.scrollTop = top;
    else if (bot > wrap.scrollTop + viewH - 30) wrap.scrollTop = bot - viewH + 30;
    updateWindow(false);
  }

  function select(r, c, focusBar) {
    if (r < 1 || r > ROWS || c < 1 || c > COLS) return;
    sel = { r: r, c: c };
    ensureVisible(r);
    markSel();
    $('addr').textContent = addrOf(r, c);
    var input = $('finput');
    input.value = getRaw(r, c);
    $('pctBtn').classList.toggle('on', fmtMap[addrOf(r, c)] === 'pct');
    if (focusBar) { input.focus(); input.select(); }
  }

  function saveData() { try { localStorage.setItem('ss-data', JSON.stringify(raw)); } catch (e) {} }
  function saveFmt() { try { localStorage.setItem('ss-fmt', JSON.stringify(fmtMap)); } catch (e) {} }

  function commit() {
    bumpIdCols();
    var input = $('finput');
    var v = input.value;
    var k = key(sel.r, sel.c);
    if (v.trim() === '') delete raw[k];
    else raw[k] = v;
    recalc();
    input.value = getRaw(sel.r, sel.c);
    saveData();
  }

  function togglePct() {
    var a = addrOf(sel.r, sel.c);
    if (fmtMap[a]) delete fmtMap[a];
    else fmtMap[a] = 'pct';
    saveFmt();
    recalc();
    $('pctBtn').classList.toggle('on', fmtMap[a] === 'pct');
  }

  function clearSheet() {
    bumpIdCols();
    if (!window.confirm(t().clearAsk)) return;
    raw = {};
    fmtMap = {};
    saveData();
    saveFmt();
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

  /* ---------- تصدير واستيراد ---------- */
  function stamp() {
    var d = new Date();
    function two(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  }

  function snapshotCells() {
    var out = [], seen = {};
    var keys = Object.keys(raw);
    for (var i = 0; i < keys.length; i++) {
      var m = /^(\d+):(\d+)$/.exec(keys[i]);
      if (!m) continue;
      var r = parseInt(m[1], 10), c = parseInt(m[2], 10);
      var v = raw[keys[i]];
      if (v === undefined || v === null || v === '') continue;
      seen[keys[i]] = 1;
      out.push(cellSnapshot(r, c, String(v)));
    }
    var fkeys = Object.keys(fmtMap);
    for (var j = 0; j < fkeys.length; j++) {
      if (seen[fkeys[j]]) continue;
      var p = /^([A-Z]+)(\d+)$/.exec(fkeys[j]);
      if (!p) continue;
      var rr = parseInt(p[2], 10), cc = 0;
      for (var k = 0; k < p[1].length; k++) cc = cc * 26 + (p[1].charCodeAt(k) - 64);
      if (getRaw(rr, cc) === '') continue;
      out.push(cellSnapshot(rr, cc, getRaw(rr, cc)));
    }
    return out;
  }

  function isTextNumber(r, c, v) {
    if (String(v).charAt(0) === '=') return false;
    if (isIdColumn(c)) return true;
    return !!(window.SS && SS.isLongDigits && SS.isLongDigits(v));
  }

  function cellSnapshot(r, c, v) {
    var addr = addrOf(r, c);
    var pct = fmtMap[addr] === 'pct';
    if (v.charAt(0) === '=') {
      var res = engine.value(r, c);
      var num = (res && !res.err && typeof res.v === 'number') ? res.v : null;
      return { r: r, c: c, formula: v, value: num, pct: pct };
    }
    if (isTextNumber(r, c, v)) {
      return { r: r, c: c, value: null, text: v, pct: pct };
    }
    var n = Number(v);
    if (v.trim() !== '' && !isNaN(n) && /^-?[0-9.]+$/.test(v.trim())) {
      return { r: r, c: c, value: n, text: null, pct: pct };
    }
    return { r: r, c: c, value: null, text: v, pct: pct };
  }

  function download(blobObj, filename) {
    var url = URL.createObjectURL(blobObj);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function exportXlsx() {
    if (!window.SS || !SS.io) return;
    var cells = snapshotCells();
    var name = state.lang === 'en' ? 'Sheet1' : 'الشيت';
    download(SS.io.buildXlsx(cells, name), 'smart-sheet-' + stamp() + '.xlsx');
  }

  function exportJson() {
    if (!window.SS || !SS.io) return;
    var payload = { app: 'smart-sheet', v: 1, savedAt: new Date().toISOString(), tpl: localStorage.getItem('ss-tpl') || '', cells: raw, fmt: fmtMap };
    download(SS.io.buildJson(payload), 'smart-sheet-' + stamp() + '.json');
  }

  function normalizeImport(obj) {
    if (!obj || typeof obj !== 'object') throw new Error('BAD');
    if (obj.cells && typeof obj.cells === 'object') {
      return { cells: obj.cells, fmt: obj.fmt && typeof obj.fmt === 'object' ? obj.fmt : {} };
    }
    var cells = {}, any = false;
    Object.keys(obj).forEach(function (k) {
      if (/^\d+:\d+$/.test(k) && typeof obj[k] === 'string') { cells[k] = obj[k]; any = true; }
    });
    if (!any) throw new Error('BAD');
    return { cells: cells, fmt: {} };
  }

  function clampCells(cells) {
    var out = {};
    Object.keys(cells || {}).forEach(function (k) {
      var m = /^(\d+):(\d+)$/.exec(k);
      if (!m) return;
      var r = parseInt(m[1], 10), c = parseInt(m[2], 10);
      if (r < 1 || c < 1 || r > ROWS || c > COLS) return;
      out[k] = cells[k];
    });
    return out;
  }

  function applyImport(data) {
    bumpIdCols();
    raw = clampCells(data.cells);
    fmtMap = data.fmt || {};
    saveData();
    saveFmt();
    updateWindow(true);
    select(1, 1, false);
  }

  function importFile(file) {
    var u = t();
    if (Object.keys(raw).length && !window.confirm(u.impAsk)) return;
    var lower = (file.name || '').toLowerCase();
    var job;
    if (/\.json$/.test(lower)) {
      job = SS.io.readAsText(file).then(function (txt) { return normalizeImport(JSON.parse(txt)); });
    } else if (/\.csv$/.test(lower)) {
      job = SS.io.readAsText(file).then(function (txt) { return SS.io.parseCsv(txt); });
    } else {
      job = SS.io.readAsBuffer(file).then(function (buf) { return SS.io.parseXlsx(buf); });
    }
    job.then(function (data) {
      applyImport(data);
      $('importBtn').textContent = u.impDone;
      setTimeout(function () { $('importBtn').textContent = t().imp; }, 1800);
    }).catch(function (err) {
      var msg = u.impErr;
      if (err && String(err.message) === 'ZIP_DEFLATE') msg = u.impErr;
      window.alert(msg);
    });
  }

  /* ---------- قائمة الدوال المنسدلة ---------- */
  var FN_GROUPS = [
    { ar: 'gCalc', list: ['SUM', 'AVERAGE', 'MEDIAN', 'MIN', 'MAX', 'COUNT', 'COUNTA', 'COUNTBLANK', 'LARGE', 'SMALL', 'RANK', 'SUMPRODUCT', 'ABS', 'ROUND', 'ROUNDUP', 'ROUNDDOWN', 'TEXT'] },
    { ar: 'gCond', list: ['IF', 'IFERROR', 'COUNTIF', 'COUNTIFS', 'SUMIF', 'AVERAGEIF'] },
    { ar: 'gLook', list: ['VLOOKUP', 'INDEX', 'MATCH'] },
    { ar: 'gText', list: ['LEFT', 'RIGHT', 'MID', 'TRIM'] }
  ];

  function buildFnsMenu(u) {
    var host = $('fnsList');
    if (!host) return;
    var all = (window.SS && window.SS.SUPPORTED) ? window.SS.SUPPORTED.slice() : [];
    var seen = {};
    var html = '';
    function group(title, names) {
      if (!names.length) return;
      html += '<div class="gh">' + title + '</div><div class="fnsgrid">';
      for (var i = 0; i < names.length; i++) {
        seen[names[i]] = 1;
        html += '<span class="fnchip">' + names[i] + '</span>';
      }
      html += '</div>';
    }
    for (var g = 0; g < FN_GROUPS.length; g++) {
      var grp = FN_GROUPS[g];
      var names = [];
      for (var j = 0; j < grp.list.length; j++) {
        if (all.indexOf(grp.list[j]) >= 0 && !seen[grp.list[j]]) names.push(grp.list[j]);
      }
      group(u[grp.ar], names);
    }
    var rest = [];
    for (var k = 0; k < all.length; k++) if (!seen[all[k]]) rest.push(all[k]);
    group(u.fnsOther, rest);
    host.innerHTML = html;
  }

  function closeFnsMenu() {
    var m = $('fnsMenu');
    if (!m || m.hidden) return;
    m.hidden = true;
    $('fnsBtn').setAttribute('aria-expanded', 'false');
    $('fnsBtn').classList.remove('on');
  }

  function toggleFnsMenu() {
    var m = $('fnsMenu');
    if (!m) return;
    if (m.hidden) {
      m.hidden = false;
      $('fnsBtn').setAttribute('aria-expanded', 'true');
      $('fnsBtn').classList.add('on');
    } else {
      closeFnsMenu();
    }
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
    $('pctBtn').textContent = u.pct;
    $('fnsBtn').textContent = u.fns;
    $('exportBtn').textContent = u.exp;
    $('backupBtn').textContent = u.bak;
    $('importBtn').textContent = u.imp;
    buildFnsMenu(u);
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
  $('pctBtn').addEventListener('click', togglePct);
  $('exportBtn').addEventListener('click', exportXlsx);
  $('backupBtn').addEventListener('click', exportJson);
  $('importBtn').addEventListener('click', function () { $('importFile').click(); });
  $('importFile').addEventListener('change', function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (f) importFile(f);
  });
  $('fnsBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    toggleFnsMenu();
  });
  document.addEventListener('click', function (e) {
    var box = document.querySelector('.fnsdd');
    if (box && !box.contains(e.target)) closeFnsMenu();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeFnsMenu();
  });
  $('tplSel').addEventListener('change', function () { applyTemplate(this.value); });
  $('copyBtn').addEventListener('click', doCopy);
  $('langBtn').addEventListener('click', function () {
    state.lang = state.lang === 'ar' ? 'en' : 'ar';
    applyLang();
  });
  window.addEventListener('resize', function () { updateWindow(true); });

  var usedSample = false;
  try {
    var savedLang = localStorage.getItem('ss-lang');
    if (savedLang === 'en' || savedLang === 'ar') state.lang = savedLang;
    var savedTpl = localStorage.getItem('ss-tpl');
    if (savedTpl) applyTemplate(savedTpl);
    var saved = localStorage.getItem('ss-data');
    if (saved) raw = JSON.parse(saved);
    else { raw = sampleAsRaw(); usedSample = true; }
    var savedFmt = localStorage.getItem('ss-fmt');
    if (savedFmt) fmtMap = JSON.parse(savedFmt);
  } catch (e) {
    raw = sampleAsRaw();
    usedSample = true;
  }
  if (usedSample && !fmtMap['B15']) { fmtMap['B15'] = 'pct'; }

  buildGrid();
  applyLang();
  select(1, 1, false);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
