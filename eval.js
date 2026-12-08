/* الشيت الذكي — محرّك حساب شبكة الخلايا (SUM, AVERAGE, MIN, MAX, COUNT, IF, ROUND) */
(function (root) {
  'use strict';
  var SS = root.SS;

  var FUNCS = ['SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'IF', 'ROUND'];

  function colName(c) {
    var s = '';
    while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); }
    return s;
  }

  function parseAddr(a) {
    var m = /^\$?([A-Za-z]{1,3})\$?([0-9]{1,7})$/.exec(String(a).trim());
    if (!m) return null;
    return { c: SS.colNum(m[1].toUpperCase()), r: parseInt(m[2], 10) };
  }

  function isErr(x) { return x && x.err; }

  function toNum(v) {
    if (v === null || v === undefined || v === '') return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    var s = String(v).trim().replace(/,/g, '');
    if (s === '') return 0;
    var n = Number(s);
    return isNaN(n) ? null : n;
  }

  function fmtNum(n) {
    if (!isFinite(n)) return '#NUM!';
    if (Number.isInteger(n)) return String(n);
    var r = Math.round(n * 1e10) / 1e10;
    if (Object.is(r, -0)) r = 0;
    return String(r);
  }

  // أرقام طويلة (رقم قومي / تليفون): بتتخزن وتتعرض كنص عشان ما تبقاش صيغة علمية ولا تضيع أصفار
  function isLongDigits(s) {
    var t = String(s == null ? '' : s).trim().replace(/^[+-]/, '');
    if (!/^[0-9]+$/.test(t)) return false;
    if (t.length >= 12) return true;
    if (t.length >= 8 && t.charAt(0) === '0') return true;
    return false;
  }

  function createEngine(opts) {
    var rows = opts.rows, cols = opts.cols, getRaw = opts.get, textAt = opts.textAt || null;
    var cache = {}, visiting = {};

    function valueOf(r, c) {
      var key = r + ':' + c;
      if (cache[key] !== undefined) return cache[key];
      if (visiting[key]) return { err: '#REF!' };
      var raw = getRaw(r, c);
      if (raw === null || raw === undefined || String(raw).trim() === '') {
        cache[key] = { v: null };
        return cache[key];
      }
      var text = String(raw).trim();
      if (text.charAt(0) === '=') {
        visiting[key] = 1;
        var parsed = SS.parseFormula(text);
        var out;
        if (!parsed.ok) out = { err: '#ERROR!' };
        else out = evalNode(parsed.ast);
        visiting[key] = 0;
        if (isErr(out)) out = { err: out.err };
        else if (out.range) out = { err: '#VALUE!' };
        cache[key] = out;
        return out;
      }
      if (textAt && textAt(r, c)) { cache[key] = { v: text }; return cache[key]; }
      if (isLongDigits(text)) { cache[key] = { v: text }; return cache[key]; }
      if (/^-?[0-9]+(\.[0-9]+)?$/.test(text)) { cache[key] = { v: parseFloat(text) }; return cache[key]; }
      if (/^true$/i.test(text)) { cache[key] = { v: true }; return cache[key]; }
      if (/^false$/i.test(text)) { cache[key] = { v: false }; return cache[key]; }
      cache[key] = { v: text };
      return cache[key];
    }

    function rangeCells(node) {
      var a = node.from, b = node.to;
      var out = [];
      var r1, r2, c1, c2;
      if (a.type === 'ref' && b.type === 'ref') {
        r1 = Math.min(a.row, b.row); r2 = Math.max(a.row, b.row);
        c1 = Math.min(SS.colNum(a.col), SS.colNum(b.col)); c2 = Math.max(SS.colNum(a.col), SS.colNum(b.col));
      } else if (a.type === 'colref' && b.type === 'colref') {
        r1 = 1; r2 = rows;
        c1 = Math.min(SS.colNum(a.col), SS.colNum(b.col)); c2 = Math.max(SS.colNum(a.col), SS.colNum(b.col));
      } else if (a.type === 'number' && b.type === 'number') {
        r1 = Math.min(+a.value, +b.value); r2 = Math.max(+a.value, +b.value);
        c1 = 1; c2 = cols;
      } else {
        return null;
      }
      if (r1 < 1 || c1 < 1) return null;
      if (r2 > rows || c2 > cols) { r2 = Math.min(r2, rows); c2 = Math.min(c2, cols); }
      for (var r = r1; r <= r2; r++) for (var c = c1; c <= c2; c++) out.push({ r: r, c: c });
      out.r1 = r1; out.r2 = r2; out.c1 = c1; out.c2 = c2;
      return out;
    }

    function evalNode(node) {
      if (!node) return { v: null };
      switch (node.type) {
        case 'number': return { v: parseFloat(node.value) };
        case 'string': return { v: node.value };
        case 'bool': return { v: node.value };
        case 'errorval': return { err: node.value };
        case 'empty': return { v: null };
        case 'percent': {
          var p = evalNode(node.arg);
          if (isErr(p)) return p;
          var pn = toNum(p.v);
          return pn === null ? { err: '#VALUE!' } : { v: pn / 100 };
        }
        case 'unary': {
          var u = evalNode(node.arg);
          if (isErr(u)) return u;
          var un = toNum(u.v);
          if (un === null) return { err: '#VALUE!' };
          return { v: node.op === '-' ? -un : un };
        }
        case 'ref': {
          var p2 = parseAddr(node.text || node.code);
          if (!p2) return { err: '#NAME?' };
          if (p2.r < 1 || p2.c < 1 || p2.r > rows || p2.c > cols) return { err: '#REF!' };
          return valueOf(p2.r, p2.c);
        }
        case 'range': {
          var list = rangeCells(node);
          if (!list) return { err: '#REF!' };
          return { range: list };
        }
        case 'name': return { err: '#NAME?' };
        case 'binary': return binOp(node);
        case 'call': return callFn(node);
        default: return { err: '#VALUE!' };
      }
    }

    function valuesOf(argNodes) {
      // بيرجّع {nums:[], vals:[], err}
      var nums = [], vals = [];
      for (var i = 0; i < argNodes.length; i++) {
        var r = evalNode(argNodes[i]);
        if (isErr(r)) return { err: r.err };
        if (r.range) {
          for (var j = 0; j < r.range.length; j++) {
            var cell = r.range[j];
            var cv = valueOf(cell.r, cell.c);
            if (isErr(cv)) return { err: cv.err };
            vals.push(cv.v);
            if (typeof cv.v === 'number') nums.push(cv.v);
          }
        } else {
          vals.push(r.v);
          if (typeof r.v === 'number') nums.push(r.v);
        }
      }
      return { nums: nums, vals: vals };
    }

    var ctx = {
      value: function (n) { return evalNode(n); },
      numbers: function (args) { return valuesOf(args); },
      values: function (node) { return plainValues(node); },
      matrix: function (node) { return matrixOf(node); },
      truth: function (v) { return truth(v); },
      toNum: function (v) { return toNum(v); },
      first: function (r) { return firstOf(r); }
    };

    // بيرجّع قيم الخلايا زي ما هي (أرقام/نصوص/فاضي) — مستخدمة في COUNTIF وأخواتها
    function plainValues(node) {
      var r = evalNode(node);
      if (isErr(r)) return { err: r.err };
      var out = [];
      if (r.range) {
        for (var j = 0; j < r.range.length; j++) {
          var cv = valueOf(r.range[j].r, r.range[j].c);
          if (isErr(cv)) return { err: cv.err };
          out.push(cv.v);
        }
      } else {
        out.push(r.v);
      }
      return { vals: out };
    }

    // بيرجّع نطاق كمصفوفة صفوف/أعمدة (لـ VLOOKUP و INDEX)
    function matrixOf(node) {
      var r = evalNode(node);
      if (isErr(r)) return { err: r.err };
      if (!r.range) return { err: '#VALUE!' };
      var rows = [];
      for (var rr = r.range.r1; rr <= r.range.r2; rr++) {
        var row = [];
        for (var cc = r.range.c1; cc <= r.range.c2; cc++) {
          var cv = valueOf(rr, cc);
          if (isErr(cv)) return { err: cv.err };
          row.push(cv.v);
        }
        rows.push(row);
      }
      return { rows: rows };
    }

    function callFn(node) {
      var defn = SS.FUNCS && SS.FUNCS[node.upper];
      if (!defn || typeof defn.calc !== 'function') return { err: '#NAME?' };
      return defn.calc(node.args, ctx);
    }

    function firstOf(r) {
      if (!r.range || !r.range.length) return null;
      var cv = valueOf(r.range[0].r, r.range[0].c);
      return isErr(cv) ? null : cv.v;
    }

    function truth(v) {
      if (v === null || v === undefined || v === '') return false;
      if (typeof v === 'boolean') return v;
      if (typeof v === 'number') return v !== 0;
      var n = toNum(v);
      if (n !== null && String(v).trim() !== '') return n !== 0;
      return String(v).toUpperCase() === 'TRUE';
    }

    function binOp(node) {
      var L = evalNode(node.left);
      if (isErr(L)) return L;
      var R = evalNode(node.right);
      if (isErr(R)) return R;
      var op = node.op;
      var lv = L.range ? firstOf(L) : L.v;
      var rv = R.range ? firstOf(R) : R.v;
      if (op === '&') return { v: display(lv) + display(rv) };
      if (op === '=' || op === '<>' || op === '<' || op === '>' || op === '<=' || op === '>=') {
        var cmp = compare(lv, rv);
        var res = op === '=' ? cmp === 0 : op === '<>' ? cmp !== 0 : op === '<' ? cmp < 0 : op === '>' ? cmp > 0 : op === '<=' ? cmp <= 0 : cmp >= 0;
        return { v: res };
      }
      var a = toNum(lv), b = toNum(rv);
      if (a === null || b === null) return { err: '#VALUE!' };
      switch (op) {
        case '+': return { v: a + b };
        case '-': return { v: a - b };
        case '*': return { v: a * b };
        case '/': return b === 0 ? { err: '#DIV/0!' } : { v: a / b };
        case '^': return { v: Math.pow(a, b) };
        default: return { err: '#VALUE!' };
      }
    }

    function compare(a, b) {
      var an = toNum(a), bn = toNum(b);
      var aEmpty = a === null || a === '' || a === undefined;
      var bEmpty = b === null || b === '' || b === undefined;
      if (aEmpty) a = 0;
      if (bEmpty) b = 0;
      an = toNum(a); bn = toNum(b);
      if (an !== null && bn !== null) return an < bn ? -1 : an > bn ? 1 : 0;
      var as = String(a).toLowerCase(), bs = String(b).toLowerCase();
      return as < bs ? -1 : as > bs ? 1 : 0;
    }

    function display(x) {
      if (isErr(x)) return x.err;
      var v = (x && typeof x === 'object' && 'v' in x) ? x.v : x;
      if (v === null || v === undefined) return '';
      if (typeof v === 'number') return fmtNum(v);
      if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
      return String(v);
    }

    return {
      rows: rows,
      cols: cols,
      colName: colName,
      addrOf: function (r, c) { return colName(c) + r; },
      value: function (r, c) {
        cache = {}; visiting = {};
        var v = valueOf(r, c);
        return v;
      },
      values: function (cells) {
        cache = {}; visiting = {};
        var out = {};
        for (var i = 0; i < cells.length; i++) {
          var r = cells[i].r, c = cells[i].c;
          var raw = getRaw(r, c);
          var v = valueOf(r, c);
          out[colName(c) + r] = { raw: raw, text: display(v), err: isErr(v) ? v.err : null };
        }
        return out;
      },
      all: function () {
        cache = {}; visiting = {};
        var out = {};
        for (var r = 1; r <= rows; r++) {
          for (var c = 1; c <= cols; c++) {
            var raw = getRaw(r, c);
            if (raw === null || raw === undefined || String(raw).trim() === '') continue;
            var v = valueOf(r, c);
            out[colName(c) + r] = { raw: raw, text: display(v), err: isErr(v) ? v.err : null };
          }
        }
        return out;
      }
    };
  }

  root.SS = root.SS || {};
  root.SS.createEngine = createEngine;
  root.SS.isLongDigits = isLongDigits;
  root.SS.FUNCS_EVAL = (SS.SUPPORTED || []).slice();
})(window);
