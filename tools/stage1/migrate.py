# One-time: split the single-file build source into the repo's src/ tree (HTML template, CSS, JS parts, data, assets).
import json, os, re, base64, shutil, hashlib
R = '/home/claude/r3d'; REPO = '/home/claude/scrap-arena'; SRC = REPO + '/src'
s = open('/home/claude/build/game_src.html').read()
lines = s.split('\n')
for d in ('js', 'data', 'assets', 'vendor'): os.makedirs(f'{SRC}/{d}', exist_ok=True)

# ---- CSS and HTML template
a = s.index('<style>'); b = s.index('</style>')
css = s[a + len('<style>'):b]
open(f'{SRC}/styles.css', 'w').write(css.strip('\n') + '\n')
m = re.search(r'<script>\n\(\(\) => \{', s); assert m
js = s[m.start() + len('<script>\n'):s.rindex('</script>')]
html = s[:a] + '<link rel="stylesheet" href="{{CSS}}">' + s[b + len('</style>'):m.start()] + '<script src="{{JS}}"></script>\n</body>\n</html>\n'
html = html.replace('<script type="text/plain" id="threeSrc">/*__THREE__*/</script>\n', '')
assert 'threeSrc' not in html and '/*__' not in html
open(f'{SRC}/index.html', 'w').write(html)

# ---- JS: three.js comes from its own file now
old = "if (!AVP) AVP = import(URL.createObjectURL(new Blob([$('threeSrc').textContent], { type: 'text/javascript' })))"
assert js.count(old) == 1
js = js.replace(old, "if (!AVP) AVP = import(new URL(THREE_URL, document.baseURI).href)")
old = "const AR = /*__ARENAS__*/null, SPR = /*__SPRITES__*/null, ASSET = /*__ASSETS__*/null, FDMAP = /*__FDMAP__*/null, FDASSETS = /*__FDASSETS__*/null;"
assert js.count(old) == 1
js = js.replace(old, old[:-1] + ", THREE_URL = /*__THREE_URL__*/null;   // filled in by tools/build.py")
# split at section markers into parts (concatenated back in this order by the build: byte-for-byte the same script)
cuts = [('01-core', None), ('02-audio-cars-modes', '/* ---------- audio ---------- */'), ('03-clubs', '/* ---------- motor clubs'),
        ('04-car-select-sprites', '/* ---------- car roster & selection'), ('05-state-hud-waves-scrap', '/* ---------- obstacles ---------- */'),
        ('06-hazards-pickups-damage', '/* ---------- arena hazards'), ('07-ai-step', '/* ---------- AI ---------- */'),
        ('08-render-loop-input-news', '/* ---------- rendering ---------- */'), ('09-online-bomb', '/* ---------- ONLINE MULTIPLAYER'),
        ('10-mods-net-modes', '/* ---------- CMODS'), ('11-achievements-garage', '/* ---------- ACHIEVEMENTS'),
        ('12-avatars-social-hide', '/* ---------- driver avatars'), ('13-delivery-traffic', '/* ---------- traffic:'), ('14-hub-devhooks', '/* ---------- main menu hub')]
pos = [0] + [js.index('\n' + mk) + 1 for _, mk in cuts[1:]]
assert pos == sorted(pos)
for f in os.listdir(f'{SRC}/js'): os.remove(f'{SRC}/js/{f}')
for i, (name, _) in enumerate(cuts):
    open(f'{SRC}/js/{name}.js', 'w').write(js[pos[i]:pos[i + 1] if i + 1 < len(pos) else len(js)])
assert ''.join(open(f'{SRC}/js/{n}.js').read() for n, _ in cuts) == js

# ---- data
shutil.copy(f'{R}/arenas.json', f'{SRC}/data/arenas.json'); shutil.copy(f'{R}/sprites_art/meta.json', f'{SRC}/data/sprites.json')
shutil.copy(f'{R}/objs.json', f'{SRC}/data/objs.json'); shutil.copy(f'{R}/foundry.json', f'{SRC}/data/foundry.json')
shutil.copy(f'{R}/node_modules/three/build/three.module.min.js', f'{SRC}/vendor/three.module.min.js')

# ---- assets: same structure as the old inline build, values become paths under src/assets/
def put(src, rel):
    dst = f'{SRC}/assets/{rel}'; os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy(src, dst); return rel
sp = json.load(open(f'{R}/sprites_art/meta.json')); objs = json.load(open(f'{R}/objs.json')); el = json.load(open(f'{R}/assets_el/el_meta.json'))
CARS8 = ['cruiser', 'dart', 'bruiser', 'drifter', 'hauler', 'rocket', 'fortress', 'phantom']
inl = open('/home/claude/build/inline.py').read()
clubs_line = re.search(r"'club':\{c:\{(.*?)\} for c in (\[.*?\])\}", inl); club_ids = eval(clubs_line.group(2))
assets = {
  'bg': {a: put(f'{R}/bg_new/bg_{a}.jpg', f'maps/bg_{a}.jpg') for a in ['town', 'junk', 'docks', 'depot']},
  'cars': {c: (put(f'{R}/sprites_art/{c}.webp', f'cars/{c}.webp') if sp['cars'][c].get('art') else put(f'{R}/sprites_art/{c}.png', f'cars/{c}.png')) for c in sp['cars']},
  'obj': {a: {k: put(f'{R}/assets_el/obj_{a}_{k}.webp', f'obstacles/{a}_{k}.webp') for k in objs[a]} for a in ['town', 'junk', 'docks']},
  'el': {k: put(f'{R}/assets_el/{k}.webp', f'elements/{k}.webp') for k in el},
  'tile': {c: put(f'{R}/assets_k/tile_{c}.webp', f'ui/tile_{c}.webp') for c in CARS8},
  'boss': {k: put(f'{R}/assets_el/boss_{k}.webp', f'ui/boss_{k}.webp') for k in ['crane', 'dozer', 'twin']},
  'show': {c: put(f'{R}/assets_k/show_{c}.webp', f'ui/show_{c}.webp') for c in CARS8},
  'icon': {'club': {c: {'': put(f'{R}/icons/clubs_{c}.webp', f'icons/club_{c}.webp'), 'C': put(f'{R}/icons/clubs_variants_{c}-champion.webp', f'icons/club_{c}_champion.webp'),
                        'R': put(f'{R}/icons/clubs_variants_{c}-chrome.webp', f'icons/club_{c}_chrome.webp'), 'CR': put(f'{R}/icons/clubs_variants_{c}-champion-chrome.webp', f'icons/club_{c}_champion_chrome.webp')} for c in club_ids},
           'mod': {m: put(f'{R}/icons/garage_{m}.webp', f'icons/mod_{m}.webp') for m in ['flipper', 'plow', 'spikes', 'doors', 'goo', 'smoke', 'harpoon', 'repair']},
           'daily': {m: put(f'{R}/icons/daily_{m}.webp', f'icons/daily_{m}.webp') for m in ['oil', 'glass', 'nitro', 'heavy', 'barrels', 'bossrush', 'nogarage', 'scrap']}}}
json.dump(assets, open(f'{SRC}/data/assets.json', 'w'), indent=1)
open(f'{SRC}/data/el_meta.json', 'w').write(open(f'{R}/assets_el/el_meta.json').read())

# ---- Foundry art: data URLs become files
def undata(u, rel):
    head, b64 = u.split(',', 1); ext = {'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png'}[head[5:].split(';')[0]]
    dst = f'{SRC}/assets/{rel}.{ext}'; os.makedirs(os.path.dirname(dst), exist_ok=True); open(dst, 'wb').write(base64.b64decode(b64)); return f'{rel}.{ext}'
def fd_externalize(FDA, folder):
    out = dict(FDA)
    out['bg'] = [[undata(t[0], f'{folder}/bg_{i}')] + t[1:] for i, t in enumerate(FDA['bg'])]
    out['ov'] = {k: [undata(v[0], f'{folder}/ov_{k}')] + v[1:] for k, v in FDA['ov'].items()}
    out['mini'] = undata(FDA['mini'], f'{folder}/mini')
    return out
json.dump(fd_externalize(json.load(open(f'{R}/fd_assets.json')), 'foundry'), open(f'{SRC}/data/fd_assets.json', 'w'), indent=1)
print('done', len(js) // 1024, 'KB js', len(css) // 1024, 'KB css')
