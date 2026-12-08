/* الشيت الذكي — تصدير واستيراد
   تصدير .xlsx بيفتح في إكسل (المعادلات جوّاه معادلات حقيقية)
   تصدير .json نسخة كاملة ترجع زي ما هي
   استيراد: .json / .csv / .xlsx اللي التطبيق نفسه صدّره
   كل حاجة من غير مكتبات برّه، وبتشتغل أوفلاين. */
(function (root) {
  'use strict';
  var SS = root.SS = root.SS || {};

  /* ---------- CRC32 ---------- */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function utf8(str) {
    if (root.TextEncoder) return new root.TextEncoder().encode(str);
    var s = unescape(encodeURIComponent(str));
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  /* ---------- ZIP (store, من غير ضغط) ---------- */
  function zipStore(files) {
    var parts = [], central = [], offset = 0;
    var dosTime = 0, dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;
    for (var i = 0; i < files.length; i++) {
      var nameBytes = utf8(files[i].name);
      var data = files[i].data;
      var crc = crc32(data);
      var head = new Uint8Array(30 + nameBytes.length);
      var dv = new DataView(head.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0x0800, true);      // UTF-8 names
      dv.setUint16(8, 0, true);           // store
      dv.setUint16(10, dosTime, true);
      dv.setUint16(12, dosDate, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, nameBytes.length, true);
      dv.setUint16(28, 0, true);
      head.set(nameBytes, 30);
      parts.push(head, data);

      var cen = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(cen.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cen.set(nameBytes, 46);
      central.push(cen);

      offset += head.length + data.length;
    }
    var cenSize = 0;
    for (var j = 0; j < central.length; j++) cenSize += central[j].length;
    var end = new Uint8Array(22);
    var ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cenSize, true);
    ev.setUint32(16, offset, true);
    var all = parts.concat(central, [end]);
    var total = 0;
    for (var k = 0; k < all.length; k++) total += all[k].length;
    var out = new Uint8Array(total);
    var pos = 0;
    for (var m = 0; m < all.length; m++) { out.set(all[m], pos); pos += all[m].length; }
    return out;
  }

  /* ---------- أدوات ---------- */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function colLetter(c) {
    var s = '';
    while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); }
    return s;
  }
  function colNum(letters) {
    var n = 0;
    for (var i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
    return n;
  }
  function blob(bytes, mime) {
    return new Blob([bytes], { type: mime });
  }

  /* ---------- XLSX ---------- */
  function sheetXml(cells) {
    var byRow = {};
    var maxR = 0, maxC = 0;
    for (var i = 0; i < cells.length; i++) {
      var cl = cells[i];
      if (cl.r > maxR) maxR = cl.r;
      if (cl.c > maxC) maxC = cl.c;
      if (!byRow[cl.r]) byRow[cl.r] = [];
      byRow[cl.r].push(cl);
    }
    var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    x += '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
    x += '<cols><col min="1" max="' + Math.max(maxC, 1) + '" width="14" customWidth="1"/></cols>';
    x += '<sheetData>';
    for (var r = 1; r <= maxR; r++) {
      if (!byRow[r]) continue;
      var rowCells = byRow[r].sort(function (a, b) { return a.c - b.c; });
      x += '<row r="' + r + '">';
      for (var j = 0; j < rowCells.length; j++) {
        var cell = rowCells[j];
        var ref = colLetter(cell.c) + r;
        var style = cell.pct ? ' s="1"' : '';
        if (cell.formula) {
          var f = String(cell.formula).replace(/^=/, '');
          x += '<c r="' + ref + '"' + style + '><f>' + esc(f) + '</f>';
          if (typeof cell.value === 'number' && isFinite(cell.value)) x += '<v>' + cell.value + '</v>';
          x += '</c>';
        } else if (typeof cell.value === 'number' && isFinite(cell.value) && !cell.text) {
          x += '<c r="' + ref + '"' + style + '><v>' + cell.value + '</v></c>';
        } else {
          var txt = cell.text != null ? cell.text : (cell.value == null ? '' : String(cell.value));
          if (txt === '') continue;
          x += '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + esc(txt) + '</t></is></c>';
        }
      }
      x += '</row>';
    }
    x += '</sheetData></worksheet>';
    return x;
  }

  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>'
    + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
    + '<borders count="1"><border/></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    + '<xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>'
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
    + '</styleSheet>';

  function buildXlsx(cells, sheetName) {
    var files = [
      { name: '[Content_Types].xml', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        + '<Default Extension="xml" ContentType="application/xml"/>'
        + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        + '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
        + '</Types>') },
      { name: '_rels/.rels', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        + '</Relationships>') },
      { name: 'xl/workbook.xml', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        + '<sheets><sheet name="' + esc(sheetName || 'Sheet1') + '" sheetId="1" r:id="rId1"/></sheets>'
        + '<calcPr calcId="0" fullCalcOnLoad="1"/>'
        + '</workbook>') },
      { name: 'xl/_rels/workbook.xml.rels', data: utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
        + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
        + '</Relationships>') },
      { name: 'xl/styles.xml', data: utf8(STYLES) },
      { name: 'xl/worksheets/sheet1.xml', data: utf8(sheetXml(cells)) }
    ];
    return blob(zipStore(files), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  /* ---------- JSON / CSV ---------- */
  function buildJson(payload) {
    return blob(utf8(JSON.stringify(payload)), 'application/json');
  }

  function buildCsv(cells) {
    var byRow = {}, maxR = 0, maxC = 0;
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      if (c.r > maxR) maxR = c.r;
      if (c.c > maxC) maxC = c.c;
      if (!byRow[c.r]) byRow[c.r] = {};
      byRow[c.r][c.c] = c.text != null ? c.text : (c.value == null ? '' : String(c.value));
    }
    var lines = [];
    for (var r = 1; r <= maxR; r++) {
      var row = [];
      for (var cc = 1; cc <= maxC; cc++) {
        var v = byRow[r] && byRow[r][cc] != null ? byRow[r][cc] : '';
        row.push(/[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);
      }
      lines.push(row.join(','));
    }
    return blob(utf8('\ufeff' + lines.join('\r\n')), 'text/csv;charset=utf-8');
  }

  /* ---------- قراءة ملفات ---------- */
  function readZip(buffer) {
    var bytes = new Uint8Array(buffer);
    var dv = new DataView(buffer);
    // EOCD
    var eocd = -1;
    for (var i = bytes.length - 22; i >= 0 && i > bytes.length - 66000; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('ZIP_BAD');
    var count = dv.getUint16(eocd + 10, true);
    var cdOff = dv.getUint32(eocd + 16, true);
    var files = {};
    var p = cdOff;
    for (var k = 0; k < count; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var method = dv.getUint16(p + 10, true);
      var csize = dv.getUint32(p + 20, true);
      var nameLen = dv.getUint16(p + 28, true);
      var extraLen = dv.getUint16(p + 30, true);
      var commentLen = dv.getUint16(p + 32, true);
      var localOff = dv.getUint32(p + 42, true);
      var name = new TextDecoder('utf-8').decode(bytes.subarray(p + 46, p + 46 + nameLen));
      if (method !== 0) throw new Error('ZIP_DEFLATE');
      var lnameLen = dv.getUint16(localOff + 26, true);
      var lextraLen = dv.getUint16(localOff + 28, true);
      var start = localOff + 30 + lnameLen + lextraLen;
      files[name] = bytes.subarray(start, start + csize);
      p += 46 + nameLen + extraLen + commentLen;
    }
    return files;
  }

  function parseXlsx(buffer) {
    var files = readZip(buffer);
    var sheetKey = null;
    for (var k in files) if (/^xl\/worksheets\/sheet\d+\.xml$/.test(k)) { sheetKey = k; break; }
    if (!sheetKey) throw new Error('XLSX_NO_SHEET');
    var xml = new TextDecoder('utf-8').decode(files[sheetKey]);
    var cells = {}, fmt = {};
    var cellRe = /<c\b([^>]*)\/>|<c\b([^>]*)>([\s\S]*?)<\/c>/g;
    var m;
    while ((m = cellRe.exec(xml)) !== null) {
      var attrs = m[1] || m[2] || '';
      var body = m[3] || '';
      var refM = /\br="([A-Z]+)(\d+)"/.exec(attrs);
      if (!refM) continue;
      var col = colNum(refM[1]), row = parseInt(refM[2], 10);
      if (!col || !row) continue;
      var styleM = /\bs="(\d+)"/.exec(attrs);
      var fM = /<f[^>]*>([\s\S]*?)<\/f>/.exec(body);
      var vM = /<v[^>]*>([\s\S]*?)<\/v>/.exec(body);
      var tM = /<t[^>]*>([\s\S]*?)<\/t>/.exec(body);
      var key = row + ':' + col;
      var addr = colLetter(col) + row;
      if (fM) {
        cells[key] = '=' + unesc(fM[1]);
        if (styleM && styleM[1] === '1') fmt[addr] = 'pct';
      } else if (tM) {
        cells[key] = unesc(tM[1]);
      } else if (vM) {
        var num = Number(vM[1]);
        cells[key] = isNaN(num) ? unesc(vM[1]) : String(num);
        if (styleM && styleM[1] === '1') fmt[addr] = 'pct';
      }
    }
    return { cells: cells, fmt: fmt };
  }

  function unesc(s) {
    return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  }

  function parseCsv(text) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    var rows = [], row = [], field = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQ) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else inQ = false;
        } else field += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else if (ch === '\r') { /* skip */ }
      else field += ch;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    var cells = {};
    for (var r = 0; r < rows.length; r++) {
      for (var c = 0; c < rows[r].length; c++) {
        var v = rows[r][c];
        if (v === '') continue;
        cells[(r + 1) + ':' + (c + 1)] = v;
      }
    }
    return { cells: cells, fmt: {} };
  }

  function readAsText(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result)); };
      fr.onerror = function () { rej(fr.error); };
      fr.readAsText(file, 'utf-8');
    });
  }
  function readAsBuffer(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = function () { rej(fr.error); };
      fr.readAsArrayBuffer(file);
    });
  }

  SS.io = {
    buildXlsx: buildXlsx,
    buildJson: buildJson,
    buildCsv: buildCsv,
    parseCsv: parseCsv,
    parseXlsx: parseXlsx,
    readAsText: readAsText,
    readAsBuffer: readAsBuffer,
    colLetter: colLetter,
    colNum: colNum,
    readZip: readZip,
    blob: blob
  };
})(window);
