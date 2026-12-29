# -*- coding: utf-8 -*-
# Kiểm thử lớp đồng bộ (Firebase) bằng SDK giả lập: chế độ chỉ xem, đăng nhập, sửa → đẩy lên, người khác nhận,
# đẩy số liệu lần đầu, đổi ngôn ngữ, ảnh chụp. Không cần mạng, không cần tài khoản Firebase thật.
import threading, http.server, socketserver, functools, json, os, re
from playwright.sync_api import sync_playwright

ROOT = '/sessions/laughing-stoic-thompson4f90ed/mnt/outputs'
SHOTS = '/sessions/laughing-stoic-thompson4f90ed/tmp/shots'
os.makedirs(SHOTS, exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
Handler = functools.partial(Quiet, directory=ROOT)
class Reuse(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
srv = Reuse(('127.0.0.1', 0), Handler); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/index.html' % port

PASS = [0]; FAIL = []
def check(name, cond, extra=''):
    if cond: PASS[0] += 1; print('  ok  ', name)
    else: FAIL.append(name + ' ' + str(extra)); print('  FAIL', name, str(extra)[:300])
def digits(s): return re.sub(r'[^\d]', '', s)

CFG = {
    'firebase': {'apiKey': 'AIzaTEST', 'authDomain': 'test.firebaseapp.com', 'projectId': 'test-proj', 'appId': '1:1:web:1'},
    'ledgerId': 'vuon-test',
    'editors': ['owner@example.com']
}
STUB = r"""
(function(){
  var cfg = window.__STUB__;
  var srv = (window.__srvSet ? null : null);
  window.__srvDocs = window.__srvDocs || null;
  window.__L = [];
  function emitRaw(docs){
    window.__L.slice().forEach(function(l){
      var entries = Object.keys(docs).map(function(k){ return { id: k, data: function(){ return JSON.parse(JSON.stringify(docs[k])); } }; });
      l.ok({ forEach: function(fn){ entries.forEach(fn); } });
    });
  }
  function emit(){
    try { Promise.resolve(window.__srvGet()).then(function(docs){ if (typeof docs === 'string') docs = JSON.parse(docs); emitRaw(docs || {}); }); } catch(e){}
  }
  window.__push = emit;
  var auth = { user: null, cbs: [] };
  var fb = {
    initializeApp: function(){ return {}; },
    auth: function(){
      return {
        onAuthStateChanged: function(cb){ auth.cbs.push(cb); setTimeout(function(){ cb(auth.user); }, 20); return function(){}; },
        signInWithPopup: function(){
          auth.user = { email: window.__NEXT_EMAIL || 'owner@example.com', uid: 'u1' };
          auth.cbs.forEach(function(c){ c(auth.user); });
          return Promise.resolve({ user: auth.user });
        },
        signOut: function(){ auth.user = null; auth.cbs.forEach(function(c){ c(null); }); return Promise.resolve(); }
      };
    },
    firestore: function(){
      return {
        collection: function(a){
          return {
            doc: function(b){
              return {
                collection: function(c){
                  return {
                    onSnapshot: function(ok, err){
                      var l = { ok: ok, err: err }; window.__L.push(l);
                      setTimeout(emit, 10);
                      return function(){ var i = window.__L.indexOf(l); if (i >= 0) window.__L.splice(i, 1); };
                    },
                    doc: function(id){
                      return {
                        set: function(data){ if (window.__DENY) return Promise.reject({ code: 'permission-denied' }); window.__srvSet(id, JSON.stringify(data)); setTimeout(emit, 5); return Promise.resolve(); },
                        delete: function(){ window.__srvDel(id); setTimeout(emit, 5); return Promise.resolve(); }
                      };
                    }
                  };
                }
              };
            }
          };
        }
      };
    }
  };
  fb.auth.GoogleAuthProvider = function(){};
  window.__DENY = false;
  fb.firestore.FieldValue = { serverTimestamp: function(){ return 'SERVER_TS'; } };
  window.firebase = fb;
})();
"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])

    def new_page(ctx, store, profile, cfg=CFG):
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: errs.append('console.' + m.type + ': ' + m.text) if m.type == 'error' else None)
        pg.expose_function('__srvSet', lambda i, d: store.__setitem__(i, json.loads(d)))
        pg.expose_function('__srvDel', lambda i: store.pop(i, None))
        pg.expose_function('__srvGet', lambda: json.dumps(store))
        pg.add_init_script('window.__STUB__ = %s; window.__NEXT_EMAIL = %s;' % (json.dumps(profile), json.dumps(profile.get('email', 'owner@example.com'))))
        if cfg is not None:
            pg.add_init_script('window.SYNC_CONFIG = %s;' % json.dumps(cfg))
            pg.route(re.compile(r'.*/config\.js$'), lambda route: route.fulfill(status=200, content_type='application/javascript', body='window.SYNC_CONFIG = %s; window.FONTS_KIT = "";' % json.dumps(cfg)))
        pg.route(re.compile(r'https://www\.gstatic\.com/firebasejs/.*'), lambda route: route.fulfill(status=200, content_type='application/javascript', body=STUB))
        return pg, errs

    print('== A. Không cấu hình (offline như cũ) ==')
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    store0 = {}
    pg, errs = new_page(ctx, store0, {}, cfg={})
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1200)
    check('offline: no sync btn', pg.evaluate('document.querySelector("#btnSync").hidden') is True)
    check('offline: no ro bar', pg.evaluate('document.querySelector("#roBar").hidden') is True)
    check('offline: data-mode off', pg.evaluate('document.documentElement.getAttribute("data-ro")') is None)
    check('offline: add btn visible', pg.evaluate('getComputedStyle(document.querySelector("#btnAdd")).display') != 'none')
    pg.click('#tab-ledger'); pg.wait_for_timeout(700)
    check('offline: 63 rows ledger', pg.eval_on_selector_all('.lrow', 'e=>e.length') == 63, pg.eval_on_selector_all('.lrow', 'e=>e.length'))
    check('offline: no errors', not errs, errs)
    ctx.close()

    print('== B. Có cấu hình, chưa đăng nhập → chỉ xem ==')
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    store = {'2026-11': {'source': 'Sổ chung', 'imported': False, 'sheet': '', 'fileTotal': None, 'base': None,
                          'custom': [{'id': 'u1', 'date': '2026-11-10', 'cat': 'vat-tu', 'name': 'Thuốc chung', 'qty': None, 'unit': '', 'price': None, 'amount': 5000000, 'src': 'custom', 'note': ''}],
                          'del': [], 'edits': {'c001': {'date': '2026-11-02', 'cat': 'cong', 'name': 'Người làm công', 'qty': 7, 'unit': 'công', 'price': 300000, 'amount': 2300000, 'note': 'sửa chung'}}}}
    viewer, verrs = new_page(ctx, store, {'email': 'viewer@example.com'})
    viewer.goto(URL, wait_until='load'); viewer.wait_for_timeout(1500)
    check('cloud: sync btn visible', viewer.evaluate('document.querySelector("#btnSync").hidden') is False)
    check('cloud: status live', viewer.evaluate('document.documentElement.getAttribute("data-sync")') == 'live', viewer.evaluate('document.documentElement.getAttribute("data-sync")'))
    check('cloud: data-ro=1', viewer.evaluate('document.documentElement.getAttribute("data-ro")') == '1')
    check('cloud: ro bar visible', viewer.evaluate('document.querySelector("#roBar").hidden') is False)
    check('cloud: ro bar text', 'Chỉ xem' in viewer.inner_text('#roBar') or 'chỉ xem' in viewer.inner_text('#roBar'), viewer.inner_text('#roBar'))
    check('cloud: sign-in button in bar', viewer.evaluate('document.querySelector("#roSignIn").hidden') is False)
    check('cloud: total includes shared edit+custom', digits(viewer.inner_text('#heroVal')) == str(465863000 - 300000 + 500000 + 5000000), viewer.inner_text('#heroVal'))
    check('cloud: add hidden', viewer.evaluate('getComputedStyle(document.querySelector("#btnAdd")).display') == 'none')
    check('cloud: fab hidden', viewer.evaluate('getComputedStyle(document.querySelector("#fab")).display') == 'none')
    check('cloud: no import/export buttons in topbar', viewer.evaluate('document.querySelectorAll("#btnImport, #btnExport, .topbar .btn--import, .topbar .btn--export").length') == 0)
    viewer.click('#tab-ledger'); viewer.wait_for_timeout(800)
    check('cloud: edit/del buttons hidden', viewer.evaluate('getComputedStyle(document.querySelector(".lrow__act")).display') == 'none')
    check('cloud: shared edit shown', viewer.eval_on_selector_all('.lrow--edited', 'e=>e.length') == 1)
    check('cloud: reset hidden', viewer.evaluate('document.querySelector("#btnReset").hidden') is True or viewer.evaluate('getComputedStyle(document.querySelector("#btnReset")).display') == 'none')
    viewer.click('#periodBtn'); viewer.wait_for_timeout(400)
    check('cloud: menuImport hidden', viewer.evaluate('getComputedStyle(document.querySelector("#menuImport")).display') == 'none')
    check('cloud: no del-month btn', viewer.eval_on_selector_all('#periodMenu [data-del-month]', 'e=>e.length') == 0)
    viewer.keyboard.press('Escape'); viewer.wait_for_timeout(250)
    # gọi thẳng hàm mở hộp thoại thêm/sửa → bị chặn
    viewer.evaluate('openAddDialog()'); viewer.wait_for_timeout(300)
    check('cloud: add dialog blocked', viewer.evaluate('document.querySelector("#dlgAdd").open') is False)
    check('blocked because ro, not because modal shown', viewer.evaluate('(function(){var d=document.querySelector("#dlgAdd");return d.open===false && d.offsetParent===null;})()'))
    check('cloud: toast explains read-only', 'Chỉ xem' in viewer.inner_text('#toastMsg') or 'chỉ xem' in viewer.inner_text('#toastMsg'), viewer.inner_text('#toastMsg'))
    viewer.evaluate('openImport()'); viewer.wait_for_timeout(200)
    check('cloud: import dialog blocked', viewer.evaluate('document.querySelector("#dlgImp").open') is False)
    viewer.evaluate('resetMonth()'); viewer.wait_for_timeout(200)
    check('cloud: reset blocked', digits(viewer.inner_text('#heroVal')) == str(465863000 - 300000 + 500000 + 5000000))
    viewer.screenshot(path=SHOTS + '/s_viewer.png')
    viewer.click('#tab-overview'); viewer.wait_for_timeout(500)
    viewer.screenshot(path=SHOTS + '/s_viewer_overview.png')
    # hộp thoại đồng bộ (chưa đăng nhập)
    viewer.click('#btnSync'); viewer.wait_for_timeout(500)
    check('sync dialog open', viewer.evaluate('document.querySelector("#dlgSync").open') is True)
    check('dialog on top', viewer.evaluate('(function(){var r=document.querySelector("#dlgSync").getBoundingClientRect();var e=document.elementFromPoint(r.left+r.width/2,r.top+20);return !!e && !!e.closest("#dlgSync");})()'))
    check('sync dialog: not signed text', 'Chưa đăng nhập' in viewer.inner_text('#syncBody'), viewer.inner_text('#syncBody'))
    check('sync dialog: sign-in visible, sign-out hidden', viewer.evaluate('!document.querySelector("#syncSignIn").hidden && document.querySelector("#syncSignOut").hidden'))
    check('sync dialog: ledger code', 'vuon-test' in viewer.inner_text('#syncBody'))
    viewer.screenshot(path=SHOTS + '/s_dialog_viewer.png')

    print('== C. Đăng nhập tài khoản KHÔNG có trong danh sách sửa ==')
    # dùng nút đăng nhập ngay trên thanh chỉ xem (NEXT_EMAIL vẫn viewer@example.com)
    viewer.evaluate('document.querySelector("#dlgSync").close()')
    viewer.click('#roSignIn'); viewer.wait_for_timeout(500)
    check('non-editor: still ro', viewer.evaluate('document.documentElement.getAttribute("data-ro")') == '1')
    check('non-editor: ro bar says no permission', 'chưa được cấp quyền sửa' in viewer.inner_text('#roBar'), viewer.inner_text('#roBar'))
    check('non-editor: bar hides sign-in', viewer.evaluate('document.querySelector("#roSignIn").hidden') is True)
    check('non-editor: add still hidden', viewer.evaluate('getComputedStyle(document.querySelector("#btnAdd")).display') == 'none')
    viewer.click('#btnSync'); viewer.wait_for_timeout(400)
    check('non-editor: dialog shows role view only', 'Chỉ xem' in viewer.inner_text('#syncBody') and 'viewer@example.com' in viewer.inner_text('#syncBody'), viewer.inner_text('#syncBody'))
    viewer.screenshot(path=SHOTS + '/s_dialog_noperm.png')
    viewer.click('#syncSignOut'); viewer.wait_for_timeout(400)
    check('signed out: ro bar sign-in back', viewer.evaluate('document.querySelector("#roSignIn").hidden') is False)
    check('signed out: dialog back to not signed', 'Chưa đăng nhập' in viewer.inner_text('#syncBody'))
    viewer.click('#dlgSync [data-close]'); viewer.wait_for_timeout(300)
    check('dialog closes', viewer.evaluate('document.querySelector("#dlgSync").open') is False)

    print('== D. Chủ sổ đăng nhập → sửa được, thay đổi đẩy lên máy chủ ==')
    owner, oerrs = new_page(ctx, store, {'email': 'owner@example.com'})
    owner.goto(URL, wait_until='load'); owner.wait_for_timeout(1500)
    check('owner anon: read-only first', owner.evaluate('document.documentElement.getAttribute("data-ro")') == '1')
    owner.click('#btnSync'); owner.wait_for_timeout(400)
    owner.click('#syncSignIn'); owner.wait_for_timeout(700)
    check('owner: can edit', owner.evaluate('document.documentElement.getAttribute("data-ro")') == '0', owner.evaluate('document.documentElement.getAttribute("data-ro")'))
    check('owner: ro bar hidden', owner.evaluate('document.querySelector("#roBar").hidden') is True)
    check('owner: add visible', owner.evaluate('getComputedStyle(document.querySelector("#btnAdd")).display') != 'none')
    check('owner: dialog shows email + role', 'owner@example.com' in owner.inner_text('#syncBody') and 'Có quyền sửa' in owner.inner_text('#syncBody'), owner.inner_text('#syncBody'))
    check('owner: sign-out visible', owner.evaluate('document.querySelector("#syncSignOut").hidden') is False)
    owner.screenshot(path=SHOTS + '/s_dialog_owner.png')
    owner.click('#dlgSync [data-close]'); owner.wait_for_timeout(300)
    owner.click('#tab-ledger'); owner.wait_for_timeout(800)
    check('owner: edit buttons visible on hover', owner.evaluate('getComputedStyle(document.querySelector(".lrow__act")).display') != 'none')
    check('owner: reset visible', owner.evaluate('document.querySelector("#btnReset").hidden') is False)
    # sửa khoản c002 giảm 200k
    before = digits(owner.inner_text('#heroVal'))
    owner.hover('.lrow:has([data-edit="c002"])'); owner.wait_for_timeout(200)
    owner.click('[data-edit="c002"]'); owner.wait_for_timeout(500)
    check('owner: edit dialog cloud text', 'sổ chung' in owner.inner_text('#addP'), owner.inner_text('#addP'))
    amt = int(owner.input_value('#fAmount').replace('.', ''))
    owner.fill('#fAmount', str(amt - 200000)); owner.wait_for_timeout(200)
    owner.click('#fSave'); owner.wait_for_timeout(900)
    check('owner: total down 200k', digits(owner.inner_text('#heroVal')) == str(int(before) - 200000), owner.inner_text('#heroVal'))
    check('server got edit for c002', 'c002' in store['2026-11']['edits'], list(store['2026-11']['edits'].keys()))
    check('server edit amount', store['2026-11']['edits']['c002']['amount'] == amt - 200000, store['2026-11']['edits']['c002'])
    check('server had _by owner', store['2026-11'].get('_by') == 'owner@example.com', store['2026-11'].get('_by'))
    check('server kept c001 edit', 'c001' in store['2026-11']['edits'])
    # người xem nhận cập nhật trực tiếp
    viewer.evaluate('__push()'); viewer.wait_for_timeout(700)
    check('viewer live total updated', digits(viewer.inner_text('#heroVal')) == str(465863000 - 300000 + 500000 + 5000000 - 200000), viewer.inner_text('#heroVal'))
    viewer.click('#tab-ledger'); viewer.wait_for_timeout(500)
    check('viewer sees 2 edited rows', viewer.eval_on_selector_all('.lrow--edited', 'e=>e.length') == 2, viewer.eval_on_selector_all('.lrow--edited', 'e=>e.length'))

    print('== E. Chủ sổ thêm khoản & xoá khoản, xoá tháng — đồng bộ sang người xem ==')
    owner.click('#btnAdd'); owner.wait_for_timeout(500)
    check('owner: add dialog cloud text', 'sổ chung' in owner.inner_text('#addP'), owner.inner_text('#addP'))
    owner.fill('#fName', 'Khoản chung mới'); owner.select_option('#fCat', 'khac'); owner.fill('#fAmount', '1000000'); owner.wait_for_timeout(200)
    owner.click('#fSave'); owner.wait_for_timeout(900)
    cust = [x for x in store['2026-11']['custom'] if x.get('name') == 'Khoản chung mới']
    check('server got new custom item', len(cust) == 1, store['2026-11']['custom'])
    viewer.evaluate('__push()'); viewer.wait_for_timeout(700)
    check('viewer live total after add', digits(viewer.inner_text('#heroVal')) == str(465863000 - 300000 + 500000 + 5000000 - 200000 + 1000000), viewer.inner_text('#heroVal'))
    # xoá khoản vừa thêm → máy chủ bỏ khỏi mảng custom, người xem về lại tổng cũ
    owner.evaluate('window.scrollTo(0,0)'); owner.wait_for_timeout(200)
    owner.click('#tab-ledger'); owner.wait_for_timeout(700)
    row = owner.locator('.lrow', has_text='Khoản chung mới').first
    row.scroll_into_view_if_needed(); row.hover(); owner.wait_for_timeout(250)
    row.locator('[data-del]').click(); owner.wait_for_timeout(500)
    check('delete: confirm dialog open', owner.evaluate('document.querySelector("#dlgOk").open') is True)
    owner.click('#dlgOkYes'); owner.wait_for_timeout(900)
    viewer.evaluate('__push()'); viewer.wait_for_timeout(700)
    names_now = [x.get('name') for x in store['2026-11'].get('custom', [])]
    check('delete: removed from server custom list', 'Khoản chung mới' not in names_now, names_now)
    check('delete: viewer total back', digits(viewer.inner_text('#heroVal')) == str(465863000 - 300000 + 500000 + 5000000 - 200000), viewer.inner_text('#heroVal'))

    print('== F. Đổi ngôn ngữ trong chế độ chỉ xem ==')
    viewer.click('#langBtn'); viewer.wait_for_timeout(300)
    viewer.click('#langMenu [data-lang="en"]'); viewer.wait_for_timeout(800)
    check('EN: ro bar text', 'Read-only' in viewer.inner_text('#roBar'), viewer.inner_text('#roBar'))
    check('EN: no Vietnamese left in bar', 'Chỉ xem' not in viewer.inner_text('#roBar'))
    check('EN: sync btn aria', 'Sync' in viewer.get_attribute('#btnSync', 'aria-label'), viewer.get_attribute('#btnSync', 'aria-label'))
    viewer.click('#btnSync'); viewer.wait_for_timeout(400)
    check('EN: dialog translated', 'Sync & sharing' in viewer.inner_text('#dlgSync'), viewer.inner_text('#dlgSync')[:200])
    check('EN: dialog not-signed', 'Not signed in' in viewer.inner_text('#syncBody'), viewer.inner_text('#syncBody'))
    viewer.screenshot(path=SHOTS + '/s_dialog_en.png')
    viewer.click('#dlgSync [data-close]'); viewer.wait_for_timeout(300)
    viewer.click('#langBtn'); viewer.wait_for_timeout(300)
    viewer.click('#langMenu [data-lang="zh"]'); viewer.wait_for_timeout(800)
    check('ZH: ro bar text', '仅查看' in viewer.inner_text('#roBar'), viewer.inner_text('#roBar'))
    viewer.click('#langBtn'); viewer.wait_for_timeout(300)
    viewer.click('#langMenu [data-lang="vi"]'); viewer.wait_for_timeout(800)
    check('VI: ro bar back', 'chỉ xem' in viewer.inner_text('#roBar') or 'Chỉ xem' in viewer.inner_text('#roBar'), viewer.inner_text('#roBar'))

    print('== G. Sổ chung trống + chủ sổ đã có số liệu trên máy → đẩy lên khi đăng nhập ==')
    store2 = {}
    c2 = b.new_context(viewport={'width': 1440, 'height': 900})
    pg2, e2 = new_page(c2, store2, {'email': 'owner@example.com'})
    pg2.add_init_script("try{localStorage.setItem('vuonSauRieng.v2', JSON.stringify({ui:{theme:'light',lang:'vi',month:'2026-11'},months:{'2026-11':{custom:[{id:'loc1',date:'2026-11-12',cat:'khac',name:'Khoản trên máy',amount:300000,src:'custom'}],del:[],edits:{c003:{date:'2026-11-03',cat:'cong',name:'x',amount:100,note:''}}}}}))}catch(e){}")
    pg2.goto(URL, wait_until='load'); pg2.wait_for_timeout(1500)
    check('seed: local-only total kept before sign in', digits(pg2.inner_text('#heroVal')) != '465863000', pg2.inner_text('#heroVal'))
    check('seed: ro before sign in', pg2.evaluate('document.documentElement.getAttribute("data-ro")') == '1')
    pg2.click('#roSignIn'); pg2.wait_for_timeout(1500)
    check('seed: month pushed to empty server', '2026-11' in store2, list(store2.keys()))
    check('seed: pushed data has local custom item', 'Khoản trên máy' in [x.get('name') for x in store2.get('2026-11', {}).get('custom', [])], store2.get('2026-11', {}).get('custom', []))
    check('seed: pushed data has local edit', 'c003' in store2.get('2026-11', {}).get('edits', {}), store2.get('2026-11', {}).get('edits', {}))
    check('seed: now editable', pg2.evaluate('document.documentElement.getAttribute("data-ro")') == '0')
    pg2.screenshot(path=SHOTS + '/s_seeded_owner.png')

    print('== H. Người xem KHÔNG đẩy số liệu cục bộ lên sổ chung ==')
    store3 = {}
    c3 = b.new_context(viewport={'width': 1440, 'height': 900})
    pg3, e3 = new_page(c3, store3, {'email': 'guest@example.com'})
    pg3.add_init_script("try{localStorage.setItem('vuonSauRieng.v2', JSON.stringify({ui:{theme:'light',lang:'vi',month:'2026-11'},months:{'2026-11':{custom:[{id:'x1',date:'2026-11-05',cat:'khac',name:'Riêng tư',amount:777,src:'custom'}],del:[],edits:{}}}}))}catch(e){}")
    pg3.goto(URL, wait_until='load'); pg3.wait_for_timeout(1500)
    check('guest: local data kept while ledger empty (not signed in)', pg3.evaluate('!!JSON.parse(localStorage.getItem("vuonSauRieng.v2")).months["2026-11"].custom.length'))
    check('guest: still read-only', pg3.evaluate('document.documentElement.getAttribute("data-ro")') == '1')
    pg3.click('#roSignIn'); pg3.wait_for_timeout(1200)
    check('guest signed in: nothing pushed to server', store3 == {}, store3)
    check('guest signed in: local data kept', pg3.evaluate('!!JSON.parse(localStorage.getItem("vuonSauRieng.v2")).months["2026-11"].custom.length'))
    check('guest signed in: still read-only', pg3.evaluate('document.documentElement.getAttribute("data-ro")') == '1')
    # Người xem khác, sổ chung đã có số liệu → dùng số liệu sổ chung, bỏ số liệu cục bộ cũ
    store5 = {'2026-11': {'custom': [], 'del': [], 'edits': {}}}
    c5 = b.new_context(viewport={'width': 1440, 'height': 900})
    pg5, e5 = new_page(c5, store5, {'email': 'guest2@example.com'})
    pg5.add_init_script("try{localStorage.setItem('vuonSauRieng.v2', JSON.stringify({ui:{theme:'light',lang:'vi',month:'2026-11'},months:{'2026-11':{custom:[{id:'x1',date:'2026-11-05',cat:'khac',name:'Riêng tư',amount:777,src:'custom'}],del:[],edits:{}}}}))}catch(e){}")
    pg5.goto(URL, wait_until='load'); pg5.wait_for_timeout(1500)
    check('guest2: adopts shared ledger, drops local leftovers', pg5.evaluate('!JSON.parse(localStorage.getItem("vuonSauRieng.v2")).months["2026-11"].custom.length'))
    check('guest2: total is shared base', digits(pg5.inner_text('#heroVal')) == '465863000', pg5.inner_text('#heroVal'))

    print('== I. Máy chủ từ chối ghi (permission-denied) → giữ số liệu máy, báo toast, về chỉ xem ==')
    store4 = {}
    c4 = b.new_context(viewport={'width': 1440, 'height': 900})
    pg4, e4 = new_page(c4, store4, {'email': 'owner@example.com'})
    pg4.goto(URL, wait_until='load'); pg4.wait_for_timeout(1300)
    pg4.click('#roSignIn'); pg4.wait_for_timeout(1200)
    check('deny: editable before write', pg4.evaluate('document.documentElement.getAttribute("data-ro")') == '0')
    pg4.evaluate('window.__DENY = true')
    pg4.click('#tab-ledger'); pg4.wait_for_timeout(700)
    base = int(digits(pg4.inner_text('#heroVal')))
    pg4.hover('.lrow:has([data-edit="c002"])'); pg4.wait_for_timeout(200)
    pg4.click('[data-edit="c002"]'); pg4.wait_for_timeout(500)
    amt = int(pg4.input_value('#fAmount').replace('.', ''))
    pg4.fill('#fAmount', str(amt - 100000)); pg4.wait_for_timeout(200)
    pg4.click('#fSave'); pg4.wait_for_timeout(1200)
    check('deny: server untouched', store4 == {}, store4)
    check('deny: still shows local changed total', digits(pg4.inner_text('#heroVal')) == str(base - 100000), pg4.inner_text('#heroVal'))
    check('deny: toast no-permission', 'chưa có quyền sửa' in pg4.inner_text('#toastMsg') or 'permission' in pg4.inner_text('#toastMsg').lower(), pg4.inner_text('#toastMsg'))
    check('deny: drops back to read-only', pg4.evaluate('document.documentElement.getAttribute("data-ro")') == '1')
    check('deny: ro bar visible', pg4.evaluate('document.querySelector("#roBar").hidden') is False)
    pg4.screenshot(path=SHOTS + '/s_denied.png')
    check('deny: no page errors', not [e for e in e4 if 'net::ERR' not in e and 'Failed to load resource' not in e], e4[:3])
    print('== J. Không lỗi màn hình, không tràn ngang ==')
    check('viewer no errors', not [e for e in verrs if 'net::ERR' not in e and 'Failed to load resource' not in e], verrs[:3])
    check('owner no errors', not [e for e in oerrs if 'net::ERR' not in e and 'Failed to load resource' not in e], oerrs[:3])
    for w, h in [(1440, 900), (1100, 900), (768, 900), (390, 800), (320, 700)]:
        cc = b.new_context(viewport={'width': w, 'height': h})
        pgx, _ = new_page(cc, store, {'email': 'viewer@example.com'})
        pgx.goto(URL, wait_until='load'); pgx.wait_for_timeout(1300)
        sw = pgx.evaluate('document.documentElement.scrollWidth')
        check('no overflow %d' % w, sw <= w, sw)
        check('ro bar fits %d' % w, pgx.evaluate('document.querySelector("#roBar").scrollWidth') <= w + 1)
        if w in (390, 1440):
            pgx.screenshot(path=SHOTS + ('/s_%d.png' % w))
        cc.close()

    b.close()

print('PASS %d FAIL %d' % (PASS[0], len(FAIL)))
for f in FAIL: print('  -', f)
