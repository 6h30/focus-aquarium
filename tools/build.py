"""Builds the platform copies of index.html from src/.
Usage: python tools/build.py [ios|android|all] [--check]
 --check  : only compare with the files already on disk, write nothing (exit 1 if different)
"""
import os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = {'ios': os.path.join(ROOT, 'index.html'), 'android': r'E:\Claude\ho-ca\index.html'}


def render(platform):
    text = open(os.path.join(ROOT, 'src', 'index.template.html'), 'rb').read().decode('utf-8')
    keep, mode, out = platform, None, []
    for line in text.split('\n'):
        if line == '@@IOS': mode = 'ios'; continue
        if line == '@@ANDROID': mode = 'android'; continue
        if line == '@@END': mode = None; continue
        if mode is None or mode == keep: out.append(line)
    return '\n'.join(out).replace('\n', '\r\n').encode('utf-8')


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
        bad += 0 if same else 1
    sys.exit(1 if check and bad else 0)
