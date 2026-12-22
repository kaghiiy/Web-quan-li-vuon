/* ============================================================
   app-import.js — Đọc bảng tính .xlsx thành danh sách khoản chi
   Hỗ trợ 2 kiểu bảng:
     1) Mẫu "Tổng Công" của vườn: các khối "CÔNG TUẦN n", "Chi Mua Phân Thuốc",
        "Tổng Tiền Tháng MM_YYYY" (giống tệp gốc tháng 11/2026).
     2) Bảng chi tiêu phẳng: mỗi dòng một khoản, có cột Ngày / Khoản chi / Số tiền
        (nhận tiêu đề tiếng Việt, tiếng Anh hoặc tiếng Trung).
   ============================================================ */
var IMPORT = (function () {
  'use strict';
  var X = XLSX_LITE;

  /* ---------- Tên hiển thị (giống hệt extract.py để khớp dữ liệu gốc) ---------- */
  var NAME_FIX = {
    'swat pro 40ec': 'Swat Pro 40EC', 'mkp clover': 'MKP Clover', 'lân canxi': 'Lân canxi', 'kali sulphate': 'Kali Sulphate',
    'cóc thần agovina': 'Cóc thần Agovina', 'thibizol': 'Thibizol', 'tb uron tb': 'TB Uron TB', 'owen extra 200ml': 'Owen Extra 200ml',
    'phyto fos 30 20 happy': 'Phyto Fos 30-20 Happy'
  };
  var KHAC_FIX = { 'tiền điện t9 + t10': 'Tiền điện tháng 9 + 10', 'trả tiền ship thuốc xịt': 'Trả tiền ship thuốc xịt', 'khoá, nối, cần phun thuốc': 'Khoá, nối, cần phun thuốc' };
  var T11_FIX = {
    'công múc hồ nổi+ sửa đường': 'Công múc hồ nổi + sửa đường', 'bạt hồ nổi': 'Bạt hồ nổi', 'lương a mạnh': 'Lương A Mạnh', 'lương huy': 'Lương Huy',
    'chi phí visa a thảo': 'Chi phí Visa A Thảo', 'dây pet buộc cành': 'Dây PET buộc cành', 'cùm 20cm buộc cành': 'Cùm 20cm buộc cành'
  };
  var KHAC_CAT = [['tiền điện', 'khac'], ['xăng', 'khac'], ['ship', 'khac'], ['khoá', 'cong-trinh']].map(function (p) {
    return [String(p[0]).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'), p[1]];
  });
  var UNIT_FIX = { 'cuộn': 'cuộn', 'cái': 'cái', 'công': 'công', 'bao': 'bao', 'chai': 'chai', 'kg': 'kg', 'lít': 'lít', 'lit': 'lít', 'thùng': 'thùng', 'gói': 'gói' };

  function nrm(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
  }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function fixName(map, s) { var k = clean(s).toLowerCase(); return map[k] || clean(s); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function daysIn(y, m) { return new Date(y, m, 0).getDate(); }
  function iso(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(Math.min(d, daysIn(y, m))); }
  function round(n) { return Math.round(n); }

  function numOrNull(v) {
    if (v == null || v === '' || typeof v === 'boolean') return null;
    var n = typeof v === 'number' ? v : Number(String(v).replace(/[\s\u00a0]/g, '').replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.'));
    return isFinite(n) ? n : null;
  }

  /* Đoán hạng mục từ tên khoản chi (dùng cho bảng T11 và bảng phẳng) */
  function classify(name) {
    var s = nrm(name);
    if (/visa|luong/.test(s)) return 'luong';
    if (/day pet|cum \d|cum buoc|buoc canh|day buoc/.test(s)) return 'vat-tu-lk';
    if (/ho noi|bat ho|sua duong|muc ho|cong trinh|may moc|thiet bi/.test(s)) return 'cong-trinh';
    if (/thuoc|phan |phan$|phan bon|kali|lan canxi|ure|npk|kno3|ddh|sinh hoc|dinh duong|thibizol|thibiran|amyla|owen|swat|mkp|m69|kích|kich phat|ruoc mat|nuoi trai|multi-k|loang trai|fungicide|6-60|0-60|30-20|20-20|tb uron|phyto/.test(s)) return 'vat-tu';
    if (/cong nhat|cong thue|cong lam|lam co/.test(s)) return 'cong';
    if (/dien|xang|ship|phi /.test(s)) return 'khac';
    return 'khac';
  }

  /* ---------- Đọc ngày từ ô ---------- */
  /* Trả về { y, m, d } hoặc null. hint = 'YYYY-MM' dùng khi ô chỉ ghi dd/mm */
  function dateFromCell(cell, hint) {
    if (!cell) return null;
    if (cell.d) { var p = cell.d.split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
    if (cell.t === 'n' && cell.v > 20000 && cell.v < 80000) {   /* số serial ngày Excel */
      var ds = X.serialToISO(cell.v); if (ds) { var q = ds.split('-'); return { y: +q[0], m: +q[1], d: +q[2] }; }
    }
    if (cell.t === 's') {
      var s = String(cell.v || '').trim();
      var m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);            /* 2026-11-02 */
      if (m) return { y: +m[1], m: +m[2], d: +m[3] };
      m = /(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/.exec(s);              /* 02/11/2026 */
      if (m) { var y = +m[3]; if (y < 100) y += 2000; return { y: y, m: +m[2], d: +m[1] }; }
      m = /(\d{1,2})[/\-.](\d{1,2})/.exec(s);                             /* 02/11 (Thứ Hai) */
      if (m && hint) { var hp = hint.split('-'); return { y: +hp[0], m: +m[2], d: +m[1] }; }
    }
    return null;
  }
  function isoOfYmd(o) { return o ? iso(o.y, o.m, o.d) : null; }

  /* ---------- Kiểu 1: mẫu "Tổng Công" ---------- */
  function isHeaderRow(rows, r) { return nrm(X.text(rows, r, 1)) === 'ngay' || nrm(X.text(rows, r, 1)) === 'date' || /^ngay\b/.test(nrm(X.text(rows, r, 1))); }

  function parseTemplate(sheet) {
    var rows = sheet.rows, n = sheet.nrows, items = [], blocks = 0;
    var titleMonth = null, fileTotal = null, ptTotal = null;
    var weekTotals = {}, week = null, mode = null, carry = null, carryYmd = null, title = '';
    var i;

    /* tìm dòng tiêu đề "Tổng Tiền Tháng MM_YYYY" để biết tháng/năm trước */
    for (i = 1; i <= n; i++) {
      var a0 = nrm(X.text(rows, i, 1));
      if (/^tong tien thang/.test(a0)) {
        title = X.text(rows, i, 1);
        var mm = /thang\s*(\d{1,2})\D{0,4}(\d{4})/.exec(a0);
        if (mm) titleMonth = mm[2] + '-' + pad2(+mm[1]);
        break;
      }
    }
    /* tháng suy từ các ô ngày dạng datetime ở bảng phân thuốc (nếu không có tiêu đề) */
    var hintMonth = titleMonth;
    if (!hintMonth) {
      for (i = 1; i <= n && !hintMonth; i++) {
        for (var c = 1; c <= 2; c++) { var ce = X.cellAt(rows, i, c); if (ce && ce.d) { hintMonth = ce.d.slice(0, 7); break; } }
        if (!hintMonth) { var dm = /(\d{1,2})\/(\d{1,2})/.exec(X.text(rows, i, 1)); if (dm && +dm[2] >= 1 && +dm[2] <= 12) hintMonth = '2026-' + pad2(+dm[2]); }
      }
    }
    if (!hintMonth) hintMonth = '2026-01';
    var hp = hintMonth.split('-'), HY = +hp[0], HM = +hp[1];
    function lastDay() { return iso(HY, HM, daysIn(HY, HM)); }
    function weekEnd(w) { var d = w <= 4 ? w * 7 : daysIn(HY, HM); return iso(HY, HM, d); }

    function add(it) { it.id = 'i' + pad2(items.length + 1); items.push(it); }

    for (i = 1; i <= n; i++) {
      var A = X.text(rows, i, 1), B = X.text(rows, i, 2), an = nrm(A), bn = nrm(B);
      if (bn === 'hang muc chi tieu' || bn === 'khoan chi' || (an === 'ngay' && mode)) continue;   /* dòng tiêu đề cột */

      /* tiêu đề khối: CÔNG TUẦN n */
      if (mode !== 't11' && /cong tuan/.test(an) && /\d/.test(an) && !B) {
        var wm = /(\d+)/.exec(an); week = +wm[1]; mode = 'week'; carry = null; carryYmd = null; blocks++; continue;
      }
      if (/chi mua phan|mua phan thuoc/.test(an) && !B) { mode = 'pt'; carry = null; carryYmd = null; blocks++; continue; }
      if (/^tong tien thang/.test(an)) { mode = 't11'; carry = null; blocks++; continue; }

      if (mode === 'week') {
        if (week == null) continue;
        if (an && /^tong tien/.test(an)) { weekTotals[week] = numOrNull(X.cellAt(rows, i, 5) && X.cellAt(rows, i, 5).v); continue; }
        if (A) {
          var dv = dateFromCell(X.cellAt(rows, i, 1), hintMonth);
          carryYmd = dv ? isoOfYmd(dv) : null;
          carry = carryYmd || weekEnd(week);
        }
        if (!B || !week) continue;
        var eAmt = numOrNull(X.cellAt(rows, i, 5) && X.cellAt(rows, i, 5).v);
        if (eAmt == null || eAmt === 0) continue;
        var nm = fixName(KHAC_FIX, B);
        if (nrm(B) === 'cong' || nrm(B) === 'cong nhat') {
          add({ date: carry || weekEnd(week), cat: 'cong', name: 'Người làm công', qty: numOrNull(X.cellAt(rows, i, 3) && X.cellAt(rows, i, 3).v), unit: 'công', price: numOrNull(X.cellAt(rows, i, 4) && X.cellAt(rows, i, 4).v) || 300000, amount: round(eAmt), src: 'T' + week });
        } else {
          var cat = 'khac';
          for (var k = 0; k < KHAC_CAT.length; k++) if (nrm(nm).indexOf(KHAC_CAT[k][0]) >= 0) { cat = KHAC_CAT[k][1]; break; }
          add({ date: weekEnd(week), cat: cat, name: nm, qty: null, unit: null, price: null, amount: round(eAmt), src: 'T' + week, note: 'Ghi ở mục "Khác" của tuần ' + week + ', không ghi ngày cụ thể', est: 1 });
        }
        continue;
      }

      if (mode === 'pt') {
        if (an && /^tong tien/.test(an)) { ptTotal = numOrNull(X.cellAt(rows, i, 5) && X.cellAt(rows, i, 5).v); mode = null; continue; }
        if (A) { var dp = dateFromCell(X.cellAt(rows, i, 1), hintMonth); carry = dp ? isoOfYmd(dp) : null; }
        if (!B) continue;
        var eAmt2 = numOrNull(X.cellAt(rows, i, 5) && X.cellAt(rows, i, 5).v);
        if (eAmt2 == null) continue;
        var note = clean(X.text(rows, i, 6));
        var it2 = { date: carry || lastDay(), cat: 'vat-tu', name: fixName(NAME_FIX, B), qty: numOrNull(X.cellAt(rows, i, 3) && X.cellAt(rows, i, 3).v), unit: '', price: numOrNull(X.cellAt(rows, i, 4) && X.cellAt(rows, i, 4).v), amount: round(eAmt2), src: 'PT' };
        if (note) it2.note = note;
        add(it2); continue;
      }

      if (mode === 't11') {
        if (an && /^tong tien/.test(an)) { fileTotal = numOrNull(X.cellAt(rows, i, 5) && X.cellAt(rows, i, 5).v); mode = null; continue; }
        if (an && /^tuan/.test(an)) continue;
        if (!B) continue;
        var eAmt3 = numOrNull(X.cellAt(rows, i, 5) && X.cellAt(rows, i, 5).v);
        if (eAmt3 == null) continue;
        var bn2 = nrm(B);
        if (/chi mua phan|mua phan thuoc/.test(bn2)) continue;           /* trùng với bảng Chi Mua Phân Thuốc */
        var qty3 = null, unit3 = null, cCell = X.cellAt(rows, i, 3);
        if (cCell) {
          if (cCell.t === 's') { var qm = /^\s*(\d[\d.,]*)\s*(.*)$/.exec(String(cCell.v)); if (qm) { qty3 = numOrNull(qm[1]); var u = clean(qm[2]).toLowerCase(); unit3 = UNIT_FIX[u] || clean(qm[2]) || null; } }
          else qty3 = numOrNull(cCell.v);
        }
        add({ date: lastDay(), cat: classify(fixName(T11_FIX, B)), name: fixName(T11_FIX, B), qty: qty3, unit: unit3, price: numOrNull(X.cellAt(rows, i, 4) && X.cellAt(rows, i, 4).v), amount: round(eAmt3), src: 'T11', note: 'Dòng ' + i + ' của bảng "' + (title || 'Tổng Tiền Tháng') + '", không ghi ngày cụ thể', est: 1 });
        continue;
      }
    }
    if (!items.length) return null;
    /* tổng đối chiếu: ưu tiên ô Tổng Tiền cuối bảng tháng; nếu không có thì cộng các tuần + phân thuốc */
    var total = 0; items.forEach(function (it) { total += it.amount; });
    var ft = fileTotal != null ? fileTotal : null;
    if (ft == null) {
      var sumW = 0, hasW = false; Object.keys(weekTotals).forEach(function (w) { if (weekTotals[w] != null) { sumW += weekTotals[w]; hasW = true; } });
      if (hasW && ptTotal != null && Math.abs(sumW + ptTotal - total) < 1) ft = sumW + ptTotal;
    }
    return { kind: 'totcong', items: items, fileTotal: ft, blocks: blocks, monthHint: titleMonth || null };
  }

  /* ---------- Kiểu 2: bảng chi tiêu phẳng ---------- */
  var H_DATE = /^(ngay|date|ngay chi|ngay mua|ngay phat sinh|日期|时间|日期时间)\b/;
  var H_AMOUNT = /^(so tien|thanh tien|amount|total|so tien \(.*\)|thanh tien \(.*\)|金额|金额（.*）|支出金额|金额\(.*\))/;
  var H_NAME = /^(khoan chi|hang muc chi tieu|noi dung|dien giai|mo ta|noi dung chi|expense|item|description|particulars|detail|支出项目|项目|内容|摘要|费用)/;
  var H_QTY = /^(so luong|sl|qty|quantity|数量)/;
  var H_PRICE = /^(don gia|price|unit price|单价)/;
  var H_NOTE = /^(ghi chu|note|notes|remark|备注|说明)/;
  var H_CAT = /^(hang muc|nhom|loai|category|type|类别|分类|类型)$/;

  function headerCols(rows, r, ncols) {
    var cols = { date: -1, name: -1, amount: -1, qty: -1, price: -1, note: -1, cat: -1 }, found = 0;
    for (var c = 1; c <= ncols; c++) {
      var h = nrm(X.text(rows, r, c)); if (!h) continue;
      if (cols.date < 0 && H_DATE.test(h)) { cols.date = c; found++; continue; }
      if (cols.amount < 0 && H_AMOUNT.test(h)) { cols.amount = c; found++; continue; }
      if (cols.price < 0 && H_PRICE.test(h)) { cols.price = c; found++; continue; }
      if (cols.qty < 0 && H_QTY.test(h)) { cols.qty = c; found++; continue; }
      if (cols.note < 0 && H_NOTE.test(h)) { cols.note = c; found++; continue; }
      if (cols.cat < 0 && H_CAT.test(h)) { cols.cat = c; found++; continue; }
      if (cols.name < 0 && H_NAME.test(h)) { cols.name = c; found++; continue; }
    }
    return found >= 3 && cols.date > 0 && cols.name > 0 && cols.amount > 0 ? cols : null;
  }

  function parseFlat(sheet, hintMonth) {
    var rows = sheet.rows, n = sheet.nrows, ncols = Math.max(sheet.ncols, 8), items = [], fileTotal = null;
    var hr = -1, cols = null, r;
    /* tiêu đề có thể nằm ở vài dòng đầu; tìm dòng tiêu đề đầu tiên */
    for (r = 1; r <= Math.min(n, 15); r++) { cols = headerCols(rows, r, ncols); if (cols) { hr = r; break; } }
    if (!cols) return null;
    var carry = null, blanks = 0;
    for (r = hr + 1; r <= n; r++) {
      var dc = X.cellAt(rows, r, cols.date), nc = X.cellAt(rows, r, cols.name), ac = X.cellAt(rows, r, cols.amount);
      var nameTxt = nc ? clean(nc.t === 's' ? nc.v : nc.v) : '';
      var amount = ac ? (ac.t === 'n' ? ac.v : numOrNull(ac.v)) : null;
      var dObj = dateFromCell(dc, hintMonth);
      if (!nameTxt && amount == null && !dObj) { blanks++; if (blanks > 12) break; continue; }
      blanks = 0;
      var nn = nrm(nameTxt);
      if (/^(tong|tong cong|tong tien|total|grand total|sum|合计|总计|小计)/.test(nn) && amount != null && (!dObj || /tong|total|合计|总计/.test(nn))) { fileTotal = Math.abs(amount); continue; }
      if (!nameTxt || amount == null) continue;
      if (!dObj) { if (!carry) continue; dObj = null; }
      var dateIso = dObj ? isoOfYmd(dObj) : carry;
      if (dObj) carry = dateIso;
      var qty = null, unit = null, qc = cols.qty > 0 ? X.cellAt(rows, r, cols.qty) : null;
      if (qc) {
        if (qc.t === 's') { var qm = /^\s*(\d[\d.,]*)\s*(.*)$/.exec(String(qc.v)); if (qm) { qty = numOrNull(qm[1]); unit = clean(qm[2]) || null; } }
        else qty = numOrNull(qc.v);
      }
      var price = cols.price > 0 ? numOrNull((X.cellAt(rows, r, cols.price) || {}).v) : null;
      var note = cols.note > 0 ? clean(X.text(rows, r, cols.note)) : '';
      var cat = '';
      if (cols.cat > 0) { var ct = X.text(rows, r, cols.cat); if (ct) cat = classify(ct); }
      if (!cat) cat = classify(nameTxt);
      var it = { date: dateIso, cat: cat, name: clean(nameTxt), qty: qty, unit: unit, price: price, amount: round(amount), src: 'imp' };
      if (note) it.note = note;
      items.push(it);
    }
    if (!items.length) return null;
    return { kind: 'flat', items: items, fileTotal: fileTotal };
  }

  /* ---------- Gộp theo tháng ---------- */
  function parseWorkbook(wb) {
    var all = [], kinds = {}, sheetsUsed = [], fileTotals = {}, ex = [];
    wb.sheets.forEach(function (sh) {
      var t = null, f = null;
      try { t = parseTemplate(sh); } catch (e) { ex.push(e); t = null; }
      if (t) { all = all.concat(t.items); kinds.totcong = 1; sheetsUsed.push(sh.name); if (t.fileTotal != null) fileTotals[monthOfItems(t.items)] = t.fileTotal; return; }
      try { f = parseFlat(sh); } catch (e2) { ex.push(e2); f = null; }
      if (f) { all = all.concat(f.items); kinds.flat = 1; sheetsUsed.push(sh.name); if (f.fileTotal != null) { var mk = f.items[0].date.slice(0, 7); fileTotals[mk] = f.fileTotal; } }
    });
    if (!all.length) { var e = new Error('noitems'); e.code = (ex.length && ex[0].code) || 'noitems'; throw e; }

    var byMonth = {}, months = [];
    all.forEach(function (it) {
      if (!it.date || !/^\d{4}-\d{2}-\d{2}$/.test(it.date)) return;
      var k = it.date.slice(0, 7);
      if (!byMonth[k]) { byMonth[k] = { key: k, items: [] }; months.push(k); }
      byMonth[k].items.push(it);
    });
    if (!months.length) { var e2 = new Error('dates'); e2.code = 'dates'; throw e2; }
    months.sort();
    var outMonths = months.map(function (k) {
      var m = byMonth[k], total = 0, est = 0, days = {}, q = 0, i;
      for (i = 0; i < m.items.length; i++) { var it = m.items[i]; it.id = 'i' + ('00' + (i + 1)).slice(-3); total += it.amount; if (it.est) est++; days[it.date] = 1; if (it.qty != null) q += it.qty; }
      return { key: k, items: m.items, total: total, count: m.items.length, estCount: est, daysWithSpend: Object.keys(days).length, fileTotal: fileTotals[k] != null ? fileTotals[k] : null };
    });
    return { kind: kinds.totcong ? 'totcong' : 'flat', sheets: sheetsUsed, sheet: sheetsUsed[0] || '', months: outMonths };
  }
  function monthOfItems(items) { return items.length ? items[0].date.slice(0, 7) : ''; }

  /* ---------- Đọc File (trình duyệt) ---------- */
  function readFile(file) {
    return new Promise(function (resolve, reject) {
      var name = String(file.name || '');
      if (/\.xls$/i.test(name)) { var e = new Error('notzip'); e.code = 'notzip'; reject(e); return; }
      var toBuf = file.arrayBuffer ? file.arrayBuffer() : new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { rej(new Error('read')); }; fr.readAsArrayBuffer(file); });
      toBuf.then(function (ab) { return X.readXlsx(ab); }).then(function (wb) {
        resolve(parseWorkbook(wb));
      }).catch(function (err) {
        if (!err.code) err.code = 'bad';
        reject(err);
      });
    });
  }

  return { readFile: readFile, parseWorkbook: parseWorkbook, parseTemplate: parseTemplate, parseFlat: parseFlat, classify: classify, nrm: nrm };
})();
