/* ============================================================
   xlsx-lite.js — Bộ đọc tệp .xlsx chạy hoàn toàn trên trình duyệt
   (không thư viện, không mạng): ZIP + INFLATE (deflate thô) + XML
   Xuất ra: XLSX_LITE.readXlsx(arrayBuffer) -> { sheets:[{name, rows}] }
   Mỗi ô: { v: giá trị, t: 'n'|'s'|'b'|'e', d: 'YYYY-MM-DD' | null }
   ============================================================ */
var XLSX_LITE = (function () {
  'use strict';

  function err(code, msg) { var e = new Error(msg || code); e.code = code; return e; }

  /* ---------- Giải nén DEFLATE thô (RFC 1951) — bản JS dự phòng ---------- */
  var LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  var LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  var DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  var CLORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

  function inflateRawJS(src, usizeHint) {
    var out = new Uint8Array(usizeHint > 0 ? usizeHint : Math.max(4096, src.length * 4)), olen = 0;
    var pos = 0, bitBuf = 0, bitCnt = 0;
    function grow(n) { if (olen + n <= out.length) return; var cap = out.length; while (cap < olen + n) cap = cap * 2 + 1024; var n2 = new Uint8Array(cap); n2.set(out.subarray(0, olen)); out = n2; }
    function bits(n) { while (bitCnt < n) { if (pos >= src.length) throw new Error('deflate: hết dữ liệu'); bitBuf |= src[pos++] << bitCnt; bitCnt += 8; } var v = bitBuf & ((1 << n) - 1); bitBuf >>>= n; bitCnt -= n; return v; }
    function huff(lengths) {
      var count = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], i, offs = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (i = 0; i < lengths.length; i++) count[lengths[i]]++;
      count[0] = 0;
      for (i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1];
      var sym = new Array(lengths.length);
      for (i = 0; i < lengths.length; i++) if (lengths[i]) sym[offs[lengths[i]]++] = i;
      return { count: count, sym: sym };
    }
    function decode(h) {
      var code = 0, first = 0, index = 0;
      for (var len = 1; len < 16; len++) {
        code |= bits(1);
        var c = h.count[len];
        if (code - first < c) return h.sym[index + (code - first)];
        index += c; first = (first + c) << 1; code <<= 1;
      }
      throw new Error('deflate: mã Huffman sai');
    }
    var fixLit = null, fixDist = null;
    for (var guard = 0; guard < 100000; guard++) {
      var last = bits(1), type = bits(2), i;
      if (type === 0) {
        bitBuf = 0; bitCnt = 0;
        if (pos + 4 > src.length) throw new Error('deflate: khối lỗi');
        var len = src[pos] | (src[pos + 1] << 8); pos += 4;
        grow(len); out.set(src.subarray(pos, pos + len), olen); olen += len; pos += len;
      } else if (type === 1 || type === 2) {
        var lit, dist;
        if (type === 1) {
          if (!fixLit) {
            var l = []; for (i = 0; i < 288; i++) l.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8);
            fixLit = huff(l); var d = []; for (i = 0; i < 32; i++) d.push(5); fixDist = huff(d);
          }
          lit = fixLit; dist = fixDist;
        } else {
          var hlit = bits(5) + 257, hdist = bits(5) + 1, hclen = bits(4) + 4;
          var cl = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
          for (i = 0; i < hclen; i++) cl[CLORDER[i]] = bits(3);
          var ch = huff(cl), lens = [];
          while (lens.length < hlit + hdist) {
            var s = decode(ch);
            if (s < 16) lens.push(s);
            else if (s === 16) { var rep = bits(2) + 3, prev = lens[lens.length - 1]; while (rep--) lens.push(prev); }
            else if (s === 17) { var r0 = bits(3) + 3; while (r0--) lens.push(0); }
            else { var r1 = bits(7) + 11; while (r1--) lens.push(0); }
          }
          lit = huff(lens.slice(0, hlit)); dist = huff(lens.slice(hlit));
        }
        for (;;) {
          var sym = decode(lit);
          if (sym < 256) { grow(1); out[olen++] = sym; }
          else if (sym === 256) break;
          else {
            sym -= 257; if (sym >= 29) throw new Error('deflate: ký hiệu sai');
            var n = LBASE[sym] + (LEXT[sym] ? bits(LEXT[sym]) : 0);
            var ds = decode(dist); var back = DBASE[ds] + (DEXT[ds] ? bits(DEXT[ds]) : 0);
            if (back > olen) throw new Error('deflate: khoảng lùi sai');
            grow(n);
            for (var k = 0; k < n; k++) { out[olen] = out[olen - back]; olen++; }
          }
        }
      } else throw new Error('deflate: loại khối sai');
      if (last) break;
    }
    return out.subarray(0, olen);
  }

  function hasDS() { return typeof DecompressionStream === 'function' && typeof Response === 'function'; }
  function inflateDS(buf) {
    var ds = new DecompressionStream('deflate-raw');
    var w = ds.writable.getWriter(); w.write(buf); w.close();
    return new Response(ds.readable).arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
  }
  /* Giải nén bất đồng bộ: ưu tiên DecompressionStream (nhanh), lỗi thì dùng JS */
  function inflate(buf, usizeHint) {
    if (hasDS()) return inflateDS(buf).catch(function () { return inflateRawJS(buf, usizeHint); });
    try { return Promise.resolve(inflateRawJS(buf, usizeHint)); } catch (e) { return Promise.reject(e); }
  }

  /* ---------- ZIP ---------- */
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function decodeName(bytes) { try { return new TextDecoder('utf-8').decode(bytes); } catch (e) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return s; } }
  function utf8(bytes) {
    if (typeof TextDecoder === 'function') return new TextDecoder('utf-8').decode(bytes);
    var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    try { return decodeURIComponent(escape(s)); } catch (e) { return s; }
  }

  function openZip(ab) {
    var b = new Uint8Array(ab);
    if (b.length < 22 || b[0] !== 0x50 || b[1] !== 0x4B || b[2] !== 0x03 || b[3] !== 0x04) throw err('notzip', 'Tệp không phải .xlsx (không phải tệp ZIP)');
    var eocd = -1;
    for (var i = b.length - 22, min = Math.max(0, b.length - 65557); i >= min; i--) { if (b[i] === 0x50 && b[i + 1] === 0x4B && b[i + 2] === 0x05 && b[i + 3] === 0x06) { eocd = i; break; } }
    if (eocd < 0) throw err('notzip', 'Tệp ZIP bị lỗi (không thấy thư mục trung tâm)');
    var count = u16(b, eocd + 10), cdOff = u32(b, eocd + 16), entries = {}, p = cdOff;
    for (var n = 0; n < count && p + 46 <= b.length; n++) {
      if (u32(b, p) !== 0x02014b50) throw err('bad', 'Thư mục ZIP bị lỗi');
      var method = u16(b, p + 10), csize = u32(b, p + 20), usize = u32(b, p + 24), nlen = u16(b, p + 28), elen = u16(b, p + 30), clen = u16(b, p + 32), off = u32(b, p + 42);
      var name = decodeName(b.subarray(p + 46, p + 46 + nlen));
      entries[name] = { method: method, csize: csize, usize: usize, off: off };
      p += 46 + nlen + elen + clen;
    }
    return {
      entries: entries,
      read: function (name) {
        var e = entries[name]; if (!e) return Promise.resolve(null);
        var q = e.off;
        if (u32(b, q) !== 0x04034b50) return Promise.reject(err('bad', 'Phần đầu tệp ZIP bị lỗi'));
        var nlen = u16(b, q + 26), elen = u16(b, q + 28), start = q + 30 + nlen + elen;
        var data = b.subarray(start, start + e.csize);
        if (e.method === 0) return Promise.resolve(data.slice());
        if (e.method !== 8) return Promise.reject(err('bad', 'Kiểu nén không hỗ trợ (' + e.method + ')'));
        return inflate(data, e.usize);
      }
    };
  }

  /* ---------- XML helpers ---------- */
  function unesc(s) {
    if (s.indexOf('&') < 0) return s;
    return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, function (m, k) {
      if (k === 'amp') return '&'; if (k === 'lt') return '<'; if (k === 'gt') return '>'; if (k === 'quot') return '"'; if (k === 'apos') return "'";
      var cp = k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      try { return String.fromCodePoint(cp); } catch (e) { return m; }
    });
  }
  function attr(tag, name) { var m = new RegExp('\\b' + name + '\\s*=\\s*"([^"]*)"').exec(tag) || new RegExp("\\b" + name + "\\s*=\\s*'([^']*)'").exec(tag); return m ? unesc(m[1]) : null; }
  function tags(xml, re, fn) { var m; re.lastIndex = 0; while ((m = re.exec(xml))) { if (fn(m) === false) break; } }
  function localName(tag) { return String(tag || '').replace(/^.*:/, ''); }

  /* Chuỗi chia sẻ */
  function parseShared(xml) {
    var out = [];
    tags(xml, /<si\b[^>]*>([\s\S]*?)<\/si>|<si\b[^>]*\/>/g, function (m) {
      var body = (m[1] || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').replace(/<phoneticPr\b[^>]*\/>/g, '');
      var s = '', t; var re = /<t\b[^>]*>([\s\S]*?)<\/t>|<t\b[^>]*\/>/g;
      while ((t = re.exec(body))) s += unesc(t[1] || '');
      out.push(s);
    });
    return out;
  }

  /* styles: danh sách numFmtId của cellXfs + bảng formatCode tự định nghĩa */
  var DATE_IDS = { 14: 1, 15: 1, 16: 1, 17: 1, 18: 1, 19: 1, 20: 1, 21: 1, 22: 1, 27: 1, 28: 1, 29: 1, 30: 1, 31: 1, 32: 1, 33: 1, 34: 1, 35: 1, 36: 1, 45: 1, 46: 1, 47: 1, 50: 1, 51: 1, 52: 1, 53: 1, 54: 1, 55: 1, 56: 1, 57: 1, 58: 1 };
  function parseStyles(xml) {
    var custom = {};
    tags(xml, /<numFmt\b[^>]*\/?>/g, function (m) { var id = attr(m[0], 'numFmtId'), code = attr(m[0], 'formatCode'); if (id != null && code != null) custom[+id] = code; });
    var xfs = [];
    var cellXfs = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(xml);
    if (cellXfs) {
      tags(cellXfs[1], /<xf\b[^>]*\/?>/g, function (m) { var id = attr(m[0], 'numFmtId'); xfs.push(id == null ? 0 : +id); });
    }
    return {
      isDate: function (styleIdx) {
        var id = xfs[styleIdx]; if (id == null) return false;
        if (DATE_IDS[id]) return true;
        var code = custom[id]; if (!code) return false;
        var clean = code.replace(/"[^"]*"/g, '').replace(/\\./g, '').replace(/\[[^\]]*\]/g, '');
        return /[ymd]/i.test(clean) && !/[#]/.test(clean) && !/^[0.]+$/.test(clean);
      }
    };
  }
  function serialToISO(serial) {
    var days = Math.floor(serial + 1e-7);
    if (days <= 0) return null;
    var ms = Date.UTC(1899, 11, 30) + days * 86400000;
    var d = new Date(ms);
    return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
  }

  /* Trang tính: đọc từng ô <c> */
  function parseSheet(xml, shared, styles) {
    var rows = [], maxR = 0, maxC = 0;
    var body = /<sheetData\b[^>]*>([\s\S]*?)<\/sheetData>/.exec(xml);
    if (!body) return { rows: rows, nrows: 0, ncols: 0 };
    tags(body[1], /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, function (m) {
      var at = m[1] || '', inner = m[2] || '';
      var ref = attr(at, 'r'); if (!ref) return;
      var mm = /^([A-Z]+)(\d+)$/.exec(ref); if (!mm) return;
      var col = 0, letters = mm[1]; for (var i = 0; i < letters.length; i++) col = col * 26 + (letters.charCodeAt(i) - 64);
      var r = +mm[2];
      var t = attr(at, 't') || 'n', s = attr(at, 's');
      var cell = null;
      if (t === 'inlineStr') {
        var s2 = '', tt; var re = /<t\b[^>]*>([\s\S]*?)<\/t>/g; while ((tt = re.exec(inner))) s2 += unesc(tt[1]);
        cell = { v: s2, t: 's', d: null };
      } else {
        var vm = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(inner);
        if (vm) {
          var raw = unesc(vm[1]);
          if (t === 's') { var idx = +raw; cell = { v: shared[idx] != null ? shared[idx] : '', t: 's', d: null }; }
          else if (t === 'str') cell = { v: raw, t: 's', d: null };
          else if (t === 'b') cell = { v: raw === '1' || raw === 'true', t: 'b', d: null };
          else if (t === 'e') cell = { v: null, t: 'e', d: null };
          else {
            var num = parseFloat(raw); if (isNaN(num)) cell = { v: null, t: 'e', d: null };
            else { var d = (s != null && styles && styles.isDate(+s)) ? serialToISO(num) : null; cell = { v: num, t: 'n', d: d }; }
          }
        }
      }
      if (!cell) return;
      if (r > maxR) maxR = r; if (col > maxC) maxC = col;
      if (!rows[r - 1]) rows[r - 1] = [];
      rows[r - 1][col - 1] = cell;
    });
    return { rows: rows, nrows: maxR, ncols: maxC };
  }

  function resolveTarget(base, target) {
    if (!target) return null;
    target = target.replace(/\\/g, '/');
    if (target.charAt(0) === '/') return target.slice(1);
    var parts = (base + target).split('/'), out = [];
    parts.forEach(function (p) { if (p === '..') out.pop(); else if (p !== '.' && p !== '') out.push(p); });
    return out.join('/');
  }

  /* Đọc toàn bộ workbook -> Promise<{sheets:[{name, rows, nrows, ncols}], active}> */
  function readXlsx(ab) {
    var zip;
    try { zip = openZip(ab); } catch (e) { return Promise.reject(e); }
    var names = Object.keys(zip.entries);
    var find = function (re) { for (var i = 0; i < names.length; i++) if (re.test(names[i])) return names[i]; return null; };
    var wbName = find(/^xl\/workbook\.xml$/i), relName = find(/^xl\/_rels\/workbook\.xml\.rels$/i), ssName = find(/^xl\/sharedStrings\.xml$/i), stName = find(/^xl\/styles\.xml$/i);
    if (!wbName) return Promise.reject(err('bad', 'Không thấy workbook.xml trong tệp'));
    return Promise.all([zip.read(wbName), relName ? zip.read(relName) : null, ssName ? zip.read(ssName) : null, stName ? zip.read(stName) : null]).then(function (parts) {
      var wbXml = utf8(parts[0]);
      var relXml = parts[1] ? utf8(parts[1]) : '';
      var shared = parts[2] ? parseShared(utf8(parts[2])) : [];
      var styles = parts[3] ? parseStyles(utf8(parts[3])) : null;
      var rels = {};
      tags(relXml, /<Relationship\b[^>]*\/?>/g, function (m) { var id = attr(m[0], 'Id'), tg = attr(m[0], 'Target'); if (id && tg) rels[id] = tg; });
      var sheets = [];
      tags(wbXml, /<sheet\b[^>]*\/?>/g, function (m) {
        var nm = attr(m[0], 'name'), rid = attr(m[0], 'r:id') || attr(m[0], 'id');
        if (nm != null && rid && rels[rid]) sheets.push({ name: nm, file: resolveTarget('xl/', rels[rid]) });
      });
      /* dự phòng: không có rels -> lấy xl/worksheets/sheetN.xml theo thứ tự */
      if (!sheets.length) {
        names.filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/i.test(n); }).sort().forEach(function (n, i) { sheets.push({ name: 'Sheet' + (i + 1), file: n }); });
      }
      return Promise.all(sheets.map(function (s) { return zip.read(s.file); })).then(function (xmls) {
        var out = [];
        sheets.forEach(function (s, i) {
          var x = xmls[i] ? utf8(xmls[i]) : '';
          var sh = parseSheet(x, shared, styles);
          sh.name = s.name; out.push(sh);
        });
        return { sheets: out };
      });
    });
  }

  /* ---------- Tiện ích đọc ô ---------- */
  function cellAt(rows, r, c) { var row = rows[r - 1]; return row ? (row[c - 1] || null) : null; }
  function text(rows, r, c) { var ce = cellAt(rows, r, c); if (!ce) return ''; if (ce.t === 's') return String(ce.v == null ? '' : ce.v).trim(); if (ce.t === 'n') return ce.d ? ce.d : String(ce.v); if (ce.t === 'b') return ce.v ? 'TRUE' : 'FALSE'; return ce.v == null ? '' : String(ce.v).trim(); }
  function num(rows, r, c) {
    var ce = cellAt(rows, r, c); if (!ce) return null;
    if (ce.t === 'n') return ce.v;
    if (ce.t === 's') { var s = String(ce.v).replace(/[\s\u00a0]/g, '').replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.'); if (s === '') return null; var n = Number(s); return isFinite(n) ? n : null; }
    return null;
  }

  return { readXlsx: readXlsx, cellAt: cellAt, text: text, num: num, serialToISO: serialToISO, _inflateRawJS: inflateRawJS };
})();
