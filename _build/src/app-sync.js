/* ============================================================
   SỔ CHI TIÊU VƯỜN SẦU RIÊNG — v2.2
   Phần 4: đồng bộ đám mây (Firebase Firestore + đăng nhập Google)
   - Không điền cấu hình trong config.js → trang chạy như cũ, chỉ lưu trên thiết bị.
   - Có cấu hình → sổ dùng chung, cập nhật trực tiếp; ai có link cũng xem được,
     chỉ tài khoản trong danh sách (config.js + firestore.rules) mới sửa được.
   ============================================================ */
'use strict';

var FB_VER = '13.5.1';
var SYNC = {
  mode: 'off',          /* 'off' = chỉ lưu trên thiết bị · 'cloud' = có sổ chung */
  status: 'off',        /* 'off' | 'connecting' | 'live' | 'error' */
  user: null, canEdit: false, denied: false,
  cfg: null, ledgerId: '', app: null, auth: null, db: null, unsub: null,
  remote: {},           /* bản trên máy chủ mà ta biết (để so khác biệt khi đẩy lên) */
  unsubAuth: null,
  latest: {},           /* bản máy chủ mới nhất nhận được */
  hasSnap: false, seeded: false, busy: false, dirty: false, timer: null, retry: null, err: '', connTimer: null
};

/* ---------- Tiện ích so sánh / làm sạch dữ liệu Firestore ---------- */
function syncNormAll(months) {
  var out = {};
  Object.keys(months || {}).forEach(function (k) { if (/^\d{4}-\d{2}$/.test(k) && months[k]) out[k] = normMonth(months[k]); });
  return out;
}
function syncClean(v) {
  if (v === undefined) return null;
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(syncClean);
  var o = {};
  Object.keys(v).forEach(function (k) { if (v[k] !== undefined) o[k] = syncClean(v[k]); });
  return o;
}
/* Chuỗi so sánh ổn định (khoá xếp theo thứ tự chữ cái, bỏ qua thứ tự gốc) */
function syncKey(v) {
  if (v === undefined || v === null) return 'null';
  if (typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(syncKey).join(',') + ']';
  return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + syncKey(v[k]); }).join(',') + '}';
}
function syncMonthHas(m) { return !!(m && (Array.isArray(m.base) || (m.custom && m.custom.length) || (m.del && m.del.length) || (m.edits && Object.keys(m.edits).length))); }
function syncStoreHas() { var l = syncNormAll(store.months); for (var k in l) if (syncMonthHas(l[k])) return true; return false; }
function syncServerEmpty() { return Object.keys(SYNC.latest).length === 0; }
function syncTs() { try { return firebase.firestore.FieldValue.serverTimestamp(); } catch (e) { return Date.now(); } }

/* ---------- Tải SDK Firebase (chỉ khi có cấu hình; mạng lỗi thì vẫn chạy tiếp bằng bản trên máy) ---------- */
function syncLoadScript(src) {
  return new Promise(function (resolve, reject) {
    var s = document.createElement('script');
    s.src = src; s.async = false;
    s.onload = function () { resolve(); };
    s.onerror = function () { reject(new Error('load ' + src)); };
    document.head.appendChild(s);
  });
}
function syncLoadSdk() {
  if (window.firebase && window.firebase.initializeApp && window.firebase.auth && window.firebase.firestore) return Promise.resolve();
  var base = 'https://www.gstatic.com/firebasejs/' + FB_VER + '/';
  return syncLoadScript(base + 'firebase-app-compat.js')
    .then(function () { return syncLoadScript(base + 'firebase-auth-compat.js'); })
    .then(function () { return syncLoadScript(base + 'firebase-firestore-compat.js'); });
}

/* Đang ở chế độ chỉ xem (có sổ chung nhưng chưa đủ quyền) → chặn mọi thay đổi */
function roBlocked() { return typeof SYNC !== 'undefined' && SYNC.mode === 'cloud' && !SYNC.canEdit; }
function syncIsCloud() { return typeof SYNC !== 'undefined' && SYNC.mode === 'cloud'; }

/* ---------- Trạng thái ---------- */
function syncCanEdit() {
  if (SYNC.mode !== 'cloud' || SYNC.denied) return false;
  if (SYNC.status !== 'live') return false;
  var u = SYNC.user; if (!u || !u.email) return false;
  var email = String(u.email).toLowerCase();
  var eds = ((SYNC.cfg && SYNC.cfg.editors) || []).map(function (x) { return String(x).toLowerCase(); });
  if (eds.length && eds.indexOf(email) < 0) return false;
  return true;
}
function syncState() {
  SYNC.canEdit = syncCanEdit();
  var htmlEl = document.documentElement;
  var ro = (SYNC.mode === 'cloud' && !SYNC.canEdit) ? '1' : '0';
  if (htmlEl.getAttribute('data-ro') !== ro) htmlEl.setAttribute('data-ro', ro);
  if (htmlEl.getAttribute('data-sync') !== SYNC.status) htmlEl.setAttribute('data-sync', SYNC.status);
  renderSyncUI();
}
function syncStatusLabel() {
  if (SYNC.status === 'live') return t('sync.live');
  if (SYNC.status === 'connecting') return t('sync.connecting');
  if (SYNC.status === 'error') return t('sync.error');
  return '';
}
function updateRoBar() {
  var bar = $('#roBar'); if (!bar) return;
  var show = SYNC.mode === 'cloud' && !SYNC.canEdit && (SYNC.status === 'live' || SYNC.status === 'error');
  if (!show) { bar.hidden = true; return; }
  var txt;
  if (SYNC.status === 'error') txt = t('ro.offline');
  else if (SYNC.user) txt = t('ro.barNoPerm', { email: SYNC.user.email || '' });
  else txt = t('ro.bar');
  var rt = $('#roTxt'); if (rt) rt.textContent = txt;
  var b = $('#roSignIn'); if (b) b.hidden = !(SYNC.status === 'live' && !SYNC.user);
  bar.hidden = false;
}
function renderSyncUI() {
  var btn = $('#btnSync');
  if (btn) {
    btn.hidden = SYNC.mode !== 'cloud';
    var lab = t('sync.btnTitle') + (SYNC.mode === 'cloud' ? ' — ' + syncStatusLabel() : '');
    btn.setAttribute('aria-label', lab); btn.setAttribute('title', lab);
    btn.setAttribute('data-ro', (SYNC.mode === 'cloud' && !SYNC.canEdit) ? '1' : '0');
  }
  updateRoBar();
  var body = $('#syncBody');
  if (!body) return;
  var si = $('#syncSignIn'); if (si) si.hidden = !(SYNC.mode === 'cloud' && !SYNC.user);
  var so = $('#syncSignOut'); if (so) so.hidden = !(SYNC.mode === 'cloud' && !!SYNC.user);
  var cp = $('#syncCopy'); if (cp) cp.hidden = (SYNC.mode !== 'cloud') || location.protocol === 'file:';
  if (SYNC.mode !== 'cloud') { body.innerHTML = ''; return; }
  var desc = SYNC.status === 'connecting' ? t('sync.stConnecting') : (SYNC.status === 'error' ? t('sync.stError') : t('sync.stLive'));
  var h = '<div class="sync-st"><i class="sync__dot" aria-hidden="true"></i><div><b>' + esc(syncStatusLabel()) + '</b><span>' + esc(desc) + '</span></div></div>';
  h += '<div class="sync-acct"><div class="sync-acct__t"><small>' + esc(t('sync.account')) + '</small>';
  if (SYNC.user) {
    var em = SYNC.user.email || '';
    h += '<b>' + esc(em) + '</b><small>' + esc(SYNC.canEdit ? t('sync.editorHint') : t('sync.noPerm', { email: em })) + '</small></div>' +
      '<span class="sync-role' + (SYNC.canEdit ? '' : ' sync-role--ro') + '">' + esc(SYNC.canEdit ? t('sync.roleEdit') : t('sync.roleView')) + '</span></div>';
  } else {
    h += '<b>' + esc(t('sync.notSigned')) + '</b></div>' +
      '<span class="sync-role sync-role--ro">' + esc(t('sync.roleView')) + '</span></div>';
  }
  h += '<p class="sync-code">' + esc(t('sync.code', { id: SYNC.ledgerId })) + '</p>';
  body.innerHTML = h;
}
function syncOnLang() { renderSyncUI(); }
/* ---------- Nhận dữ liệu từ máy chủ ---------- */
function syncAdopt(months) {
  var cur = syncNormAll(store.months);
  if (syncKey(cur) === syncKey(months)) return;
  store.months = JSON.parse(JSON.stringify(months));
  saveLocal();
  if (!hasMonth(MONTH.key)) { MONTH = monthInfo(BASE_MONTH); store.ui.month = BASE_MONTH; saveLocal(); }
  refresh({ animate: false });
}
/* Quyết định lần đầu: sổ chung còn trống mà máy này có số liệu (và có quyền sửa) → đưa số liệu lên;
   ngược lại → dùng số liệu trên sổ chung */
function syncFirstSnap() {
  if (!SYNC.hasSnap || SYNC.busy) return;
  /* Còn thay đổi chưa đẩy lên được (mạng chập chờn): giữ bản trên máy và đẩy tiếp, không lấy bản cũ trên máy chủ đè lên */
  if (SYNC.seeded && SYNC.dirty && SYNC.canEdit) { flushPush(); return; }
  if (!SYNC.seeded) {
    if (syncServerEmpty()) {
      if (syncStoreHas()) {
        if (!SYNC.canEdit) return;                   /* chờ đăng nhập: giữ nguyên số liệu trên máy */
        SYNC.seeded = true; SYNC.dirty = true; flushPush(); return;
      }
    }
    SYNC.seeded = true; syncAdopt(SYNC.latest); SYNC.remote = SYNC.latest; return;
  }
  syncAdopt(SYNC.latest);
  SYNC.remote = SYNC.latest;
}
function syncOnSnap(snap) {
  var months = {};
  snap.forEach(function (d) { if (/^\d{4}-\d{2}$/.test(d.id)) months[d.id] = normMonth(d.data()); });
  SYNC.latest = months; SYNC.hasSnap = true;
  if (SYNC.connTimer) { clearTimeout(SYNC.connTimer); SYNC.connTimer = null; }
  if (SYNC.status !== 'live') { SYNC.status = 'live'; SYNC.err = ''; }
  if (SYNC.busy) { syncState(); return; }
  syncFirstSnap();
  syncState();
}
function syncOnSnapErr(err) {
  var code = (err && err.code) ? String(err.code) : String(err || '');
  console.warn('[sync] snapshot error', code);
  SYNC.err = code;
  if (SYNC.connTimer) { clearTimeout(SYNC.connTimer); SYNC.connTimer = null; }
  if (SYNC.status !== 'error') SYNC.status = 'error';
  syncState();
}

/* ---------- Đẩy thay đổi trên máy lên sổ chung ---------- */
function syncAfterSave() {
  if (SYNC.mode !== 'cloud' || SYNC.status !== 'live' || !SYNC.canEdit || !SYNC.db) return;
  SYNC.dirty = true;
  clearTimeout(SYNC.timer);
  SYNC.timer = setTimeout(flushPush, 0);
}
function flushPush() {
  clearTimeout(SYNC.timer); SYNC.timer = null;
  if (SYNC.mode !== 'cloud' || SYNC.status !== 'live' || !SYNC.canEdit || !SYNC.db) { SYNC.dirty = false; return; }
  if (SYNC.busy) return;
  if (!SYNC.dirty) return;
  SYNC.dirty = false; SYNC.busy = true;
  var local = syncNormAll(store.months), remote = SYNC.remote || {};
  var keys = {};
  Object.keys(local).forEach(function (k) { keys[k] = 1; });
  Object.keys(remote).forEach(function (k) { keys[k] = 1; });
  var coll = SYNC.db.collection('ledgers').doc(SYNC.ledgerId).collection('months');
  var ops = [], pushed = {};
  Object.keys(keys).forEach(function (k) {
    var l = syncMonthHas(local[k]) ? syncClean(local[k]) : null;
    var r = remote[k] ? syncClean(normMonth(remote[k])) : null;
    if (!l && !r) return;
    if (l && r && syncKey(l) === syncKey(r)) return;
    if (!l) { ops.push(coll.doc(k).delete()); pushed[k] = null; return; }
    l._at = syncTs(); l._by = (SYNC.user && SYNC.user.email) || '';
    ops.push(coll.doc(k).set(l));
    pushed[k] = normMonth(syncClean(local[k]));
  });
  if (!ops.length) { SYNC.busy = false; syncState(); return; }
  Promise.all(ops).then(function () {
    SYNC.busy = false;
    /* bản trên máy chủ bây giờ đúng bằng những gì vừa đẩy lên */
    var merged = {};
    Object.keys(SYNC.remote || {}).forEach(function (k) { merged[k] = normMonth(SYNC.remote[k]); });
    Object.keys(pushed).forEach(function (k) { if (pushed[k]) merged[k] = pushed[k]; else delete merged[k]; });
    SYNC.remote = merged;
    if (SYNC.dirty) { flushPush(); return; }
    syncState();
  }).catch(function (err) {
    SYNC.busy = false; SYNC.dirty = false;
    var code = String((err && (err.code || err.message)) || err || '');
    console.warn('[sync] write failed', code);
    if (code.indexOf('permission-denied') >= 0) {
      SYNC.denied = true; SYNC.seeded = true;
      toast(t('sync.noPerm', { email: (SYNC.user && SYNC.user.email) || '' }));
    } else {
      /* lỗi mạng tạm thời: giữ thay đổi trên máy, thử đẩy lại sau 4 giây (và khi có mạng lại) */
      SYNC.dirty = true;
      clearTimeout(SYNC.retry);
      SYNC.retry = setTimeout(function () { SYNC.retry = null; if (SYNC.dirty) flushPush(); }, 4000);
    }
    syncState();
  });
}

/* ---------- Đăng nhập / đăng xuất ---------- */
function syncOnAuth(user) {
  SYNC.user = user || null;
  if (SYNC.user && SYNC.denied) SYNC.denied = false;
  syncState();
  if (SYNC.hasSnap && !SYNC.seeded) syncFirstSnap();
}
function syncSignIn() {
  if (!SYNC.auth) return;
  try {
    var provider = new firebase.auth.GoogleAuthProvider();
    var pr = SYNC.auth.signInWithPopup(provider);
    if (pr && pr.catch) pr.catch(function (err) {
      var code = (err && err.code) || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment' || code === 'auth/cancelled-popup-request') {
        try { SYNC.auth.signInWithRedirect(provider); } catch (e) { toast(t('sync.err')); }
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/user-cancelled') { console.warn('[sync] signIn', code); toast(t('sync.err')); }
    });
  } catch (e) { toast(t('sync.err')); }
}
function syncSignOut() { if (SYNC.auth) { try { SYNC.auth.signOut(); } catch (e) { } } }
function syncCopyLink() {
  var url = location.href.split('#')[0];
  var done = function () { toast(t('sync.copied')); };
  var fallback = function () {
    try {
      var ta = document.createElement('textarea'); ta.value = url; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); done();
    } catch (e) { toast(url); }
  };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback);
    else fallback();
  } catch (e) { fallback(); }
}

/* ---------- Khởi động ---------- */
function syncReadCfg() {
  var c = window.SYNC_CONFIG;
  if (!c || !c.firebase || !c.firebase.apiKey || !c.firebase.projectId || !c.firebase.appId) return null;
  return {
    firebase: c.firebase,
    ledgerId: String(c.ledgerId || 'vuon-sau-rieng').replace(/[^A-Za-z0-9_-]/g, '-') || 'vuon-sau-rieng',
    editors: Array.isArray(c.editors) ? c.editors : []
  };
}
function syncInit() {
  if (SYNC.connTimer) { clearTimeout(SYNC.connTimer); SYNC.connTimer = null; }
  var cfg = syncReadCfg();
  if (!cfg) {
    SYNC.mode = 'off'; SYNC.status = 'off';
    renderSyncUI();
    return;
  }
  SYNC.mode = 'cloud'; SYNC.cfg = cfg; SYNC.ledgerId = cfg.ledgerId;
  SYNC.status = 'connecting'; SYNC.err = '';
  SYNC.seeded = false; SYNC.hasSnap = false; SYNC.busy = false; SYNC.dirty = false;
  syncState();
  syncLoadSdk().then(function () {
    if (!window.firebase || !window.firebase.initializeApp) throw new Error('firebase missing');
    if (!SYNC.app) SYNC.app = firebase.initializeApp(cfg.firebase);
    SYNC.auth = firebase.auth();
    SYNC.db = firebase.firestore();
    if (SYNC.unsubAuth) { try { SYNC.unsubAuth(); } catch (e) { } SYNC.unsubAuth = null; }
    SYNC.unsubAuth = SYNC.auth.onAuthStateChanged(function (u) { syncOnAuth(u); });
    if (SYNC.unsub) { try { SYNC.unsub(); } catch (e) { } SYNC.unsub = null; }
    SYNC.unsub = SYNC.db.collection('ledgers').doc(SYNC.ledgerId).collection('months').onSnapshot(syncOnSnap, syncOnSnapErr);
    /* Không nhận được phản hồi sau 15 giây (mạng công ty chặn, khoá sai, dự án chưa tạo Firestore…) → báo mất kết nối
       để người dùng biết đang xem bản lưu trên máy; có mạng lại sẽ tự thử lại. */
    if (SYNC.connTimer) clearTimeout(SYNC.connTimer);
    SYNC.connTimer = setTimeout(function () {
      SYNC.connTimer = null;
      if (SYNC.status === 'connecting') { SYNC.err = 'timeout'; SYNC.status = 'error'; syncState(); }
    }, 15000);
  }).catch(function (e) {
    console.warn('[sync] init failed', e);
    SYNC.err = String((e && e.message) || e);
    SYNC.status = 'error';
    syncState();
  });
}
function bindSyncEvents() {
  var btn = $('#btnSync'); if (btn) btn.addEventListener('click', function () { renderSyncUI(); openDlg('#dlgSync'); });
  var si = $('#syncSignIn'); if (si) si.addEventListener('click', syncSignIn);
  var si2 = $('#roSignIn'); if (si2) si2.addEventListener('click', syncSignIn);
  var so = $('#syncSignOut'); if (so) so.addEventListener('click', syncSignOut);
  var cp = $('#syncCopy'); if (cp) cp.addEventListener('click', syncCopyLink);
  window.addEventListener('online', function () {
    if (SYNC.mode !== 'cloud') return;
    if (SYNC.status === 'error') syncInit();
    else if (SYNC.dirty) { clearTimeout(SYNC.retry); flushPush(); }
  });
  /* Quay lại tab đang mở sau khi máy ngủ / mất mạng lâu: thử kết nối lại nếu đang lỗi */
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && SYNC.mode === 'cloud' && SYNC.status === 'error' && navigator.onLine !== false) syncInit();
  });
}
function syncBoot() { bindSyncEvents(); syncInit(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncBoot); else syncBoot();
