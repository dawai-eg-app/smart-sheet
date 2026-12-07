/* الشيت الذكي — بناء الشرح من شجرة المعادلة */
(function (root) {
  'use strict';
  var SS = root.SS;

  var T = {
    ar: {
      empty: 'مفيش معادلة. الصق معادلة إكسل الأول.',
      parse: 'مش قادر أفهم المعادلة. راجع الأقواس والفاصلة بين الوسائط.',
      unknownFn: 'مش متعرفة عندي',
      unsupportedFn: 'لسه مش متاحة في النسخة دي',
      unsupportedHead: function (n) { return 'الدالة ' + n + ' معروفة عندي، بس لسه مش متاحة في النسخة الأولى.'; },
      unsupportedNote: 'النسخة الحالية بتشرح وتحسب: SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, IF, ROUND, ROUNDUP, ROUNDDOWN, ABS, IFERROR, COUNTIF, COUNTIFS, SUMIF, AVERAGEIF, MEDIAN, LARGE, SMALL, RANK, SUMPRODUCT, VLOOKUP, INDEX, MATCH, LEFT, RIGHT, MID, TRIM, TEXT, COUNTBLANK. الباقي بعدين.',
      unknownHead: function (n) { return 'الدالة ' + n + ' مش متعرفة عندي.'; },
      unknownNote: 'مش هخترع شرح للدالة دي. المعادلة اتقريت، والدوال اللي أنا عارفها هي اللي في القايمة.',
      inside: function (list) { return ' وجوّاها بتشتغل الأول: ' + list + '.'; },
      level: 'مستوى',
      cell: 'الخلية',
      sheetIn: 'في ورقة',
      range: 'النطاق',
      colFull: 'العمود {c} بالكامل',
      colsFull: 'الأعمدة من {a} إلى {b} بالكامل',
      rowsFull: 'الصفوف من {a} إلى {b} بالكامل',
      colFrom: 'العمود {c}، من الصف {a} إلى الصف {b} ({n})',
      rowFrom: 'الصف {r}، من العمود {a} إلى العمود {b} ({n})',
      rect: 'مستطيل من {a} إلى {b} ({c} × {r} = {n})',
      number: 'الرقم',
      text: 'النص',
      boolTrue: 'TRUE (صح)',
      boolFalse: 'FALSE (غلط)',
      callResult: function (n) { return 'نتيجة دالة ' + n; },
      cond: 'الشرط',
      op: 'العملية',
      nameRef: 'الاسم',
      errval: 'قيمة خطأ',
      emptyArg: '(وسيط فاضي)',
      percent: 'النسبة',
      ops: { '>': 'أكبر من', '<': 'أصغر من', '>=': 'أكبر من أو يساوي', '<=': 'أصغر من أو يساوي', '=': 'يساوي', '<>': 'مش يساوي' },
      calc: { '+': 'بتجمع {a} مع {b}', '-': 'بتطرح {b} من {a}', '*': 'بتضرب {a} في {b}', '/': 'بتقسم {a} على {b}', '^': 'بترفع {a} لأس {b}', '&': 'بتلزق {a} مع {b}' },
      condSide: { ref: 'قيمة الخلية', num: 'الرقم', str: 'النص', call: 'نتيجة دالة' },
      wholeFormula: 'المعادلة كلها',
      then: '، وبعدين ',
      arithHead: function (txt) { return 'المعادلة بتحسب بالترتيب: ' + txt + '.'; },
      compareHead: function (txt) { return 'المعادلة بتقارن: ' + txt + '.'; },
      arithRes: 'النتيجة بتظهر بعد ما إكسل يحسبها ببيانات الخلايا، فمش ممكن تحديدها من غير الشيت.',
      critGreater: 'أكبر من', critGreaterEq: 'أكبر من أو يساوي', critLess: 'أصغر من', critLessEq: 'أصغر من أو يساوي',
      critNot: 'مش يساوي', critEq: 'يساوي', critContains: 'يحتوي على', critStarts: 'يبدأ بـ', critEnds: 'ينتهي بـ',
      unknownRes: 'مش هقدر أقول نتيجة المعادلة لأن فيها دالة مش متعرفة عندي.',
      argPrefix: 'الوسيط',
      cells: function (n) { return n === 1 ? 'خلية واحدة' : n === 2 ? 'خليتين' : (n >= 3 && n <= 10) ? n + ' خلايا' : n + ' خلية'; },
      cols: function (n) { return n === 1 ? 'عمود واحد' : n === 2 ? 'عمودين' : (n >= 3 && n <= 10) ? n + ' أعمدة' : n + ' عمود'; },
      rows: function (n) { return n === 1 ? 'صف واحد' : n === 2 ? 'صفين' : (n >= 3 && n <= 10) ? n + ' صفوف' : n + ' صف'; }
    },
    en: {
      empty: 'No formula yet. Paste an Excel formula first.',
      parse: "I can't parse this formula. Check the brackets and the separators.",
      unknownFn: 'Not in my list',
      unsupportedFn: 'not enabled yet',
      unsupportedHead: function (n) { return n + ' is a real function, but this first version does not include it yet.'; },
      unsupportedNote: 'This version explains and calculates: SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, IF, ROUND, ROUNDUP, ROUNDDOWN, ABS, IFERROR, COUNTIF, COUNTIFS, SUMIF, AVERAGEIF, MEDIAN, LARGE, SMALL, RANK, SUMPRODUCT, VLOOKUP, INDEX, MATCH, LEFT, RIGHT, MID, TRIM, TEXT, COUNTBLANK.',
      unknownHead: function (n) { return n + ' is not a function I know.'; },
      unknownNote: "I won't invent an explanation for it. The formula was read; the functions I know are the ones in the list.",
      inside: function (list) { return ' Inside it, these run first: ' + list + '.'; },
      level: 'level',
      cell: 'Cell',
      sheetIn: 'on sheet',
      range: 'Range',
      colFull: 'the whole of column {c}',
      colsFull: 'all of columns {a} to {b}',
      rowsFull: 'all of rows {a} to {b}',
      colFrom: 'column {c}, rows {a} to {b} ({n})',
      rowFrom: 'row {r}, columns {a} to {b} ({n})',
      rect: 'the block {a} to {b} ({c} × {r} = {n})',
      number: 'the number',
      text: 'the text',
      boolTrue: 'TRUE',
      boolFalse: 'FALSE',
      callResult: function (n) { return 'the result of ' + n; },
      cond: 'condition',
      op: 'operation',
      nameRef: 'name',
      errval: 'error value',
      emptyArg: '(empty argument)',
      percent: 'the percentage',
      ops: { '>': 'is greater than', '<': 'is less than', '>=': 'is greater than or equal to', '<=': 'is less than or equal to', '=': 'equals', '<>': 'does not equal' },
      calc: { '+': 'adds {a} and {b}', '-': 'subtracts {b} from {a}', '*': 'multiplies {a} by {b}', '/': 'divides {a} by {b}', '^': 'raises {a} to the power {b}', '&': 'joins {a} and {b}' },
      condSide: { ref: 'the value of cell', num: 'the number', str: 'the text', call: 'the result of' },
      wholeFormula: 'The whole formula',
      then: ', then ',
      arithHead: function (txt) { return 'The formula works in this order: ' + txt + '.'; },
      compareHead: function (txt) { return 'The formula compares: ' + txt + '.'; },
      arithRes: 'The result appears only after Excel calculates it with the cell data, so it cannot be known without the sheet.',
      critGreater: 'greater than', critGreaterEq: 'greater than or equal to', critLess: 'less than', critLessEq: 'less than or equal to',
      critNot: 'not equal to', critEq: 'equal to', critContains: 'contains', critStarts: 'starts with', critEnds: 'ends with',
      unknownRes: "I can't give the result because the formula uses a function I don't know.",
      argPrefix: 'Argument',
      cells: function (n) { return n === 1 ? '1 cell' : n + ' cells'; },
      cols: function (n) { return n === 1 ? '1 column' : n + ' columns'; },
      rows: function (n) { return n === 1 ? '1 row' : n + ' rows'; }
    }
  };

  var PAIR = { COUNTIFS: 1, IFS: 1, AND: 1, OR: 1 };
  var COND_ARG = {
    IF: [0], IFS: [0, 2, 4, 6, 8, 10], AND: [0, 1, 2, 3, 4, 5, 6, 7], OR: [0, 1, 2, 3, 4, 5, 6, 7],
    NOT: [0], COUNTIF: [1], SUMIF: [1], AVERAGEIF: [1], COUNTIFS: [1, 3, 5, 7, 9], SUMIFS: [2, 4, 6, 8, 10]
  };

  function dict(lang) {
    if (SS.FUNCS_TEXT && SS.FUNCS_TEXT[lang]) return SS.FUNCS_TEXT[lang];
    return (lang === 'en' ? SS.FN_EN : SS.FN_AR) || {};
  }
  function fmt(s, map) { return s.replace(/\{(\w+)\}/g, function (m, k) { return map[k] != null ? map[k] : m; }); }
  function isCompare(op) { return ['=', '<>', '<', '>', '<=', '>='].indexOf(op) >= 0; }

  function rangeDetail(node, lang) {
    var t = T[lang], a = node.from, b = node.to;
    if (!a || !b) return '';
    var sheet = a.sheet || b.sheet || node.sheet;
    var prefix = sheet ? (lang === 'en' ? ' on sheet ' + sheet : ' في ورقة ' + sheet) : '';
    if (a.type === 'colref' && b.type === 'colref') {
      if (a.col === b.col) return fmt(t.colFull, { c: a.col }) + prefix;
      return fmt(t.colsFull, { a: a.col, b: b.col }) + prefix;
    }
    if (a.type === 'number' && b.type === 'number') {
      return fmt(t.rowsFull, { a: a.value, b: b.value }) + prefix;
    }
    if (a.type === 'ref' && b.type === 'ref') {
      var c1 = SS.colNum(a.col), c2 = SS.colNum(b.col);
      var r1 = a.row, r2 = b.row;
      var rows = Math.abs(r2 - r1) + 1, cols = Math.abs(c2 - c1) + 1;
      if (a.col === b.col) {
        return fmt(t.colFrom, { c: a.col, a: Math.min(r1, r2), b: Math.max(r1, r2), n: t.cells(rows) }) + prefix;
      }
      if (r1 === r2) {
        return fmt(t.rowFrom, { r: r1, a: c1 <= c2 ? a.col : b.col, b: c1 <= c2 ? b.col : a.col, n: t.cells(cols) }) + prefix;
      }
      return fmt(t.rect, { a: a.code, b: b.code, c: t.cols(cols), r: t.rows(rows), n: t.cells(cols * rows) }) + prefix;
    }
    return '';
  }

  function criteriaText(str, lang) {
    var t = T[lang];
    var m = /^(>=|<=|<>|>|<|=)?\s*([\s\S]*)$/.exec(str);
    var op = m[1] || '=';
    var val = (m[2] || '').trim();
    var word = op === '>' ? t.critGreater : op === '>=' ? t.critGreaterEq : op === '<' ? t.critLess
      : op === '<=' ? t.critLessEq : op === '<>' ? t.critNot : t.critEq;
    var body;
    if (/^[0-9.+-]+$/.test(val)) body = val;
    else if (/\*$/.test(val) && val.length > 1) { word = t.critStarts; body = '"' + val.slice(0, -1) + '"'; }
    else if (/^\*/.test(val) && val.length > 1) { word = t.critEnds; body = '"' + val.slice(1) + '"'; }
    else if (/\*/.test(val)) { word = t.critContains; body = '"' + val.replace(/\*/g, '') + '"'; }
    else body = '"' + val + '"';
    return word + ' ' + body;
  }

  function describeValue(node, lang) {
    var t = T[lang];
    if (!node) return t.emptyArg;
    switch (node.type) {
      case 'range': return t.range + ' ' + node.code + ' — ' + rangeDetail(node, lang);
      case 'ref': return t.cell + ' ' + node.code + (node.sheet ? ' ' + t.sheetIn + ' ' + node.sheet : '');
      case 'colref': return t.range + ' ' + node.code + ' — ' + fmt(t.colFull, { c: node.col });
      case 'number': return t.number + ' ' + node.value;
      case 'string': return t.text + ' "' + node.value + '"';
      case 'bool': return node.value ? t.boolTrue : t.boolFalse;
      case 'call': return t.callResult(node.upper) + ' (' + node.code + ')';
      case 'binary': return (isCompare(node.op) ? t.cond : t.op) + ' ' + node.code;
      case 'percent': return t.percent + ' ' + node.code;
      case 'unary': return t.number + ' ' + node.code;
      case 'name': return t.nameRef + ' ' + node.code;
      case 'errorval': return t.errval + ' ' + node.code;
      case 'empty': return t.emptyArg;
      default: return node.code || '';
    }
  }

  function sideText(node, lang) {
    var t = T[lang];
    if (!node) return '';
    if (node.type === 'ref') return t.condSide.ref + ' ' + node.code;
    if (node.type === 'number') return t.condSide.num + ' ' + node.value;
    if (node.type === 'string') return t.condSide.str + ' "' + node.value + '"';
    if (node.type === 'call') return t.condSide.call + ' ' + node.upper;
    if (node.type === 'bool') return node.value ? t.boolTrue : t.boolFalse;
    if (node.type === 'binary') return ' (' + node.code + ')';
    return node.code;
  }

  function conditionText(node, lang) {
    var t = T[lang];
    if (!node) return t.emptyArg;
    if (node.type === 'binary' && isCompare(node.op)) {
      return sideText(node.left, lang) + ' ' + t.ops[node.op] + ' ' + sideText(node.right, lang);
    }
    if (node.type === 'call') return t.callResult(node.upper) + ' (' + node.code + ')';
    if (node.type === 'bool') return node.value ? t.boolTrue : t.boolFalse;
    return describeValue(node, lang);
  }

  /* ترتيب الحساب: قايمة جمل بالترتيب من جوّه لبرّه */
  function clauses(node, lang) {
    var t = T[lang];
    if (!node) return { label: '', parts: [] };
    if (node.type === 'binary' && !isCompare(node.op)) {
      var L = clauses(node.left, lang), R = clauses(node.right, lang);
      var tpl = t.calc[node.op] || ('{a} ' + node.op + ' {b}');
      var clause = fmt(tpl, { a: L.label, b: R.label });
      return { label: t.wholeFormula, parts: L.parts.concat(R.parts, [clause]) };
    }
    if (node.type === 'binary' && isCompare(node.op)) {
      return { label: sideText(node.left, lang) + ' ' + t.ops[node.op] + ' ' + sideText(node.right, lang), parts: [] };
    }
    return { label: describeValue(node, lang), parts: [] };
  }

  function roleFor(name, i, args, lang) {
    var fn = dict(lang)[name];
    if (!fn || !fn.args || !fn.args.length) {
      return (lang === 'en' ? T.en.argPrefix : T.ar.argPrefix) + ' ' + (i + 1);
    }
    var roles = fn.args;
    if (PAIR[name]) return roles[i % roles.length].r;
    if (name === 'SUMIFS') return i === 0 ? roles[0].r : roles[1 + ((i - 1) % 2)].r;
    if (name === 'CHOOSE') return i === 0 ? roles[0].r : roles[1].r;
    return (roles[i] || roles[roles.length - 1]).r;
  }

  function isCondArg(name, i) {
    var list = COND_ARG[name];
    return !!list && list.indexOf(i) >= 0;
  }

  function isCriteriaArg(name, i) {
    if (name === 'COUNTIF' || name === 'SUMIF' || name === 'AVERAGEIF') return i === 1;
    if (name === 'COUNTIFS' || name === 'SUMIFS') return i > 0 && i % 2 === (name === 'COUNTIFS' ? 1 : 0);
    return false;
  }

  function argValueText(name, i, arg, lang) {
    if (arg && arg.type === 'string' && isCriteriaArg(name, i)) return criteriaText(arg.value, lang);
    if (isCondArg(name, i)) return conditionText(arg, lang);
    return describeValue(arg, lang);
  }

  function collectCalls(node, depth, out) {
    if (!node) return out;
    if (node.type === 'call') {
      out.push({ node: node, depth: depth });
      node.args.forEach(function (a) { collectCalls(a, depth + 1, out); });
      return out;
    }
    if (node.type === 'binary') { collectCalls(node.left, depth, out); collectCalls(node.right, depth, out); return out; }
    if (node.type === 'unary' || node.type === 'percent') return collectCalls(node.arg, depth, out);
    return out;
  }

  function callInfo(call, lang) {
    var fn = dict(lang)[call.upper];
    if (!fn) return null;
    var args = call.args.map(function (a, i) {
      return roleFor(call.upper, i, call.args, lang) + ': ' + argValueText(call.upper, i, a, lang);
    });
    return { summary: fn.sum, args: args, res: fn.res, tip: fn.tip || '', unknown: false };
  }

  function unknownInfo() {
    return { summary: T.ar.unknownFn, args: [], res: '', tip: '', unknown: true };
  }

  function explain(input, lang, supported) {
    lang = lang === 'en' ? 'en' : 'ar';
    supported = supported || SS.SUPPORTED || null;
    var t = T[lang];
    var parsed = SS.parseFormula(input);
    if (!parsed.ok) return { ok: false, error: parsed.error === 'empty' ? t.empty : t.parse };

    var ast = parsed.ast;
    var calls = collectCalls(ast, 0, []);
    var unknown = [], unsupported = [];
    function isSupported(name) { return !supported || supported.indexOf(name) >= 0; }
    calls.forEach(function (c) {
      var nm = c.node.upper;
      if (!dict(lang)[nm]) { if (unknown.indexOf(nm) < 0) unknown.push(nm); }
      else if (!isSupported(nm)) { if (unsupported.indexOf(nm) < 0) unsupported.push(nm); }
    });

    function info(node) {
      if (!dict(lang)[node.upper]) return { summary: t.unknownFn, args: [], res: '', tip: '', unknown: true, kind: 'unknown' };
      if (!isSupported(node.upper)) return { summary: t.unsupportedFn, args: [], res: '', tip: '', unknown: true, kind: 'unsupported' };
      var i = callInfo(node, lang);
      return i || { summary: t.unknownFn, args: [], res: '', tip: '', unknown: true, kind: 'unknown' };
    }

    // steps: inside out
    var ordered = calls.slice().sort(function (a, b) {
      if (b.depth !== a.depth) return b.depth - a.depth;
      return a.node.start - b.node.start;
    });
    var steps = ordered.map(function (c) {
      var i = info(c.node);
      return {
        level: c.depth + 1, code: c.node.code, name: c.node.upper, unknown: !!i.unknown,
        text: i.summary, args: i.args
      };
    });

    var cl = clauses(ast, lang);
    if (ast.type !== 'call') {
      var line = cl.parts.length ? cl.parts.join(t.then) : cl.label;
      steps.push({ level: 1, code: parsed.formula.trim(), name: '', unknown: false, text: t.wholeFormula + ': ' + line, args: [] });
    }

    // headline
    var headline;
    if (ast.type === 'call') {
      var root = info(ast);
      if (root.unknown) {
        headline = root.kind === 'unsupported' ? t.unsupportedHead(ast.upper) : t.unknownHead(ast.upper);
      } else {
        var inner = [];
        calls.forEach(function (c) {
          if (c.depth > 0 && dict(lang)[c.node.upper] && isSupported(c.node.upper) && inner.indexOf(c.node.upper) < 0) inner.push(c.node.upper);
        });
        headline = root.summary + (inner.length ? t.inside(inner.join(lang === 'en' ? ', ' : '، ')) : '');
      }
    } else if (ast.type === 'binary' && isCompare(ast.op)) {
      headline = t.compareHead(cl.label);
    } else if (cl.parts.length) {
      headline = t.arithHead(cl.parts.join(t.then));
    } else {
      headline = t.arithHead(cl.label);
    }

    // result note
    var rootInfo = ast.type === 'call' ? info(ast) : null;
    var result = ast.type === 'call' ? (rootInfo.unknown ? (rootInfo.kind === 'unsupported' ? t.unsupportedNote : t.unknownRes) : rootInfo.res) : t.arithRes;
    var tip = rootInfo && !rootInfo.unknown ? rootInfo.tip : '';

    // parts
    var parts = [];
    function walk(node, depth, roleLabel) {
      if (!node) return;
      if (node.type === 'call') {
        var i = info(node);
        parts.push({
          depth: depth, code: node.code,
          label: (roleLabel ? roleLabel + ' — ' : '') + (lang === 'en' ? 'function ' : 'دالة ') + node.upper,
          text: i.summary, unknown: !!i.unknown
        });
        node.args.forEach(function (a, ai) {
          var role = roleFor(node.upper, ai, node.args, lang);
          if (a.type === 'call') { walk(a, depth + 1, role); return; }
          parts.push({ depth: depth + 1, code: a.code, label: role, text: argValueText(node.upper, ai, a, lang) });
        });
        return;
      }
      if (node.type === 'binary') {
        var own = clauses(node, lang);
        var txt = own.parts.length ? own.parts[own.parts.length - 1] : own.label;
        parts.push({ depth: depth, code: node.code, label: isCompare(node.op) ? t.cond : t.op, text: txt });
        walk(node.left, depth + 1);
        walk(node.right, depth + 1);
        return;
      }
      if (node.type === 'range') { parts.push({ depth: depth, code: node.code, label: t.range, text: rangeDetail(node, lang) }); return; }
      if (node.type === 'ref') { parts.push({ depth: depth, code: node.code, label: t.cell, text: describeValue(node, lang) }); return; }
    }
    walk(ast, 0, '');

    return {
      ok: true,
      formula: parsed.formula.trim(),
      headline: headline,
      result: result,
      tip: tip,
      steps: steps,
      parts: parts,
      unknown: unknown.concat(unsupported),
      unknownNote: unknown.length ? t.unknownNote : (unsupported.length ? t.unsupportedNote : '')
    };
  }

  root.SS = root.SS || {};
  root.SS.explain = explain;
})(window);
