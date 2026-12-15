// One-time helper: moves the hard-coded fish/decor/tank tables out of the template into src/data/*.json
import fs from 'node:fs';
const tpl = 'src/index.template.html';
let s = fs.readFileSync(tpl, 'utf8');
function grab(name) {
  const start = s.indexOf('  const ' + name + ' = ');
  if (start < 0) throw new Error('missing ' + name);
  const open = s.indexOf('{', start);
  let depth = 0, i = open;
  for (; i < s.length; i++) { if (s[i] === '{') depth++; else if (s[i] === '}') { depth--; if (depth === 0) break; } }
  const end = s.indexOf(';', i) + 1;
  return { start, end, value: new Function('return ' + s.slice(open, i + 1))() };
}
const out = {};
for (const n of ['FISH_TYPES', 'DECOR', 'TANKS', 'SWIM', 'FRONT', 'FINS']) out[n] = grab(n);
const species = {};
for (const [id, f] of Object.entries(out.FISH_TYPES.value)) {
  species[id] = { ...f, swim: out.SWIM.value[id] || null, front: out.FRONT.value[f.img] ?? null, fins: out.FINS.value[f.img] ?? null };
}
fs.mkdirSync('src/data', { recursive: true });
const dump = (file, obj) => fs.writeFileSync('src/data/' + file, '{\n' + Object.entries(obj).map(([k, v]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n}\n');
dump('species.json', species); dump('decor.json', out.DECOR.value); dump('tanks.json', out.TANKS.value);
// replace blocks, last first so offsets stay valid
const repl = [['FISH_TYPES', '@@DATA species fish'], ['SWIM', '@@DATA species swim'], ['FRONT', '@@DATA species front'], ['FINS', '@@DATA species fins'], ['DECOR', '@@DATA decor'], ['TANKS', '@@DATA tanks']];
for (const [n, mk] of repl.sort((a, b) => out[b[0]].start - out[a[0]].start)) s = s.slice(0, out[n].start) + mk + s.slice(out[n].end);
fs.writeFileSync(tpl, s);
console.log('species', Object.keys(species).length, 'decor', Object.keys(out.DECOR.value).length, 'tanks', Object.keys(out.TANKS.value).length);
