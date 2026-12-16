// Runs the real defaultState()/load()/save() code from the built game against sample saves.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const a = html.indexOf('  const SCHEMA = '), b = html.indexOf('  function todayKey()');
assert(a > 0 && b > a, 'cannot find save code');
const stubs = `
const KEY='ho-ca-tap-trung-v1', W=800, H=600, MAX_FISH=60, MAX_DECOR=40;
const LEGACY={'bay-mau':'neon','ca-vang':'ember'};
const FISH_TYPES={neon:{},ember:{},koi:{}}, DECOR={moss:{}}, TANKS={trong:{},rung:{},den:{gem:true},nui:{vip:true}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));`;
function run(store) {
  const ls = { d: { ...store }, getItem(k) { return k in this.d ? this.d[k] : null; }, setItem(k, v) { this.d[k] = String(v); } };
  const ctx = vm.createContext({ localStorage: ls, Date, Math, JSON, Object, Array, Number, String, Error });
  vm.runInContext(stubs + html.slice(a, b) + ';this.api={get S(){return S},save,load,SCHEMA};', ctx);
  return { ls, api: ctx.api };
}
const KEY = 'ho-ca-tap-trung-v1';
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok', name); };

ok('empty storage gives defaults at current schema', () => {
  const { api, ls } = run({});
  assert.equal(api.S.schema, api.SCHEMA); assert.equal(api.S.coins, 20);
  api.save(); assert.equal(ls.getItem(KEY + '.bak'), null);
});
const old = { coins: 137, gems: 9, owned: ['bay-mau', 'ca-vang', 'koi'], tank: 'den', gemTanks: ['den'], focusMin: 480, totalDone: 12,
  streak: { count: 5, last: '2026-12-1', freezes: 1, week: 3 }, decorOwned: ['moss', 'ghost'], gemTokens: ['t1'] };
ok('v1 save keeps every value and maps legacy fish ids', () => {
  const { api } = run({ [KEY]: JSON.stringify(old) });
  assert.equal(api.S.coins, 137); assert.equal(api.S.gems, 9); assert.deepEqual(api.S.owned, ['neon', 'ember', 'koi']);
  assert.equal(api.S.tank, 'den'); assert.equal(api.S.focusMin, 480); assert.equal(api.S.streak.count, 5);
  assert.deepEqual(api.S.decorOwned, ['moss']); assert.deepEqual(api.S.gemTokens, ['t1']);
});
ok('first save after upgrade writes .bak equal to the old raw string', () => {
  const raw = JSON.stringify(old);
  const { api, ls } = run({ [KEY]: raw });
  assert.equal(ls.getItem(KEY + '.bak'), null);
  api.save(); assert.equal(ls.getItem(KEY + '.bak'), raw);
  assert.equal(JSON.parse(ls.getItem(KEY)).schema, api.SCHEMA);
});
ok('.bak is not overwritten by later saves', () => {
  const raw = JSON.stringify(old);
  const { api, ls } = run({ [KEY]: raw });
  api.save(); api.S.coins = 1; api.save(); assert.equal(ls.getItem(KEY + '.bak'), raw);
});
ok('current-schema save writes no .bak', () => {
  const { api, ls } = run({ [KEY]: JSON.stringify({ ...old, schema: 3 }) });
  api.save(); assert.equal(ls.getItem(KEY + '.bak'), null);
});
ok('corrupt JSON is kept under .corrupt and game starts fresh', () => {
  const { api, ls } = run({ [KEY]: '{"coins": 5, "owned": [' });
  assert.equal(api.S.coins, 20); assert.equal(ls.getItem(KEY + '.corrupt'), '{"coins": 5, "owned": [');
});
ok('non-object JSON is treated as corrupt', () => {
  const { ls } = run({ [KEY]: '[1,2,3]' }); assert.equal(ls.getItem(KEY + '.corrupt'), '[1,2,3]');
});
ok('unknown future fields survive a load and save', () => {
  const { api, ls } = run({ [KEY]: JSON.stringify({ ...old, schema: 3, futureThing: { a: 1 } }) });
  api.save(); assert.deepEqual(JSON.parse(ls.getItem(KEY)).futureThing, { a: 1 });
});
ok('bad values are repaired, not crashed on', () => {
  const { api } = run({ [KEY]: JSON.stringify({ coins: 'x', gems: -5, owned: 'oops', streak: 7, tank: 'nui', focus: { end: 0 } }) });
  assert.equal(api.S.coins, 20); assert.equal(api.S.gems, 0); assert.equal(api.S.owned.length, 3);
  assert.equal(api.S.tank, 'rung'); assert.equal(api.S.focus, null); assert.equal(api.S.streak.freezes, 2);
});
ok('running a timer save keeps the absolute end time', () => {
  const end = Date.now() + 600000;
  const { api } = run({ [KEY]: JSON.stringify({ ...old, focus: { end, total: 25, strict: true, hurt: 1, fs: 0 } }) });
  assert.equal(api.S.focus.end, end); assert.equal(api.S.focus.hurt, 1);
});
const dec = { id: 'moss', x: 100, y: 500, uid: 'u1' };
ok('old single layout moves to tank trong and is used when tank is trong', () => {
  const { api } = run({ [KEY]: JSON.stringify({ ...old, tank: 'rung', decor: [dec] }) });
  assert.equal(api.S.layouts.trong.length, 1); assert.equal(api.S.decor.length, 0);   // current tank rung has none
  const r2 = run({ [KEY]: JSON.stringify({ ...old, tank: 'rung', decor: [dec] }) });
  r2.api.save(); const saved = JSON.parse(r2.ls.getItem(KEY)); assert.equal(saved.layouts.trong[0].id, 'moss');
});
ok('v1 save with tank trong shows its decor', () => {
  const { api } = run({ [KEY]: JSON.stringify({ ...old, tank: 'rung', decor: [dec] }).replace('"rung"', '"trong"') });
  assert.equal(api.S.decor.length, 1);
});
ok('every owned or stashed fish counts as seen, no duplicates', () => {
  const { api } = run({ [KEY]: JSON.stringify({ ...old, stash: ['koi', 'neon'], seen: ['neon', 'neon', 'zzz'] }) });
  assert.deepEqual([...api.S.seen].sort(), ['ember', 'koi', 'neon']);
});
ok('decor of unknown items or tanks is dropped, known layouts kept', () => {
  const { api } = run({ [KEY]: JSON.stringify({ ...old, schema: 3, layouts: { den: [dec, { id: 'ghost', x: 1, y: 1 }], nowhere: [dec] } }) });
  assert.deepEqual(Object.keys(api.S.layouts), ['den']); assert.equal(api.S.layouts.den.length, 1);
});
ok('saved layout slots are cleaned, named and capped at 3', () => {
  const { api } = run({ [KEY]: JSON.stringify({ ...old, schema: 3, slots: [{ name: 'A'.repeat(50), items: [dec, { id: 'ghost', x: 1, y: 1 }] }, 'junk', null, { name: 'x', items: [] }] }) });
  assert.equal(api.S.slots.length, 3); assert.equal(api.S.slots[0].name.length, 24); assert.equal(api.S.slots[0].items.length, 1);
  assert.equal(api.S.slots[1], null); assert.equal(api.S.slots[2], null);
});
ok('old saves get three empty slots', () => {
  const { api } = run({ [KEY]: JSON.stringify(old) }); assert.equal(JSON.stringify(api.S.slots), '[null,null,null]');
});
console.log(n + ' tests passed');
