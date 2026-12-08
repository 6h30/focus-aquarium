// Creates (or reuses) an App Store version, attaches a build, writes "What's New" and sends it to
// App Review through the App Store Connect API. Run by the "ASC submit version" workflow.
// Safe to run again: it reuses what already exists.
import crypto from 'node:crypto';
import fs from 'node:fs';

const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH, APP_ID, VERSION, BUILD, NOTES_EN, NOTES_VI } = process.env;
const SUBMIT = process.env.SUBMIT === 'true';
const KEY = fs.readFileSync(ASC_KEY_PATH, 'utf8');
const b64u = b => Buffer.from(b).toString('base64url');
function jwt() {
  const head = b64u(JSON.stringify({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = b64u(JSON.stringify({ iss: ASC_ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' }));
  const sig = crypto.sign('sha256', Buffer.from(head + '.' + body), { key: KEY, dsaEncoding: 'ieee-p1363' });
  return head + '.' + body + '.' + b64u(sig);
}
async function api(method, path, body) {
  const r = await fetch('https://api.appstoreconnect.apple.com' + path, {
    method, headers: { Authorization: 'Bearer ' + jwt(), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text(); let j = null; try { j = text ? JSON.parse(text) : null; } catch { }
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${text.slice(0, 1500)}`);
  return j;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const one = (type, id) => ({ data: { type, id } });

const versions = (await api('GET', `/v1/apps/${APP_ID}/appStoreVersions?filter[platform]=IOS&limit=10`)).data;
for (const v of versions) console.log('version', v.attributes.versionString, v.attributes.appStoreState, v.attributes.releaseType);

let build;
for (let i = 0; i < 40; i++) {
  build = (await api('GET', `/v1/builds?filter[app]=${APP_ID}&filter[version]=${BUILD}&filter[preReleaseVersion.version]=${VERSION}`)).data[0];
  console.log('build', BUILD, build ? build.attributes.processingState : 'not listed yet');
  if (build && build.attributes.processingState !== 'PROCESSING') break;
  await sleep(30000);
}
if (!build || build.attributes.processingState !== 'VALID') throw new Error('The build is not ready.');

let ver = versions.find(v => v.attributes.versionString === VERSION);
if (!ver) {
  const previous = versions[0];
  ver = (await api('POST', '/v1/appStoreVersions', { data: { type: 'appStoreVersions',
    attributes: { platform: 'IOS', versionString: VERSION, releaseType: previous?.attributes.releaseType || 'AFTER_APPROVAL' },
    relationships: { app: one('apps', APP_ID) } } })).data;
  console.log('created version', VERSION);
}
await api('PATCH', `/v1/appStoreVersions/${ver.id}/relationships/build`, one('builds', build.id));
console.log('build attached');

for (const l of (await api('GET', `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`)).data) {
  const whatsNew = l.attributes.locale.startsWith('vi') ? NOTES_VI : NOTES_EN;
  await api('PATCH', `/v1/appStoreVersionLocalizations/${l.id}`, { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes: { whatsNew } } });
  console.log("what's new set for", l.attributes.locale);
}

if (!SUBMIT) { console.log('Not submitted (submit was off).'); process.exit(0); }

const open = (await api('GET', `/v1/reviewSubmissions?filter[app]=${APP_ID}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW`)).data;
const sub = open[0] || (await api('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions',
  attributes: { platform: 'IOS' }, relationships: { app: one('apps', APP_ID) } } })).data;
const items = (await api('GET', `/v1/reviewSubmissions/${sub.id}/items`)).data;
if (!items.length) await api('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems',
  relationships: { reviewSubmission: one('reviewSubmissions', sub.id), appStoreVersion: one('appStoreVersions', ver.id) } } });
const done = (await api('PATCH', `/v1/reviewSubmissions/${sub.id}`, { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } })).data;
console.log('SUBMITTED, review state:', done.attributes.state);
