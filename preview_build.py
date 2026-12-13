# Single-file preview: inlines scripts, fonts and music from build/frontend (runs the local demo, no RGS).
import base64, re, json
F = 'build/frontend/'
html = open(F + 'index.html').read()
css = open(F + 'style.css').read()
b64 = lambda p: base64.b64encode(open(F + p, 'rb').read()).decode()
for f in ['LilitaOne-Regular.ttf', 'Baloo2-wght.ttf']: css = css.replace(f'url("fonts/{f}")', f'url("data:font/ttf;base64,{b64("fonts/" + f)}")')
cfg = open(F + 'config.js').read()
cfg += '\nwindow.BB_PREVIEW = true;\n'  # the single-file demo runs offline on purpose
for m in re.findall(r'"url": "(audio/[^"]+)"', cfg): cfg = cfg.replace(f'"url": "{m}"', f'"url": "data:audio/mpeg;base64,{b64(m)}"')
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>')
for s in ['engine.js', 'scene.js', 'renderer.js', 'book.js', 'config.js', 'game.js']:
    code = cfg if s == 'config.js' else open(F + s).read()
    html = html.replace(f'<script src="{s}"></script>', '<script>\n' + code.replace('</script', '<\\/script') + '\n</script>')
import os; os.makedirs('build', exist_ok=True); open('build/banana-barrage-preview.html', 'w').write(html)
print(len(html))
