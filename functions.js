/* الشيت الذكي — مكتبة الدوال
   كل دالة بتتعرّف في مكان واحد: نص الشرح (عربي/إنجليزي) + طريقة الحساب.
   عشان تضيف دالة جديدة: ضيف def({...}) هنا بس، وهتبقى مدعومة ومتشرحة تلقائيًا.
   ملاحظة: قاموس fn-ar.js / fn-en.js فيه نصوص دوال إكسل التانية (لسه مش متاحة)،
   وبتستخدم بس عشان التطبيق يقول «معروفة عندي بس مش متاحة في النسخة دي». */
(function (root) {
  'use strict';
  var SS = root.SS = root.SS || {};
  SS.FUNCS = {};

  function def(spec) {
    if (!spec || !spec.name) return;
    SS.FUNCS[spec.name] = spec;
  }

  /* ---------- مطابقة الشرط (COUNTIF / SUMIF / AVERAGEIF / COUNTIFS) ---------- */
  function parseCrit(v) {
    var s = (v === null || v === undefined) ? '' : String(v);
    var m = /^(>=|<=|<>|>|<|=)?\s*([\s\S]*)$/.exec(s);
    var op = m[1] || '=';
    var raw = m[2].trim();
    var num = /^-?[0-9]+(\.[0-9]+)?$/.test(raw) ? parseFloat(raw) : null;
    return { op: op, raw: raw, num: num, empty: raw === '' };
  }

  function wildcardToRe(w) {
    var esc = w.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
    return new RegExp('^' + esc + '$');
  }

  function matchCrit(cellVal, crit) {
    var isEmpty = cellVal === null || cellVal === undefined || cellVal === '';
    if (crit.empty) return crit.op === '<>' ? !isEmpty : isEmpty;
    if (crit.num !== null) {
      if (typeof cellVal !== 'number') return crit.op === '<>';
      var n = cellVal, k = crit.num;
      switch (crit.op) {
        case '>': return n > k;
        case '<': return n < k;
        case '>=': return n >= k;
        case '<=': return n <= k;
        case '<>': return n !== k;
        default: return n === k;
      }
    }
    var s = isEmpty ? '' : String(cellVal).trim().toLowerCase();
    var v = crit.raw.toLowerCase();
    var eq;
    if (/[*?]/.test(v)) eq = wildcardToRe(v).test(s);
    else eq = s === v;
    switch (crit.op) {
      case '<>': return !eq;
      case '>': return s > v;
      case '<': return s < v;
      case '>=': return s >= v;
      case '<=': return s <= v;
      default: return eq;
    }
  }

  function critOf(ctx, node) {
    var r = ctx.value(node);
    if (r && r.err) return { err: r.err };
    return { crit: parseCrit(r && r.range ? ctx.first(r) : r.v) };
  }

  /* ---------- SUM ---------- */
  def({
    name: 'SUM',
    ar: {
      sum: 'بتجمع كل الأرقام اللي تحدّدها: أرقام مكتوبة، خلايا، أو نطاقات.',
      res: 'بترجع رقم واحد هو مجموع الأرقام. الخلايا الفاضية والنصوص بتتجاهلها.',
      tip: 'لو ظهر خطأ #VALUE! يبقى جوّه النطاق خلية فيها نص.',
      args: [{ r: 'الأرقام أو النطاق المطلوب جمعه' }]
    },
    en: {
      sum: 'Adds up every number you give it: typed numbers, cells or ranges.',
      res: 'Returns one number: the total. Empty cells and text are ignored.',
      tip: 'A #VALUE! error means a cell inside the range holds text.',
      args: [{ r: 'Numbers or the range to add up' }]
    },
    calc: function (args, ctx) {
      var got = ctx.numbers(args);
      if (got.err) return { err: got.err };
      var s = 0;
      for (var i = 0; i < got.nums.length; i++) s += got.nums[i];
      return { v: s };
    }
  });

  /* ---------- AVERAGE ---------- */
  def({
    name: 'AVERAGE',
    ar: {
      sum: 'بتحسب المتوسط الحسابي: مجموع الأرقام ÷ عددها.',
      res: 'بترجع رقم هو المتوسط. الخلايا الفاضية والنصوص مش بتتحسب في العدد.',
      tip: 'لو مفيش أي رقم في النطاق بترجع خطأ #DIV/0!.',
      args: [{ r: 'الأرقام أو النطاق' }]
    },
    en: {
      sum: 'Calculates the arithmetic mean: the total of the numbers divided by how many there are.',
      res: 'Returns a number: the average. Empty cells and text are not counted.',
      tip: 'With no numbers at all it returns #DIV/0!.',
      args: [{ r: 'Numbers or the range' }]
    },
    calc: function (args, ctx) {
      var got = ctx.numbers(args);
      if (got.err) return { err: got.err };
      if (!got.nums.length) return { err: '#DIV/0!' };
      var t = 0;
      for (var i = 0; i < got.nums.length; i++) t += got.nums[i];
      return { v: t / got.nums.length };
    }
  });

  /* ---------- MIN ---------- */
  def({
    name: 'MIN',
    ar: {
      sum: 'بترجّع أصغر رقم في النطاق.',
      res: 'بترجع أصغر قيمة رقمية. النصوص والفاضي مش بتتحسب.',
      args: [{ r: 'الأرقام أو النطاق' }]
    },
    en: {
      sum: 'Returns the smallest number in the range.',
      res: 'Returns the lowest numeric value. Text and empty cells are ignored.',
      args: [{ r: 'Numbers or range' }]
    },
    calc: function (args, ctx) {
      var got = ctx.numbers(args);
      if (got.err) return { err: got.err };
      if (!got.nums.length) return { v: 0 };
      return { v: Math.min.apply(null, got.nums) };
    }
  });

  /* ---------- MAX ---------- */
  def({
    name: 'MAX',
    ar: {
      sum: 'بترجّع أكبر رقم في النطاق.',
      res: 'بترجع أكبر قيمة رقمية. النصوص والفاضي مش بتتحسب.',
      args: [{ r: 'الأرقام أو النطاق' }]
    },
    en: {
      sum: 'Returns the largest number in the range.',
      res: 'Returns the highest numeric value. Text and empty cells are ignored.',
      args: [{ r: 'Numbers or range' }]
    },
    calc: function (args, ctx) {
      var got = ctx.numbers(args);
      if (got.err) return { err: got.err };
      if (!got.nums.length) return { v: 0 };
      return { v: Math.max.apply(null, got.nums) };
    }
  });

  /* ---------- COUNT ---------- */
  def({
    name: 'COUNT',
    ar: {
      sum: 'بتعدّ الخلايا اللي فيها أرقام بس.',
      res: 'بترجع عدد صحيح. النصوص والخلايا الفاضية مش بتتعدّ.',
      args: [{ r: 'النطاق أو القيم المطلوب عدّها' }]
    },
    en: {
      sum: 'Counts the cells that contain numbers only.',
      res: 'Returns a whole number. Text and empty cells are not counted.',
      args: [{ r: 'Range or values to count' }]
    },
    calc: function (args, ctx) {
      var got = ctx.numbers(args);
      if (got.err) return { err: got.err };
      return { v: got.nums.length };
    }
  });

  /* ---------- IF ---------- */
  def({
    name: 'IF',
    ar: {
      sum: 'بتفحص شرط: لو صح ترجع حاجة، ولو غلط ترجع حاجة تانية.',
      res: 'بترجع واحدة من القيمتين اللي حددتها، حسب نتيجة الشرط.',
      tip: 'لو سبت القيمة التالتة فاضية، هترجع FALSE.',
      args: [{ r: 'الشرط' }, { r: 'القيمة لو الشرط اتحقّق' }, { r: 'القيمة لو الشرط ما اتحقّقش (اختياري)' }]
    },
    en: {
      sum: 'Tests a condition: returns one value when it is true and another when it is false.',
      res: 'Returns one of the two values you supplied, depending on the test.',
      tip: 'If you leave the third value out it returns FALSE.',
      args: [{ r: 'Condition' }, { r: 'Value when true' }, { r: 'Value when false (optional)' }]
    },
    calc: function (args, ctx) {
      if (args.length < 2) return { err: '#VALUE!' };
      var cond = ctx.value(args[0]);
      if (cond && cond.err) return cond;
      var truthy = ctx.truth(cond && cond.range ? ctx.first(cond) : cond.v);
      var branch = truthy ? args[1] : (args.length > 2 ? args[2] : { type: 'bool', value: false });
      var picked = ctx.value(branch);
      if (picked && picked.err) return picked;
      if (picked && picked.range) return { err: '#VALUE!' };
      return picked;
    }
  });

  /* ---------- ROUND ---------- */
  def({
    name: 'ROUND',
    ar: {
      sum: 'بتقرّب الرقم لعدد معيّن من الخانات العشرية، بالنظام العادي.',
      res: 'بترجع رقم مقرّب. عدد الخانات 0 يبقى تقريب لعدد صحيح.',
      args: [{ r: 'الرقم أو الخلية' }, { r: 'عدد الخانات العشرية' }]
    },
    en: {
      sum: 'Rounds a number to a given number of decimal places, the usual way.',
      res: 'Returns the rounded number. Zero decimals rounds to a whole number.',
      args: [{ r: 'Number or cell' }, { r: 'Decimal places' }]
    },
    calc: function (args, ctx) {
      if (!args.length) return { err: '#VALUE!' };
      var nv = ctx.value(args[0]);
      if (nv && nv.err) return nv;
      var num = ctx.toNum(nv.v);
      if (num === null) return { err: '#VALUE!' };
      var dv = args.length > 1 ? ctx.value(args[1]) : { v: 0 };
      if (dv && dv.err) return dv;
      var d = Math.trunc(ctx.toNum(dv.v) || 0);
      var f = Math.pow(10, d);
      return { v: Math.round((num + (num >= 0 ? 1e-12 : -1e-12)) * f) / f };
    }
  });

  /* ---------- COUNTIF ---------- */
  def({
    name: 'COUNTIF',
    ar: {
      sum: 'بتعدّ الخلايا اللي بتحقق شرط واحد: بتلف على النطاق وتشوف كل خلية، وتزوّد العدد لو الشرط اتحقّق.',
      res: 'بترجع عدد صحيح: كام خلية طابقت الشرط. الخلايا الفاضية بتتحسب لو الشرط نفسه فاضي.',
      tip: 'الشرط ممكن يكون نص زي "ناجح"، أو رقم زي 40، أو مقارنة زي ">=40"، أو فيه * و? للتطابق الجزئي.',
      args: [{ r: 'النطاق اللي هنعدّ فيه' }, { r: 'الشرط' }]
    },
    en: {
      sum: 'Counts the cells that match one condition: it walks the range, checks every cell and adds one for each match.',
      res: 'Returns a whole number: how many cells matched. Empty cells match an empty condition.',
      tip: 'The condition can be text like "ناجح", a number like 40, a comparison like ">=40", or use * and ? for partial matches.',
      args: [{ r: 'Range to count in' }, { r: 'Condition' }]
    },
    calc: function (args, ctx) {
      if (args.length < 2) return { err: '#VALUE!' };
      var rg = ctx.values(args[0]);
      if (rg.err) return { err: rg.err };
      var c = critOf(ctx, args[1]);
      if (c.err) return { err: c.err };
      var n = 0;
      for (var i = 0; i < rg.vals.length; i++) if (matchCrit(rg.vals[i], c.crit)) n++;
      return { v: n };
    }
  });

  /* ---------- SUMIF ---------- */
  def({
    name: 'SUMIF',
    ar: {
      sum: 'بتجمع الأرقام اللي في نطاق تاني، بس للخلايا اللي بتطابق شرط في نطاق الفحص.',
      res: 'بترجع مجموع القيم المطابقة. لو مفيش ولا خلية طابقت بترجع 0.',
      tip: 'لو مشيت نطاق الجمع فاضي، بتجمع نفس نطاق الفحص.',
      args: [{ r: 'نطاق الفحص' }, { r: 'الشرط' }, { r: 'نطاق القيم اللي هتتجمع (اختياري)' }]
    },
    en: {
      sum: 'Adds the numbers in another range, but only for the cells that match a condition in the checked range.',
      res: 'Returns the total of the matching values. No match means 0.',
      tip: 'If you leave the sum range out, it adds the checked range itself.',
      args: [{ r: 'Range to check' }, { r: 'Condition' }, { r: 'Range to add (optional)' }]
    },
    calc: function (args, ctx) {
      if (args.length < 2) return { err: '#VALUE!' };
      var rg = ctx.values(args[0]);
      if (rg.err) return { err: rg.err };
      var sr = args.length > 2 ? ctx.values(args[2]) : rg;
      if (sr.err) return { err: sr.err };
      var c = critOf(ctx, args[1]);
      if (c.err) return { err: c.err };
      var total = 0;
      for (var i = 0; i < rg.vals.length; i++) {
        if (!matchCrit(rg.vals[i], c.crit)) continue;
        var v = sr.vals[i];
        if (typeof v === 'number') total += v;
      }
      return { v: total };
    }
  });

  /* ---------- AVERAGEIF ---------- */
  def({
    name: 'AVERAGEIF',
    ar: {
      sum: 'بتجيب متوسط الأرقام اللي بتطابق شرط: بتجمع القيم المطابقة وتقسم على عددها.',
      res: 'بترجع متوسط القيم المطابقة.',
      tip: 'لو مفيش ولا خلية طابقت شرط، بترجع خطأ #DIV/0!.',
      args: [{ r: 'نطاق الفحص' }, { r: 'الشرط' }, { r: 'نطاق القيم اللي هتتحسب (اختياري)' }]
    },
    en: {
      sum: 'Averages the numbers that match a condition: adds the matching values and divides by how many there are.',
      res: 'Returns the average of the matching values.',
      tip: 'With no matching cell it returns #DIV/0!.',
      args: [{ r: 'Range to check' }, { r: 'Condition' }, { r: 'Range to average (optional)' }]
    },
    calc: function (args, ctx) {
      if (args.length < 2) return { err: '#VALUE!' };
      var rg = ctx.values(args[0]);
      if (rg.err) return { err: rg.err };
      var sr = args.length > 2 ? ctx.values(args[2]) : rg;
      if (sr.err) return { err: sr.err };
      var c = critOf(ctx, args[1]);
      if (c.err) return { err: c.err };
      var total = 0, n = 0;
      for (var i = 0; i < rg.vals.length; i++) {
        if (!matchCrit(rg.vals[i], c.crit)) continue;
        var v = sr.vals[i];
        if (typeof v === 'number') { total += v; n++; }
      }
      if (!n) return { err: '#DIV/0!' };
      return { v: total / n };
    }
  });

  /* ---------- COUNTIFS ---------- */
  def({
    name: 'COUNTIFS',
    ar: {
      sum: 'بتعدّ الخلايا اللي بتحقق كل الشروط مع بعض: كل شرط ليه نطاقه، والخلية بتتحسب بس لو طابقت الشرط بتاعها في كل الأزواج.',
      res: 'بترجع عدد صحيح: كام خلية طابقت كل الشروط.',
      tip: 'الأنطاق لازم تكون بنفس الطول. مثال: =COUNTIFS(F2:F6,"ناجح",D2:D6,">40")',
      args: [{ r: 'النطاق' }, { r: 'الشرط' }]
    },
    en: {
      sum: 'Counts the cells that match every condition at once: each condition has its own range, and a cell counts only when it matches its pair in all pairs.',
      res: 'Returns a whole number: how many cells matched every condition.',
      tip: 'The ranges should be the same length. Example: =COUNTIFS(F2:F6,"ناجح",D2:D6,">40")',
      args: [{ r: 'Range' }, { r: 'Condition' }]
    },
    calc: function (args, ctx) {
      if (args.length < 2 || args.length % 2 !== 0) return { err: '#VALUE!' };
      var ranges = [], crits = [], i;
      for (i = 0; i < args.length; i += 2) {
        var rg = ctx.values(args[i]);
        if (rg.err) return { err: rg.err };
        var c = critOf(ctx, args[i + 1]);
        if (c.err) return { err: c.err };
        ranges.push(rg.vals);
        crits.push(c.crit);
      }
      var len = ranges[0].length;
      for (i = 1; i < ranges.length; i++) len = Math.min(len, ranges[i].length);
      var n = 0;
      for (i = 0; i < len; i++) {
        var all = true;
        for (var j = 0; j < ranges.length; j++) {
          if (!matchCrit(ranges[j][i], crits[j])) { all = false; break; }
        }
        if (all) n++;
      }
      return { v: n };
    }
  });

  /* ---------- COUNTA ---------- */
  def({
    name: 'COUNTA',
    ar: {
      sum: 'بتعدّ كل الخلايا اللي فيها أي حاجة: أرقام أو نصوص. بتتجاهل الفاضي بس.',
      res: 'بترجع عدد صحيح: كام خلية مش فاضية.',
      tip: 'بنستخدمها عشان نحسب نسبة مئوية: عدد الناجحين ÷ عدد الطلاب.',
      args: [{ r: 'النطاق أو القيم المطلوب عدّها' }]
    },
    en: {
      sum: 'Counts every cell that holds anything: numbers or text. Only empty cells are skipped.',
      res: 'Returns a whole number: how many cells are not empty.',
      tip: 'Use it for a percentage: how many passed divided by how many students.',
      args: [{ r: 'Range or values to count' }]
    },
    calc: function (args, ctx) {
      var rg = ctx.values(args[0]);
      if (rg.err) return { err: rg.err };
      var n = 0;
      for (var i = 0; i < rg.vals.length; i++) {
        var v = rg.vals[i];
        if (v !== null && v !== undefined && v !== '') n++;
      }
      return { v: n };
    }
  });

  /* ---- نصوص الدوال المعروفة (المتاحة واللي لسه) ---- */
  SS.FUNCS_TEXT = { ar: {}, en: {} };
  Object.keys(SS.FUNCS).forEach(function (n) {
    SS.FUNCS_TEXT.ar[n] = SS.FUNCS[n].ar;
    SS.FUNCS_TEXT.en[n] = SS.FUNCS[n].en;
  });
  ['ar', 'en'].forEach(function (lang) {
    var bank = lang === 'en' ? (SS.FN_EN || {}) : (SS.FN_AR || {});
    Object.keys(bank).forEach(function (n) {
      if (!SS.FUNCS_TEXT[lang][n]) SS.FUNCS_TEXT[lang][n] = bank[n];
    });
  });
  SS.SUPPORTED = Object.keys(SS.FUNCS);
})(window);
