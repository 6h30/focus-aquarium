// Uploads the App Store screenshots and the in-app purchase review screenshots through the
// App Store Connect API. Run by the "ASC upload screenshots" workflow (uses the repo secrets).
import crypto from 'node:crypto';
import fs from 'node:fs';
import sharp from 'sharp';

const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH, APP_ID } = process.env;
const IAP_IDS = (process.env.IAP_IDS || '').split(',').filter(Boolean);
const KEY = fs.readFileSync(ASC_KEY_PATH, 'utf8');
const b64u = b => Buffer.from(b).toString('base64url');
let token = '', tokenAt = 0;
function jwt() {
  if (Date.now() - tokenAt < 600000 && token) return token;
  const head = b64u(JSON.stringify({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = b64u(JSON.stringify({ iss: ASC_ISSUER_ID, iat: now, exp: now + 1000, aud: 'appstoreconnect-v1' }));
  const sig = crypto.sign('sha256', Buffer.from(head + '.' + body), { key: KEY, dsaEncoding: 'ieee-p1363' });
  token = head + '.' + body + '.' + b64u(sig); tokenAt = Date.now(); return token;
}
async function api(method, path, body) {
  const r = await fetch('https://api.appstoreconnect.apple.com' + path, {
    method, headers: { Authorization: 'Bearer ' + jwt(), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text(); let j = null; try { j = text ? JSON.parse(text) : null; } catch { }
  if (!r.ok) { const e = new Error(`${method} ${path} -> ${r.status} ${text.slice(0, 400)}`); e.status = r.status; throw e; }
  return j;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function uploadAsset(createPath, createBody, buf, fileName, patchPath) {
  const created = await api('POST', createPath, createBody(fileName, buf.length));
  const id = created.data.id;
  for (const op of created.data.attributes.uploadOperations) {
    const headers = {}; for (const h of op.requestHeaders) headers[h.name] = h.value;
    const r = await fetch(op.url, { method: op.method, headers, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!r.ok) throw new Error('chunk upload failed ' + r.status);
  }
  const md5 = crypto.createHash('md5').update(buf).digest('hex');
  await api('PATCH', patchPath(id), { data: { type: patchPath.type, id, attributes: { uploaded: true, sourceFileChecksum: md5 } } });
  return id;
}
async function waitState(getPath) {
  for (let i = 0; i < 40; i++) {
    const j = await api('GET', getPath); const s = j.data.attributes.assetDeliveryState;
    if (s && (s.state === 'COMPLETE' || s.state === 'FAILED')) return s;
    await sleep(3000);
  }
  return { state: 'TIMEOUT' };
}

async function variants(file, kind) {
  const buf = fs.readFileSync(file);
  const out = [{ name: 'original', buf }];
  if (kind === 'iphone') {
    out.push({ name: '1290x2796', buf: await sharp(buf).resize(1290, 2796, { fit: 'fill' }).png().toBuffer() });
    out.push({ name: '1284x2778', buf: await sharp(buf).resize(1284, 2778, { fit: 'fill' }).png().toBuffer() });
  }
  return out;
}

async function screenshotSet(locId, types, files, kind) {
  const existing = (await api('GET', `/v1/appStoreVersionLocalizations/${locId}/appScreenshotSets?include=appScreenshots&limit=50`));
  for (const type of types) {
    const have = existing.data.find(s => s.attributes.screenshotDisplayType === type);
    if (have && (have.relationships.appScreenshots.data || []).length >= files.length) { console.log(type, 'already complete, skipping'); return type; }
  }
  const firstVariants = await variants(files[0], kind);
  for (const type of types) {
    for (const v of firstVariants) {
      let setId;
      try {
        const s = await api('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: type }, relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: locId } } } } });
        setId = s.data.id;
      } catch (e) { console.log('set', type, 'not usable:', e.message.slice(0, 160)); break; }
      const mk = (fileName, size) => ({ data: { type: 'appScreenshots', attributes: { fileName, fileSize: size }, relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: setId } } } } });
      const patch = id => `/v1/appScreenshots/${id}`; patch.type = 'appScreenshots';
      let id; try { id = await uploadAsset('/v1/appScreenshots', mk, v.buf, files[0].split('/').pop(), patch); } catch (e) { console.log('upload error', e.message.slice(0, 200)); await api('DELETE', `/v1/appScreenshotSets/${setId}`).catch(() => { }); continue; }
      const st = await waitState(`/v1/appScreenshots/${id}`);
      console.log(type, v.name, '->', st.state, JSON.stringify(st.errors || []).slice(0, 200));
      if (st.state === 'COMPLETE') {
        for (const f of files.slice(1)) {
          const vb = (await variants(f, kind)).find(x => x.name === v.name);
          const id2 = await uploadAsset('/v1/appScreenshots', mk, vb.buf, f.split('/').pop(), patch);
          const s2 = await waitState(`/v1/appScreenshots/${id2}`); console.log('  ', f.split('/').pop(), s2.state);
        }
        return type;
      }
      await api('DELETE', `/v1/appScreenshotSets/${setId}`).catch(() => { });
    }
  }
  throw new Error('no display type accepted ' + kind + ' screenshots');
}

// ---- main ----
const vers = await api('GET', `/v1/apps/${APP_ID}/appStoreVersions?filter[platform]=IOS&limit=5`);
const ver = vers.data.find(v => v.attributes.appStoreState === 'PREPARE_FOR_SUBMISSION') || vers.data[0];
console.log('version', ver.attributes.versionString, ver.attributes.appStoreState);
const locs = await api('GET', `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`);
const loc = locs.data.find(l => l.attributes.locale === 'en-US') || locs.data[0];

const dir = 'store/ios/';
const iphone = ['1-tasks', '2-focus', '3-tanks', '4-shop', '5-stash', '6-diamonds'].map(n => `${dir}iphone-${n}.png`);
const ipad = ['1-tasks', '2-focus', '3-tanks', '4-shop', '5-stash', '6-diamonds'].map(n => `${dir}ipad-${n}.png`);
if (process.env.ONLY !== 'iap') {
  console.log('iPhone ->', await screenshotSet(loc.id, ['APP_IPHONE_69', 'APP_IPHONE_67', 'APP_IPHONE_65', 'APP_IPHONE_61'], iphone, 'iphone'));
  console.log('iPad ->', await screenshotSet(loc.id, ['APP_IPAD_PRO_3GEN_129', 'APP_IPAD_PRO_129'], ipad, 'ipad'));
}

// in-app purchase review screenshots
const DECOR_IAP = '6847985641';
for (const iap of IAP_IDS) {
  const shot = iap === DECOR_IAP ? 'store/iap-review/decor.png' : 'store/iap-review/diamonds.png';
  const shotName = iap === DECOR_IAP ? 'decor.png' : 'diamonds.png';
  try {
    const cur = await api('GET', `/v2/inAppPurchases/${iap}/appStoreReviewScreenshot`).catch(() => null);
    if (cur && cur.data) { console.log('IAP', iap, 'already has a review screenshot'); continue; }
    let ok = false;
    for (const v of await variants(shot, 'iphone')) {
      const mk = (fileName, size) => ({ data: { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName, fileSize: size }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: iap } } } } });
      const patch = id => `/v1/inAppPurchaseAppStoreReviewScreenshots/${id}`; patch.type = 'inAppPurchaseAppStoreReviewScreenshots';
      let id; try { id = await uploadAsset('/v1/inAppPurchaseAppStoreReviewScreenshots', mk, v.buf, shotName, patch); } catch (e) { console.log('IAP upload error', e.message.slice(0, 200)); continue; }
      const st = await waitState(`/v1/inAppPurchaseAppStoreReviewScreenshots/${id}`);
      console.log('IAP', iap, v.name, st.state, JSON.stringify(st.errors || []).slice(0, 160));
      if (st.state === 'COMPLETE') { ok = true; break; }
      await api('DELETE', `/v1/inAppPurchaseAppStoreReviewScreenshots/${id}`).catch(() => { });
    }
    if (!ok) console.log('IAP', iap, 'FAILED');
  } catch (e) { console.log('IAP', iap, 'error', e.message.slice(0, 300)); }
}
console.log('done');
