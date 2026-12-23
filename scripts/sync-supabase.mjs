/**
 * Pulls what was last published in the admin (Supabase) into the repo before a build:
 *   src/data/content.json    the edited words
 *   src/data/selection.json  which photos, in which order, per collection
 *   photos/<category>/<id>.jpg   photos uploaded through the admin
 *   public/build-info.json   when this content was published
 *
 * Usage:
 *   node scripts/sync-supabase.mjs            sync (a failed request fails the build, so the
 *                                             site is never rebuilt from stale defaults by accident)
 *   node scripts/sync-supabase.mjs --check    print skip=true|false for CI: is the live site already
 *                                             built from the latest publish?
 *   SKIP_SYNC=1 ...                           do nothing (offline work)
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const cfg = JSON.parse(await fs.readFile(path.join(ROOT, 'public/admin/config.json'), 'utf8'));
if (process.env.SUPABASE_URL) cfg.url = process.env.SUPABASE_URL; // for tests
const headers = { apikey: cfg.anonKey, Authorization: `Bearer ${cfg.anonKey}` };

const slugify = (name) =>
  name.replace(/\.[^.]+$/, '').toLowerCase()
    .replace(/^copy of\s+/, '').replace(/\s*-\s*copy$/, '')
    .replace(/[()]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function getJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

async function snapshot() {
  const rows = await getJson(`${cfg.url}/rest/v1/site_snapshot?id=eq.1&select=data,published_at`);
  return rows[0] ?? null;
}

if (process.env.SKIP_SYNC) { console.log('SKIP_SYNC set, not syncing.'); process.exit(0); }

if (process.argv.includes('--check')) {
  const snap = await snapshot();
  let skip = false;
  if (snap) {
    try {
      const live = await (await fetch(new URL('build-info.json', cfg.liveUrl) + `?t=${Date.now()}`)).json();
      skip = live.publishedAt === snap.published_at;
    } catch { skip = false; }
  } else {
    skip = true; // nothing published from the admin yet
  }
  console.log(`skip=${skip}`);
  process.exit(0);
}

const snap = await snapshot();
if (!snap) {
  console.log('Nothing published from the admin yet: building from the defaults and the photo folders.');
  process.exit(0);
}

const { content = {}, photos = {} } = snap.data;
await fs.mkdir(path.join(ROOT, 'src/data'), { recursive: true });
await fs.writeFile(path.join(ROOT, 'src/data/content.json'), JSON.stringify(content, null, 1));

const selection = {};
let downloaded = 0;
for (const [category, list] of Object.entries(photos)) {
  if (!/^[a-z]+$/.test(category)) continue;
  const dir = path.join(ROOT, 'photos', category);
  await fs.mkdir(dir, { recursive: true });
  selection[category] = [];
  for (const p of list) {
    if (p.source === 'repo') { selection[category].push(p.ref); continue; }
    if (!/^[a-z]+\/[A-Za-z0-9._-]+$/.test(p.ref)) continue; // storage paths are category/file
    const file = path.join(dir, path.basename(p.ref));
    try { await fs.access(file); } catch {
      const res = await fetch(`${cfg.url}/storage/v1/object/public/photos/${p.ref}`);
      if (!res.ok) throw new Error(`Could not download ${p.ref}: ${res.status}`);
      await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
      downloaded++;
    }
    selection[category].push(slugify(path.basename(p.ref)));
  }
}
await fs.writeFile(path.join(ROOT, 'src/data/selection.json'), JSON.stringify(selection, null, 1));
await fs.writeFile(path.join(ROOT, 'public/build-info.json'), JSON.stringify({ publishedAt: snap.published_at }));
console.log(`Synced published content (${Object.keys(content).length} fields, ${Object.values(selection).flat().length} photos, ${downloaded} downloaded).`);
