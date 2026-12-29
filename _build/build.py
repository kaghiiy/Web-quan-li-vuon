# -*- coding: utf-8 -*-
"""Gop cac manh trong _build/src + data.json + font -> outputs/index.html (mot tep duy nhat)."""
import os, base64, json, io, sys

ROOT = os.path.dirname(os.path.abspath(__file__))          # .../outputs/_build
OUT = os.path.dirname(ROOT)                                  # .../outputs
SRC = os.path.join(ROOT, 'src')
FONTS = os.path.join(ROOT, 'fonts')

def read(p):
    with io.open(p, 'r', encoding='utf-8') as f:
        return f.read()

head = read(os.path.join(SRC, 'head.html'))
body = read(os.path.join(SRC, 'body.html'))
css = '\n'.join(read(os.path.join(SRC, n)) for n in ['style-base.css', 'style-hero.css', 'style-analysis.css', 'style-ledger.css', 'style-patch.css', 'style-sync.css'])
i18n = read(os.path.join(SRC, 'app-i18n.js'))
xl = read(os.path.join(SRC, 'xlsx-lite.js'))
core = read(os.path.join(SRC, 'app-core.js'))
ui = read(os.path.join(SRC, 'app-ui.js'))
imp = read(os.path.join(SRC, 'app-import.js'))
ev = read(os.path.join(SRC, 'app-events.js'))
sy = read(os.path.join(SRC, 'app-sync.js'))

b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode('ascii')
css = css.replace('__INTER_LATIN__', b64(os.path.join(FONTS, 'inter-latin.woff2')))
css = css.replace('__INTER_VI__', b64(os.path.join(FONTS, 'inter-vietnamese.woff2')))
assert '__INTER' not in css

data = json.load(io.open(os.path.join(ROOT, 'data.json'), 'r', encoding='utf-8'))
data_js = 'window.__BASE_DATA__=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';'
# an toan khi nhung vao <script>: khong de chuoi "</script" xuat hien
data_js = data_js.replace('</', '<\\/')

html = head + '\n<body class="is-booting">\n' + body + '\n' + \
       '<script>\n' + data_js + '\n</script>\n' + \
       '<script>\n' + i18n + '\n' + xl + '\n' + core + '\n' + ui + '\n' + imp + '\n' + ev + '\n' + sy + '\n</script>\n' + \
       '</body>\n</html>\n'

# chen <style> ngay truoc </head>
html = html.replace('</head>', '<style>\n' + css + '\n</style>\n</head>', 1)

out_path = os.path.join(OUT, 'index.html')
with io.open(out_path, 'w', encoding='utf-8', newline='\n') as f:
    f.write(html)
print('index.html:', format(os.path.getsize(out_path), ','), 'bytes')
print('  data items:', len(data['items']), '| total:', sum(i['amount'] for i in data['items']))
