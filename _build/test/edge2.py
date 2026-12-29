# -*- coding: utf-8 -*-
import threading, http.server, socketserver, functools, os, sys, re, urllib.parse
from playwright.sync_api import sync_playwright
ROOT = '/sessions/laughing-stoic-thompson4f90ed/mnt/outputs'
SHOTS = '/sessions/laughing-stoic-thompson4f90ed/tmp/shots'
# Yeu cau: func2.py can /tmp/flat_oct.xlsx, /tmp/flat_en.xlsx; file:// can /tmp/flat_oct.xlsx
os.makedirs(SHOTS, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
Handler = functools.partial(Quiet, directory=ROOT)
srv = socketserver.TCPServer(('127.0.0.1', 0), Handler); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/index.html' % port
PASS = [0]; FAIL = []

def open_imp(pg, wait=400):
    pg.click('#periodBtn'); pg.wait_for_timeout(350)
    pg.click('#menuImport'); pg.wait_for_timeout(wait)
def check(name, cond, extra=''):
    if cond: PASS[0] += 1; print('  ok  ', name)
    else: FAIL.append(name + ' ' + str(extra)); print('  FAIL', name, str(extra)[:300])

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    print('== R. Responsive ==')
    for w,h in [(320,640),(390,844),(820,1180),(1024,768),(1280,800),(1440,900),(1920,1080)]:
        ctx = b.new_context(viewport={'width':w,'height':h})
        pg = ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL, wait_until='load'); pg.wait_for_timeout(900)
        sw = pg.evaluate('document.documentElement.scrollWidth')
        over = pg.evaluate('''() => { var vw = document.documentElement.clientWidth, bad = [];
            document.querySelectorAll('body *').forEach(function(el){ var r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && (r.right > vw + 1 || r.left < -1)) { var cs = getComputedStyle(el); if (cs.position === 'fixed') return; if (el.closest('.menu') || el.closest('dialog')) return; if (el.closest('[aria-hidden="true"]')) return; bad.push(el.tagName + '.' + (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).toString().split(' ')[0] + ':' + Math.round(r.left) + '-' + Math.round(r.right)); } }); return bad.slice(0, 8); }''')
        hb = pg.evaluate('document.querySelector(".topbar__in").getBoundingClientRect().height')
        check('w=%d no hscroll (sw=%d)' % (w, sw), sw <= w, sw)
        check('w=%d no element outside (%s)' % (w, over), not over)
        check('w=%d topbar height %.0f' % (w, hb), hb < (80 if w > 1100 else 150))
        # view ledger + analysis tabs
        for v in ('analysis','ledger'):
            pg.evaluate('location.hash = "#%s"' % v); pg.wait_for_timeout(700)
            sw = pg.evaluate('document.documentElement.scrollWidth')
            check('w=%d view %s no hscroll (sw=%d)' % (w, v, sw), sw <= w, sw)
            if w in (390, 820):
                pg.screenshot(path=SHOTS + ('/r_%d_%s.png' % (w, v)), full_page=False)
        if w in (320, 390, 820, 1920):
            pg.evaluate('location.hash = "#overview"'); pg.wait_for_timeout(500)
            pg.screenshot(path=SHOTS + ('/r_%d_overview.png' % w), full_page=False)
        check('w=%d no pageerror' % w, not errs, errs[:3])
        ctx.close()

    print('== file:// ==')
    ctx = b.new_context(viewport={'width':1440,'height':900}); pg = ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console.' + m.text) if m.type == 'error' else None)
    pg.goto('file://' + ROOT + '/index.html', wait_until='load'); pg.wait_for_timeout(1500)
    check('file:// no errors', not errs, errs[:3])
    check('file:// hero total', re.sub(r'[^\d]','', pg.inner_text('#heroVal')) == '465863000', pg.inner_text('#heroVal'))
    check('file:// fonts loaded', pg.evaluate('document.fonts.check("16px Inter")') is True)
    pg.click('#btnTheme'); pg.wait_for_timeout(400)
    check('file:// theme toggle works', pg.evaluate('document.documentElement.getAttribute("data-theme")') == 'dark')
    pg.reload(wait_until='load'); pg.wait_for_timeout(800)
    check('file:// persists theme', pg.evaluate('document.documentElement.getAttribute("data-theme")') == 'dark')
    # import on file://
    open_imp(pg, 300)
    pg.set_input_files('#impFile', '/tmp/flat_oct.xlsx'); pg.wait_for_timeout(900)
    txt = pg.inner_text('#impBody')
    check('file:// import preview oct', '23,1 tr' in txt, txt[:200])
    pg.screenshot(path=SHOTS + '/file_imp.png')
    ctx.close()

    print('== Reduced motion ==')
    ctx = b.new_context(viewport={'width':1440,'height':900}, reduced_motion='reduce'); pg = ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(900)
    check('reduced motion no errors', not errs, errs[:3])
    d = pg.evaluate('getComputedStyle(document.querySelector(".heat__num")).animationDuration || getComputedStyle(document.querySelector(".heat__num")).transitionDuration')
    t = pg.evaluate('(()=>{var el=document.querySelector("#reveal"); return el?getComputedStyle(el).transitionDuration:"n/a"})()')
    n = pg.evaluate('document.getAnimations().filter(a=>a.playState==="running").length')
    check('reduced motion few running animations (%d) dur=%s' % (n, d), n < 10, n)
    pg.click('#btnTheme'); pg.wait_for_timeout(300)
    check('reduced: theme works', pg.evaluate('document.documentElement.getAttribute("data-theme")') == 'dark')
    ctx.close()

    print('== localStorage bị chặn ==')
    ctx = b.new_context(viewport={'width':1440,'height':900})
    ctx.add_init_script('Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } });')
    ctx.add_init_script('Object.defineProperty(window, "sessionStorage", { get() { throw new DOMException("blocked", "SecurityError"); } });')
    pg = ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1200)
    check('no-LS: no pageerror', not errs, errs[:3])
    check('no-LS: hero renders', re.sub(r'[^\d]','', pg.inner_text('#heroVal')) == '465863000', pg.inner_text('#heroVal'))
    pg.click('#btnTheme'); pg.wait_for_timeout(400)
    check('no-LS: theme toggles in memory', pg.evaluate('document.documentElement.getAttribute("data-theme")') == 'dark')
    pg.evaluate('exportCSV()'); pg.wait_for_timeout(400)
    ctx.close()

    print('== Nhập tệp lỗi ==')
    ctx = b.new_context(viewport={'width':1440,'height':900}); pg = ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console.' + m.text) if m.type == 'error' else None)
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1200)
    for f, code in [('/tmp/fake.xls','notzip'),('/tmp/notzip.xlsx','notzip'),('/tmp/junk.xlsx','bad'),('/tmp/noitems.xlsx','bad'),('/tmp/baddates.xlsx','dates')]:
        open_imp(pg, 250)
        pg.set_input_files('#impFile', f); pg.wait_for_timeout(800)
        txt = pg.inner_text('#impBody')
        has_err = pg.evaluate('!!document.querySelector("#impBody .imp-err")')
        saved_hidden = pg.evaluate('document.querySelector("#impSave").hidden')
        check('%s -> err box' % os.path.basename(f), has_err, txt[:120])
        check('%s -> save hidden' % os.path.basename(f), saved_hidden is True)
        check('%s -> has drop again' % os.path.basename(f), pg.evaluate('!!document.querySelector("#impDrop")'))
        print('      code=%s txt=%r' % (code, txt.replace('\n',' | ')[:150]))
        if f.endswith('fake.xls') or f.endswith('noitems.xlsx'): pg.screenshot(path=SHOTS + ('/imp_err_%s.png' % os.path.basename(f).replace('.','_')))
        # chọn tệp lỗi xong thì chọn lại tệp đúng phải hồi phục
        pg.click('#dlgImp [data-close]'); pg.wait_for_timeout(200)
    open_imp(pg, 250)
    pg.set_input_files('#impFile', '/tmp/flat_oct.xlsx'); pg.wait_for_timeout(800)
    check('after errors good file preview recovers', '23,1 tr' in pg.inner_text('#impBody'))
    check('after errors save visible', pg.evaluate('document.querySelector("#impSave").hidden') is False)
    check('no console errors during bad imports', not errs, errs[:4])
    ctx.close()
    b.close()
print('\nPASS', PASS[0], 'FAIL', len(FAIL))
for f in FAIL: print(' -', f)
