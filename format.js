/* الشيت الذكي — طبقة التنسيق (منفصلة تمامًا عن الحساب)
   هنا بس: قوالب الجداول، وحدود/ألوان/خطوط الخلايا.
   محرّك الحساب (eval.js) ومكتبة الدوال (functions.js) مش عارفين حاجة عن الشكل. */
(function (root) {
  'use strict';
  var SS = root.SS = root.SS || {};

  SS.FORMAT = {
    templates: [
      { id: 'plain', ar: 'بسيط', en: 'Plain' },
      { id: 'band', ar: 'جدول مخطط', en: 'Banded table' },
      { id: 'frame', ar: 'إطار مزدوج', en: 'Double frame' },
      { id: 'ledger', ar: 'دفتر كنترول', en: 'Control ledger' }
    ],

    /* تطبيق قالب على الجدول: بيغيّر data-tpl والـCSS بيتصرّف */
    apply: function (tableEl, id) {
      if (!tableEl) return;
      tableEl.setAttribute('data-tpl', id || 'plain');
    },

    /* تنسيق خلية واحدة — الأساس لأدوات الحدود والألوان والخطوط بعدين */
    setCellStyle: function (store, addr, style) {
      if (!store) return;
      if (!style || !Object.keys(style).length) delete store[addr];
      else store[addr] = style;
      return store;
    },

    /* تحويل وصف التنسيق لـCSS جاهز */
    styleToCss: function (style) {
      if (!style) return '';
      var out = [];
      if (style.bg) out.push('background:' + style.bg);
      if (style.color) out.push('color:' + style.color);
      if (style.bold) out.push('font-weight:700');
      if (style.italic) out.push('font-style:italic');
      if (style.size) out.push('font-size:' + style.size + 'px');
      if (style.align) out.push('text-align:' + style.align);
      if (style.border) out.push('border:1px solid ' + style.border);
      if (style.frame === 'double') out.push('outline:3px double ' + (style.color || '#217346') + ';outline-offset:-3px');
      if (style.frame === 'thick') out.push('outline:2px solid ' + (style.color || '#217346') + ';outline-offset:-2px');
      return out.join(';');
    },

    /* تنسيقات جاهزة للاستخدام السريع */
    presets: {
      header: { bg: '#eaf3ec', bold: true, color: '#12452a' },
      total: { bg: '#fff8e1', bold: true },
      alert: { bg: '#fdeaea', color: '#8c2b20', bold: true },
      boxed: { border: '#217346', frame: 'thick' }
    }
  };
})(window);
