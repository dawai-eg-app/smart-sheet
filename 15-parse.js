/* الشيت الذكي — محلل معادلات إكسل (بدون أي اتصال بالنت) */
(function (root) {
  'use strict';

  var CELL = /^\$?([A-Za-z]{1,3})\$?([0-9]{1,7})$/;
  var COL = /^\$?([A-Za-z]{1,3})$/;

  function tokenize(src) {
    var t = [], i = 0, n = src.length;
    while (i < n) {
      var c = src[i];
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\u00a0') { i++; continue; }
      if (c === '"') {
        var j = i + 1, s = '';
        while (j < n) {
          if (src[j] === '"' && src[j + 1] === '"') { s += '"'; j += 2; continue; }
          if (src[j] === '"') { j++; break; }
          s += src[j]; j++;
        }
        t.push({ type: 'str', value: s, start: i, end: j }); i = j; continue;
      }
      if (c === "'") {
        var k = i + 1, q = '';
        while (k < n) {
          if (src[k] === "'" && src[k + 1] === "'") { q += "'"; k += 2; continue; }
          if (src[k] === "'") { k++; break; }
          q += src[k]; k++;
        }
        t.push({ type: 'qsheet', value: q, start: i, end: k }); i = k; continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        var m = i;
        while (m < n && /[0-9]/.test(src[m])) m++;
        if (src[m] === '.') { m++; while (m < n && /[0-9]/.test(src[m])) m++; }
        if (/[eE]/.test(src[m] || '') && /[0-9+\-]/.test(src[m + 1] || '')) {
          m += 2; while (m < n && /[0-9]/.test(src[m])) m++;
        }
        t.push({ type: 'num', value: src.slice(i, m), start: i, end: m }); i = m; continue;
      }
      if (c === '#') {
        var e = /^#(N\/A|VALUE!|DIV\/0!|REF!|NAME\?|NUM!|NULL!|GETTING_DATA)/i.exec(src.slice(i));
        if (e) { t.push({ type: 'err', value: e[0], start: i, end: i + e[0].length }); i += e[0].length; continue; }
      }
      if (/[A-Za-z_$\\\u0600-\u06FF\u0660-\u0669]/.test(c)) {
        var p = i;
        while (p < n && /[A-Za-z0-9_.\\\u0600-\u06FF\u0660-\u0669]/.test(src[p])) p++;
        t.push({ type: 'id', value: src.slice(i, p), start: i, end: p }); i = p; continue;
      }
      var two = src.slice(i, i + 2);
      if (two === '<=' || two === '>=' || two === '<>') { t.push({ type: 'op', value: two, start: i, end: i + 2 }); i += 2; continue; }
      if ('+-*/^&%=<>(),;:![]{}'.indexOf(c) >= 0) { t.push({ type: 'op', value: c, start: i, end: i + 1 }); i++; continue; }
      if (c === '؛') { t.push({ type: 'op', value: ';', start: i, end: i + 1 }); i++; continue; }
      if (c === '،') { t.push({ type: 'op', value: ',', start: i, end: i + 1 }); i++; continue; }
      t.push({ type: 'unknown', value: c, start: i, end: i + 1 }); i++;
    }
    return t;
  }

  var PREC = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '&': 2, '+': 3, '-': 3, '*': 4, '/': 4, '^': 5 };

  function Parser(tokens, src) {
    this.t = tokens; this.i = 0; this.src = src;
  }
  Parser.prototype.peek = function () { return this.t[this.i]; };
  Parser.prototype.next = function () { return this.t[this.i++]; };
  Parser.prototype.isOp = function (v) {
    var tk = this.peek();
    return tk && tk.type === 'op' && tk.value === v;
  };
  Parser.prototype.expectOp = function (v) {
    var tk = this.next();
    if (!tk || tk.type !== 'op' || tk.value !== v) throw new Error('expected ' + v);
    return tk;
  };

  Parser.prototype.parse = function () {
    var node = this.expr(0);
    if (this.i < this.t.length) throw new Error('unexpected token');
    return node;
  };

  Parser.prototype.expr = function (minPrec) {
    var left = this.unary();
    for (;;) {
      var tk = this.peek();
      if (!tk || tk.type !== 'op') break;
      var prec = PREC[tk.value];
      if (!prec || prec < minPrec) break;
      this.next();
      var right = this.expr(prec + (tk.value === '^' ? 0 : 1));
      left = { type: 'binary', op: tk.value, left: left, right: right, start: left.start, end: right.end, code: this.src.slice(left.start, right.end) };
    }
    return left;
  };

  Parser.prototype.unary = function () {
    var tk = this.peek();
    if (tk && tk.type === 'op' && (tk.value === '-' || tk.value === '+')) {
      this.next();
      var arg = this.unary();
      return { type: 'unary', op: tk.value, arg: arg, start: tk.start, end: arg.end, code: this.src.slice(tk.start, arg.end) };
    }
    var node = this.primary();
    while (this.isOp('%')) {
      var p = this.next();
      node = { type: 'percent', arg: node, start: node.start, end: p.end, code: this.src.slice(node.start, p.end) };
    }
    return node;
  };

  Parser.prototype.refLike = function (tk) {
    if (!tk) return false;
    if (tk.type === 'id') return CELL.test(tk.value) || COL.test(tk.value);
    if (tk.type === 'num') return /^[0-9]{1,7}$/.test(tk.value);
    return false;
  };

  Parser.prototype.primary = function () {
    var tk = this.next();
    if (!tk) throw new Error('unexpected end');
    if (tk.type === 'num') {
      var node = { type: 'number', value: tk.value, start: tk.start, end: tk.end, code: this.src.slice(tk.start, tk.end) };
      if (this.isOp(':')) { this.next(); var r = this.primary(); return this.makeRange(node, r); }
      return node;
    }
    if (tk.type === 'str') return { type: 'string', value: tk.value, start: tk.start, end: tk.end, code: this.src.slice(tk.start, tk.end) };
    if (tk.type === 'err') return { type: 'errorval', value: tk.value, start: tk.start, end: tk.end, code: tk.value };
    if (tk.type === 'op' && tk.value === '(') {
      var inner = this.expr(0);
      this.expectOp(')');
      inner.paren = true;
      return inner;
    }
    if (tk.type === 'qsheet' || tk.type === 'id') {
      var sheet = null, name = tk.value, start = tk.start;
      if (this.isOp('!')) {
        this.next();
        sheet = name;
        var inner2 = this.primary();
        if (inner2.type === 'range') {
          if (inner2.from) inner2.from.sheet = sheet;
          if (inner2.to) inner2.to.sheet = sheet;
        }
        inner2.sheet = sheet;
        inner2.start = start;
        inner2.code = this.src.slice(start, inner2.end);
        if (this.isOp(':')) {
          this.next();
          var other = this.primary();
          var rg = this.makeRange(inner2, other);
          if (rg.from) rg.from.sheet = sheet;
          return rg;
        }
        return inner2;
      }
      if (this.isOp('(')) {
        this.next();
        var args = [];
        if (!this.isOp(')')) {
          for (;;) {
            if (this.isOp(',') || this.isOp(';') || this.isOp(')')) { // empty argument
              var here = this.peek();
              args.push({ type: 'empty', start: here.start, end: here.start, code: '' });
            } else {
              args.push(this.expr(0));
            }
            if (this.isOp(',') || this.isOp(';')) { this.next(); continue; }
            break;
          }
        }
        var close = this.expectOp(')');
        var call = { type: 'call', name: name, upper: name.toUpperCase(), args: args, start: start, end: close.end, code: this.src.slice(start, close.end) };
        if (this.isOp(':')) { this.next(); var r2 = this.primary(); return this.makeRange(call, r2); }
        return call;
      }
      var up = name.toUpperCase();
      if (up === 'TRUE' || up === 'FALSE') {
        return { type: 'bool', value: up === 'TRUE', start: tk.start, end: tk.end, code: name };
      }
      var ref = CELL.exec(name);
      if (ref) {
        var node2 = {
          type: 'ref', text: name, sheet: sheet,
          col: ref[1].toUpperCase(), row: parseInt(ref[2], 10),
          absCol: name.indexOf('$') === 0 || /\$/.test(name.slice(0, name.indexOf(ref[1]) + 1)),
          start: start, end: tk.end, code: this.src.slice(start, tk.end)
        };
        if (this.isOp(':')) { this.next(); var r3 = this.primary(); return this.makeRange(node2, r3); }
        return node2;
      }
      if (COL.test(name)) {
        var node3 = { type: 'colref', text: name, col: COL.exec(name)[1].toUpperCase(), sheet: sheet, start: start, end: tk.end, code: this.src.slice(start, tk.end) };
        if (this.isOp(':')) { this.next(); var r4 = this.primary(); return this.makeRange(node3, r4); }
        return node3;
      }
      return { type: 'name', text: name, sheet: sheet, start: start, end: tk.end, code: this.src.slice(start, tk.end) };
    }
    throw new Error('unexpected token ' + (tk.value || tk.type));
  };

  Parser.prototype.makeRange = function (a, b) {
    return { type: 'range', from: a, to: b, start: a.start, end: b.end, code: this.src.slice(a.start, b.end) };
  };

  function parseFormula(input) {
    var raw = String(input == null ? '' : input).trim();
    var formula = raw;
    if (formula.charAt(0) === '=') formula = formula.slice(1);
    if (!formula.trim()) return { ok: false, error: 'empty', raw: raw };
    try {
      var tokens = tokenize(formula);
      var ast = new Parser(tokens, formula).parse();
      return { ok: true, ast: ast, formula: formula, raw: raw };
    } catch (e) {
      return { ok: false, error: 'parse', detail: e.message, formula: formula, raw: raw };
    }
  }

  function colNum(letters) {
    var n = 0;
    for (var i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
    return n;
  }

  root.SS = root.SS || {};
  root.SS.parseFormula = parseFormula;
  root.SS.tokenize = tokenize;
  root.SS.colNum = colNum;
  root.SS.CELL_RE = CELL;
  root.SS.COL_RE = COL;
})(window);
