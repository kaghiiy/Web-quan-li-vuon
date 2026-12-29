/* ============================================================
   SỔ CHI TIÊU VƯỜN SẦU RIÊNG — v2
   Phần 3: sự kiện — giao diện sáng/tối, ngôn ngữ, chọn tháng,
   nhập Excel, thêm / xoá khoản, xuất CSV
   ============================================================ */
'use strict';

var VIEWS = ['overview', 'analysis', 'ledger'];
var HASH_TO_VIEW = { 'tong-quan': 'overview', 'phan-tich': 'analysis', 'so-chi-tiet': 'ledger' };
var VIEW_TO_HASH = { overview: 'tong-quan', analysis: 'phan-tich', ledger: 'so-chi-tiet' };
var LANG_META = { vi: { code: 'VI', label: 'Tiếng Việt' }, en: { code: 'EN', label: 'English' }, zh: { code: '中', label: '中文' } };
var THEME_COLOR = { light: '#F5F1E8', dark: '#0A1310' };

/* ---------- Giao diện sáng / tối ---------- */
function updateThemeBtn() {
  var dark = document.documentElement.getAttribute('data-theme') === 'dark';
  var b = $('#btnTheme'); if (!b) return;
  var lab = t(dark ? 'theme.toLight' : 'theme.toDark');
  b.setAttribute('aria-label', lab); b.setAttribute('title', lab);
}
function applyTheme(th, opts) {
  opts = opts || {};
  th = th === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', th);
  var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', THEME_COLOR[th]);
  store.ui.theme = th;
  if (opts.persist !== false) saveStore();
  updateThemeBtn();
  if (opts.rerender) { animateNum.cur = null; refresh({ animate: false }); }
}

/* ---------- Ngôn ngữ ---------- */
function fillCats() {
  var sel = $('#fCat'); if (!sel) return;
  var cur = sel.value;
  sel.innerHTML = CAT_ORDER.map(function (k) { return '<option value="' + k + '">' + esc(catName(k)) + '</option>'; }).join('');
  if (cur && CAT_ORDER.indexOf(cur) >= 0) sel.value = cur;
}
function renderLangMenu() {
  var menu = $('#langMenu'); if (!menu) return;
  menu.innerHTML = '<div class="menu__hd">' + esc(t('lang.hd')) + '</div>' + LANGS.map(function (l) {
    var on = l === LANG;
    return '<button type="button" class="menu__item' + (on ? ' is-on' : '') + '" data-lang="' + l + '" role="menuitemradio" aria-checked="' + on + '" lang="' + (l === 'zh' ? 'zh-CN' : l) + '"><span class="menu__t"><b>' + esc(LANG_META[l].label) + '</b></span><span class="menu__chk" aria-hidden="true">' + svgCheck() + '</span></button>';
  }).join('');
  var lc = $('#langCode'); if (lc) lc.textContent = LANG_META[LANG].code;
  var lb = $('#langBtn'); if (lb) { lb.setAttribute('aria-label', t('lang.btn')); lb.setAttribute('title', t('lang.btn')); }
}
function applyLang(l, opts) {
  opts = opts || {};
  if (LANGS.indexOf(l) < 0) l = 'vi';
  LANG = l; store.ui.lang = l;
  if (opts.persist !== false) saveStore();
  applyI18n(document);
  renderLangMenu();
  updateThemeBtn();
  if (typeof syncOnLang === 'function') syncOnLang();
  fillCats();
  animateNum.cur = null;
  refresh({ animate: false });
  var di = $('#dlgImport'); if (di && di.open && !impState.busy) renderImport();
}

/* ---------- Chọn tháng ---------- */
function setMonth(key, opts) {
  opts = opts || {};
  if (!hasMonth(key)) key = BASE_MONTH;
  MONTH = monthInfo(key);
  store.ui.month = key; saveStore();
  UI.tipDay = null; UI.dayFilter = 'all'; UI.catOpen = null;
  animateNum.cur = null;
  refresh({ animate: true });
  if (opts.scroll) window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
}

/* ---------- Chuyển màn hình ---------- */
function moveIndicator() {
  var ind = $('.tabs__ind'), on = $('.tab.is-on');
  if (!ind || !on) return;
  ind.style.width = on.offsetWidth + 'px';
  ind.style.transform = 'translateX(' + on.offsetLeft + 'px)';
}
function setView(name, opts) {
  opts = opts || {};
  if (VIEWS.indexOf(name) === -1) name = 'overview';
  UI.view = name;
  $$('.tab').forEach(function (t) {
    var on = t.getAttribute('data-view') === name;
    t.classList.toggle('is-on', on);
    t.setAttribute('aria-selected', on ? 'true' : 'false');
    t.tabIndex = on ? 0 : -1;
  });
  $$('.view').forEach(function (v) {
    var on = v.id === 'view-' + name;
    v.classList.toggle('is-active', on);
    if (on) v.removeAttribute('hidden'); else v.setAttribute('hidden', '');
  });
  moveIndicator();
  var active = $('#view-' + name);
  if (name === 'ledger') renderLedger();   /* áp bộ lọc vừa đặt từ lịch / biểu đồ / top */
  animateIn(active);
  if (!opts.silent) {
    var h = '#' + VIEW_TO_HASH[name];
    if (location.hash !== h) { try { history.replaceState(null, '', h); } catch (e) { location.hash = h; } }
  }
  if (opts.scroll !== false) window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
  if (name === 'ledger' && opts.focusSearch) setTimeout(function () { try { $('#q').focus({ preventScroll: true }); } catch (e) { } }, 350);
}

/* ---------- Toast ---------- */
var toastTimer = null, toastCb = null;
function toast(msg, actionLabel, cb, ms) {
  var tEl = $('#toast'), b = $('#toastAct');
  $('#toastMsg').textContent = msg;
  if (actionLabel) { b.hidden = false; b.textContent = actionLabel; toastCb = cb; } else { b.hidden = true; toastCb = null; }
  tEl.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, ms || 5200);
}
function hideToast() { var tEl = $('#toast'); if (tEl) tEl.classList.remove('is-show'); clearTimeout(toastTimer); }

/* ---------- Dialog ---------- */
function openDlg(id) { var d = $(id); if (!d) return; try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } }
function closeDlg(d) { if (!d) return; try { d.close(); } catch (e) { d.removeAttribute('open'); } }
function cloneMonths() { return JSON.parse(JSON.stringify(store.months)); }

/* ---------- Menu xổ xuống (chọn tháng / ngôn ngữ) ---------- */
function closeMenus() {
  $$('.menu.is-open').forEach(function (m) { m.classList.remove('is-open'); });
  $$('[data-menu-btn]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
}
function toggleMenu(btn, menu) {
  if (!btn || !menu) return;
  var wasOpen = menu.classList.contains('is-open');
  closeMenus();
  if (!wasOpen) { menu.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
}

/* ---------- Hộp thoại thêm khoản chi ---------- */
var amtManual = false;
function parseMoney(s) { s = String(s || '').replace(/[^\d]/g, ''); return s === '' ? null : parseInt(s, 10); }
function parseQty(s) {
  s = String(s || '').trim().replace(/\s+/g, '').replace(',', '.');
  if (s === '') return null;
  var v = parseFloat(s);
  return isNaN(v) ? NaN : v;
}
function prepAddDialog() {
  var P = mParams(MONTH.key), d = $('#fDate');
  d.min = MONTH.first; d.max = MONTH.last;
  $('#errDate').textContent = t('f.dateErr', { m: P.m, mon: P.mon, y: P.y });
}
/* Hộp thoại dùng chung cho thêm mới và chỉnh sửa: id = null → thêm khoản mới, id = mã khoản → sửa khoản đó */
var pendingEdit = null, pendingSrcId = null;
function openAddDialog() { openItemDialog(null); }
function openEditDialog(id) { openItemDialog(id); }
/* Khoản gốc chưa áp bản sửa đè (để biết ngày gốc / cờ "ước lượng ngày") */
function findBaseItem(id) {
  var st = monthState(MONTH.key), out = null; if (!st || !id) return null;
  var raw = st.isBaseData ? BASE.items : ((store.months[MONTH.key] && store.months[MONTH.key].base) || []);
  raw.forEach(function (x) { if (x.id === id) out = x; });
  return out;
}
function openItemDialog(id) {
  if (roBlocked()) { toast(t('ro.bar')); return; }
  var f = $('#fAdd'), it = null, P = mParams(MONTH.key);
  if (id) { it = findItem(id); if (!it) return; }
  f.reset();
  amtManual = false;
  pendingEdit = it ? id : null;
  pendingSrcId = it && it.src !== 'custom' ? id : null;
  prepAddDialog();
  $('#dlgAddTitle').textContent = t(it ? 'edit.title' : 'add.title');
  var ap = $('#addP'); if (ap) ap.textContent = t(it ? (syncIsCloud() ? 'edit.pCloud' : 'edit.p') : (syncIsCloud() ? 'add.pCloud' : 'add.p'), { m: P.m, mon: P.mon, month: P.month });
  $('#fSave').textContent = t(it ? 'edit.save' : 'f.save');
  if (it) {
    $('#fDate').value = it.date;
    $('#fCat').value = BASE.cats[it.cat] ? it.cat : 'vat-tu';
    $('#fName').value = it.name || '';
    $('#fQty').value = it.qty != null ? String(it.qty) : '';
    $('#fPrice').value = it.price != null ? fmtInt(it.price) : '';
    $('#fAmount').value = fmtInt(it.amount);
    $('#fNote').value = it.note || '';
  } else {
    $('#fDate').value = MONTH.last;
    $('#fCat').value = UI.catFilter !== 'all' ? UI.catFilter : 'vat-tu';
    $('#fQty').value = ''; $('#fPrice').value = ''; $('#fAmount').value = ''; $('#fNote').value = ''; $('#fName').value = '';
  }
  $('#fQty').setAttribute('inputmode', 'decimal');
  clearErrors();
  updatePreview();
  openDlg('#dlgAdd');
  setTimeout(function () { try { $('#fName').focus(); } catch (e) { } }, 60);
}
function clearErrors() {
  $$('.field__err').forEach(function (e) { e.classList.remove('is-show'); });
  $$('#fAdd .is-bad').forEach(function (e) { e.classList.remove('is-bad'); });
}
function showErr(inputId, errId) { $(inputId).classList.add('is-bad'); $(errId).classList.add('is-show'); }
function recalcAmount() {
  var q = parseQty($('#fQty').value), p = parseMoney($('#fPrice').value);
  if (q != null && !isNaN(q) && q > 0 && p != null && p > 0) {
    var a = Math.round(q * p);
    $('#fAmount').value = fmtInt(a);
    amtManual = false;
  } else if (!amtManual) {
    $('#fAmount').value = '';
  }
  updatePreview();
}
function updatePreview() {
  var a = parseMoney($('#fAmount').value), ok = a != null && a > 0, P = mParams(MONTH.key);
  $('#pvVal').textContent = fmtD(ok ? a : 0);
  var d = $('#fDate').value;
  $('#pvLabel').textContent = ok && d ? t('f.pvLabel2', { m: P.m, month: P.month, date: dmy(d), wd: wdOf(d) }) : t('f.pvLabel', { m: P.m, month: P.month });
}
function submitAdd(ev) {
  if (ev) ev.preventDefault();
  if (roBlocked()) { closeDlg($('#dlgAdd')); toast(t('ro.bar')); return; }
  clearErrors();
  var date = $('#fDate').value, cat = $('#fCat').value, name = $('#fName').value.trim();
  var qs = $('#fQty').value.trim(), q = parseQty(qs), p = parseMoney($('#fPrice').value), amt = parseMoney($('#fAmount').value);
  var note = $('#fNote').value.trim();
  var bad = false, first = null;
  if (!date || date < MONTH.first || date > MONTH.last) { showErr('#fDate', '#errDate'); bad = true; first = first || '#fDate'; }
  if (!name) { showErr('#fName', '#errName'); bad = true; first = first || '#fName'; }
  if (qs !== '' && (q == null || isNaN(q) || q <= 0)) { showErr('#fQty', '#errQty'); bad = true; first = first || '#fQty'; }
  if ($('#fPrice').value.trim() !== '' && (p == null || p <= 0)) { showErr('#fPrice', '#errPrice'); bad = true; first = first || '#fPrice'; }
  if (amt == null || amt <= 0) { showErr('#fAmount', '#errAmount'); bad = true; first = first || '#fAmount'; }
  if (bad) { try { $(first).focus(); } catch (e) { } return; }

  var qtyVal = (qs === '') ? null : Math.round(q * 100) / 100;
  var unit = '';
  var key = MONTH.key, rec = store.months[key];
  var editing = pendingEdit ? findItem(pendingEdit) : null;
  if (editing) {
    /* sửa khoản đang có */
    if (qtyVal != null) unit = cat === 'cong' ? 'công' : (editing.cat === cat && editing.unit ? editing.unit : '');
    var priceValE = p != null && p > 0 ? p : (qtyVal ? Math.round(amt / qtyVal) : null);
    var catV = BASE.cats[cat] ? cat : 'khac';
    var snap = cloneMonths();
    if (!rec) { rec = store.months[key] = emptyMonth(); }
    if (editing.src === 'custom') {
      rec.custom = (rec.custom || []).map(function (x) {
        if (x.id !== editing.id) return x;
        return { id: x.id, date: date, cat: catV, name: name, qty: qtyVal, unit: unit, price: priceValE, amount: amt, src: 'custom', note: note, edited: 1 };
      });
    } else {
      if (!rec.edits || typeof rec.edits !== 'object') rec.edits = {};
      /* người dùng chọn ngày khác ngày ước lượng → khoản không còn là "ước lượng ngày" */
      var srcIt = findBaseItem(pendingSrcId);
      rec.edits[editing.id] = { date: date, cat: catV, name: name, qty: qtyVal, unit: unit, price: priceValE, amount: amt, note: note };
      if (srcIt && srcIt.est && (date !== srcIt.date || note !== (srcIt.note || ''))) rec.edits[editing.id].est = 0;
    }
    pendingEdit = null;
    saveStore();
    closeDlg($('#dlgAdd'));
    refresh({ animate: false });
    animateIn($('#ledgerList'));
    toast(t('toast.edited', { name: name, amt: fmtD(amt) }), t('toast.undo'), function () { store.months = snap; saveStore(); refresh({ animate: false }); hideToast(); });
    return;
  }

  if (qtyVal != null) unit = cat === 'cong' ? 'công' : '';
  var priceVal = p != null && p > 0 ? p : (qtyVal ? Math.round(amt / qtyVal) : null);
  var it = { id: 'u' + Date.now().toString(36), date: date, cat: (BASE.cats[cat] ? cat : 'khac'), name: name, qty: qtyVal, unit: unit, price: priceVal, amount: amt, src: 'custom', note: note };
  if (!store.months[key]) store.months[key] = emptyMonth();
  if (!Array.isArray(store.months[key].custom)) store.months[key].custom = [];
  store.months[key].custom.push(it);
  saveStore();
  closeDlg($('#dlgAdd'));
  refresh({ animate: false });
  animateIn($('#ledgerList'));
  toast(t('toast.added', { name: name, amt: fmtD(amt) }), t('toast.viewLedger'), function () {
    UI.q = ''; UI.catFilter = 'all'; UI.dayFilter = it.date; $('#q').value = ''; syncSearchBox();
    setView('ledger');
  });
}

/* ---------- Xoá khoản & hoàn tác ---------- */
var pendingDel = null;
function askDelete(id) {
  if (roBlocked()) { toast(t('ro.bar')); return; }
  var st = monthState(MONTH.key), it = null;
  if (st) st.custom.forEach(function (x) { if (x.id === id) it = x; });
  if (!it) return;
  pendingDel = id;
  $('#dlgOkTxt').textContent = t('ok.txt', { name: it.name, amt: fmtD(it.amount), date: dmy(it.date) });
  openDlg('#dlgOk');
}
function doDelete() {
  if (!pendingDel) return;
  if (roBlocked()) { pendingDel = null; closeDlg($('#dlgOk')); toast(t('ro.bar')); return; }
  var id = pendingDel, snap = cloneMonths();
  var rec = store.months[MONTH.key];
  if (rec && Array.isArray(rec.custom)) rec.custom = rec.custom.filter(function (x) { return x.id !== id; });
  saveStore(); pendingDel = null;
  closeDlg($('#dlgOk'));
  refresh({ animate: false });
  toast(t('toast.deleted'), t('toast.undo'), function () { store.months = snap; saveStore(); refresh({ animate: false }); hideToast(); });
}

/* ---------- Khôi phục số liệu gốc của tháng đang xem ---------- */
function resetMonth() {
  if (roBlocked()) { toast(t('ro.bar')); return; }
  var key = MONTH.key, snap = cloneMonths(), rec = store.months[key];
  if (key === BASE_MONTH) {
    delete store.months[key];                                   /* bỏ khoản thêm, khoản đã xoá và cả bản nhập đè (nếu có) */
  } else if (rec) {
    rec.custom = []; rec.del = []; rec.edits = {};              /* về đúng dữ liệu đã nhập từ Excel (bỏ khoản thêm, khoản xoá, bản sửa) */
  }
  if (store.months[key] && !store.months[key].edits) store.months[key].edits = {};
  saveStore(); refresh({ animate: false });
  toast(t('toast.restored'), t('toast.undo'), function () { store.months = snap; saveStore(); refresh({ animate: false }); hideToast(); });
}

/* ---------- Xoá một tháng khỏi sổ ---------- */
var pendingDelMonth = null;
function askDelMonth(key) {
  if (roBlocked()) { toast(t('ro.bar')); return; }
  if (!key || key === BASE_MONTH || !hasMonth(key)) return;
  var tot = monthItemsTotal(key);
  pendingDelMonth = key;
  $('#dlgDelTitle').textContent = t('delMonth.title', { month: monWord(key) });
  $('#dlgDelTxt').textContent = t(syncIsCloud() ? 'delMonth.txtCloud' : 'delMonth.txt', { n: tot.count, amt: fmtD(tot.total) });
  openDlg('#dlgDelMonth');
}
function doDelMonth() {
  if (roBlocked()) { pendingDelMonth = null; closeDlg($('#dlgDelMonth')); toast(t('ro.bar')); return; }
  var key = pendingDelMonth; pendingDelMonth = null;
  closeDlg($('#dlgDelMonth'));
  if (!key || key === BASE_MONTH) return;
  var snap = cloneMonths();
  delete store.months[key]; saveStore();
  if (MONTH.key === key) setMonth(BASE_MONTH, { animate: true }); else refresh({ animate: false });
  var mon = monLc(+key.slice(5, 7) - 1);
  toast(t('toast.delMonth', { month: monWord(key) }), t('toast.undo'), function () { store.months = snap; saveStore(); refresh({ animate: false }); hideToast(); });
}

/* ---------- Xuất CSV ---------- */
function csvCell(v) { v = v == null ? '' : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function exportCSV() {
  var list = filteredItems().slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  var rows = [[t('csv.date'), t('csv.wd'), t('csv.cat'), t('csv.name'), t('csv.qty'), t('csv.unit'), t('csv.price'), t('csv.amount'), t('csv.src'), t('csv.note')]];
  var total = 0;
  list.forEach(function (it) {
    total += it.amount;
    rows.push([dmFull(it.date), wdOf(it.date), catName(it.cat), it.name, it.qty == null ? '' : String(it.qty).replace('.', ','), unitLabel(it.unit) || '', it.price == null ? '' : it.price, it.amount, srcLabel(it.src) + (it.est ? ' (' + t('lrow.est') + ')' : '') + (it.edited ? ' (' + t('lrow.edited') + ')' : ''), it.note || '']);
  });
  rows.push([t('csv.total'), '', '', '', '', '', '', total, '', '']);
  var csv = '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'so-chi-tieu-vuon-' + MONTH.key + (UI.catFilter !== 'all' ? '-' + norm(catName(UI.catFilter)).replace(/\s+/g, '-') : '') + '.csv';
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  toast(t('toast.csv', { n: list.length, amt: fmtD(total) }));
}

/* ============================================================
   NHẬP DỮ LIỆU TỪ EXCEL — hộp thoại 3 bước
   ============================================================ */
var impState = { res: null, key: null, file: '', busy: false, err: null };
var IMP_ICO_UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>';
var IMP_ICO_SHEET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M4 9h16M4 15h16M10 3v18"/></svg>';
var IMP_ICO_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

function impMonthOf(res) {
  if (res.months.length === 1) return res.months[0].key;
  var has = {};
  res.months.forEach(function (m) { has[m.key] = 1; });
  if (has[MONTH.key]) return MONTH.key;
  return res.months[res.months.length - 1].key;
}
function impDropHtml() {
  return '<div class="imp-step"><label class="drop" id="impDrop">' +
    '<span class="drop__ico">' + IMP_ICO_UP + '</span>' +
    '<b>' + esc(t('imp.drop.b')) + '</b><span>' + esc(t('imp.drop.s')) + '</span><small>' + esc(t('imp.drop.sm')) + '</small>' +
    '<input type="file" id="impFile" accept=".xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">' +
    '</label></div>';
}
function renderImport() {
  var body = $('#impBody'), save = $('#impSave'), steps = $('#impSteps');
  if (!body) return;
  var res = impState.res;
  if (steps) $$('span', steps).forEach(function (s, i) { s.classList.toggle('is-on', res ? i <= 1 : i === 0); });
  if (save) { save.hidden = !(res && !impState.busy); save.disabled = !!(res && impState.busy); }
  if (impState.busy) {
    body.innerHTML = '<div class="imp-step"><div class="imp-spin" role="status" aria-label="' + esc(t('imp.reading')) + '"></div><p class="imp-note" style="text-align:center">' + esc(t('imp.reading')) + '</p></div>';
    return;
  }
  if (impState.err || !res) {
    var html = '';
    if (impState.err) html += '<div class="imp-err" role="alert"><b>' + esc(t('imp.errTitle')) + '</b>' + esc(t('err.' + impState.err)) + '</div>';
    html += impDropHtml();
    body.innerHTML = html;
    return;
  }
  var m = null;
  res.months.forEach(function (x) { if (x.key === impState.key) m = x; });
  if (!m) { m = res.months[0]; impState.key = m.key; }
  var allRows = 0, allEst = 0;
  res.months.forEach(function (x) { allRows += x.count; allEst += x.estCount; });
  var kindTxt = t(res.kind === 'totcong' ? 'imp.kindTotcong' : 'imp.kindFlat');
  var sheetTxt = res.sheet ? ' · ' + t('imp.sheet', { s: res.sheet }) : '';
  var html2 = '<div class="imp-step">' +
    '<div class="imp-file"><span class="imp-file__ico">' + IMP_ICO_SHEET + '</span>' +
    '<span class="imp-file__t"><b>' + esc(impState.file || 'Excel') + '</b><small>' + esc(kindTxt + sheetTxt + ' · ' + t('imp.rows', { n: allRows })) + '</small></span>' +
    '<button type="button" class="imp-file__x" data-imp-clear aria-label="' + esc(t('imp.replace')) + '" title="' + esc(t('imp.replace')) + '">' + IMP_ICO_X + '</button></div>';

  if (res.months.length > 1) {
    html2 += '<div class="imp-months"><span style="font-size:12.5px;color:var(--muted);align-self:center">' + esc(t('imp.monthPick', { n: res.months.length })) + '</span><div class="seg" role="group" aria-label="' + esc(t('imp.monthLabel')) + '">' +
      res.months.map(function (x) { var on = x.key === m.key; return '<button type="button" class="' + (on ? 'is-on' : '') + '" data-imp-month="' + x.key + '" aria-pressed="' + on + '">' + esc(monLabel(x.key)) + '</button>'; }).join('') + '</div></div>';
  }

  html2 += '<div class="imp-summary">' +
    '<div class="imp-stat"><small>' + esc(t('imp.stat1')) + '</small><b>' + fmtInt(m.count) + '</b></div>' +
    '<div class="imp-stat imp-stat--accent"><small>' + esc(t('imp.stat2')) + '</small><b>' + esc(fmtTr(m.total)) + '</b></div>' +
    '<div class="imp-stat"><small>' + esc(t('imp.stat3')) + '</small><b>' + fmtInt(m.daysWithSpend) + '</b></div>' +
    '<div class="imp-stat"><small>' + esc(t('imp.stat4')) + '</small><b>' + fmtInt(m.estCount) + '</b></div></div>';

  if (m.fileTotal != null) {
    if (Math.abs(m.total - m.fileTotal) < 1) html2 += '<p class="imp-note"><b>' + esc(t('imp.monthLabel')) + ' ' + esc(monLabel(m.key)) + ':</b> ' + esc(t('imp.ok', { amt: fmtD(m.fileTotal) })) + '</p>';
    else html2 += '<p class="imp-warn"><b>' + esc(monLabel(m.key)) + ':</b> ' + esc(t('imp.diff', { a: fmtD(m.total), b: fmtD(m.fileTotal) })) + '</p>';
  }
  if (m.estCount > 0) html2 += '<p class="imp-note">' + esc(t('imp.estNote', { n: m.estCount })) + '</p>';
  if (hasMonth(m.key)) { var cur = monthItemsTotal(m.key); html2 += '<p class="imp-warn">' + esc(t('imp.exists', { month: monWord(m.key), n: cur.count })) + '</p>'; }
  html2 += '<p class="imp-note">' + t('imp.note') + '</p>';

  var items = m.items.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  html2 += '<div class="imp-table-wrap"><table class="imp-table"><thead><tr>' +
    '<th>' + esc(t('imp.col.date')) + '</th><th>' + esc(t('imp.col.cat')) + '</th><th>' + esc(t('imp.col.name')) + '</th><th>' + esc(t('imp.col.qty')) + '</th><th>' + esc(t('imp.col.price')) + '</th><th style="text-align:right">' + esc(t('imp.col.amount')) + '</th></tr></thead><tbody>';
  items.slice(0, 12).forEach(function (it) {
    html2 += '<tr' + (it.est ? ' class="is-est"' : '') + '><td>' + esc(dmy(it.date)) + (it.est ? ' ~' : '') + '</td>' +
      '<td><span class="dot" style="--tone:' + tone(it.cat) + '"></span>' + esc(catName(it.cat)) + '</td>' +
      '<td>' + esc(it.name) + '</td>' +
      '<td>' + (it.qty == null ? '—' : esc(fmtQty(it.qty, it.unit))) + '</td>' +
      '<td class="num">' + (it.price == null ? '—' : esc(fmtD(it.price))) + '</td>' +
      '<td class="num">' + esc(fmtD(it.amount)) + '</td></tr>';
  });
  html2 += '</tbody></table>' + (items.length > 12 ? '<div class="imp-more">' + esc(t('imp.more', { n: items.length - 12 })) + '</div>' : '') + '</div>';
  html2 += '</div>';
  body.innerHTML = html2;
}
function openImport() {
  if (roBlocked()) { toast(t('ro.bar')); return; }
  impState = { res: null, key: null, file: '', busy: false, err: null };
  renderImport();
  openDlg('#dlgImp');
}
function handleImportFile(file) {
  if (!file) return;
  impState.busy = true; impState.err = null; impState.res = null; impState.key = null;
  impState.file = String(file.name || 'Excel');
  renderImport();
  IMPORT.readFile(file).then(function (res) {
    impState.busy = false; impState.res = res; impState.key = impMonthOf(res);
    renderImport();
    var save = $('#impSave'); if (save && !save.hidden) setTimeout(function () { try { save.focus(); } catch (e) { } }, 40);
  }).catch(function (err) {
    impState.busy = false; impState.res = null;
    impState.err = (err && err.code) || 'bad';
    renderImport();
  });
}
function saveImport() {
  if (roBlocked()) { closeDlg($('#dlgImp')); toast(t('ro.bar')); return; }
  var res = impState.res; if (!res || impState.busy) return;
  var m = null; res.months.forEach(function (x) { if (x.key === impState.key) m = x; });
  if (!m) return;
  var key = m.key;
  store.months[key] = { source: impState.file, imported: true, sheet: res.sheet || '', fileTotal: m.fileTotal == null ? null : m.fileTotal, base: m.items, custom: [], del: [], edits: {} };
  saveStore();
  closeDlg($('#dlgImp'));
  MONTH = monthInfo(key); store.ui.month = key; saveStore();
  UI.tipDay = null; UI.dayFilter = 'all'; UI.catOpen = null; UI.catFilter = 'all'; UI.q = ''; $('#q').value = ''; syncSearchBox();
  animateNum.cur = null;
  refresh({ animate: true });
  window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
  toast(t('imp.done', { month: monWord(key), n: m.count, amt: fmtTr(m.total) }));
}

/* ---------- Tìm kiếm & lọc ---------- */
function syncSearchBox() { var b = $('#searchBox'); if (b) b.classList.toggle('has-q', $('#q').value.trim() !== '' || UI.q.trim() !== ''); }
function setCatFilter(cat) { UI.catFilter = cat; renderLedger(); animateIn($('#ledgerList')); }
function clearFilters() { UI.q = ''; UI.catFilter = 'all'; UI.dayFilter = 'all'; $('#q').value = ''; syncSearchBox(); renderLedger(); animateIn($('#ledgerList')); }

/* ---------- Gắn sự kiện ---------- */
function bindEvents() {
  /* tab + điều hướng bàn phím */
  $$('.tab').forEach(function (tb) {
    tb.addEventListener('click', function () { setView(tb.getAttribute('data-view')); });
    tb.addEventListener('keydown', function (e) {
      var i = VIEWS.indexOf(tb.getAttribute('data-view')), n = i;
      if (e.key === 'ArrowRight') n = (i + 1) % VIEWS.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + VIEWS.length) % VIEWS.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = VIEWS.length - 1;
      else return;
      e.preventDefault();
      var nt = $$('.tab')[n]; nt.focus(); setView(nt.getAttribute('data-view'));
    });
  });
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); setView(g.getAttribute('data-goto'), { focusSearch: g.getAttribute('data-goto') === 'ledger' }); }
  });
  window.addEventListener('hashchange', function () {
    var v = HASH_TO_VIEW[location.hash.replace('#', '')];
    if (v && v !== UI.view) setView(v, { silent: true }); else if (v === UI.view) window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
  });
  window.addEventListener('resize', moveIndicator);
  var tb = $('#topbar');
  var onScroll = function () { if (tb) tb.classList.toggle('is-stuck', window.scrollY > 6); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* giao diện sáng / tối */
  $('#btnTheme').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(cur === 'dark' ? 'light' : 'dark', { rerender: true });
  });

  /* menu chọn tháng */
  var periodBtn = $('#periodBtn'), periodMenu = $('#periodMenu');
  periodBtn.addEventListener('click', function () { renderPeriodMenu(); toggleMenu(periodBtn, periodMenu); if (periodMenu.classList.contains('is-open')) { var on = $('.menu__item.is-on', periodMenu); if (on) setTimeout(function () { try { on.focus({ preventScroll: true }); } catch (e) { } }, 30); } });
  $('#langBtn').addEventListener('click', function () { toggleMenu($('#langBtn'), $('#langMenu')); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.menu-wrap')) closeMenus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var open = $('.menu.is-open'); if (open) { var id = open.id === 'periodMenu' ? '#periodBtn' : '#langBtn'; closeMenus(); try { $(id).focus(); } catch (er) { } } } });

  /* chọn mục trong menu (uỷ quyền) */
  document.addEventListener('click', function (e) {
    var lm = e.target.closest('[data-lang]');
    if (lm) { closeMenus(); applyLang(lm.getAttribute('data-lang')); return; }
    var mImp = e.target.closest('#menuImport');
    if (mImp) { closeMenus(); openImport(); return; }
    var delM = e.target.closest('[data-del-month]');
    if (delM) { closeMenus(); askDelMonth(delM.getAttribute('data-del-month')); return; }
    var mo = e.target.closest('[data-month]');
    if (mo) { closeMenus(); setMonth(mo.getAttribute('data-month'), { scroll: true }); }
  });

  /* đổi cách xem tuần */
  $('#weekSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-mode]'); if (!b) return;
    UI.weekMode = b.getAttribute('data-mode');
    renderWeekChart();
    renderHighlights();
    drawIn($('#weekChartWrap'));
  });

  /* bấm hạng mục để mở danh sách con */
  $('#catList').addEventListener('click', function (e) {
    var m = e.target.closest('[data-open-cat]');
    if (m) { UI.catFilter = m.getAttribute('data-open-cat'); UI.q = ''; UI.dayFilter = 'all'; $('#q').value = ''; syncSearchBox(); setView('ledger'); animateIn($('#ledgerList')); return; }
    var b = e.target.closest('[data-cat-toggle]'); if (!b) return;
    var k = b.getAttribute('data-cat-toggle');
    UI.catOpen = (UI.catOpen === k) ? null : k;
    $$('.cat-wrap', $('#catList')).forEach(function (w) {
      var tgl = w.querySelector('[data-cat-toggle]');
      var on = tgl && tgl.getAttribute('data-cat-toggle') === UI.catOpen;
      w.classList.toggle('is-open', on); if (tgl) { tgl.classList.toggle('is-open', on); tgl.setAttribute('aria-expanded', on ? 'true' : 'false'); }
    });
  });

  /* donut: rê chuột đổi số giữa, bấm để lọc */
  var donutEl = $('#donut');
  canHover(donutEl) && donutEl.addEventListener('mouseover', function (e) { var tg = e.target.closest('[data-cat]'); if (tg) donutMidShow(tg.getAttribute('data-cat'), donutEl.__segs); });
  donutEl.addEventListener('mouseleave', donutMidDefault);
  $('#donutLegend').addEventListener('mouseover', function (e) { var tg = e.target.closest('[data-cat-hover]'); if (tg) donutMidShow(tg.getAttribute('data-cat-hover'), donutEl.__segs); });
  $('#donutLegend').addEventListener('mouseleave', donutMidDefault);
  $('#donutLegend').addEventListener('click', function (e) { var tg = e.target.closest('[data-cat-jump]'); if (tg) { UI.catFilter = tg.getAttribute('data-cat-jump'); UI.q = ''; $('#q').value = ''; syncSearchBox(); setView('ledger'); } });
  $('#donutSvg').addEventListener('click', function (e) { var tg = e.target.closest('[data-cat]'); if (tg) { UI.catFilter = tg.getAttribute('data-cat'); UI.q = ''; $('#q').value = ''; syncSearchBox(); setView('ledger'); } });
  $('#donutSvg').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { var tg = e.target.closest('[data-cat]'); if (tg) { e.preventDefault(); UI.catFilter = tg.getAttribute('data-cat'); UI.q = ''; $('#q').value = ''; syncSearchBox(); setView('ledger'); } } });
  $('#donutSvg').addEventListener('focusin', function (e) { var tg = e.target.closest('[data-cat]'); if (tg) donutMidShow(tg.getAttribute('data-cat'), donutEl.__segs); });
  $('#donutSvg').addEventListener('focusout', donutMidDefault);

  /* bấm khoản trong top → mở sổ lọc theo tên */
  ['#topList', '#top10List'].forEach(function (sel) {
    $(sel).addEventListener('click', function (e) {
      var b = e.target.closest('[data-agg]'); if (!b) return;
      var name = b.getAttribute('data-agg');
      UI.q = name; UI.catFilter = b.getAttribute('data-cat'); UI.dayFilter = 'all'; $('#q').value = name; syncSearchBox();
      setView('ledger');
    });
  });

  /* lịch: bấm / chạm để chọn ngày, hiện bảng chi tiết ngày bên dưới */
  $('#calGrid').addEventListener('click', function (e) {
    var c = e.target.closest('[data-day]'); if (!c) return;
    var d = c.getAttribute('data-day');
    UI.tipDay = (UI.tipDay === d) ? null : d;
    $$('.cal__cell', $('#calGrid')).forEach(function (x) {
      var on = x.getAttribute('data-day') === UI.tipDay;
      x.classList.toggle('is-sel', on);
      if (x.hasAttribute('aria-expanded')) x.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    renderCalDetail();
  });
  $('#calGrid').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { var c = e.target.closest('[data-day]'); if (c) { e.preventDefault(); c.click(); } } });
  $('#calDetail').addEventListener('click', function (e) {
    if (e.target.closest('[data-cal-close]')) { UI.tipDay = null; renderCalendar(); renderCalDetail(); return; }
    var v = e.target.closest('[data-cal-view]'); if (!v) return;
    UI.dayFilter = v.getAttribute('data-cal-view'); UI.catFilter = 'all'; UI.q = ''; $('#q').value = ''; syncSearchBox();
    setView('ledger');
  });

  /* sổ chi tiết */
  var qEl = $('#q'), qTimer = null;
  qEl.addEventListener('input', function () {
    syncSearchBox(); clearTimeout(qTimer);
    qTimer = setTimeout(function () { UI.q = qEl.value; renderLedger(); animateIn($('#ledgerList')); }, 110);
  });
  $('#qClear').addEventListener('click', function () { qEl.value = ''; UI.q = ''; syncSearchBox(); renderLedger(); animateIn($('#ledgerList')); qEl.focus(); });
  $('#chips').addEventListener('click', function (e) { var b = e.target.closest('[data-cat-filter]'); if (b) setCatFilter(b.getAttribute('data-cat-filter')); });
  $('#ledgerSum').addEventListener('click', function (e) { if (e.target.closest('#btnClearFilter')) clearFilters(); });
  $('#ledgerList').addEventListener('click', function (e) {
    var ed = e.target.closest('[data-edit]'); if (ed) { openEditDialog(ed.getAttribute('data-edit')); return; }
    var d = e.target.closest('[data-del]'); if (d) askDelete(d.getAttribute('data-del'));
    if (e.target.closest('#btnClearFilter2')) clearFilters();
  });
  $('#btnReset').addEventListener('click', resetMonth);

  /* nhập Excel */
  var bImp = $('#btnImport'); if (bImp) bImp.addEventListener('click', openImport);
  var bExp = $('#btnExport'); if (bExp) bExp.addEventListener('click', exportCSV);
  $('#dlgImp').addEventListener('change', function (e) { if (e.target && e.target.id === 'impFile') handleImportFile(e.target.files && e.target.files[0]); });
  $('#dlgImp').addEventListener('click', function (e) {
    if (e.target.closest('[data-imp-clear]')) { impState = { res: null, key: null, file: '', busy: false, err: null }; renderImport(); return; }
    var mb = e.target.closest('[data-imp-month]'); if (mb) { impState.key = mb.getAttribute('data-imp-month'); renderImport(); return; }
  });
  $('#impSave').addEventListener('click', saveImport);
  var dlgImp = $('#dlgImp'), dropTimer = null;
  dlgImp.addEventListener('dragover', function (e) { if (!impState.res && !impState.busy) { e.preventDefault(); var dr = $('#impDrop'); if (dr) dr.classList.add('is-over'); } });
  dlgImp.addEventListener('dragleave', function (e) { var dr = $('#impDrop'); if (dr && (!e.relatedTarget || !dlgImp.contains(e.relatedTarget))) dr.classList.remove('is-over'); });
  dlgImp.addEventListener('drop', function (e) {
    if (!impState.res && !impState.busy) {
      e.preventDefault();
      var dr = $('#impDrop'); if (dr) dr.classList.remove('is-over');
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleImportFile(f);
    }
  });

  /* xoá tháng */
  $('#dlgDelYes').addEventListener('click', doDelMonth);

  /* thêm khoản */
  $('#btnAdd').addEventListener('click', openAddDialog);
  $('#fab').addEventListener('click', openAddDialog);
  $('#fAdd').addEventListener('submit', submitAdd);
  $('#fQty').addEventListener('input', recalcAmount);
  $('#fPrice').addEventListener('input', function () { var s = this.value; var d = s.replace(/[^\d]/g, ''); if (d !== s) this.value = d.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); recalcAmount(); });
  $('#fAmount').addEventListener('input', function () { var d = this.value.replace(/[^\d]/g, ''); this.value = d === '' ? '' : fmtInt(parseInt(d, 10)); amtManual = true; updatePreview(); });
  $('#fDate').addEventListener('change', updatePreview);
  $('#fName').addEventListener('input', function () { if (this.value.trim()) { this.classList.remove('is-bad'); $('#errName').classList.remove('is-show'); } });
  $$('#fAdd input, #fAdd select, #fAdd textarea').forEach(function (el) { el.addEventListener('input', function () { el.classList.remove('is-bad'); var fld = el.closest('.field'); var er = fld && fld.querySelector('.field__err'); if (er) er.classList.remove('is-show'); }); });

  /* đóng dialog: bấm nền hoặc nút [data-close] */
  $$('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-close]')) closeDlg(d); });
  });
  $('#dlgOkYes').addEventListener('click', doDelete);

  /* toast */
  $('#toastAct').addEventListener('click', function () { if (toastCb) { var cb = toastCb; toastCb = null; cb(); } });

  /* xuất CSV */
}

function canHover(el) { try { return window.matchMedia('(hover: hover)').matches; } catch (e) { return true; } }

/* ---------- Khởi động ---------- */
function boot() {
  applyTheme(store.ui.theme, { persist: false });
  LANG = LANGS.indexOf(store.ui.lang) >= 0 ? store.ui.lang : 'vi';
  applyI18n(document);
  renderLangMenu();
  fillCats();
  var startKey = (store.ui.month && hasMonth(store.ui.month)) ? store.ui.month : BASE_MONTH;
  MONTH = monthInfo(startKey); store.ui.month = startKey; saveStore();
  bindEvents();
  C = compute();
  renderAll({ animate: true });
  var start = HASH_TO_VIEW[location.hash.replace('#', '')] || 'overview';
  setView(start, { silent: true, scroll: false });
  var act = $('#view-' + start); drawIn(act);
  moveIndicator();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);
  window.addEventListener('load', moveIndicator);
  animateIn(document);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
