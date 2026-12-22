/* ============================================================
   SỔ CHI TIÊU VƯỜN SẦU RIÊNG — v2
   Phần 1: dữ liệu, định dạng, lưu trữ đa tháng, tính toán
   ============================================================ */
'use strict';

var BASE = window.__BASE_DATA__;
var CAT_ORDER = Object.keys(BASE.cats);
var BASE_MONTH = (BASE.meta && BASE.meta.month) || '2026-11';
/* Màu dự phòng nếu không đọc được biến CSS --c-<hạng mục> */
var TONE_FALLBACK = {
  light: { 'vat-tu': '#1F7A5A', 'cong': '#C08A3E', 'cong-trinh': '#2E7D8C', 'vat-tu-lk': '#8A9838', 'luong': '#6166AE', 'khac': '#9C9486' },
  dark: { 'vat-tu': '#3FA981', 'cong': '#D8A557', 'cong-trinh': '#5FA8B8', 'vat-tu-lk': '#A9B85A', 'luong': '#9397DC', 'khac': '#B0A797' }
};
var _toneCache = {}, _toneCacheTheme = '';
/* Màu hạng mục lấy thẳng từ CSS variables (tự đổi theo giao diện sáng/tối) */
function tone(cat) {
  var th = document.documentElement.getAttribute('data-theme') || 'light';
  if (_toneCacheTheme !== th) { _toneCache = {}; _toneCacheTheme = th; }
  if (_toneCache[cat]) return _toneCache[cat];
  var v = '';
  try { v = getComputedStyle(document.documentElement).getPropertyValue('--c-' + cat).trim(); } catch (e) { }
  if (!v) v = (TONE_FALLBACK[th] || TONE_FALLBACK.light)[cat] || '#888';
  _toneCache[cat] = v;
  return v;
}
var ICON = {
  'vat-tu': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19.5C5 11.5 10.5 6 19.5 5c-1 9-6.5 14.5-14.5 14.5Z"/><path d="M6 18.5c3-5 6.8-8.6 11.6-11"/></svg>',
  'cong': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="7.5" r="3.3"/><path d="M4.5 20c.5-4.2 3.5-6.3 7.5-6.3s7 2.1 7.5 6.3"/></svg>',
  'cong-trinh': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 12.5-7.8 7.8a2 2 0 0 1-2.9-2.9l7.8-7.8"/><path d="M17 15.5 21 11.5"/><path d="m20 11.5-1.4-1.4a3 3 0 0 1-.9-2.1V7l-2.8-2.5A4.3 4.3 0 0 0 11.8 3H9.5l.9.8a5 5 0 0 1 2 4v1.6l2 2h2.4l2.2 1.9"/></svg>',
  'vat-tu-lk': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13.5a5 5 0 0 0 7.5.5l2.5-2.5a5 5 0 0 0-7-7l-1.4 1.4"/><path d="M14 10.5a5 5 0 0 0-7.5-.5L4 12.5a5 5 0 0 0 7 7l1.4-1.4"/></svg>',
  'luong': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.6"/><circle cx="12" cy="12" r="2.4"/><path d="M6.5 12h.01M17.5 12h.01"/></svg>',
  'khac': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8.5h6M9 12.5h6M9 16.5h3"/></svg>'
};
/* Tên nguồn dữ liệu (T1..T4 = tuần, PT = mua phân thuốc, T11 = bảng cuối tháng, imp = bảng nhập, custom = thêm tay) */
var SRC_KEYS = { 'T1': 'week.n', 'T2': 'week.n', 'T3': 'week.n', 'T4': 'week.n', 'PT': 'src.pt', 'T11': 'src.blk', 'imp': 'src.imp', 'custom': 'src.custom' };
function srcLabel(src) {
  var k = SRC_KEYS[src]; if (!k) return src || '';
  if (/^T[1-4]$/.test(src)) return t(k, { k: src.slice(1) });
  return t(k, {});
}

var STORE_KEY = 'vuonSauRieng.v2';
var OLD_KEY = 'vuonSauRieng.thang11.v1';

/* ---------- DOM & chuỗi ---------- */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function pad2(n) { return n < 10 ? '0' + n : '' + n; }
function isoOf(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function parseISO(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }   /* m: 0-based */
function wdOf(isoStr) { return t('wd.' + parseISO(isoStr).getDay()); }
function dmy(isoStr) { var p = String(isoStr).split('-'); return p[2] + '/' + p[1]; }
function dmFull(isoStr) { var p = String(isoStr).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }

/* ---------- Định dạng số theo ngôn ngữ ---------- */
var LOCALE = { vi: 'vi-VN', en: 'en-US', zh: 'zh-CN' };
function loc() { return LOCALE[LANG] || 'vi-VN'; }
function fmtInt(n) { return Math.round(n).toLocaleString(loc()); }
function fmtD(n) { return LANG === 'vi' ? fmtInt(n) + ' đ' : fmtInt(n); }
function fmtTr(n) {
  var v = n / 1e6, d = v !== 0 && Math.abs(v) < 0.1 ? 2 : 1;
  return v.toLocaleString(loc(), { minimumFractionDigits: d, maximumFractionDigits: 2 }) + (LANG === 'vi' ? ' tr' : 'M');
}
function fmtTrShort(n) { return (n / 1e6).toLocaleString(loc(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
function pctStr(x) { var p = x * 100, d = p > 0 && p < 1 ? 2 : 1; return p.toLocaleString(loc(), { minimumFractionDigits: d, maximumFractionDigits: d }) + '%'; }

function catName(id) { var c = I18N[LANG] && I18N[LANG].cats[id]; return (c && c[0]) || (I18N.vi.cats[id] && I18N.vi.cats[id][0]) || id; }
function catDesc(id) { var c = I18N[LANG] && I18N[LANG].cats[id]; return (c && c[1]) || (I18N.vi.cats[id] && I18N.vi.cats[id][1]) || ''; }
/* Tên tháng: vi 'tháng 11', en 'November', zh '11月' */
function monName(mIdx) { return t('mon.' + (mIdx + 1)); }
function monLc(mIdx) { var s = monName(mIdx); return LANG === 'en' ? s : s.toLowerCase(); }
/* Tên tháng có năm: vi 'tháng 11/2026', en 'November 2026', zh '2026年11月' */
function monFull(key) { var p = String(key).split('-'), y = +p[0], m = +p[1]; if (LANG === 'zh') return y + '年' + m + '月'; if (LANG === 'en') return monName(m - 1) + ' ' + y; return monName(m - 1) + '/' + y; }
/* Tên kỳ ngắn cho thanh trên: vi 'Tháng 11 · 2026', en 'November 2026', zh '2026年11月' */
function monLabel(key) { var p = String(key).split('-'), y = +p[0], m = +p[1]; if (LANG === 'vi') return 'Tháng ' + m + ' · ' + y; return monFull(key); }
/* Các tham số placeholder tháng dùng chung cho t() */
/* Tên tháng để đứng sau chữ 'tháng' (vi) hoặc đứng một mình (en/zh): '11' | 'November' | '11月' */
function monWord(key) { var m = +String(key).slice(5, 7); return LANG === 'vi' ? String(m) : monLc(m - 1); }
function mParams(key) { var p = String(key).split('-'), y = +p[0], m = +p[1]; return { m: m, y: y, mon: monName(m - 1), month: monLc(m - 1) }; }

/* ---------- Tháng đang xem ---------- */
/* MONTH = { key:'YYYY-MM', y, m (0-based), days, first, last, baseTotal } */
function monthInfo(key) {
  var p = String(key).split('-'), y = +p[0], m = +p[1] - 1, days = daysInMonth(y, m);
  return { key: key, y: y, m: m, days: days, first: key + '-01', last: key + '-' + pad2(days) };
}
var MONTH = monthInfo(BASE_MONTH);

/* ---------- Lưu trữ trên thiết bị ---------- */
function emptyMonth() { return { custom: [], del: [], edits: {} }; }
/* Chuẩn hoá một tháng về đúng cấu trúc lưu trữ (dùng chung cho localStorage và Firestore) */
function normMonth(m) {
  m = (m && typeof m === 'object') ? m : {};
  return {
    source: m.source || '', imported: !!m.imported, sheet: m.sheet || '', fileTotal: m.fileTotal == null ? null : m.fileTotal,
    base: Array.isArray(m.base) ? m.base : null,
    custom: Array.isArray(m.custom) ? m.custom : [],
    del: Array.isArray(m.del) ? m.del : [],
    /* edits: bản sửa đè cho khoản gốc / khoản nhập Excel — { idKhoan: {date, cat, name, qty, unit, price, amount, note} } */
    edits: (m.edits && typeof m.edits === 'object' && !Array.isArray(m.edits)) ? m.edits : {}
  };
}
function loadStore() {
  var s = { ui: { theme: 'light', lang: 'vi', month: BASE_MONTH }, months: {} };
  try {
    var r = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (r && typeof r === 'object') {
      if (r.ui && typeof r.ui === 'object') {
        if (r.ui.theme === 'light' || r.ui.theme === 'dark') s.ui.theme = r.ui.theme;
        if (LANGS.indexOf(r.ui.lang) >= 0) s.ui.lang = r.ui.lang;
        if (r.ui.month && /^\d{4}-\d{2}$/.test(r.ui.month)) s.ui.month = r.ui.month;
      }
      if (r.months && typeof r.months === 'object') {
        Object.keys(r.months).forEach(function (k) {
          if (!/^\d{4}-\d{2}$/.test(k)) return;
          if (!r.months[k] || typeof r.months[k] !== 'object') return;
          s.months[k] = normMonth(r.months[k]);
        });
      }
      /* dữ liệu bản v1 (chỉ có tháng 11): chuyển sang cấu trúc mới */
      if (!s.months[BASE_MONTH] && (Array.isArray(r.custom) && r.custom.length || Array.isArray(r.del) && r.del.length)) {
        s.months[BASE_MONTH] = { custom: Array.isArray(r.custom) ? r.custom : [], del: Array.isArray(r.del) ? r.del : [], edits: {} };
      }
    }
  } catch (e) { /* trình duyệt chặn localStorage: vẫn chạy trong phiên */ }
  return s;
}
var store = loadStore();
/* Chỉ ghi xuống thiết bị này (không đẩy lên sổ chung) */
function saveLocal() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* không lưu được: vẫn chạy trong phiên */ }
}
/* Ghi xuống thiết bị + đẩy lên sổ chung nếu đang bật đồng bộ (app-sync.js) */
function saveStore() {
  saveLocal();
  if (typeof syncAfterSave === 'function') syncAfterSave();
}

/* Áp bản sửa đè (nếu có) lên một khoản gốc — trả bản sao, không đụng dữ liệu gốc */
var EDIT_FIELDS = ['date', 'cat', 'name', 'qty', 'unit', 'price', 'amount', 'note'];
function applyEdit(it, e) {
  if (!e) return it;
  var out = {}, k;
  for (k in it) if (Object.prototype.hasOwnProperty.call(it, k)) out[k] = it[k];
  EDIT_FIELDS.forEach(function (f) { if (e[f] !== undefined) out[f] = e[f]; });
  if (e.est === 0) delete out.est;                    /* đã sửa ngày / ghi chú → hết "ước lượng ngày" */
  out.edited = true;
  return out;
}

/* Thông tin một tháng trong sổ: { isBase, source, imported, sheet, fileTotal, hasBase, baseCount } */
function monthState(key) {
  var m = store.months[key];
  if (key === BASE_MONTH) {
    /* tháng gốc: nếu anh Huy đã nhập đè một tệp Excel khác cho đúng tháng này thì dùng dữ liệu nhập đè */
    var over = !!(m && Array.isArray(m.base));
    var ed = (m && m.edits && typeof m.edits === 'object') ? m.edits : {};
    var raw = over ? m.base : BASE.items;
    var base = raw.some(function (it) { return ed[it.id]; }) ? raw.map(function (it) { return applyEdit(it, ed[it.id]); }) : raw;
    return { key: key, isBase: true, isBaseData: !over, imported: over, source: over ? (m.source || '') : ((m && m.source) || BASE.meta.source || ''), sheet: over ? (m.sheet || '') : ((m && m.sheet) || BASE.meta.sheet || ''), fileTotal: over ? m.fileTotal : (m && m.fileTotal != null ? m.fileTotal : BASE.meta.fileTotal), base: base, custom: (m && m.custom) || [], del: (m && m.del) || [], edits: ed };
  }
  if (m && Array.isArray(m.base)) {
    var ed2 = (m.edits && typeof m.edits === 'object') ? m.edits : {};
    var base2 = m.base.some(function (it) { return ed2[it.id]; }) ? m.base.map(function (it) { return applyEdit(it, ed2[it.id]); }) : m.base;
    return { key: key, isBase: false, isBaseData: false, imported: true, source: m.source || '', sheet: m.sheet || '', fileTotal: m.fileTotal, base: base2, custom: m.custom || [], del: m.del || [], edits: ed2 };
  }
  return null;
}
/* Danh sách tháng có trong sổ (mới → cũ) */
function monthKeys() {
  var ks = [BASE_MONTH];
  Object.keys(store.months).forEach(function (k) { if (k !== BASE_MONTH && store.months[k] && Array.isArray(store.months[k].base)) ks.push(k); });
  return ks.sort().reverse();
}
function hasMonth(key) { return !!monthState(key); }
function monthItemsTotal(key) {
  var st = monthState(key); if (!st) return { count: 0, total: 0 };
  var n = 0, tot = 0;
  st.base.forEach(function (it) { if (st.del.indexOf(it.id) === -1) { n++; tot += it.amount; } });
  st.custom.forEach(function (it) { n++; tot += it.amount; });
  return { count: n, total: tot };
}

/* Các khoản chi của tháng đang xem */
function getItems() {
  var st = monthState(MONTH.key), out = [];
  if (!st) return out;
  st.base.forEach(function (it) { if (st.del.indexOf(it.id) === -1 && it.date && it.date.slice(0, 7) === MONTH.key) out.push(it); });
  st.custom.forEach(function (it) { if (it.date && it.date.slice(0, 7) === MONTH.key) out.push(it); });
  return out;
}
/* Khoản đang xem: 'base' (gốc hoặc nhập từ Excel) hay 'custom' */
function isCustomItem(id) { var st = monthState(MONTH.key); return !!(st && st.custom.some(function (it) { return it.id === id; })); }
function isEditedItem(id) { var st = monthState(MONTH.key); return !!(st && st.edits && st.edits[id]); }
/* Tìm khoản đang xem theo id (đã áp bản sửa đè nếu có) */
function findItem(id) { var st = monthState(MONTH.key), out = null; if (!st) return null; st.custom.forEach(function (x) { if (x.id === id) out = x; }); if (!out) st.base.forEach(function (x) { if (x.id === id && st.del.indexOf(id) === -1) out = x; }); return out; }
function monthSource(key) { var st = monthState(key); return st ? { isBase: st.isBaseData, imported: st.imported, source: st.source, sheet: st.sheet } : null; }

/* ---------- Tính toán ---------- */
/* Tuần B (gồm phân thuốc, theo ngày): T1..T4 theo bảng gốc; T11 và khoản không có tuần → cột "Cuối tháng" */
function weekBucket(it) {
  if (it.src === 'T1') return 0;
  if (it.src === 'T2') return 1;
  if (it.src === 'T3') return 2;
  if (it.src === 'T4') return 3;
  if (it.src === 'T11') return 4;
  var d = +String(it.date).slice(8, 10);
  if (d <= 7) return 0;
  if (d <= 14) return 1;
  if (d <= 21) return 2;
  if (d <= 28) return 3;
  return 4;
}
/* Nhãn + khoảng ngày của 4 tuần và cột cuối tháng cho tháng đang xem */
function weekDefs() {
  var k = MONTH.key, days = MONTH.days, mm = pad2(MONTH.m + 1), out = [];
  out.push({ key: 0, label: t('week.n', { k: 1 }), range: k + '-01 – ' + k + '-07' });
  out.push({ key: 1, label: t('week.n', { k: 2 }), range: k + '-08 – ' + k + '-14' });
  out.push({ key: 2, label: t('week.n', { k: 3 }), range: k + '-15 – ' + k + '-21' });
  out.push({ key: 3, label: t('week.n', { k: 4 }), range: k + '-22 – ' + k + '-28' });
  var endRange = days > 28 ? '29–' + days + '/' + mm : '28/' + mm;
  out.push({ key: 4, label: t('week.end'), range: endRange + ' + ' + t('week.extra') });
  return out;
}

function compute() {
  var items = getItems();
  var defs = weekDefs(), st = monthState(MONTH.key);
  var c = {
    items: items, total: 0, count: items.length,
    byCat: {}, daily: {}, buyDaily: {},
    weekA: [0, 0, 0, 0], weekAbyCat: [{}, {}, {}, {}],
    weekB: [0, 0, 0, 0, 0], weekBbyCat: [{}, {}, {}, {}, {}],
    hasWeekA: false, hasFlatBase: false, baseCount: 0, customCount: 0,
    agg: {}, aggList: [], struct: [],
    daysWithSpend: 0, maxDay: null, topCat: null, topAgg: null, labor: null, maxBuyDay: null,
    buyers: {}, estCount: 0, estSum: 0, isBase: !!(st && st.isBaseData), imported: !!(st && st.imported)
  };
  CAT_ORDER.forEach(function (k) { c.byCat[k] = { amount: 0, count: 0 }; });
  defs.forEach(function (w) { c.weekBbyCat[w.key] = {}; });

  items.forEach(function (it) {
    c.total += it.amount;
    c.byCat[it.cat].amount += it.amount;
    c.byCat[it.cat].count += 1;
    if (it.est) { c.estCount++; c.estSum += it.amount; }
    if (it.src === 'custom') c.customCount++; else c.baseCount++;

    /* theo ngày */
    var dk = it.date;
    if (!c.daily[dk]) c.daily[dk] = { total: 0, count: 0, byCat: {}, segs: [], est: false };
    var dd = c.daily[dk];
    dd.total += it.amount; dd.count += 1;
    dd.byCat[it.cat] = (dd.byCat[it.cat] || 0) + it.amount;
    if (it.est) dd.est = true;
    var segKey = it.cat + (it.est ? '~' : '');
    var seg = null;
    for (var i = 0; i < dd.segs.length; i++) if (dd.segs[i].k === segKey) { seg = dd.segs[i]; break; }
    if (!seg) { seg = { k: segKey, cat: it.cat, est: !!it.est, amount: 0 }; dd.segs.push(seg); }
    seg.amount += it.amount;

    if (it.cat === 'vat-tu') { c.buyDaily[dk] = (c.buyDaily[dk] || 0) + it.amount; c.buyers[it.name] = (c.buyers[it.name] || 0) + 1; }

    /* theo tuần */
    var wb = weekBucket(it);
    c.weekB[wb] += it.amount;
    c.weekBbyCat[wb][it.cat] = (c.weekBbyCat[wb][it.cat] || 0) + it.amount;
    if (it.src === 'T1' || it.src === 'T2' || it.src === 'T3' || it.src === 'T4') {
      var wa = +it.src.slice(1) - 1;
      c.weekA[wa] += it.amount;
      c.weekAbyCat[wa][it.cat] = (c.weekAbyCat[wa][it.cat] || 0) + it.amount;
    }

    /* gộp theo tên + hạng mục */
    var ak = it.cat + '|' + it.name;
    if (!c.agg[ak]) c.agg[ak] = { key: ak, name: it.name, cat: it.cat, amount: 0, count: 0, qty: 0, unit: it.unit || '', ids: [], dates: [] };
    var ag = c.agg[ak];
    ag.amount += it.amount; ag.count += 1;
    if (it.qty != null) ag.qty += it.qty;
    ag.ids.push(it.id); ag.dates.push(it.date);
  });

  /* Tháng theo mẫu "Công tuần" mới có cách tính A (theo bảng gốc); tháng nhập kiểu bảng phẳng thì dùng 4 tuần theo ngày */
  c.hasWeekA = items.some(function (it) { return /^T[1-4]$/.test(it.src); });
  c.hasFlatBase = !c.isBase;

  c.daysWithSpend = Object.keys(c.daily).length;
  c.aggList = Object.keys(c.agg).map(function (k) { return c.agg[k]; }).sort(function (a, b) { return b.amount - a.amount || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); });

  /* ngày chi lớn nhất, hạng mục lớn nhất, khoản lớn nhất */
  Object.keys(c.daily).forEach(function (k) {
    if (!c.maxDay || c.daily[k].total > c.maxDay.total) c.maxDay = { date: k, total: c.daily[k].total, count: c.daily[k].count, byCat: c.daily[k].byCat, est: c.daily[k].est };
  });
  Object.keys(c.buyDaily).forEach(function (k) {
    if (!c.maxBuyDay || c.buyDaily[k] > c.maxBuyDay.amount) c.maxBuyDay = { date: k, amount: c.buyDaily[k] };
  });
  CAT_ORDER.forEach(function (k) {
    if (c.byCat[k].amount > 0 && (!c.topCat || c.byCat[k].amount > c.topCat.amount)) c.topCat = { cat: k, amount: c.byCat[k].amount, count: c.byCat[k].count };
  });
  c.topAgg = c.aggList[0] || null;
  c.labor = c.agg['cong|Người làm công'] || c.agg['cong|Công nhật'] || null;

  /* cấu trúc: với tháng gốc (hoặc tháng nhập theo mẫu Tổng Công) làm theo bảng "Tổng Tiền Tháng";
     với bảng phẳng: 4 tuần theo ngày + các nhóm hạng mục */
  var t11 = {}, custom = 0, customCount = 0;
  items.forEach(function (it) {
    if (it.src === 'T11') { var k = it.cat + '|' + it.name; if (!t11[k]) t11[k] = { name: it.name, cat: it.cat, amount: 0 }; t11[k].amount += it.amount; }
    else if (it.src === 'custom') { custom += it.amount; customCount++; }
  });
  var hasT11 = Object.keys(t11).length > 0;
  if (c.hasWeekA || hasT11) {
    defs.slice(0, 4).forEach(function (w, i) {
      c.struct.push({ label: w.label, sub: t('struct.weekSub', { range: dmyRange(w.range) }), amount: c.weekA[i], tone: tone('cong') });
    });
    Object.keys(t11).forEach(function (k) { c.struct.push({ label: t11[k].name, sub: catName(t11[k].cat), amount: t11[k].amount, tone: tone(t11[k].cat) }); });
    if (c.byCat['vat-tu'].amount > 0) c.struct.push({ label: t('struct.ptRow'), sub: t('struct.ptSub', { n: c.byCat['vat-tu'].count, c: c.byCat['vat-tu'].count }), amount: c.byCat['vat-tu'].amount, tone: tone('vat-tu') });
    if (customCount > 0) c.struct.push({ label: t('struct.custom'), sub: t('struct.customSub', { n: customCount }), amount: custom, tone: tone('khac') });
  } else {
    defs.slice(0, 4).forEach(function (w, i) {
      c.struct.push({ label: w.label, sub: t('struct.weekSub', { range: dmyRange(w.range) }), amount: c.weekB[i], tone: tone('cong') });
    });
    CAT_ORDER.forEach(function (k) {
      if (c.byCat[k].amount > 0) c.struct.push({ label: catName(k), sub: t('nItems', { n: c.byCat[k].count }), amount: c.byCat[k].amount, tone: tone(k) });
    });
  }
  c.struct.forEach(function (r) { r.share = c.total ? r.amount / c.total : 0; });
  c.structMax = Math.max.apply(null, c.struct.map(function (r) { return r.amount; }).concat([1]));
  return c;
}
/* '2026-11-02 – 2026-11-07' -> '02–07/11' ; '2026-11-29 – 2026-11-30' -> '29–30/11' */
function dmyRange(r) {
  var m = /^\d{4}-(\d{2})-(\d{2}) – \d{4}-\d{2}-(\d{2})$/.exec(r);
  return m ? m[2] + '–' + m[3] + '/' + m[1] : r;
}

/* Làm tròn trục biểu đồ: trả về {max, step, ticks[]} */
function niceScale(maxVal, steps) {
  if (!(maxVal > 0)) return { max: 1, step: 1, ticks: [0, 1] };
  steps = steps || 4;
  var raw = maxVal / steps, mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), norm = raw / mag, nice;
  if (norm <= 1) nice = 1; else if (norm <= 1.5) nice = 1.5; else if (norm <= 2) nice = 2; else if (norm <= 2.5) nice = 2.5; else if (norm <= 5) nice = 5; else nice = 10;
  var step = nice * mag, top = Math.ceil(maxVal / step) * step, ticks = [];
  for (var v = 0; v <= top + step / 2; v += step) ticks.push(v);
  return { max: top, step: step, ticks: ticks };
}
