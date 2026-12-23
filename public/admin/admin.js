/* ==========================================================================
   Christian Lawas — Studio admin
   No dependencies. Talks to Supabase over plain fetch.
   Drafts save as you type. "Publish" copies the drafts into one snapshot that the
   site build reads, so the live site only changes when Christian says so.
   ========================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Icons (one stroke, one weight) ---------- */
const ICON = {
  star: '<path d="m12 3.6 2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.6l-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>',
  left: '<path d="M14.5 6 8.5 12l6 6"/>',
  right: '<path d="m9.5 6 6 6-6 6"/>',
  trash: '<path d="M4.5 7h15M10 7V5h4v2M7 7l.8 12h8.4L17 7M10.2 10.5v5.5M13.8 10.5v5.5"/>',
  external: '<path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4"/>',
  upload: '<path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M5 19h14"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  eyeOff: '<path d="M3.5 4.5l17 15M10 6a9 9 0 0 1 2-.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.7M6.4 7.6A15.6 15.6 0 0 0 2.5 12S6 18.5 12 18.5c1.4 0 2.6-.3 3.7-.8M10.2 10.2a2.8 2.8 0 0 0 3.6 3.6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  out: '<path d="M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4M14.5 8.5 18 12l-3.5 3.5M18 12H9.5"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 3.5 3L16 12l4 4"/>',
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;

/* ---------- What can be edited ---------- */
const COLLECTIONS = [
  { id: 'weddings', label: 'Weddings' },
  { id: 'maternity', label: 'Maternity' },
  { id: 'portraits', label: 'Portraits' },
  { id: 'spaces', label: 'Spaces' },
  { id: 'events', label: 'Events' },
];

const collectionFields = (id, label) => ([
  { key: `${id}_label`, label: 'Small heading', hint: `The short label above the headline. Right now: “${label}”.`, type: 'text' },
  { key: `${id}_title`, label: 'Headline', hint: 'Press Enter to start a new line, just like it breaks on the site.', type: 'title' },
  { key: `${id}_body`, label: 'Paragraph', hint: 'The few lines under the headline.', type: 'area' },
  { key: `${id}_intro`, label: 'Opening line of the full collection', hint: 'Shown at the top when someone clicks “View the collection”.', type: 'area', tight: true },
]);

const WORDS = [
  {
    id: 'home', label: 'Homepage', title: 'Homepage: words',
    lede: 'The first thing people read when they arrive.',
    fields: [
      { key: 'hero_lead', label: 'Opening word', hint: 'Sits in front of the changing words, like “Capturing”.', type: 'text' },
      { key: 'hero_words', label: 'Changing words', hint: 'One word per line. They take turns on the homepage.', type: 'area', tight: true },
    ],
  },
  ...COLLECTIONS.map((c) => ({
    id: c.id, label: c.label, title: `${c.label}: words`,
    lede: `The text on the ${c.label} section and its full collection.`,
    fields: collectionFields(c.id, c.label),
  })),
  {
    id: 'about', label: 'About', title: 'About: words',
    lede: 'The story section with your portrait.',
    fields: [
      { key: 'about_title', label: 'Headline', type: 'title' },
      { key: 'about_years', label: 'Years of experience', hint: 'Just the number.', type: 'text', short: true },
      { key: 'about_years_label', label: 'Words beside the number', hint: 'Press Enter for a new line.', type: 'area', tight: true },
      { key: 'about_p1', label: 'First paragraph', type: 'area' },
      { key: 'about_p2', label: 'Second paragraph', type: 'area' },
      { key: 'about_tags', label: 'Services line', hint: 'Separate with a dot, like Weddings · Maternity · Portraits.', type: 'text' },
    ],
  },
  {
    id: 'contact', label: 'Contact', title: 'Contact: words and details',
    lede: 'Where enquiries go. Change these and the buttons on the site follow.',
    fields: [
      { key: 'contact_title', label: 'Headline', hint: 'Press Enter for a new line.', type: 'title' },
      { key: 'contact_email', label: 'Email address', type: 'text', input: 'email' },
      { key: 'contact_whatsapp_display', label: 'WhatsApp number, as people read it', hint: 'For example +971 58 555 0820.', type: 'text', input: 'tel' },
      { key: 'contact_whatsapp_number', label: 'WhatsApp number, digits only', hint: 'Used for the chat link: country code and number, no plus or spaces.', type: 'text', input: 'tel' },
    ],
  },
];

// `inset` is the photo that sits beside the cover on the homepage (the site picks it by position).
const PHOTO_PAGES = [
  ...COLLECTIONS.map((c) => ({ id: c.id, cat: c.id, label: c.label, title: `${c.label}: photos`, inset: c.id === 'portraits' ? 2 : 1 })),
  { id: 'about', cat: 'about', label: 'About', title: 'About: photos', inset: 1, about: true },
];
const photoLede = (page) => page.about
  ? 'Photo 1 opens the homepage and photo 2 sits beside your story.'
  : `Photo 1 is the cover on the homepage${page.inset ? `, and photo ${page.inset + 1} sits beside it` : ''}.`;

/* ---------- Application state ---------- */
const S = {
  cfg: null, defaults: {}, session: null, demo: false,
  content: {},            // draft words, always complete (defaults + edits)
  photos: [],             // draft photos, all categories
  published: null,        // { sig, at } from the last publish, or null
  route: { kind: 'words', id: 'home' },
  uploads: [],            // in-flight uploads
  saving: 0, saveError: false, publishing: false,
  drag: null,
};

let api;

/* ==========================================================================
   Supabase client (just fetch)
   ========================================================================== */
const SESSION_KEY = 'cl-admin-session';

class ApiError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

function readSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; } }
function writeSession(s) { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); S.session = s; }

async function authRequest(grant, body) {
  const res = await fetch(`${S.cfg.url}/auth/v1/token?grant_type=${grant}`, {
    method: 'POST', headers: { apikey: S.cfg.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json.msg || json.error_description || 'Sign in failed', res.status);
  return { access_token: json.access_token, refresh_token: json.refresh_token, expires_at: json.expires_at || Math.floor(Date.now() / 1000) + json.expires_in };
}

async function token() {
  const s = S.session;
  if (!s) return null;
  if (s.expires_at - Date.now() / 1000 > 60) return s.access_token;
  try { writeSession({ ...(await authRequest('refresh_token', { refresh_token: s.refresh_token })), email: s.email }); return S.session.access_token; }
  catch { writeSession(null); location.reload(); throw new ApiError('Your session ended. Please sign in again.', 401); }
}

async function sb(path, { method = 'GET', body, headers = {} } = {}) {
  const t = await token();
  const isBlob = body instanceof Blob;
  const res = await fetch(S.cfg.url + path, {
    method,
    headers: {
      apikey: S.cfg.anonKey, Authorization: `Bearer ${t || S.cfg.anonKey}`,
      ...(body && !isBlob ? { 'Content-Type': 'application/json' } : {}), ...headers,
    },
    body: body === undefined ? undefined : isBlob ? body : JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new ApiError(text || res.statusText, res.status);
  }
  if (res.status === 204) return null;
  const type = res.headers.get('content-type') || '';
  return type.includes('json') ? res.json() : null;
}

const realApi = {
  async signIn(username, password) {
    const name = username.trim().toLowerCase();
    const email = name.includes('@') ? name : `${name}@${S.cfg.adminEmailDomain}`;
    writeSession({ ...(await authRequest('password', { email, password })), email });
  },
  signOut() { writeSession(null); },
  async changePassword(current, next) {
    const email = S.session?.email || `admin@${S.cfg.adminEmailDomain}`;
    try { await authRequest('password', { email, password: current }); }
    catch (ex) { throw new ApiError('wrong-current', ex.status); }
    try { await sb('/auth/v1/user', { method: 'PUT', body: { password: next } }); }
    catch (ex) {
      let msg = ''; try { msg = JSON.parse(ex.message).msg || ''; } catch { /* plain text */ }
      throw new ApiError(/different|same/i.test(msg) ? 'same' : /weak|short|characters/i.test(msg) ? 'weak' : 'failed', ex.status);
    }
  },
  async loadContent() {
    const rows = await sb('/rest/v1/site_content?select=key,value');
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  },
  async saveContent(pairs) {
    const rows = Object.entries(pairs).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }));
    await sb('/rest/v1/site_content?on_conflict=key', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: rows });
  },
  loadPhotos: () => sb('/rest/v1/photos?select=id,category,source,ref,position&order=category.asc,position.asc'),
  async savePhotos(rows) {
    if (!rows.length) return;
    await sb('/rest/v1/photos?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: rows });
  },
  async deletePhoto(id) { await sb(`/rest/v1/photos?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); },
  async uploadFile(path, blob) {
    await sb(`/storage/v1/object/photos/${path}`, { method: 'POST', headers: { 'Content-Type': blob.type || 'image/jpeg', 'x-upsert': 'false', 'cache-control': 'max-age=31536000' }, body: blob });
  },
  async loadSnapshot() {
    const rows = await sb('/rest/v1/site_snapshot?id=eq.1&select=data,published_at');
    return rows[0] || null;
  },
  async publish(data) {
    const published_at = new Date().toISOString();
    await sb('/rest/v1/site_snapshot?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: [{ id: 1, data, published_at }] });
    return published_at;
  },
  thumb(p) {
    return p.source === 'repo'
      ? `${S.cfg.liveUrl}img/${p.category}/${p.ref}-640.webp`
      : `${S.cfg.url}/storage/v1/object/public/photos/${p.ref.replace(/^([a-z]+)\/([^/]+)$/, '$1/thumbs/$2')}`;
  },
};

/* A pretend backend for design checks on this computer only (open /admin/#demo on localhost). */
function demoApi() {
  const store = { content: {}, photos: [], snapshot: null };
  const seed = { weddings: ['z50-3540', 'z50-2984', 'z50-2781', 'z50-2786', 'z50-2850', 'z50-2923', 'z50-3107'], portraits: ['z50-3034-edit', 'chr00334', 'chr00960-2', 'chr06128', 'mergim', 'z50-7346', 'z50-8438-2', 'z50-9976'], maternity: ['z50-7977', 'z50-8271', 'z50-7850'], spaces: [], events: ['z50-2401', 'z50-7110'], about: ['christianbnw', 'christian'] };
  Object.entries(seed).forEach(([category, refs]) => refs.forEach((ref, position) => store.photos.push({ id: crypto.randomUUID(), category, source: 'repo', ref, position })));
  const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
  return {
    async signIn(u, p) { await wait(500); if (p !== 'demo') throw new ApiError('bad', 400); sessionStorage.setItem('cl-demo', '1'); },
    signOut() { sessionStorage.removeItem('cl-demo'); sessionStorage.removeItem('cl-demo-mode'); },
    async changePassword(cur) { await wait(600); if (cur !== 'demo') throw new ApiError('wrong-current', 400); },
    async loadContent() { await wait(); return store.content; },
    async saveContent(pairs) { await wait(300); Object.assign(store.content, pairs); },
    async loadPhotos() { await wait(); return JSON.parse(JSON.stringify(store.photos)); },
    async savePhotos(rows) { await wait(200); rows.forEach((r) => { const i = store.photos.findIndex((p) => p.id === r.id); if (i >= 0) store.photos[i] = r; else store.photos.push(r); }); },
    async deletePhoto(id) { await wait(150); store.photos = store.photos.filter((p) => p.id !== id); },
    async uploadFile(path, blob) { await wait(500); store.blobs = { ...(store.blobs || {}), [path]: URL.createObjectURL(blob) }; },
    async loadSnapshot() { await wait(); return store.snapshot; },
    async publish(data) { await wait(900); const at = new Date().toISOString(); store.snapshot = { data, published_at: at }; return at; },
    thumb(p) { return p.source === 'repo' ? `https://christianlawas.ae/img/${p.category}/${p.ref}-640.webp` : (store.blobs?.[p.ref.replace(/^([a-z]+)\/([^/]+)$/, '$1/thumbs/$2')] || ''); },
  };
}

/* ==========================================================================
   Small helpers
   ========================================================================== */
const stable = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((key) => [key, x[key]])) : x));
const debounce = (fn, ms) => { let t; const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; d.flush = (...a) => { clearTimeout(t); fn(...a); }; return d; };
const photosIn = (cat) => S.photos.filter((p) => p.category === cat).sort((a, b) => a.position - b.position);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function toast(message, { kind = 'info', action, ms = 5200 } = {}) {
  const el = document.createElement('div');
  el.className = 'toast'; el.dataset.kind = kind;
  el.innerHTML = `<span class="toast__msg">${esc(message)}</span>${action ? `<button class="toast__btn" type="button">${esc(action.label)}</button>` : ''}`;
  const close = () => { el.classList.add('is-out'); setTimeout(() => el.remove(), 200); };
  if (action) $('.toast__btn', el).addEventListener('click', () => { action.run(); close(); });
  $('#toasts').append(el);
  setTimeout(close, action ? Math.max(ms, 8000) : ms);
}

function snapshotData() {
  const photos = {};
  PHOTO_PAGES.forEach((p) => { photos[p.cat] = photosIn(p.cat).map((x) => ({ source: x.source, ref: x.ref })); });
  return { content: { ...S.content }, photos };
}
const isDirty = () => !S.published || S.published.sig !== stable(snapshotData());

/* ---------- Status chip and Publish button ---------- */
function updateChrome() {
  const chip = $('#status'); const btn = $('#publish');
  if (!chip) return;
  let kind = 'ok'; let text = 'Everything is published';
  const recent = S.published?.at && Date.now() - new Date(S.published.at).getTime() < 12 * 60 * 1000;
  if (S.saveError) { kind = 'error'; text = 'Could not save. Check your connection'; }
  else if (S.saving > 0 || S.uploads.length) { kind = 'busy'; text = S.uploads.length ? 'Uploading photos…' : 'Saving…'; }
  else if (S.publishing) { kind = 'busy'; text = 'Publishing…'; }
  else if (isDirty()) { kind = 'dirty'; text = S.published ? 'Changes not published yet' : 'Not published yet'; }
  else if (recent) { kind = 'busy'; text = 'Updating the live site…'; }
  chip.dataset.kind = kind; $('.status__text', chip).textContent = text;
  btn.disabled = S.publishing || !isDirty() || S.saving > 0 || S.uploads.length > 0;
  $$('.nav__count[data-cat]').forEach((el) => { el.textContent = photosIn(el.dataset.cat).length || ''; });
}
setInterval(() => { if ($('#status')) updateChrome(); }, 30000);

/* ==========================================================================
   Sign in
   ========================================================================== */
function renderLogin() {
  const art = `${S.cfg.liveUrl}img/about/christianbnw-1280.webp`;
  $('#app').innerHTML = `
    <main class="login">
      <div class="login__art" style="background-image:url('${esc(art)}')" role="img" aria-label="Christian Lawas with his camera">
        <span class="login__credit">Christian Lawas</span>
      </div>
      <div class="login__main">
        <form class="login__form" id="login" novalidate>
          <p class="login__mark">Christian Lawas</p>
          <h1>Welcome back</h1>
          <p class="login__lede">Sign in to change the words and photos on christianlawas.ae.</p>
          <div class="field">
            <label for="u">Username</label>
            <input class="input" id="u" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required>
          </div>
          <div class="field">
            <label for="p">Password</label>
            <div class="pw">
              <input class="input" id="p" name="password" type="password" autocomplete="current-password" required>
              <button class="pw__toggle" type="button" aria-label="Show password" aria-pressed="false">${icon('eye')}</button>
            </div>
          </div>
          <p class="login__error" id="login-error" role="alert"></p>
          <button class="btn btn--primary" type="submit">Sign in</button>
          <p class="login__note">Only the site owner can sign in here.</p>
        </form>
      </div>
    </main>`;
  const form = $('#login'); const err = $('#login-error'); const pw = $('#p');
  $('.pw__toggle').addEventListener('click', (e) => {
    const show = pw.type === 'password'; pw.type = show ? 'text' : 'password';
    e.currentTarget.innerHTML = icon(show ? 'eyeOff' : 'eye'); e.currentTarget.setAttribute('aria-pressed', String(show)); e.currentTarget.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });
  $('#u').focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); err.textContent = '';
    const u = $('#u').value; const p = pw.value; const btn = $('button[type="submit"]', form);
    if (!u.trim() || !p) { err.textContent = 'Enter your username and password.'; (u.trim() ? pw : $('#u')).focus(); return; }
    btn.classList.add('is-busy');
    try { await api.signIn(u, p); await boot(); }
    catch (ex) {
      btn.classList.remove('is-busy');
      err.textContent = ex.status === 429 ? 'Too many tries. Wait a minute, then try again.'
        : ex.status === 400 ? 'That username or password isn’t right.' : 'Can’t reach the server. Check your connection and try again.';
      pw.select();
    }
  });
}

/* ==========================================================================
   Shell
   ========================================================================== */
function renderShell() {
  const navWords = WORDS.map((w) => `<a class="nav__link" href="#/words/${w.id}" data-route="words:${w.id}">${esc(w.label)}</a>`).join('');
  const navPhotos = PHOTO_PAGES.map((p) => `<a class="nav__link" href="#/photos/${p.id}" data-route="photos:${p.id}"><span>${esc(p.label)}</span><span class="nav__count" data-cat="${p.cat}"></span></a>`).join('');
  $('#app').innerHTML = `
    <div class="shell" id="shell">
      <header class="bar">
        <button class="icon-btn bar__menu" type="button" id="menu" aria-label="Open menu" aria-expanded="false" aria-controls="side">${icon('menu')}</button>
        <a class="brand" href="#/words/home"><span class="brand__name">Christian Lawas</span><span class="brand__tag">Admin</span></a>
        <div class="status" id="status" data-kind="ok" role="status"><span class="status__dot"></span><span class="status__text">Loading…</span></div>
        <a class="btn btn--label-wide" id="view" href="${esc(S.cfg.liveUrl)}" target="_blank" rel="noopener" title="Open the live website in a new tab">${icon('external')}<span>View live site</span></a>
        <button class="btn btn--primary" id="publish" type="button" disabled>Publish</button>
      </header>
      <div class="body">
        <nav class="side" id="side" aria-label="Sections">
          <div class="nav"><p class="nav__title">Words</p>${navWords}</div>
          <div class="nav"><p class="nav__title">Photos</p>${navPhotos}</div>
          <div class="side__foot">
            <span>Changes save as you type. Press Publish when you want visitors to see them.</span>
            <a class="nav__link" href="#/account" data-route="account:password">${icon('lock')}<span>Change password</span></a>
            <button class="btn" id="signout" type="button">${icon('out')}Sign out</button>
          </div>
        </nav>
        <div class="scrim" id="scrim"></div>
        <main class="main" id="main" tabindex="-1"></main>
      </div>
    </div>`;
  const shell = $('#shell');
  const setNav = (open) => { shell.classList.toggle('nav-open', open); $('#menu').setAttribute('aria-expanded', String(open)); };
  $('#menu').addEventListener('click', () => setNav(!shell.classList.contains('nav-open')));
  $('#scrim').addEventListener('click', () => setNav(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setNav(false); });
  $('#side').addEventListener('click', (e) => { if (e.target.closest('a')) setNav(false); });
  $('#signout').addEventListener('click', () => { api.signOut(); location.hash = S.demo ? '#demo' : ''; location.reload(); });
  $('#publish').addEventListener('click', publish);
}

/* ==========================================================================
   Pages
   ========================================================================== */
function parseRoute() {
  if (location.hash.startsWith('#/account')) return { kind: 'account', id: 'password' };
  const m = location.hash.match(/^#\/(words|photos)\/([a-z]+)/);
  if (m && (m[1] === 'words' ? WORDS : PHOTO_PAGES).some((x) => x.id === m[2])) return { kind: m[1], id: m[2] };
  return { kind: 'words', id: 'home' };
}

function renderRoute() {
  S.route = parseRoute();
  const key = `${S.route.kind}:${S.route.id}`;
  $$('.nav__link').forEach((a) => (a.dataset.route === key ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const main = $('#main');
  if (S.route.kind === 'account') renderAccount(main);
  else if (S.route.kind === 'words') renderWords(main, WORDS.find((w) => w.id === S.route.id));
  else renderPhotos(main, PHOTO_PAGES.find((p) => p.id === S.route.id));
  main.scrollIntoView({ block: 'start' }); window.scrollTo(0, 0);
  updateChrome();
}

/* ---------- Words ---------- */
const pendingContent = {};
const flushContent = debounce(async () => {
  const batch = { ...pendingContent }; Object.keys(pendingContent).forEach((k) => delete pendingContent[k]);
  if (!Object.keys(batch).length) return;
  S.saving++; updateChrome();
  try { await api.saveContent(batch); S.saveError = false; }
  catch (ex) { S.saveError = true; Object.assign(pendingContent, batch); toast('Your last change did not save. We will keep trying.', { kind: 'error' }); setTimeout(() => flushContent(), 4000); }
  finally { S.saving--; updateChrome(); }
}, 700);

function renderWords(main, page) {
  main.innerHTML = `
    <div class="page">
      <header class="page__head"><div class="page__titles"><h1 class="page__title">${esc(page.title)}</h1><p class="page__lede">${esc(page.lede)}</p></div></header>
      <form id="words" novalidate autocomplete="off">
        ${page.fields.map((f) => {
          const id = `f-${f.key}`; const val = esc(S.content[f.key] ?? '');
          const hint = f.hint ? `<p class="field__hint" id="${id}-h">${esc(f.hint)}</p>` : '';
          const aria = f.hint ? ` aria-describedby="${id}-h"` : '';
          const control = f.type === 'text'
            ? `<input class="input" id="${id}" name="${f.key}" type="${f.input || 'text'}" value="${val}"${aria}${f.short ? ' style="max-width:160px"' : ''}>`
            : `<textarea class="textarea ${f.type === 'title' ? 'textarea--title' : ''} ${f.tight ? 'textarea--tight' : ''}" id="${id}" name="${f.key}" rows="${f.type === 'title' ? 2 : f.tight ? 3 : 5}"${aria}>${val}</textarea>`;
          return `<div class="field"><label for="${id}">${esc(f.label)}</label>${control}${hint}</div>`;
        }).join('')}
      </form>
    </div>`;
  $('#words').addEventListener('submit', (e) => e.preventDefault());
  $('#words').addEventListener('input', (e) => {
    const el = e.target.closest('[name]'); if (!el) return;
    S.content[el.name] = el.value; pendingContent[el.name] = el.value; flushContent(); updateChrome();
  });
  $('#words').addEventListener('focusout', () => flushContent.flush());
}

/* ---------- Account: change password ---------- */
const MIN_PASSWORD = 10;
function renderAccount(main) {
  const pw = (id, label, auto, hint) => `<div class="field"><label for="${id}">${label}</label><div class="pw"><input class="input" id="${id}" type="password" autocomplete="${auto}" required><button class="pw__toggle" type="button" aria-label="Show ${label.toLowerCase()}" aria-pressed="false">${icon('eye')}</button></div>${hint ? `<p class="field__hint">${hint}</p>` : ''}</div>`;
  main.innerHTML = `
    <div class="page">
      <header class="page__head"><div class="page__titles"><h1 class="page__title">Change password</h1><p class="page__lede">Choose a password only you know. You stay signed in after changing it.</p></div></header>
      <form id="pwform" novalidate>
        <input type="text" name="username" value="admin" autocomplete="username" hidden>
        ${pw('pw-cur', 'Current password', 'current-password')}
        ${pw('pw-new', 'New password', 'new-password', `At least ${MIN_PASSWORD} characters. A few random words joined together works well.`)}
        ${pw('pw-new2', 'New password again', 'new-password')}
        <p class="login__error" id="pw-error" role="alert"></p>
        <button class="btn btn--primary" type="submit">Change password</button>
      </form>
    </div>`;
  $$('.pw__toggle', main).forEach((t) => t.addEventListener('click', () => {
    const input = t.previousElementSibling; const show = input.type === 'password'; input.type = show ? 'text' : 'password';
    t.innerHTML = icon(show ? 'eyeOff' : 'eye'); t.setAttribute('aria-pressed', String(show));
  }));
  const form = $('#pwform'); const err = $('#pw-error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); err.textContent = '';
    const cur = $('#pw-cur').value; const next = $('#pw-new').value; const again = $('#pw-new2').value;
    const fail = (msg, id) => { err.textContent = msg; $(id).focus(); };
    if (!cur) return fail('Enter your current password.', '#pw-cur');
    if (next.length < MIN_PASSWORD) return fail(`The new password needs at least ${MIN_PASSWORD} characters.`, '#pw-new');
    if (next === cur) return fail('The new password must be different from the current one.', '#pw-new');
    if (next !== again) return fail('The two new passwords don’t match.', '#pw-new2');
    const btn = $('button[type="submit"]', form); btn.classList.add('is-busy');
    try {
      await api.changePassword(cur, next);
      form.reset(); toast('Password changed. Use the new one next time you sign in.', { ms: 7000 });
    } catch (ex) {
      err.textContent = ex.message === 'wrong-current' ? 'The current password isn’t right.'
        : ex.message === 'same' ? 'The new password must be different from the current one.'
        : ex.message === 'weak' ? 'That password is too easy to guess. Try a longer one.'
        : 'The password could not be changed. Check your connection and try again.';
      $(ex.message === 'wrong-current' ? '#pw-cur' : '#pw-new').focus();
    } finally { btn.classList.remove('is-busy'); }
  });
}

/* ---------- Photos ---------- */
function tileHtml(p, i, total, page) {
  const src = api.thumb(p);
  return `<li class="tile" draggable="true" data-id="${p.id}">
    <div class="tile__frame">
      <img src="${esc(src)}" alt="Photo ${i + 1} of ${total}" loading="lazy" decoding="async" draggable="false">
      ${i === 0 ? `<span class="tile__cover">${icon('star')}${page.about ? 'Opening' : 'Cover'}</span>` : i === page.inset ? `<span class="tile__cover tile__cover--soft">${page.about ? 'Your story' : 'Beside cover'}</span>` : ''}
      <span class="tile__num" aria-hidden="true">${i + 1}</span>
    </div>
    <div class="tile__tools" role="group" aria-label="Photo ${i + 1} actions">
        <button class="icon-btn" type="button" data-act="cover" title="${page.about ? 'Make first' : 'Make cover'}" aria-label="Move photo ${i + 1} to the front" ${i === 0 ? 'disabled' : ''}>${icon('star')}</button>
        <button class="icon-btn" type="button" data-act="earlier" title="Move earlier" aria-label="Move photo ${i + 1} earlier" ${i === 0 ? 'disabled' : ''}>${icon('left')}</button>
        <button class="icon-btn" type="button" data-act="later" title="Move later" aria-label="Move photo ${i + 1} later" ${i === total - 1 ? 'disabled' : ''}>${icon('right')}</button>
        <button class="icon-btn icon-btn--danger" type="button" data-act="remove" title="Remove" aria-label="Remove photo ${i + 1}">${icon('trash')}</button>
      </div>
  </li>`;
}

function uploadTileHtml(u) {
  return `<li class="tile tile--up" data-up="${u.id}"><div class="tile__frame" ${u.error ? 'data-error="1"' : ''}>
    <div>${u.error ? esc(u.error) : `Adding ${esc(u.name)}`}<div class="tile__bar"><i style="width:${u.progress}%"></i></div></div></div></li>`;
}

function renderPhotos(main, page) {
  main.innerHTML = `
    <div class="page page--wide">
      <header class="page__head">
        <div class="page__titles"><h1 class="page__title">${esc(page.title)}</h1><p class="page__lede" id="count-line"></p></div>
        <div class="page__actions">
          <button class="btn" id="add" type="button">${icon('upload')}Add photos</button>
          <input type="file" id="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple hidden>
        </div>
      </header>
      <p class="drop-hint">${esc(photoLede(page))} Drag to reorder, or use the arrows.</p>
      <div id="grid-wrap"><ul class="grid" aria-label="${esc(page.label)} photos">${Array.from({ length: 8 }, () => '<li class="tile"><div class="tile__frame skel"></div></li>').join('')}</ul></div>
    </div>`;
  $('#add').addEventListener('click', () => $('#file').click());
  $('#file').addEventListener('change', (e) => { uploadFiles([...e.target.files], page.cat); e.target.value = ''; });
  drawGrid(page.cat);
}

function drawGrid(cat) {
  const wrap = $('#grid-wrap'); if (!wrap || S.route.id !== PHOTO_PAGES.find((p) => p.cat === cat)?.id) return;
  const list = photosIn(cat);
  $('#count-line').textContent = list.length ? `${plural(list.length, 'photo', 'photos')} in this collection.` : 'No photos in this collection yet.';
  if (!list.length && !S.uploads.length) {
    wrap.innerHTML = `<div class="empty">${icon('image')}<p class="empty__title">Add the first photos</p><p>Choose photos from your computer or phone, or drop them anywhere on this page. They are resized for you.</p><button class="btn btn--primary" id="empty-add" type="button">${icon('upload')}Add photos</button></div>`;
    $('#empty-add').addEventListener('click', () => $('#file').click());
    return;
  }
  wrap.innerHTML = `<ul class="grid" id="grid" aria-label="Photos">${list.map((p, i) => tileHtml(p, i, list.length, PHOTO_PAGES.find((x) => x.cat === cat))).join('')}${S.uploads.filter((u) => u.cat === cat).map(uploadTileHtml).join('')}</ul>`;
  $$('.tile__frame img', wrap).forEach((img) => { if (img.complete) img.classList.add('is-loaded'); else { img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true }); img.addEventListener('error', () => { img.classList.add('is-loaded'); img.alt = 'Preview unavailable'; }, { once: true }); } });
  updateChrome();
}

const persistPositions = debounce(async (cat) => {
  S.saving++; updateChrome();
  try { await api.savePhotos(photosIn(cat)); S.saveError = false; }
  catch { S.saveError = true; toast('The new order did not save. Please try again.', { kind: 'error' }); }
  finally { S.saving--; updateChrome(); }
}, 400);

function reorder(cat, id, toIndex, { announce = true } = {}) {
  const list = photosIn(cat); const from = list.findIndex((p) => p.id === id);
  if (from < 0) return;
  const [item] = list.splice(from, 1); list.splice(Math.max(0, Math.min(toIndex, list.length)), 0, item);
  list.forEach((p, i) => { p.position = i; });
  drawGrid(cat);
  const tile = $(`.tile[data-id="${id}"]`); if (tile) { tile.classList.add('is-moved'); }
  if (announce) $('#toasts').setAttribute('data-last', `Photo moved to position ${list.findIndex((p) => p.id === id) + 1}`);
  persistPositions(cat);
}

function removePhoto(cat, id) {
  const p = S.photos.find((x) => x.id === id); if (!p) return;
  const idx = photosIn(cat).findIndex((x) => x.id === id);
  S.photos = S.photos.filter((x) => x.id !== id);
  photosIn(cat).forEach((x, i) => { x.position = i; });
  drawGrid(cat); persistPositions(cat);
  api.deletePhoto(id).catch(() => { S.photos.push(p); drawGrid(cat); toast('That photo could not be removed. Please try again.', { kind: 'error' }); });
  toast('Photo removed', {
    action: { label: 'Undo', run: async () => {
      S.photos.push(p); const list = photosIn(cat).filter((x) => x.id !== id); list.splice(idx, 0, p); list.forEach((x, i) => { x.position = i; });
      drawGrid(cat);
      try { await api.savePhotos(photosIn(cat)); } catch { toast('Could not bring that photo back.', { kind: 'error' }); }
      updateChrome();
    } },
  });
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]'); const tile = e.target.closest('.tile[data-id]');
  if (!btn || !tile || btn.disabled) return;
  const page = PHOTO_PAGES.find((p) => p.id === S.route.id); if (!page) return;
  const id = tile.dataset.id; const i = photosIn(page.cat).findIndex((p) => p.id === id);
  if (btn.dataset.act === 'cover') reorder(page.cat, id, 0);
  if (btn.dataset.act === 'earlier') reorder(page.cat, id, i - 1);
  if (btn.dataset.act === 'later') reorder(page.cat, id, i + 1);
  if (btn.dataset.act === 'remove') removePhoto(page.cat, id);
  const again = $(`.tile[data-id="${id}"] [data-act="${btn.dataset.act}"]:not(:disabled)`) || $(`.tile[data-id="${id}"] [data-act="later"]:not(:disabled)`) || $(`.tile[data-id="${id}"] [data-act="earlier"]:not(:disabled)`);
  if (btn.dataset.act !== 'remove') again?.focus();
});

/* Drag to reorder (mouse) and drop files to upload */
const clearMarks = () => $$('.drop-before, .drop-after').forEach((t) => t.classList.remove('drop-before', 'drop-after'));
document.addEventListener('dragstart', (e) => {
  const tile = e.target.closest?.('.tile[data-id]'); if (!tile) return;
  S.drag = tile.dataset.id; tile.classList.add('is-dragging');
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', S.drag);
});
document.addEventListener('dragend', () => { S.drag = null; $$('.is-dragging').forEach((t) => t.classList.remove('is-dragging')); clearMarks(); });
let veilTimer;
document.addEventListener('dragover', (e) => {
  const files = e.dataTransfer?.types?.includes('Files');
  if (S.route.kind !== 'photos') return;
  if (files) { e.preventDefault(); $('#dropveil').classList.add('is-on'); clearTimeout(veilTimer); veilTimer = setTimeout(() => $('#dropveil').classList.remove('is-on'), 160); return; }
  if (!S.drag) return;
  const tile = e.target.closest('.tile[data-id]'); if (!tile || tile.dataset.id === S.drag) return;
  e.preventDefault(); clearMarks();
  const r = tile.getBoundingClientRect(); tile.classList.add(e.clientX < r.left + r.width / 2 ? 'drop-before' : 'drop-after');
});
document.addEventListener('drop', (e) => {
  const page = PHOTO_PAGES.find((p) => p.id === S.route.id); if (!page) return;
  $('#dropveil').classList.remove('is-on');
  if (e.dataTransfer?.files?.length) { e.preventDefault(); uploadFiles([...e.dataTransfer.files], page.cat); return; }
  if (!S.drag) return;
  const tile = e.target.closest('.tile[data-id]'); if (!tile) return;
  e.preventDefault();
  const before = tile.classList.contains('drop-before');
  const list = photosIn(page.cat).filter((p) => p.id !== S.drag);
  let to = list.findIndex((p) => p.id === tile.dataset.id); if (!before) to += 1;
  const id = S.drag; S.drag = null; clearMarks();
  reorder(page.cat, id, to);
});

/* Upload: resize here in the browser so the site never ships a 10 MB file */
const MAX_SIDE = 2700;
async function resize(file) {
  const bmp = await createImageBitmap(file);
  const make = async (max, quality) => {
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('encode'))), 'image/jpeg', quality));
  };
  const out = { full: await make(MAX_SIDE, 0.9), thumb: await make(640, 0.8) };
  bmp.close?.(); return out;
}

async function uploadFiles(files, cat) {
  const images = files.filter((f) => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic)$/i.test(f.name));
  if (!images.length) { toast('Please choose photos (JPG, PNG or WebP).', { kind: 'error' }); return; }
  const queue = images.map((f) => ({ id: crypto.randomUUID(), file: f, name: f.name.length > 22 ? `${f.name.slice(0, 19)}…` : f.name, progress: 4, cat, error: '' }));
  S.uploads.push(...queue); drawGrid(cat); updateChrome();
  let added = 0; let failed = 0;
  const bump = (u, p) => { u.progress = p; const bar = $(`[data-up="${u.id}"] .tile__bar i`); if (bar) bar.style.width = `${p}%`; };
  const run = async (u) => {
    try {
      const { full, thumb } = await resize(u.file); bump(u, 30);
      const uuid = crypto.randomUUID();
      await api.uploadFile(`${cat}/thumbs/${uuid}.jpg`, thumb); bump(u, 55);
      await api.uploadFile(`${cat}/${uuid}.jpg`, full); bump(u, 85);
      const row = { id: uuid, category: cat, source: 'storage', ref: `${cat}/${uuid}.jpg`, position: photosIn(cat).length };
      await api.savePhotos([row]); S.photos.push(row);
      S.uploads = S.uploads.filter((x) => x !== u); added++;
    } catch (ex) {
      failed++; u.error = /createImageBitmap|decode|encode|The source image/i.test(String(ex.message)) ? `${u.name} can’t be read` : `${u.name} didn’t upload`; u.progress = 0;
      setTimeout(() => { S.uploads = S.uploads.filter((x) => x !== u); drawGrid(cat); updateChrome(); }, 6000);
    }
    drawGrid(cat);
  };
  const lanes = Array.from({ length: Math.min(2, queue.length) }, async () => { for (let u; (u = queue.shift());) await run(u); });
  await Promise.all(lanes);
  updateChrome();
  if (added) toast(`${plural(added, 'photo', 'photos')} added${failed ? `, ${failed} failed` : ''}`);
  else if (failed) toast('No photos were added. Please try again.', { kind: 'error' });
}

/* ---------- Publish ---------- */
async function publish() {
  if (S.publishing || !isDirty()) return;
  flushContent.flush();
  const btn = $('#publish'); S.publishing = true; btn.classList.add('is-busy'); updateChrome();
  const data = snapshotData();
  try {
    const at = await api.publish(data);
    S.published = { sig: stable(data), at };
    toast('Published. The live site will show it within about 10 minutes.', { ms: 7000 });
  } catch { toast('Could not publish. Nothing changed on the live site.', { kind: 'error' }); }
  finally { S.publishing = false; btn.classList.remove('is-busy'); updateChrome(); }
}

/* ==========================================================================
   Start
   ========================================================================== */
async function boot() {
  $('#app').innerHTML = '<div class="loading"><span class="loading__mark">Christian Lawas</span></div>';
  renderShell();
  try {
    const [content, photos, snap] = await Promise.all([api.loadContent(), api.loadPhotos(), api.loadSnapshot()]);
    S.content = { ...S.defaults, ...content };
    S.photos = photos;
    S.published = snap ? { sig: stable(snap.data), at: snap.published_at } : null;
  } catch (ex) {
    if (ex.status === 401 || ex.status === 403) { api.signOut(); renderLogin(); return; }
    $('#main').innerHTML = `<div class="page"><h1 class="page__title">Can’t load right now</h1><p class="page__lede">Check your connection and reload the page. Nothing was lost.</p></div>`;
    updateChrome(); return;
  }
  window.addEventListener('hashchange', renderRoute);
  renderRoute();
  window.addEventListener('beforeunload', (e) => { if (S.saving || S.uploads.length || Object.keys(pendingContent).length) { e.preventDefault(); e.returnValue = ''; } });
}

(async function start() {
  S.cfg = await (await fetch('config.json')).json();
  S.defaults = await (await fetch('defaults.json')).json();
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (local && location.hash.startsWith('#demo')) sessionStorage.setItem('cl-demo-mode', '1');
  S.demo = local && !!sessionStorage.getItem('cl-demo-mode');
  api = S.demo ? demoApi() : realApi;
  S.session = readSession();
  if (S.demo ? sessionStorage.getItem('cl-demo') : S.session) await boot(); else renderLogin();
})();
