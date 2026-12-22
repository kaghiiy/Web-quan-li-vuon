/* ============================================================
   SỔ CHI TIÊU VƯỜN SẦU RIÊNG — v2
   Phần 2: vẽ giao diện (mọi chữ qua t(), số liệu theo tháng đang xem)
   ============================================================ */
'use strict';

var REDUCED = false;
try { REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
var UI = { view: 'overview', weekMode: 'A', catOpen: null, q: '', catFilter: 'all', dayFilter: 'all', tipDay: null };
var C = null;
var DONUT_R = 66, DONUT_C = 2 * Math.PI * DONUT_R;

function norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); }
function unitLabel(u) {
  if (u == null || u === '') return '';
  var k = { 'công': 'unit.cong', 'cuộn': 'unit.roll', 'cái': 'unit.piece' }[u];
  return k ? t(k, {}) : u;
}
function fmtQty(q, u) { if (q == null) return '—'; var s = (Math.round(q * 100) / 100).toLocaleString(loc()); if (u) s += ' ' + unitLabel(u); return s; }
/* Mô tả gộp: '02/11 · Phân bón & thuốc' | '02/11 · Công thuê · 6 khoản' | '13 lần · 02/11 → 22/11' */
function aggDesc(a) {
  var uniq = [], i;
  a.dates.forEach(function (d) { if (uniq.indexOf(d) === -1) uniq.push(d); });
  uniq.sort();
  if (a.count === 1) return t('agg.d1', { date: dmy(uniq[0]), cat: catName(a.cat) });
  if (uniq.length === 1) return t('agg.dn', { date: dmy(uniq[0]), cat: catName(a.cat), n: a.count });
  return t('agg.times', { n: a.count, d1: dmy(uniq[0]), d2: dmy(uniq[uniq.length - 1]) });
}
function icon(cat) { return ICON[cat] || ICON.khac; }
function catSorted() { return CAT_ORDER.filter(function (c) { return C.byCat[c].amount > 0 || C.byCat[c].count > 0; }).sort(function (a, b) { return C.byCat[b].amount - C.byCat[a].amount; }); }
function wdShort(isoStr) { return t('wds.' + parseISO(isoStr).getDay()); }
function unitTxt() { return LANG === 'vi' ? 'đ' : '₫'; }

/* Hiện dần các khối .reveal (bỏ qua nếu người dùng tắt chuyển động) */
function animateIn(root) {
  if (!root) return;
  var els = $$('.reveal', root);
  if (REDUCED || !('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('is-in'); }); return; }
  if (!animateIn.io) {
    animateIn.io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); animateIn.io.unobserve(en.target); } });
    }, { threshold: 0.06 });
  }
  els.forEach(function (el) {
    if (el.classList.contains('is-in')) return;
    var r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.92 && r.bottom > 0) { el.classList.add('is-in'); return; }
    animateIn.io.observe(el);
  });
}
/* Bật hiệu ứng "vẽ" thanh / cột / biểu đồ tròn trong một khối */
function drawIn(root) {
  if (!root) return;
  root.classList.remove('is-drawn');
  void root.offsetWidth;
  if (REDUCED) { root.classList.add('is-drawn'); return; }
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('is-drawn'); }); });
}
/* Đếm số tiền nhảy dần về giá trị mới */
function animateNum(el, to) {
  var from = animateNum.cur != null ? animateNum.cur : 0;
  animateNum.cur = to;
  if (el.__tk) cancelAnimationFrame(el.__tk);
  if (REDUCED || from === to) { el.textContent = fmtInt(to); return; }
  var t0 = performance.now(), dur = 900;
  function step(now) {
    var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
    el.textContent = fmtInt(from + (to - from) * e);
    if (p < 1) el.__tk = requestAnimationFrame(step); else { el.__tk = 0; el.textContent = fmtInt(to); }
  }
  el.__tk = requestAnimationFrame(step);
}

/* ---------- Hero ---------- */
function renderHero(animate) {
  var num = $('#heroNum'); if (!num) return;
  var P = mParams(MONTH.key);
  var val = $('#heroVal');
  if (!val) { num.innerHTML = '<span id="heroVal"></span><span class="unit" aria-hidden="true">' + unitTxt() + '</span>'; val = $('#heroVal'); }
  else { var un = $('.unit', num); if (un) un.textContent = unitTxt(); }
  num.setAttribute('aria-label', t('hero.aria', { amt: fmtD(C.total) }));
  if (!animate || animateNum.cur == null) { animateNum.cur = C.total; val.textContent = fmtInt(C.total); } else animateNum(val, C.total);

  var lbl = $('#heroLabel'); if (lbl) lbl.textContent = t('hero.label', P);
  var lt = $('#heroLinkTxt'); if (lt) lt.textContent = t('hero.link', { n: C.count });
  var hl = $('#heroLink'); if (hl) hl.setAttribute('aria-label', t('hero.link', { n: C.count }));

  var ws = $('#heroWords');
  if (ws) {
    var html = '<span><b>' + esc(t('hero.wItems', { n: C.count })) + '</b></span><span class="sep" aria-hidden="true">·</span><span><b>' + esc(t('hero.wDays', { n: C.daysWithSpend })) + '</b></span>';
    if (C.daysWithSpend > 0 && C.total > 0) html += '<span class="sep" aria-hidden="true">·</span><span class="avg">' + t('hero.wAvg', { x: fmtTrShort(C.total / C.daysWithSpend) }) + '</span>';
    ws.innerHTML = html;
  }

  /* đường chi lũy kế theo ngày trong tháng */
  var svg = $('#heroSpark');
  if (svg) {
    var days = MONTH.days, cum = 0, acc = [], d, k;
    for (d = 1; d <= days; d++) { k = MONTH.key + '-' + pad2(d); if (C.daily[k]) cum += C.daily[k].total; acc.push(cum); }
    var max = Math.max.apply(null, acc.concat([1]));
    var X0 = 10, X1 = 510, Y0 = 62, Y1 = 7, den = days > 1 ? days - 1 : 1;
    var pts = acc.map(function (v, i) { return [X0 + (X1 - X0) * (i / den), Y0 - (Y0 - Y1) * (v / max)]; });
    var line = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L');
    var area = line + ' L' + X1 + ' ' + (Y0 + 6) + ' L' + X0 + ' ' + (Y0 + 6) + ' Z';
    var len = 0; for (d = 1; d < pts.length; d++) len += Math.hypot(pts[d][0] - pts[d - 1][0], pts[d][1] - pts[d - 1][1]);
    var pk = null, lblTxt = '';
    if (C.maxDay) {
      var dayNum = +C.maxDay.date.slice(8, 10); pk = pts[Math.min(Math.max(dayNum, 1), days) - 1];
      lblTxt = wdShort(C.maxDay.date) + ' ' + dmy(C.maxDay.date);
    }
    var last = pts[pts.length - 1];
    svg.setAttribute('aria-label', t('hero.sparkAria', { m: P.mon }));
    var sh = '<defs><linearGradient id="spGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3C68E" stop-opacity=".46"/><stop offset="1" stop-color="#E3C68E" stop-opacity="0"/></linearGradient></defs>' +
      '<path class="sp-area" d="' + area + '"/>' +
      '<path class="sp-line" d="' + line + '" style="--len:' + Math.max(1, Math.round(len)) + '"/>';
    if (pk && C.total > 0) {
      var lblX = pk[0] + 10, anchor = 'start'; if (pk[0] > 420) { lblX = pk[0] - 10; anchor = 'end'; }
      sh += '<circle class="sp-dot" cx="' + pk[0].toFixed(1) + '" cy="' + pk[1].toFixed(1) + '" r="4.5"/>';
    }
    if (C.total > 0) sh += '<circle class="sp-dot" cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="3.2"/>';
    if (pk && C.total > 0) sh += '<text class="sp-label" x="' + lblX.toFixed(1) + '" y="' + Math.max(12, pk[1] - 9).toFixed(1) + '" text-anchor="' + anchor + '">' + esc(lblTxt) + '</text>';
    svg.innerHTML = sh;
  }
  var cap = $('#heroCap'), capBox = $('.heat__spark-cap');
  if (cap) {
    if (C.maxBuyDay) { cap.textContent = dmy(C.maxBuyDay.date) + ' · ' + fmtTr(C.maxBuyDay.amount); if (capBox) capBox.style.visibility = ''; }
    else if (capBox) capBox.style.visibility = 'hidden';
  }
}

/* ---------- 4 thẻ nổi bật ---------- */
var HL_CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4M16 2v4M3 10h18"/><rect x="3" y="4" width="18" height="18" rx="3"/></svg>';
var HL_TREND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>';
function renderHighlights() {
  var root = $('#hlGrid'); if (!root) return;
  var cards = [], i;

  /* 1. Hạng mục chi nhiều nhất */
  if (C.topCat && C.total > 0) {
    var tc = C.topCat, share = tc.amount / C.total;
    cards.push('<article class="hl-card hl-card--accent" style="--i:1"><div class="hl-card__k">' + icon(tc.cat) + esc(t('hl.topCat.k')) + '</div><div class="hl-card__v">' + esc(catName(tc.cat)) + '</div>' +
      '<div class="hl-card__s">' + t('hl.topCat.s', { amt: fmtD(tc.amount), n: tc.count, p: pctStr(share) }) + '</div>' +
      '<div class="hl-card__bar" aria-hidden="true"><i style="width:' + (share * 100).toFixed(1) + '%"></i></div></article>');
  }
  /* 2. Ngày chi nhiều nhất */
  if (C.maxDay) {
    var md = C.maxDay, topOnDay = null;
    Object.keys(md.byCat).forEach(function (k) { if (!topOnDay || md.byCat[k] > topOnDay.amt) topOnDay = { cat: k, amt: md.byCat[k] }; });
    var bars = '<div class="hl-card__spark" aria-hidden="true">', keys = Object.keys(md.byCat).sort(function (a, b) { return md.byCat[b] - md.byCat[a]; }), mx = md.total || 1;
    keys.forEach(function (k, j) { bars += '<i style="--h:' + Math.max(10, md.byCat[k] / mx * 100).toFixed(1) + '%;--d:' + j + ';background:' + tone(k) + '"></i>'; });
    bars += '</div>';
    cards.push('<article class="hl-card hl-card--dark" style="--i:2"><div class="hl-card__k">' + HL_CAL + esc(t('hl.maxDay.k')) + '</div><div class="hl-card__v">' + dmy(md.date) + '<small>' + esc(wdOf(md.date)) + '</small></div>' +
      '<div class="hl-card__s">' + t('hl.maxDay.s', { amt: fmtD(md.total), n: md.count, cat: esc(catName(topOnDay.cat)), amt2: fmtTr(topOnDay.amt) }) + '</div>' + bars + '</article>');
  }
  /* 3. Tuần nặng nhất (4 tuần đầu tháng, theo cách xem đang chọn) */
  var hasA = C.hasWeekA, modeA = hasA && UI.weekMode === 'A';
  var arr = modeA ? C.weekA.slice(0, 4) : [C.weekB[0], C.weekB[1], C.weekB[2], C.weekB[3]];
  var sum4 = 0; for (i = 0; i < 4; i++) sum4 += arr[i];
  if (sum4 > 0) {
    var peak = 0, low = 0;
    for (i = 1; i < 4; i++) { if (arr[i] > arr[peak]) peak = i; if (arr[i] < arr[low]) low = i; }
    var prev = peak > 0 ? arr[peak - 1] : null, badge = '', trend = '', pctTxt = '', span = fmtTr(arr[peak] - arr[low]), base = modeA ? 'hl.week.s' : 'hl.week.sFlat';
    if (prev != null && prev > 0) {
      var up = arr[peak] >= prev; pctTxt = pctStr(Math.abs(arr[peak] - prev) / prev); trend = up ? t('trend.up') : t('trend.down');
      badge = '<span class="hl-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (up ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6') + '"/></svg>' + esc(pctTxt) + '</span>';
    }
    var s3 = trend ? t(base, { amt: fmtD(arr[peak]), trend: trend, p: pctTxt, span: span }) : t(base + 'NoPrev', { amt: fmtD(arr[peak]), span: span });
    var mxA = arr[peak] || 1, sp = '<div class="hl-card__spark" aria-hidden="true">';
    arr.forEach(function (v, j) { sp += '<i style="--h:' + Math.max(10, v / mxA * 100).toFixed(1) + '%;--d:' + j + (j === peak ? ';background:var(--champagne)' : '') + '"></i>'; });
    sp += '</div>';
    cards.push('<article class="hl-card" style="--i:3"><div class="hl-card__k">' + HL_TREND + esc(t('hl.week.k')) + badge + '</div><div class="hl-card__v">' + esc(t('week.n', { k: peak + 1 })) + ' <small>' + esc(modeA ? t('hl.week.note') : t('hl.week.noteFlat')) + '</small></div>' +
      '<div class="hl-card__s">' + s3 + '</div>' + sp + '</article>');
  }
  /* 4. Mua phân bón & thuốc (thẻ rộng) */
  if (C.byCat['vat-tu'].amount > 0) {
    var names = Object.keys(C.buyers).length, dates = Object.keys(C.buyDaily).sort();
    var dts = '<div class="hl-card__dates" role="list" aria-label="' + esc(t('hl.buy.aria')) + '">';
    dates.forEach(function (dk) { dts += '<span role="listitem">' + dmy(dk) + '<b>' + fmtTr(C.buyDaily[dk]) + '</b></span>'; });
    dts += '</div>';
    cards.push('<article class="hl-card hl-card--wide" style="--i:4"><div class="hl-card__body"><div class="hl-card__k">' + icon('vat-tu') + t('hl.buy.k') + '</div>' +
      '<div class="hl-card__v">' + fmtTr(C.byCat['vat-tu'].amount) + '<small>' + esc(t('nItems', { n: C.byCat['vat-tu'].count })) + '</small></div>' +
      '<div class="hl-card__s">' + t('hl.buy.s', { products: names, dates: dates.length }) + '</div></div>' + dts + '</article>');
  }
  root.innerHTML = cards.join('');
}

/* ---------- Biểu đồ tuần ---------- */
function renderWeekChart() {
  var wrap = $('#weekChartWrap'), legend = $('#weekLegend'), sub = $('#weekSub'), seg = $('#weekSeg');
  if (!wrap) return;
  var defs = weekDefs(), hasA = C.hasWeekA, mode = UI.weekMode;
  if (mode === 'A' && !hasA) mode = 'B';
  if (seg) {
    seg.hidden = !hasA;
    $$('[data-mode]', seg).forEach(function (b) { var on = b.getAttribute('data-mode') === mode; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  var vals, by, part, labels = [], ranges = [];
  if (mode === 'A') { vals = C.weekA.slice(0, 4); by = C.weekAbyCat; part = defs.slice(0, 4); }
  else { vals = C.weekB.slice(); by = C.weekBbyCat; part = defs; }
  part.forEach(function (w) { labels.push(w.label); ranges.push(dmyRange(w.range)); });
  var n = vals.length, max = Math.max.apply(null, vals.concat([1])), peak = 0;
  for (var q = 1; q < n; q++) if (vals[q] > vals[peak]) peak = q;
  var sc = niceScale(max, 4), ticks = sc.ticks.map(function (v) { return fmtTrShort(v); });
  var sum = vals.reduce(function (a, b) { return a + b; }, 0);

  /* lưới trục + nhãn (đơn vị triệu) — một lần cho cả biểu đồ */
  var grid = '<div class="week-chart__grid" aria-hidden="true">' + ticks.slice().reverse().map(function (tv, k) { return '<i data-v="' + esc(tv) + (k === ticks.length - 1 ? ' tr' : '') + '"></i>'; }).join('') + '</div>';
  var html = '<div class="week-chart week-chart--n' + n + '" id="weekChart" role="group" aria-label="' + esc(t('week.aria')) + '">' + grid;
  vals.forEach(function (v, i) {
    var ratio = v / sc.max, bar = '', stack = '';
    if (mode === 'B' && v > 0) {
      CAT_ORDER.forEach(function (k) { var a = by[i][k] || 0; if (a > 0) stack += '<i style="--h:' + (a / v * 100).toFixed(2) + '%;--tone:' + tone(k) + '"></i>'; });
      bar = '<span class="wk__bar wk__bar--stack" style="height:calc((100% - 40px) * ' + ratio.toFixed(4) + ')"><span class="wk__val">' + esc(fmtTr(v)) + '</span>' + (stack ? '<span class="wk__stack">' + stack + '</span>' : '') + '</span>';
    } else if (v > 0) {
      bar = '<span class="wk__bar" style="height:calc((100% - 40px) * ' + ratio.toFixed(4) + ')"><span class="wk__val">' + esc(fmtTr(v)) + '</span></span>';
    }
    html += '<div class="wk' + (v > 0 && i === peak ? ' wk--peak' : '') + '" style="--i:' + i + '" tabindex="0" aria-label="' + esc(labels[i] + ': ' + fmtD(v)) + '">' + bar +
      '<div class="wk__x">' + esc(labels[i]) + '<small>' + esc(ranges[i]) + '</small></div></div>';
  });
  html += '</div>';
  wrap.innerHTML = html;

  if (sub) {
    if (mode === 'A') sub.textContent = t('week.subA');
    else if (hasA) sub.innerHTML = t('week.subB', { amt: fmtD(C.byCat['vat-tu'].amount) });
    else sub.textContent = t('week.subFlat');
  }
  if (legend) {
    if (mode === 'A') {
      legend.innerHTML = '<span class="week-legend__note" style="--tone:' + tone('cong') + '"><i></i>' + esc(t('week.legendA')) + '</span><span class="week-legend__tot">' + t('week.legendTot4', { amt: fmtD(sum) }) + '</span>';
    } else {
      var lg = '';
      CAT_ORDER.forEach(function (k) { if (C.byCat[k].amount > 0) lg += '<span style="--tone:' + tone(k) + '"><i></i>' + esc(catName(k)) + '</span>'; });
      legend.innerHTML = lg + '<span class="week-legend__tot">' + t('week.legendTot', { amt: fmtD(sum) }) + '</span>';
    }
  }
}

/* ---------- Khoản chi lớn nhất ---------- */
function renderTopList(el, list, withShare) {
  if (!el) return;
  if (!list.length) { el.innerHTML = '<p class="ledger__empty"><span>' + esc(t('top.empty')) + '</span></p>'; return; }
  var html = '';
  list.forEach(function (a, i) {
    html += '<button type="button" class="top-row" data-agg="' + esc(a.name) + '" data-cat="' + esc(a.cat) + '" style="--tone:' + tone(a.cat) + '">' +
      '<span class="top-row__r">' + (i + 1) + '</span>' +
      '<span class="top-row__n">' + esc(a.name) + '</span>' +
      '<span class="top-row__v">' + fmtD(a.amount) + (withShare ? '<small>' + esc(t('agg.share', { p: pctStr(a.amount / (C.total || 1)) })) + '</small>' : '') + '</span>' +
      '<span class="top-row__d"><i></i>' + esc(aggDesc(a)) + '</span></button>';
  });
  el.innerHTML = html;
}

/* ---------- Lịch ---------- */
function calLevel(amount) { if (!(amount > 0)) return 0; if (amount <= 1000000) return 1; if (amount <= 2500000) return 2; if (amount <= 10000000) return 3; if (amount <= 60000000) return 4; return 5; }
function renderCalendar() {
  var grid = $('#calGrid'); if (!grid) return;
  var P = mParams(MONTH.key), first = parseISO(MONTH.first), offset = (first.getDay() + 6) % 7, html = '', i, d;
  for (i = 0; i < 7; i++) html += '<div class="cal__dow" aria-hidden="true">' + esc(t('wds.' + ((i + 1) % 7))) + '</div>';
  for (i = 0; i < offset; i++) html += '<div class="cal__cell cal__cell--off" aria-hidden="true"></div>';
  for (d = 1; d <= MONTH.days; d++) {
    var k = MONTH.key + '-' + pad2(d), dd = C.daily[k], lv = dd ? calLevel(dd.total) : 0, col = (offset + d - 1) % 7;
    var cls = 'cal__cell' + (lv ? ' cal__cell--l' + lv : ' cal__cell--zero');
    if (col === 0) cls += ' cal__cell--c1'; if (col === 6) cls += ' cal__cell--c7';
    if (col <= 1) cls += ' cal__cell--tl'; if (col >= 5) cls += ' cal__cell--tr';
    if (UI.tipDay === k) cls += ' is-sel';
    var tip = '', small = '';
    if (dd) {
      var catKeys = Object.keys(dd.byCat).sort(function (a, b) { return dd.byCat[b] - dd.byCat[a]; });
      var segs = catKeys.slice(0, 3).map(function (c) { return esc(catName(c)) + ' ' + fmtD(dd.byCat[c]); }).join(' · ') + (catKeys.length > 3 ? ' · …' : '');
      tip = '<span class="cal__tip" role="tooltip"><b>' + esc(wdOf(k) + ', ' + dmy(k) + ' · ' + fmtD(dd.total) + (dd.est ? ' (' + t('cal.hasEst') + ')' : '')) + '</b>' + segs + '</span>';
      small = (dd.est ? '~' : '') + fmtTrShort(dd.total);
    }
    var aria = t('cal.ariaDay', { wd: wdOf(k), date: dmy(k), spend: dd ? ': ' + fmtD(dd.total) + ', ' + t('nItems', { n: dd.count }) : ': ' + t('cal.noSpend') });
    html += '<div class="' + cls + '" role="listitem" tabindex="' + (dd ? 0 : -1) + '" data-day="' + k + '" aria-label="' + esc(aria) + '"' + (dd ? ' aria-expanded="' + (UI.tipDay === k ? 'true' : 'false') + '"' : '') + '>' +
      '<b>' + d + '</b>' + (small ? '<small>' + esc(small) + '</small>' : '') + tip + '</div>';
  }
  var total = offset + MONTH.days, rem = (7 - total % 7) % 7;
  for (i = 0; i < rem; i++) html += '<div class="cal__cell cal__cell--off" aria-hidden="true"></div>';
  grid.innerHTML = html;
  grid.setAttribute('aria-label', t('cal.aria', { m: P.m, mon: P.mon, y: P.y }));
  var lg = $('#calLegend');
  if (lg) lg.innerHTML = '<span>' + esc(t('cal.less')) + '</span><i class="lg1"></i><i class="lg2"></i><i class="lg3"></i><i class="lg4"></i><i class="lg5"></i><span class="cal-legend__note">' + esc(t('cal.note')) + '</span>';
}
function renderCalDetail() {
  var box = $('#calDetail'); if (!box) return;
  var k = UI.tipDay, dd = k && C.daily[k];
  if (!k || !dd) { box.className = 'cal-detail'; box.innerHTML = ''; return; }
  var items = C.items.filter(function (it) { return it.date === k; }).sort(function (a, b) { return b.amount - a.amount; });
  var cats = Object.keys(dd.byCat).sort(function (a, b) { return dd.byCat[b] - dd.byCat[a]; });
  var html = '<div class="cal-detail__h"><div><b>' + esc(wdOf(k) + ', ' + dmy(k)) + '</b><small>' + esc(t('nItems', { n: dd.count })) + (dd.est ? ' · ' + esc(t('cal.hasEst')) : '') + '</small></div><strong>+' + fmtD(dd.total) + '</strong>' +
    '<button type="button" class="cal-detail__x" data-cal-close>' + esc(t('cal.det.close')) + '</button></div>';
  html += '<div class="cal-detail__cats">' + cats.map(function (c) { return '<span style="--tone:' + tone(c) + '"><i></i>' + esc(catName(c)) + ' ' + fmtD(dd.byCat[c]) + '</span>'; }).join('') + '</div>';
  html += '<div class="cal-detail__items">' + items.slice(0, 6).map(function (it) {
    return '<div><span>' + esc(it.name) + '</span><em>' + esc(catName(it.cat)) + (it.est ? ' · ' + esc(t('cal.estShort')) : '') + '</em><b>' + fmtD(it.amount) + '</b></div>';
  }).join('') + '</div>';
  if (items.length > 6) html += '<p class="cal-detail__more">' + esc(t('cal.det.more', { n: items.length - 6 })) + '</p>';
  html += '<div style="margin-top:10px"><button type="button" class="btn btn--soft" data-cal-view="' + k + '" style="height:36px;font-size:13.5px">' + esc(t('cal.det.view')) + '</button></div>';
  box.innerHTML = html; box.className = 'cal-detail is-show';
}

/* ---------- Phân tích ---------- */
function renderKpis() {
  var root = $('#kpiRow'); if (!root) return;
  var P = mParams(MONTH.key);
  var avg = C.daysWithSpend ? C.total / C.daysWithSpend : 0, k = [];
  k.push({ tone: tone('vat-tu'), k: t('kpi.total', { m: P.m, mon: P.mon }), v: fmtTr(C.total), s: t('kpi.totalS', { n: C.count, d: C.daysWithSpend }) });
  k.push({ tone: tone('cong'), k: t('kpi.avg'), v: fmtTr(avg), s: t('kpi.avgS', { d: C.daysWithSpend }) });
  if (C.maxDay) k.push({ tone: tone('cong-trinh'), k: t('kpi.max'), v: fmtTr(C.maxDay.total), s: t('kpi.maxS', { date: dmy(C.maxDay.date), wd: wdOf(C.maxDay.date), n: C.maxDay.count }) });
  var pt = C.byCat['vat-tu'];
  if (pt.amount > 0 && C.total > 0) k.push({ tone: tone('vat-tu'), k: t('kpi.pt'), v: fmtTr(pt.amount), s: t('kpi.ptS', { p: pctStr(pt.amount / C.total), n: pt.count }), w: pt.amount / C.total * 100 });
  root.innerHTML = k.map(function (x, i) {
    return '<article class="kpi reveal" style="--tone:' + x.tone + '"><div class="kpi__k"><i></i>' + esc(x.k) + '</div><div class="kpi__v">' + esc(x.v) + '</div><div class="kpi__s">' + x.s + '</div>' +
      (x.w != null ? '<div class="kpi__bar"><i style="--w:' + Math.min(100, x.w).toFixed(1) + '%"></i></div>' : '') + '</article>';
  }).join('');
}

function renderCatList() {
  var root = $('#catList'); if (!root) return;
  var cats = catSorted();
  if (!cats.length) { root.innerHTML = '<p class="ledger__empty"><span>' + esc(t('top.empty')) + '</span></p>'; return; }
  var mx = C.byCat[cats[0]].amount || 1, html = '';
  if (UI.catOpen && cats.indexOf(UI.catOpen) < 0) UI.catOpen = null;
  cats.forEach(function (c, i) {
    var b = C.byCat[c], open = UI.catOpen === c;
    var list = C.aggList.filter(function (a) { return a.cat === c; });
    var subHtml = list.slice(0, 6).map(function (a) {
      var q = '';
      if (a.qty) q = '<span class="sub-row__q">' + esc(fmtQty(a.qty, a.unit)) + (a.count > 1 ? ' · ' + esc(t('cat.times', { n: a.count })) : '') + '</span>';
      else if (a.count > 1) q = '<span class="sub-row__q">' + esc(t('cat.times', { n: a.count })) + '</span>';
      return '<div class="sub-row"><span class="sub-row__n">' + esc(a.name) + '</span>' + q + '<span class="sub-row__v">' + fmtD(a.amount) + '</span><span class="sub-row__p">' + esc(pctStr(a.amount / (C.total || 1))) + '</span></div>';
    }).join('');
    subHtml += '<button type="button" class="sub-more" data-open-cat="' + c + '">' + esc(list.length > 6 ? t('cat.more', { n: list.length - 6 }) : t('cat.viewAll', { n: b.count })) + '</button>';
    html += '<div class="cat-wrap' + (open ? ' is-open' : '') + '" style="--tone:' + tone(c) + '">' +
      '<button type="button" class="cat-row' + (open ? ' is-open' : '') + '" data-cat-toggle="' + c + '" aria-expanded="' + (open ? 'true' : 'false') + '" style="--tone:' + tone(c) + ';--w:' + Math.max(b.amount / mx * 100, 1.2).toFixed(1) + '%;--i:' + i + '">' +
      '<span class="cat-ico">' + icon(c) + '</span>' +
      '<span class="cat-name"><b>' + esc(catName(c)) + '</b><span>' + esc(t('cat.meta', { n: b.count, desc: catDesc(c) })) + '</span></span>' +
      '<span class="cat-val">' + fmtD(b.amount) + '<small>' + esc(pctStr(b.amount / (C.total || 1))) + '</small></span>' +
      '<span class="cat-bar" aria-hidden="true"><i></i></span></button>' +
      '<div class="sub-list" aria-label="' + esc(t('cat.subAria', { cat: catName(c) })) + '">' + subHtml + '</div></div>';
  });
  root.innerHTML = html;
}

function renderDonut() {
  var box = $('#donut'), svg = $('#donutSvg'), lg = $('#donutLegend'); if (!box || !svg) return;
  var cats = catSorted().filter(function (c) { return C.byCat[c].amount > 0; });
  var sub = $('#donutSub'); if (sub) sub.textContent = t('donut.p', { amt: fmtD(C.total) });
  donutMidDefault();
  if (!cats.length) { svg.innerHTML = ''; if (lg) lg.innerHTML = ''; svg.setAttribute('aria-label', t('donut.aria')); box.__segs = []; return; }
  var segs = [], acc = 0, html = '';
  cats.forEach(function (c, j) {
    var b = C.byCat[c], share = b.amount / (C.total || 1), len = Math.max(share * DONUT_C - 2.2, 1), start = acc * DONUT_C;
    acc += share;
    segs.push({ cat: c, share: share, amount: b.amount, i: j });
    var deg = start / DONUT_C * 360;
    html += '<circle class="donut__seg" cx="92" cy="92" r="' + DONUT_R + '" stroke="' + tone(c) + '" data-cat="' + c + '" tabindex="0" role="button" aria-label="' + esc(catName(c) + ': ' + fmtD(b.amount) + ', ' + pctStr(share)) + '" transform="rotate(' + deg.toFixed(2) + ' 92 92)" style="--len:' + len.toFixed(2) + ';--off:0;--i:' + j + '"/>';
  });
  svg.setAttribute('viewBox', '0 0 184 184');
  svg.setAttribute('aria-label', t('donut.aria'));
  svg.innerHTML = html;
  box.__segs = segs;
  if (lg) lg.innerHTML = segs.map(function (s) {
    return '<button type="button" class="dl-row" data-cat-jump="' + s.cat + '" data-cat-hover="' + s.cat + '" style="--tone:' + tone(s.cat) + '" title="' + esc(catName(s.cat)) + '"><i></i><span>' + esc(catName(s.cat)) + '</span><b>' + fmtTr(s.amount) + '</b><em>' + esc(pctStr(s.share)) + '</em></button>';
  }).join('');
}
function donutMidDefault() {
  var mid = $('#donutMid'); if (!mid) return;
  var P = mParams(MONTH.key);
  mid.innerHTML = '<small>' + esc(t('donut.mid', { m: P.m, mon: P.mon })) + '</small><strong>' + fmtTr(C.total) + '</strong>';
}
function donutMidShow(cat, segs) {
  var mid = $('#donutMid'); if (!mid) return;
  var s = null; (segs || []).forEach(function (x) { if (x.cat === cat) s = x; });
  if (!s) { donutMidDefault(); return; }
  mid.innerHTML = '<small>' + esc(catName(cat)) + '</small><strong>' + esc(pctStr(s.share)) + '</strong><small>' + fmtTr(s.amount) + '</small>';
}

function renderStruct() {
  var bar = $('#structBar'), list = $('#structList'), sub = $('#structSub'); if (!bar || !list) return;
  var P = mParams(MONTH.key), h3 = $('#structH3');
  if (h3) h3.textContent = t('struct.h3', { m: P.m, mon: P.mon });
  if (sub) sub.innerHTML = C.isBase ? t('struct.sub', { amt: fmtD(C.byCat['vat-tu'].amount) }) : esc(t('donut.p', { amt: fmtD(C.total) }));
  var rows = C.struct.slice().sort(function (a, b) { return b.amount - a.amount; });
  bar.innerHTML = rows.map(function (r) { return '<i style="width:' + Math.max(r.share * 100, 0.4).toFixed(2) + '%;background:' + r.tone + '" title="' + esc(r.label) + '"></i>'; }).join('');
  list.innerHTML = rows.map(function (r) {
    return '<div class="st-row" style="--tone:' + r.tone + '"><i></i><span>' + esc(r.label) + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</span><b>' + fmtTr(r.amount) + '</b><em>' + esc(pctStr(r.share)) + '</em></div>';
  }).join('');
}

/* ---------- Sổ chi tiết ---------- */
function filteredItems() {
  var q = norm(UI.q.trim()), out = [];
  C.items.forEach(function (it) {
    if (UI.dayFilter !== 'all' && it.date !== UI.dayFilter) return;
    if (UI.catFilter !== 'all' && it.cat !== UI.catFilter) return;
    if (q) {
      var hay = norm(it.name + ' ' + (it.note || '') + ' ' + catName(it.cat) + ' ' + srcLabel(it.src) + ' ' + (it.est ? 'uoc luong date estimated' : '') + ' ' + (it.edited ? 'da sua edited' : '') + ' ' + dmy(it.date) + ' ' + wdOf(it.date));
      if (hay.indexOf(q) < 0) return;
    }
    out.push(it);
  });
  out.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.amount - a.amount; });
  return out;
}
function countMonth(st) { return st ? (st.base.length - st.del.length) + st.custom.length : 0; }
/* Phụ đề sổ chi tiết: "63 khoản chi của tháng 11 — 63 khoản từ dữ liệu gốc và 2 khoản thêm trên thiết bị này." */
function fromLine(el, st, f) {
  var cnt = { base: 0, custom: 0 };
  if (st) { cnt.base = st.base.length - st.del.length; cnt.custom = st.custom.length; }
  var bPart = st && st.isBaseData ? t('led.subFrom', { b: cnt.base }) : t('led.subImported', { b: cnt.base, f: f });
  var cPart = cnt.custom ? t('led.subCustom', { c: cnt.custom }) : '';
  el.textContent = t('led.sub', { n: countMonth(st), month: mParams(MONTH.key).month, from: bPart, custom: cPart });
}
function renderLedger() {
  var chips = $('#chips'); if (!chips) return;
  var cats = catSorted();
  var html = '<button type="button" class="chip' + (UI.catFilter === 'all' ? ' is-on' : '') + '" data-cat-filter="all" aria-pressed="' + (UI.catFilter === 'all') + '">' + esc(t('chip.all')) + ' <small>' + C.count + '</small></button>';
  cats.forEach(function (c) {
    var on = UI.catFilter === c;
    html += '<button type="button" class="chip' + (on ? ' is-on' : '') + '" data-cat-filter="' + c + '" aria-pressed="' + on + '" style="--tone:' + tone(c) + '"><i></i>' + esc(catName(c)) + ' <small>' + C.byCat[c].count + '</small></button>';
  });
  chips.innerHTML = html;

  var res = filteredItems(), hasFilter = UI.catFilter !== 'all' || UI.dayFilter !== 'all' || UI.q.trim() !== '', sum = 0;
  res.forEach(function (it) { sum += it.amount; });
  var sumEl = $('#ledgerSum');
  if (sumEl) {
    var s = t(hasFilter ? 'sum.showingF' : 'sum.showing', { n: res.length });
    if (UI.dayFilter !== 'all') s += ' · ' + t('sum.day', { wd: esc(wdOf(UI.dayFilter)), date: dmy(UI.dayFilter) });
    s += ' · ' + t('sum.total', { amt: fmtD(sum) });
    sumEl.innerHTML = s + (hasFilter ? ' <button type="button" class="reset" id="btnClearFilter">' + esc(t('sum.clear')) + '</button>' : '');
  }
  /* dòng phụ đề cạnh tiêu đề */
  var st = monthState(MONTH.key), sub = $('#ledgerSub');
  if (sub) fromLine(sub, st, st ? (st.source || 'Excel') : 'Excel');
  var rst = $('#btnReset'); if (rst) rst.hidden = !(st && (st.del.length || st.custom.length || Object.keys(st.edits || {}).length || !st.isBaseData));

  var listEl = $('#ledgerList');
  if (!res.length) {
    listEl.innerHTML = '<div class="ledger__empty"><b>' + esc(t('empty.b')) + '</b><span>' + esc(t('empty.s')) + '</span>' + (hasFilter ? '<br><button type="button" class="btn btn--soft" id="btnClearFilter2">' + esc(t('sum.clear')) + '</button>' : '') + '</div>';
    return;
  }
  var groups = [], byDay = {};
  res.forEach(function (it) {
    if (!byDay[it.date]) { byDay[it.date] = { date: it.date, items: [], total: 0, est: 0 }; groups.push(byDay[it.date]); }
    byDay[it.date].items.push(it); byDay[it.date].total += it.amount; if (it.est) byDay[it.date].est++;
  });
  var out = '';
  groups.forEach(function (g) {
    var estAll = g.items.every(function (x) { return x.est; });
    out += '<section class="ledger__grp reveal"><header class="ledger__ghead"><h4>' + esc(wdOf(g.date) + ', ' + dmy(g.date)) + ' <span>' + esc(t('nItems', { n: g.items.length })) + (estAll ? ' · ' + esc(t('g.estDay')) : '') + '</span></h4><strong>+' + fmtD(g.total) + '</strong></header>';
    g.items.forEach(function (it) {
      var custom = it.src === 'custom';
      out += '<div class="lrow' + (custom ? ' lrow--custom' : '') + (it.edited ? ' lrow--edited' : '') + '" style="--tone:' + tone(it.cat) + '">' +
        '<span class="lrow__src"><b>' + esc(srcLabel(it.src)) + '</b>' + (it.est ? esc(t('lrow.est')) : '') + '</span>' +
        '<span class="lrow__ico">' + icon(it.cat) + '</span>' +
        '<span class="lrow__name"><b>' + esc(it.name) + '</b><span><i></i>' + esc(catName(it.cat)) + (it.note ? ' · ' + esc(it.note) : '') + (it.edited ? ' · <em class="lrow__edited">' + esc(t('lrow.edited')) + '</em>' : '') + '</span></span>' +
        '<span class="lrow__q">' + (it.qty != null ? esc(fmtQty(it.qty, it.unit)) : '') + '</span>' +
        '<span class="lrow__p">' + (it.price != null ? fmtD(it.price) : '<small>—</small>') + '</span>' +
        '<span class="lrow__v">' + fmtD(it.amount) + '</span>' +
        '<span class="lrow__act">' +
          '<button type="button" class="lrow__edit" data-edit="' + esc(it.id) + '" aria-label="' + esc(t('lrow.edit', { name: it.name })) + '" title="' + esc(t('lrow.edit', { name: it.name })) + '">' + SVG_PENCIL + '</button>' +
          (custom ? '<button type="button" class="lrow__del" data-del="' + esc(it.id) + '" aria-label="' + esc(t('lrow.del', { name: it.name })) + '">' + SVG_TRASH + '</button>' : '') +
        '</span>' +
        '</div>';
    });
    out += '</section>';
  });
  listEl.innerHTML = out;
}

/* ---------- Menu chọn tháng ---------- */
function svgCheck() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'; }
var SVG_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M6.5 7l.8 12.2a1.5 1.5 0 0 0 1.5 1.3h6.4a1.5 1.5 0 0 0 1.5-1.3L17.5 7"/></svg>';
var SVG_PENCIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m14.5 7.5 3 3"/></svg>';
function renderPeriodMenu() {
  var menu = $('#periodMenu'); if (!menu) return;
  var ks = monthKeys(), html = '<div class="menu__hd">' + esc(t('period.hd')) + '</div>';
  ks.forEach(function (k) {
    var st = monthState(k), tot = monthItemsTotal(k), on = k === MONTH.key, canDel = k !== BASE_MONTH;
    var nEd = st ? Object.keys(st.edits || {}).length : 0;
    var tag = st && st.imported ? ' · Excel' : (st && st.custom.length ? ' · ' + t('src.custom') : '');
    if (nEd) tag += t('period.edited', { n: nEd });
    html += '<div class="menu__row">' +
      '<button type="button" class="menu__item' + (on ? ' is-on' : '') + '" data-month="' + k + '" role="menuitemradio" aria-checked="' + (on ? 'true' : 'false') + '"><span class="menu__chk" aria-hidden="true">' + (on ? svgCheck() : '') + '</span><span class="menu__t"><b>' + esc(monLabel(k)) + '</b><small>' + esc(t('nItems', { n: tot.count })) + ' · ' + esc(fmtTr(tot.total)) + esc(tag) + '</small></span></button>' +
      (canDel ? '<button type="button" class="menu__del" data-del-month="' + k + '" aria-label="' + esc(t('period.delMonth', { month: monFull(k) })) + '" title="' + esc(t('period.del')) + '">' + SVG_TRASH + '</button>' : '') +
      '</div>';
  });
  html += '<div class="menu__sep" role="separator"></div><button type="button" class="menu__item menu__new" id="menuImport" role="menuitem"><span class="menu__chk" style="opacity:1" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><span class="menu__t"><b>' + esc(t('period.new')) + '</b></span></button>';
  menu.innerHTML = html;
  var pv = $('#periodTxt'); if (pv) pv.textContent = monLabel(MONTH.key);
  var bs = $('#brandSmall'); if (bs) bs.textContent = t('nItems', { n: C.count }) + ' · ' + fmtTr(C.total);
  var pb = $('#periodBtn'); if (pb) pb.setAttribute('aria-label', t('period.btn') + ': ' + monLabel(MONTH.key));
  var ib = $('#btnImport'); if (ib) { ib.setAttribute('aria-label', t('btn.import')); ib.setAttribute('title', t('btn.import')); }
  var eb = $('#btnExport'); if (eb) { eb.setAttribute('aria-label', t('btn.export') + ' — ' + monLabel(MONTH.key)); eb.setAttribute('title', t('btn.export') + ' — ' + monLabel(MONTH.key)); }
}

/* ---------- Cập nhật phần tĩnh theo ngôn ngữ/tháng (gọi sau applyI18n) ---------- */
function renderStatic() {
  var P = mParams(MONTH.key);
  document.title = t('doc.title', { month: monFull(MONTH.key), mon: P.mon });
  var md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute('content', t('doc.desc', { month: monFull(MONTH.key), total: fmtTr(C.total), n: C.count }));
  var h2 = $('#anH2'); if (h2) h2.textContent = t('an.h2');
  var pa = $('#anP'); if (pa) pa.textContent = t('an.p', { m: P.m, mon: P.mon, n: C.count });
  var w1 = $('#weekP'); if (w1) w1.textContent = C.hasWeekA ? t('week.p') : t('week.subFlat');
  var wh = $('#weekH2'); if (wh) wh.textContent = t('week.h2');
  var th = $('#topH3'); if (th) th.textContent = t('top.h3');
  var tp = $('#topSub'); if (tp) tp.textContent = t('top.p');
  var t10 = $('#top10H3'); if (t10) t10.textContent = t('top.h3b');
  var t10s = $('#top10Sub'); if (t10s) t10s.textContent = t('top.p10');
  var ch = $('#calH2'); if (ch) ch.textContent = t('cal.h2', { m: P.m, mon: P.mon, y: P.y });
  var cp = $('#calP'); if (cp) cp.textContent = t('cal.p');
  var c3 = $('#catH3'); if (c3) c3.textContent = t('cat.h3');
  var cp2 = $('#catP'); if (cp2) cp2.textContent = t('cat.p');
  var d3 = $('#donutH3'); if (d3) d3.textContent = t('donut.h3');
  var led = $('#ledgerH2'); if (led) led.textContent = t('led.h2');
  var tip = $('#ledgerTip'); if (tip) tip.textContent = t('led.subTip');
  renderPeriodMenu();
}

/* ---------- Vẽ tất cả ---------- */
function renderAll(opts) {
  opts = opts || {};
  renderStatic();
  renderHero(!!opts.animate);
  renderHighlights();
  renderWeekChart();
  renderTopList($('#topList'), C.aggList.slice(0, 5), false);
  renderCalendar();
  renderCalDetail();
  renderKpis();
  renderCatList();
  renderDonut();
  renderStruct();
  renderTopList($('#top10List'), C.aggList.slice(0, 10), true);
  renderLedger();
  renderPeriodMenu();
  var act = $('#view-' + UI.view);
  if (opts.animate) { if (act) drawIn(act); var wc = $('#weekChartWrap'); if (wc) drawIn(wc); }
  else {
    if (act) act.classList.add('is-drawn');
    var wc2 = $('#weekChartWrap'); if (wc2) wc2.classList.add('is-drawn');
    animateIn(document);
  }
}
function refresh(opts) {
  C = compute();
  if (UI.dayFilter !== 'all' && !C.daily[UI.dayFilter]) UI.dayFilter = 'all';
  if (UI.catFilter !== 'all' && !(C.byCat[UI.catFilter] && C.byCat[UI.catFilter].count)) UI.catFilter = 'all';
  if (UI.tipDay && !C.daily[UI.tipDay]) UI.tipDay = null;
  renderAll(opts);
}
