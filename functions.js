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


  /* ---------- مساعدات للدوال الجديدة ---------- */
  function numArg(ctx, node) {
    var r = ctx.value(node);
    if (r && r.err) return { err: r.err };
    var n = ctx.toNum(r && r.range ? ctx.first(r) : r.v);
    if (n === null) return { err: '#VALUE!' };
    return { n: n };
  }
  function listOf(ctx, node) {
    var r = ctx.values(node);
    if (r.err) return { err: r.err };
    return { vals: r.vals };
  }
  function numsOf(vals) {
    var out = [];
    for (var i = 0; i < vals.length; i++) if (typeof vals[i] === 'number') out.push(vals[i]);
    return out;
  }
  function strOf(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return String(v);
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    return String(v);
  }
  function cmpCell(a, b) {
    var an = typeof a === 'number' ? a : (a === null || a === '' ? null : null);
    var bn = typeof b === 'number' ? b : null;
    if (an !== null && bn !== null) return an < bn ? -1 : an > bn ? 1 : 0;
    var as = strOf(a).trim().toLowerCase(), bs = strOf(b).trim().toLowerCase();
    return as < bs ? -1 : as > bs ? 1 : 0;
  }
  function sameCell(a, b) {
    if (typeof a === 'number' || typeof b === 'number') {
      var an = Number(a), bn = Number(b);
      if (!isNaN(an) && !isNaN(bn)) return an === bn;
    }
    return strOf(a).trim().toLowerCase() === strOf(b).trim().toLowerCase();
  }

  /* ---------- RANK ---------- */
  def({
    name: 'RANK',
    ar: {
      sum: 'بتجيب ترتيب الرقم وسط مجموعة أرقام: بتحسب كام رقم أكبر منه (أو أصغر منه لو الترتيب تصاعدي) وتزوّد واحد.',
      res: 'بترجع رقم صحيح: مرتبة الرقم. أعلى رقم ياخد 1.',
      tip: 'الرقم لازم يكون موجود في النطاق، وإلا ترجع #N/A. الوسيط التالت 0 أو فاضي = تنازلي، 1 = تصاعدي.',
      args: [{ r: 'الرقم المطلوب ترتيبه' }, { r: 'نطاق الأرقام' }, { r: 'نوع الترتيب (0 تنازلي / 1 تصاعدي)' }]
    },
    en: {
      sum: 'Gives the rank of a number inside a set of numbers: counts how many are bigger (or smaller for ascending) and adds one.',
      res: 'Returns a whole number: the rank. The highest number gets 1.',
      tip: 'The number must exist in the range, otherwise #N/A. Third argument 0 or empty means descending, 1 means ascending.',
      args: [{ r: 'Number to rank' }, { r: 'Range of numbers' }, { r: 'Order (0 descending / 1 ascending)' }]
    },
    calc: function (args, ctx) {
      if (args.length < 2) return { err: '#VALUE!' };
      var n = numArg(ctx, args[0]);
      if (n.err) return { err: n.err };
      var ref = listOf(ctx, args[1]);
      if (ref.err) return { err: ref.err };
      var nums = numsOf(ref.vals);
      if (!nums.length) return { err: '#N/A' };
      var found = false;
      for (var i = 0; i < nums.length; i++) if (nums[i] === n.n) { found = true; break; }
      if (!found) return { err: '#N/A' };
      var order = 0;
      if (args.length > 2) { var o = numArg(ctx, args[2]); if (o.err) return { err: o.err }; order = o.n; }
      var rank = 1;
      for (var j = 0; j < nums.length; j++) {
        if (order ? nums[j] < n.n : nums[j] > n.n) rank++;
      }
      return { v: rank };
    }
  });

  /* ---------- COUNTBLANK ---------- */
  def({
    name: 'COUNTBLANK',
    ar: {
      sum: 'بتعدّ الخلايا الفاضية في النطاق.',
      res: 'بترجع عدد صحيح: كام خلية فاضية.',
      tip: 'الخلية اللي فيها مسافة أو نص مش بتتحسب فاضية.',
      args: [{ r: 'النطاق' }]
    },
    en: {
      sum: 'Counts the empty cells in a range.',
      res: 'Returns a whole number: how many cells are empty.',
      tip: 'A cell holding a space or any text is not counted as empty.',
      args: [{ r: 'Range' }]
    },
    calc: function (args, ctx) {
      var ref = listOf(ctx, args[0]);
      if (ref.err) return { err: ref.err };
      var n = 0;
      for (var i = 0; i < ref.vals.length; i++) {
        var v = ref.vals[i];
        if (v === null || v === undefined || v === '') n++;
      }
      return { v: n };
    }
  });

  /* ---------- MEDIAN ---------- */
  def({
    name: 'MEDIAN',
    ar: {
      sum: 'بترجّع الرقم اللي في نص الأرقام بعد ترتيبها: الوسيط.',
      res: 'بترجع رقم: الوسيط. لو عدد الأرقام زوجي، بتاخد متوسط الرقمين اللي في النص.',
      tip: 'بتتجاهل النصوص والخلايا الفاضية. لو مفيش أرقام خالص ترجع #NUM!.',
      args: [{ r: 'الأرقام أو النطاق' }]
    },
    en: {
      sum: 'Returns the middle number once the numbers are sorted: the median.',
      res: 'Returns a number. With an even count it takes the average of the two middle numbers.',
      tip: 'Text and empty cells are ignored. With no numbers at all it returns #NUM!.',
      args: [{ r: 'Numbers or range' }]
    },
    calc: function (args, ctx) {
      var ref = listOf(ctx, args[0]);
      if (ref.err) return { err: ref.err };
      var nums = numsOf(ref.vals).slice().sort(function (a, b) { return a - b; });
      if (!nums.length) return { err: '#NUM!' };
      var mid = Math.floor(nums.length / 2);
      return { v: nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2 };
    }
  });

  /* ---------- LARGE ---------- */
  def({
    name: 'LARGE',
    ar: {
      sum: 'بترجّع الرقم رقم ك من الأكبر: الأول أكبر رقم، التاني اللي بعده، وهكذا.',
      res: 'بترجع رقم واحد.',
      tip: 'لو ك أكبر من عدد الأرقام ترجع #NUM!.',
      args: [{ r: 'النطاق' }, { r: 'الترتيب ك (1 = الأكبر)' }]
    },
    en: {
      sum: 'Returns the k-th largest number: 1 is the biggest, 2 the next one, and so on.',
      res: 'Returns one number.',
      tip: 'If k is larger than the count of numbers it returns #NUM!.',
      args: [{ r: 'Range' }, { r: 'k (1 = largest)' }]
    },
    calc: function (args, ctx) {
      if (args.length < 2) return { err: '#VALUE!' };
      var ref = listOf(ctx, args[0]);
      if (ref.err) return { err: ref.err };
      var k = numArg(ctx, args[1]);
      if (k.err) return { err: k.err };
      var nums = numsOf(ref.vals).slice().sort(function (a, b) { return b - a; });
      if (k.n < 1 || k.n > nums.length) return { err: '#NUM!' };
      return { v: nums[Math.trunc(k.n) - 1] };
    }
  });

  /* ---------- SMALL ---------- */
  def({
    name: 'SMALL',
    ar: {
      sum: 'بترجّع الرقم رقم ك من الأصغر: الأول أصغر رقم، التاني اللي بعده، وهكذا.',
      res: 'بترجع رقم واحد.',
      tip: 'لو ك أكبر من عدد الأرقام ترجع #NUM!.',
      args: [{ r: 'النطاق' }, { r: 'الترتيب ك (1 = الأصغر)' }]
    },
    en: {
      sum: 'Returns the k-th smallest number: 1 is the smallest, 2 the next one, and so on.',
      res: 'Returns one number.',
      tip: 'If k is larger than the count of numbers it returns #NUM!.',
      args: [{ r: 'Range' }, { r: 'k (1 = smallest)' }]
    },
    calc: function (args, ctx) {
      if (args.length < 2) return { err: '#VALUE!' };
      var ref = listOf(ctx, args[0]);
      if (ref.err) return { err: ref.err };
      var k = numArg(ctx, args[1]);
      if (k.err) return { err: k.err };
      var nums = numsOf(ref.vals).slice().sort(function (a, b) { return a - b; });
      if (k.n < 1 || k.n > nums.length) return { err: '#NUM!' };
      return { v: nums[Math.trunc(k.n) - 1] };
    }
  });

  /* ---------- ROUNDUP ---------- */
  def({
    name: 'ROUNDUP',
    ar: {
      sum: 'بتقرّب الرقم لفوق (بعيد عن الصفر) لعدد معيّن من الخانات العشرية.',
      res: 'بترجع رقم مقرّب لأعلى.',
      args: [{ r: 'الرقم' }, { r: 'عدد الخانات العشرية' }]
    },
    en: {
      sum: 'Rounds a number up, away from zero, to a set number of decimal places.',
      res: 'Returns the rounded-up number.',
      args: [{ r: 'Number' }, { r: 'Decimal places' }]
    },
    calc: function (args, ctx) {
      if (!args.length) return { err: '#VALUE!' };
      var n = numArg(ctx, args[0]);
      if (n.err) return { err: n.err };
      var d = 0;
      if (args.length > 1) { var dv = numArg(ctx, args[1]); if (dv.err) return { err: dv.err }; d = Math.trunc(dv.n); }
      var f = Math.pow(10, d);
      var x = n.n * f;
      return { v: (x >= 0 ? Math.ceil(x - 1e-9) : Math.floor(x + 1e-9)) / f };
    }
  });

  /* ---------- ROUNDDOWN ---------- */
  def({
    name: 'ROUNDDOWN',
    ar: {
      sum: 'بتقرّب الرقم لتحت (ناحية الصفر) لعدد معيّن من الخانات العشرية.',
      res: 'بترجع رقم مقرّب لأقل.',
      args: [{ r: 'الرقم' }, { r: 'عدد الخانات العشرية' }]
    },
    en: {
      sum: 'Rounds a number down, toward zero, to a set number of decimal places.',
      res: 'Returns the rounded-down number.',
      args: [{ r: 'Number' }, { r: 'Decimal places' }]
    },
    calc: function (args, ctx) {
      if (!args.length) return { err: '#VALUE!' };
      var n = numArg(ctx, args[0]);
      if (n.err) return { err: n.err };
      var d = 0;
      if (args.length > 1) { var dv = numArg(ctx, args[1]); if (dv.err) return { err: dv.err }; d = Math.trunc(dv.n); }
      var f = Math.pow(10, d);
      return { v: Math.trunc(n.n * f) / f };
    }
  });

  /* ---------- ABS ---------- */
  def({
    name: 'ABS',
    ar: {
      sum: 'بترجّع الرقم من غير إشارة: السالب يبقى موجب.',
      res: 'بترجع رقم موجب دايمًا.',
      args: [{ r: 'الرقم' }]
    },
    en: {
      sum: 'Returns the number without its sign: a negative becomes positive.',
      res: 'Always returns a positive number.',
      args: [{ r: 'Number' }]
    },
    calc: function (args, ctx) {
      if (!args.length) return { err: '#VALUE!' };
      var n = numArg(ctx, args[0]);
      if (n.err) return { err: n.err };
      return { v: Math.abs(n.n) };
    }
  });

  /* ---------- IFERROR ---------- */
  def({
    name: 'IFERROR',
    ar: {
      sum: 'بتجرّب حساب حاجة، ولو طلع منها خطأ بترجّع القيمة البديلة اللي انت حددتها بدل الخطأ.',
      res: 'بترجع نتيجة الحساب لو سليم، أو القيمة البديلة لو فيه خطأ.',
      tip: 'بنستخدمها عشان نخفي #DIV/0! في النسب: =IFERROR(COUNTIF(F2:F6,"ناجح")/COUNTA(F2:F6),"")',
      args: [{ r: 'الحساب اللي عايز تجربه' }, { r: 'القيمة البديلة لو حصل خطأ' }]
    },
    en: {
      sum: 'Tries a calculation and, if it produces an error, returns the fallback value you give instead.',
      res: 'Returns the calculation result when it is fine, or the fallback when there is an error.',
      tip: 'Use it to hide #DIV/0! in percentages: =IFERROR(COUNTIF(F2:F6,"ناجح")/COUNTA(F2:F6),"")',
      args: [{ r: 'Calculation to try' }, { r: 'Value when it fails' }]
    },
    calc: function (args, ctx) {
      if (args.length < 2) return { err: '#VALUE!' };
      var r = ctx.value(args[0]);
      if (r && r.err) return ctx.value(args[1]);
      return r;
    }
  });

  /* ---------- SUMPRODUCT ---------- */
  def({
    name: 'SUMPRODUCT',
    ar: {
      sum: 'بتضرب الأرقام في نفس المكان من كل نطاق، وتجمع نواتج الضرب كلها.',
      res: 'بترجع رقم واحد: مجموع النواتج.',
      tip: 'الأنطاق لازم تكون بنفس الطول. أي خلية نص بتتحسب صفر.',
      args: [{ r: 'النطاق الأول' }, { r: 'النطاق التاني أو أكتر' }]
    },
    en: {
      sum: 'Multiplies the numbers in the same position across the ranges, then adds all the products.',
      res: 'Returns one number: the sum of the products.',
      tip: 'Ranges must be the same length. Any text cell counts as zero.',
      args: [{ r: 'First range' }, { r: 'Second range, or more' }]
    },
    calc: function (args, ctx) {
      if (!args.length) return { err: '#VALUE!' };
      var arrs = [];
      for (var i = 0; i < args.length; i++) {
        var l = listOf(ctx, args[i]);
        if (l.err) return { err: l.err };
        arrs.push(l.vals);
      }
      var len = arrs[0].length;
      for (var k = 1; k < arrs.length; k++) len = Math.min(len, arrs[k].length);
      var total = 0;
      for (var j = 0; j < len; j++) {
        var prod = 1;
        for (var a = 0; a < arrs.length; a++) {
          var v = arrs[a][j];
          prod *= (typeof v === 'number' ? v : 0);
        }
        total += prod;
      }
      return { v: total };
    }
  });

  /* ---------- VLOOKUP ---------- */
  def({
    name: 'VLOOKUP',
    ar: {
      sum: 'بتدوّر على قيمة في أول عمود من جدول، وأول ما تلاقيها بترجّع القيمة اللي في نفس الصف من عمود تاني.',
      res: 'بترجع قيمة من صف واحد.',
      tip: 'لو مش لاقيها بترجع #N/A. الوسيط الرابع FALSE يعني تطابق بالظبط، TRUE يعني أقرب قيمة أقل.',
      args: [{ r: 'القيمة اللي بتدوّر عليها' }, { r: 'جدول البحث' }, { r: 'رقم العمود اللي هترجّعه' }, { r: 'تطابق بالظبط؟ (FALSE/TRUE)' }]
    },
    en: {
      sum: 'Looks for a value in the first column of a table and, once found, returns the value from the same row in another column.',
      res: 'Returns one value from one row.',
      tip: 'If not found it returns #N/A. Fourth argument FALSE means exact match, TRUE means the closest lower value.',
      args: [{ r: 'Value to look for' }, { r: 'Table to search' }, { r: 'Column number to return' }, { r: 'Exact match? (FALSE/TRUE)' }]
    },
    calc: function (args, ctx) {
      if (args.length < 3) return { err: '#VALUE!' };
      var lv = ctx.value(args[0]);
      if (lv && lv.err) return { err: lv.err };
      var look = lv && lv.range ? ctx.first(lv) : lv.v;
      var m = ctx.matrix(args[1]);
      if (m.err) return { err: m.err };
      if (!m.rows.length) return { err: '#N/A' };
      var ci = numArg(ctx, args[2]);
      if (ci.err) return { err: ci.err };
      var col = Math.trunc(ci.n);
      if (col < 1 || col > m.rows[0].length) return { err: '#REF!' };
      var approx = true;
      if (args.length > 3) {
        var av = ctx.value(args[3]);
        if (av && av.err) return { err: av.err };
        approx = ctx.truth(av && av.range ? ctx.first(av) : av.v);
      }
      var hit = null;
      for (var i = 0; i < m.rows.length; i++) {
        if (approx) {
          if (cmpCell(m.rows[i][0], look) <= 0) hit = m.rows[i];
          else break;
        } else if (sameCell(m.rows[i][0], look)) { hit = m.rows[i]; break; }
      }
      if (!hit) return { err: '#N/A' };
      return { v: hit[col - 1] };
    }
  });

  /* ---------- INDEX ---------- */
  def({
    name: 'INDEX',
    ar: {
      sum: 'بترجّع قيمة خلية معيّنة من نطاق: بتقولها رقم الصف ورقم العمود.',
      res: 'بترجع القيمة اللي في المكان ده.',
      tip: 'لو النطاق عمود واحد، رقم العمود مش محتاج تكتبه. الخروج بره النطاق يرجّع #REF!.',
      args: [{ r: 'النطاق' }, { r: 'رقم الصف' }, { r: 'رقم العمود (اختياري)' }]
    },
    en: {
      sum: 'Returns the value of one cell in a range: you give the row number and the column number.',
      res: 'Returns the value at that position.',
      tip: 'For a single column you can leave the column number out. Going outside the range gives #REF!.',
      args: [{ r: 'Range' }, { r: 'Row number' }, { r: 'Column number (optional)' }]
    },
    calc: function (args, ctx) {
      if (args.length < 2) return { err: '#VALUE!' };
      var m = ctx.matrix(args[0]);
      if (m.err) return { err: m.err };
      var rn = numArg(ctx, args[1]);
      if (rn.err) return { err: rn.err };
      var cn = 1;
      if (args.length > 2) { var c2 = numArg(ctx, args[2]); if (c2.err) return { err: c2.err }; cn = Math.trunc(c2.n); }
      var row = Math.trunc(rn.n);
      if (row < 1 || row > m.rows.length) return { err: '#REF!' };
      if (cn < 1 || cn > m.rows[0].length) return { err: '#REF!' };
      return { v: m.rows[row - 1][cn - 1] };
    }
  });

  /* ---------- MATCH ---------- */
  def({
    name: 'MATCH',
    ar: {
      sum: 'بتدوّر على قيمة في نطاق وترجّع مكانها: رقم الخلية جواه، مش القيمة نفسها.',
      res: 'بترجع رقم صحيح: موقع القيمة في النطاق.',
      tip: 'النوع 0 تطابق بالظبط، 1 أقرب قيمة أقل (النطاق مرتب تصاعدي)، -1 أقرب قيمة أكبر (تنازلي). لو مش لاقيها #N/A.',
      args: [{ r: 'القيمة اللي بتدوّر عليها' }, { r: 'النطاق' }, { r: 'نوع التطابق (0 / 1 / -1)' }]
    },
    en: {
      sum: 'Looks for a value inside a range and returns its position: the cell number within it, not the value itself.',
      res: 'Returns a whole number: the position of the value in the range.',
      tip: 'Type 0 is exact, 1 the closest lower (ascending range), -1 the closest higher (descending). Not found gives #N/A.',
      args: [{ r: 'Value to look for' }, { r: 'Range' }, { r: 'Match type (0 / 1 / -1)' }]
    },
    calc: function (args, ctx) {
      if (args.length < 2) return { err: '#VALUE!' };
      var lv = ctx.value(args[0]);
      if (lv && lv.err) return { err: lv.err };
      var look = lv && lv.range ? ctx.first(lv) : lv.v;
      var ref = listOf(ctx, args[1]);
      if (ref.err) return { err: ref.err };
      var type = 1;
      if (args.length > 2) { var tv = numArg(ctx, args[2]); if (tv.err) return { err: tv.err }; type = Math.trunc(tv.n); }
      var vals = ref.vals;
      if (type === 0) {
        for (var i = 0; i < vals.length; i++) if (sameCell(vals[i], look)) return { v: i + 1 };
        return { err: '#N/A' };
      }
      var best = -1;
      for (var j = 0; j < vals.length; j++) {
        var c = cmpCell(vals[j], look);
        if (type === 1) { if (c <= 0) best = j; else break; }
        else { if (c >= 0) best = j; else break; }
      }
      if (best < 0) return { err: '#N/A' };
      return { v: best + 1 };
    }
  });

  /* ---------- LEFT ---------- */
  def({
    name: 'LEFT',
    ar: {
      sum: 'بتاخد أول عدد معيّن من الحروف من أول النص.',
      res: 'بترجع نص قصير.',
      tip: 'لو مكتبتش العدد، بتاخد حرف واحد.',
      args: [{ r: 'النص' }, { r: 'عدد الحروف' }]
    },
    en: {
      sum: 'Takes a set number of characters from the start of the text.',
      res: 'Returns a shorter text.',
      tip: 'With no count it takes one character.',
      args: [{ r: 'Text' }, { r: 'Character count' }]
    },
    calc: function (args, ctx) {
      if (!args.length) return { err: '#VALUE!' };
      var tv = ctx.value(args[0]);
      if (tv && tv.err) return { err: tv.err };
      var s = strOf(tv && tv.range ? ctx.first(tv) : tv.v);
      var n = 1;
      if (args.length > 1) { var nv = numArg(ctx, args[1]); if (nv.err) return { err: nv.err }; n = Math.trunc(nv.n); }
      if (n < 0) return { err: '#VALUE!' };
      return { v: s.slice(0, n) };
    }
  });

  /* ---------- RIGHT ---------- */
  def({
    name: 'RIGHT',
    ar: {
      sum: 'بتاخد آخر عدد معيّن من الحروف من آخر النص.',
      res: 'بترجع نص قصير.',
      tip: 'لو مكتبتش العدد، بتاخد حرف واحد.',
      args: [{ r: 'النص' }, { r: 'عدد الحروف' }]
    },
    en: {
      sum: 'Takes a set number of characters from the end of the text.',
      res: 'Returns a shorter text.',
      tip: 'With no count it takes one character.',
      args: [{ r: 'Text' }, { r: 'Character count' }]
    },
    calc: function (args, ctx) {
      if (!args.length) return { err: '#VALUE!' };
      var tv = ctx.value(args[0]);
      if (tv && tv.err) return { err: tv.err };
      var s = strOf(tv && tv.range ? ctx.first(tv) : tv.v);
      var n = 1;
      if (args.length > 1) { var nv = numArg(ctx, args[1]); if (nv.err) return { err: nv.err }; n = Math.trunc(nv.n); }
      if (n < 0) return { err: '#VALUE!' };
      return { v: n === 0 ? '' : s.slice(Math.max(0, s.length - n)) };
    }
  });

  /* ---------- MID ---------- */
  def({
    name: 'MID',
    ar: {
      sum: 'بتاخد جزء من نص: بتبدأ من حرف معيّن وتاخد عدد معيّن من الحروف.',
      res: 'بترجع الجزء المطلوب من النص.',
      tip: 'ترقيم الحروف يبدأ من 1. لو البداية أكبر من طول النص ترجع نص فاضي.',
      args: [{ r: 'النص' }, { r: 'حرف البداية' }, { r: 'عدد الحروف' }]
    },
    en: {
      sum: 'Takes a piece of a text: starts at a given character and takes a given number of characters.',
      res: 'Returns that piece of the text.',
      tip: 'Characters are numbered from 1. A start past the end gives an empty text.',
      args: [{ r: 'Text' }, { r: 'Start character' }, { r: 'Character count' }]
    },
    calc: function (args, ctx) {
      if (args.length < 3) return { err: '#VALUE!' };
      var tv = ctx.value(args[0]);
      if (tv && tv.err) return { err: tv.err };
      var s = strOf(tv && tv.range ? ctx.first(tv) : tv.v);
      var sv = numArg(ctx, args[1]);
      if (sv.err) return { err: sv.err };
      var nv = numArg(ctx, args[2]);
      if (nv.err) return { err: nv.err };
      var start = Math.trunc(sv.n), len = Math.trunc(nv.n);
      if (start < 1 || len < 0) return { err: '#VALUE!' };
      return { v: s.substr(start - 1, len) };
    }
  });

  /* ---------- TRIM ---------- */
  def({
    name: 'TRIM',
    ar: {
      sum: 'بتشيل المسافات الزيادة من النص: من الأول ومن الآخر، وتخلي مسافة واحدة بين الكلمات.',
      res: 'بترجع النص نضيف.',
      args: [{ r: 'النص' }]
    },
    en: {
      sum: 'Removes extra spaces from text: from both ends, and keeps a single space between words.',
      res: 'Returns the cleaned text.',
      args: [{ r: 'Text' }]
    },
    calc: function (args, ctx) {
      if (!args.length) return { err: '#VALUE!' };
      var tv = ctx.value(args[0]);
      if (tv && tv.err) return { err: tv.err };
      var s = strOf(tv && tv.range ? ctx.first(tv) : tv.v);
      return { v: s.replace(/\s+/g, ' ').trim() };
    }
  });

  /* ---------- TEXT ---------- */
  def({
    name: 'TEXT',
    ar: {
      sum: 'بتحوّل الرقم لنص بشكل معيّن: عدد صحيح، خانات عشرية، فاصلة ألوف، أو نسبة مئوية.',
      res: 'بترجع نص جاهز للعرض.',
      tip: 'الصيغ المدعومة: 0 و 0.0 و 0.00 و #,##0 و #,##0.00 و 0%. صيغ التواريخ لسه مش مدعومة وترجع #VALUE!.',
      args: [{ r: 'الرقم' }, { r: 'الصيغة كنص' }]
    },
    en: {
      sum: 'Turns a number into text in a chosen shape: whole number, decimals, thousands separator, or percent.',
      res: 'Returns text ready to display.',
      tip: 'Supported formats: 0, 0.0, 0.00, #,##0, #,##0.00 and 0%. Date formats are not supported yet and return #VALUE!.',
      args: [{ r: 'Number' }, { r: 'Format as text' }]
    },
    calc: function (args, ctx) {
      if (args.length < 2) return { err: '#VALUE!' };
      var n = numArg(ctx, args[0]);
      if (n.err) return { err: n.err };
      var fv = ctx.value(args[1]);
      if (fv && fv.err) return { err: fv.err };
      var f = strOf(fv && fv.range ? ctx.first(fv) : fv.v).trim();
      var v = n.n;
      function fixed(x, d) {
        var s = Math.abs(x).toFixed(d);
        var parts = s.split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        return (x < 0 ? '-' : '') + parts.join('.');
      }
      switch (f) {
        case '0': return { v: String(Math.round(v)) };
        case '0.0': return { v: v.toFixed(1) };
        case '0.00': return { v: v.toFixed(2) };
        case '#,##0': return { v: fixed(Math.round(v), 0) };
        case '#,##0.00': return { v: fixed(v, 2) };
        case '0%': return { v: (v * 100).toFixed(0) + '%' };
        default: return { err: '#VALUE!' };
      }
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
