"""One-time helper: merges the two platform copies of index.html into src/index.template.html.
Lines that differ are wrapped in @@IOS / @@ANDROID / @@END markers. tools/build.py splits them again."""
import difflib, os, sys

ANDROID = r'E:\Claude\ho-ca\index.html'
IOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'index.html')
read = lambda p: open(p, 'rb').read().decode('utf-8').replace('\r\n', '\n').split('\n')
a, i = read(ANDROID), read(IOS)
out = []
for op, a0, a1, i0, i1 in difflib.SequenceMatcher(None, a, i, autojunk=False).get_opcodes():
    if op == 'equal':
        out += i[i0:i1]
        continue
    if i1 > i0:
        out += ['@@IOS'] + i[i0:i1]
    if a1 > a0:
        out += ['@@ANDROID'] + a[a0:a1]
    out += ['@@END']
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'index.template.html')
open(dst, 'wb').write('\n'.join(out).encode('utf-8'))
print('template lines', len(out))
