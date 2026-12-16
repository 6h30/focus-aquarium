"""Builds the platform copies of index.html from src/.
Usage: python tools/build.py [ios|android|all] [--check]
 --check  : only compare with the files already on disk, write nothing (exit 1 if different)
"""
import os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = {'ios': os.path.join(ROOT, 'index.html'), 'android': r'E:\Claude\ho-ca\index.html'}


import json


def js_obj(name, items, indent='    '):
    lines = [indent + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False, separators=(', ', ': ')) for k, v in items]
    return ['  const %s = {' % name] + [l + (',' if i < len(lines) - 1 else '') for i, l in enumerate(lines)] + ['  };']


def load(name):
    from collections import OrderedDict
    return json.load(open(os.path.join(ROOT, 'src', 'data', name + '.json'), encoding='utf-8'), object_pairs_hook=OrderedDict)


def data_block(args):
    src, part = args[0], (args[1] if len(args) > 1 else None)
    d = load(src)
    if src == 'decor': return js_obj('DECOR', d.items())
    if src == 'tanks': return js_obj('TANKS', d.items())
    sp = d
    if part == 'fish': return js_obj('FISH_TYPES', [(k, {x: y for x, y in v.items() if x not in ('swim', 'front', 'fins')}) for k, v in sp.items()])
    if part == 'swim': return js_obj('SWIM', [(k, v['swim']) for k, v in sp.items() if v.get('swim')])
    byimg = lambda key: [(v['img'], v[key]) for v in sp.values() if v.get(key) is not None]
    if part == 'front': return js_obj('FRONT', byimg('front'))
    if part == 'fins': return js_obj('FINS', byimg('fins'))
    raise SystemExit('bad @@DATA ' + ' '.join(args))


def include(path):
    body = open(os.path.join(ROOT, 'src', path), encoding='utf-8').read().replace('\r\n', '\n').rstrip('\n')
    return ['  ' + l if l.strip() else '' for l in body.split('\n')] + ['']


def render(platform):
    text = open(os.path.join(ROOT, 'src', 'index.template.html'), 'rb').read().decode('utf-8')
    keep, mode, out = platform, None, []
    for line in text.split('\n'):
        if line == '@@IOS': mode = 'ios'; continue
        if line == '@@ANDROID': mode = 'android'; continue
        if line == '@@END': mode = None; continue
        if mode is not None and mode != keep: continue
        if line.startswith('@@DATA '): out += data_block(line.split()[1:]); continue
        if line.startswith('@@INCLUDE '): out += include(line.split()[1]); continue
        out.append(line)
    return '\n'.join(out).replace('\n', '\r\n').encode('utf-8')


def copy_fonts(platform):
    import shutil
    dst = os.path.join(os.path.dirname(OUT[platform]), 'assets', 'fonts')
    os.makedirs(dst, exist_ok=True)
    src = os.path.join(ROOT, 'src', 'fonts')
    for f in os.listdir(src):
        if f.endswith('.woff2'): shutil.copy2(os.path.join(src, f), os.path.join(dst, f))
    # ảnh hộ chiếu: nguồn nằm trong assets/passport của repo, chép sang gói Android
    pas = os.path.join(ROOT, 'assets', 'passport')
    pd = os.path.join(os.path.dirname(OUT[platform]), 'assets', 'passport')
    if os.path.abspath(pas) != os.path.abspath(pd) and os.path.isdir(pas):
        os.makedirs(pd, exist_ok=True)
        for f in os.listdir(pas): shutil.copy2(os.path.join(pas, f), os.path.join(pd, f))


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    check = '--check' in sys.argv
    plats = ['ios', 'android'] if not args or args[0] == 'all' else args
    bad = 0
    for p in plats:
        data = render(p)
        have = open(OUT[p], 'rb').read() if os.path.exists(OUT[p]) else b''
        same = have == data
        print(p, 'same as disk' if same else 'DIFFERENT from disk', len(data), 'bytes')
        if not check and not same: open(OUT[p], 'wb').write(data)
        copy_fonts(p)
        bad += 0 if same else 1
    sys.exit(1 if check and bad else 0)
