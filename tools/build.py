#!/usr/bin/env python3
"""Build the site from src/ into the repo root.

Output (what the Worker serves):
  index.html                 small page: markup + links to the two files below
  game-<hash>.css            all styles
  game-<hash>.js             all game code (src/js/*.js joined in name order) + map/sprite data
  vendor/three-<hash>.js     three.js, loaded only for driver avatars / podium
  assets/<path>-<hash>.<ext> every picture (Foundry also as .avif); the name changes when the picture changes

Files are named by their content, so browsers and Cloudflare can keep them forever and an update only
downloads what changed. Files from the previous build are kept (players with the old page still open
can finish loading); anything older is removed. Run:  python3 tools/build.py   (from anywhere)
"""
import hashlib, json, os, re, shutil, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(REPO, 'src')
MANIFEST = os.path.join(REPO, '.build', 'manifest.json')


def h8(b):
    return hashlib.sha256(b).hexdigest()[:8]


def write(rel, data):
    p = os.path.join(REPO, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if not os.path.exists(p) or open(p, 'rb').read() != data:
        open(p, 'wb').write(data)
    return rel


def hashed(rel_out_dir, name, data):
    stem, ext = os.path.splitext(name)
    return write(f'{rel_out_dir}/{stem}-{h8(data)}{ext}' if rel_out_dir else f'{stem}-{h8(data)}{ext}', data)


def main():
    made = []
    url_of = {}

    def asset(rel):  # src/assets/<rel> -> assets/<rel minus ext>-<hash>.<ext>
        if rel not in url_of:
            data = open(os.path.join(SRC, 'assets', rel), 'rb').read()
            d, n = os.path.split(rel)
            url_of[rel] = hashed('assets/' + d if d else 'assets', n, data)
            made.append(url_of[rel])
        return url_of[rel]

    def urls(o):  # same structure, logical paths -> served paths
        if isinstance(o, dict): return {k: urls(v) for k, v in o.items()}
        if isinstance(o, list): return [urls(v) for v in o]
        return asset(o) if isinstance(o, str) and re.match(r'^[a-z0-9_]+/[A-Za-z0-9_\-./]+\.(webp|jpg|png)$', o) else o

    j = lambda f: json.load(open(os.path.join(SRC, 'data', f)))
    assets = urls(j('assets.json')); assets['objm'] = j('objs.json')   # obstacle sizes and hit circles
    fda = j('fd_assets.json')
    def twin(rel):  # a WebP with an AVIF next to it in src/assets -> {w, a}; the game picks what the phone can show
        alt = rel[:-5] + '.avif'
        return {'w': asset(rel), 'a': asset(alt)} if rel.endswith('.webp') and os.path.exists(os.path.join(SRC, 'assets', alt)) else asset(rel)
    fda = dict(fda, bg=[[twin(t[0])] + t[1:] for t in fda['bg']], ov={k: [twin(v[0])] + v[1:] for k, v in fda['ov'].items()}, mini=twin(fda['mini']))

    three = open(os.path.join(SRC, 'vendor', 'three.module.min.js'), 'rb').read()
    three_url = hashed('vendor', 'three.js', three); made.append(three_url)

    js = ''.join(open(os.path.join(SRC, 'js', f)).read() for f in sorted(os.listdir(os.path.join(SRC, 'js'))) if f.endswith('.js'))
    c = lambda o: json.dumps(o, separators=(',', ':'))
    for k, v in (('ARENAS', j('arenas.json')), ('SPRITES', j('sprites.json')), ('ASSETS', assets), ('FDMAP', j('foundry.json')), ('FDASSETS', fda), ('THREE_URL', three_url)):
        tok = f'/*__{k}__*/null'
        assert js.count(tok) == 1, tok
        js = js.replace(tok, c(v))
    assert '/*__' not in js.split('\n', 3)[2]
    js_url = hashed('', 'game.js', js.encode()); made.append(js_url)
    css = open(os.path.join(SRC, 'styles.css'), 'rb').read()
    css_url = hashed('', 'game.css', css); made.append(css_url)

    html = open(os.path.join(SRC, 'index.html')).read().replace('{{CSS}}', css_url).replace('{{JS}}', js_url)
    write('index.html', html.encode())

    # keep this build's files and the previous build's; remove older generated files
    prev = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {'files': [], 'prev': []}
    same = sorted(made) == sorted(prev.get('files', []))
    keep = set(made) | set(prev.get('files', [])) | (set(prev.get('prev', [])) if same else set())   # a rebuild with nothing new keeps the older set too
    removed = 0
    gen = [os.path.relpath(os.path.join(dp, f), REPO) for base in ('assets', 'vendor') if os.path.isdir(os.path.join(REPO, base))
           for dp, _, fs in os.walk(os.path.join(REPO, base)) for f in fs]
    gen += [f for f in os.listdir(REPO) if re.match(r'^game-[0-9a-f]{8}\.(js|css)$', f)]
    for f in gen:
        if f not in keep: os.remove(os.path.join(REPO, f)); removed += 1
    if not same:
        os.makedirs(os.path.dirname(MANIFEST), exist_ok=True)
        json.dump({'files': sorted(made), 'prev': sorted(prev.get('files', []))}, open(MANIFEST, 'w'), indent=0)
    size = lambda f: os.path.getsize(os.path.join(REPO, f))
    print(f'index.html {size("index.html") // 1024} KB · {js_url} {size(js_url) // 1024} KB · {css_url} {size(css_url) // 1024} KB · '
          f'{len(url_of)} assets {sum(size(f) for f in url_of.values()) // 1024} KB · removed {removed} old files')


if __name__ == '__main__':
    main()
