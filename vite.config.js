import { defineConfig } from 'vite';
import fs from 'node:fs';
import site from './site.config.js';

// Words on the page: defaults, overridden by whatever was last published from the admin
// (scripts/sync-supabase.mjs writes src/data/content.json during the build).
const read = (p) => { try { return JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8')); } catch { return {}; } };
const content = { ...read('./public/admin/defaults.json'), ...read('./src/data/content.json') };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const withBreaks = (s) => esc(s).replace(/\r?\n/g, '<br>');
const lines = (s) => String(s).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

const words = lines(content.hero_words);
if (!words.length) words.push('Photographs');
const values = { ...site };
for (const [k, v] of Object.entries(content)) {
  values[k] = /_(title|years_label)$/.test(k) ? withBreaks(v) : esc(v);
}
// Contact details come from the admin; keep the old config as the fallback.
values.email = esc(content.contact_email || site.email);
values.whatsappDisplay = esc(content.contact_whatsapp_display || site.whatsappDisplay);
values.whatsappNumber = String(content.contact_whatsapp_number || site.whatsappNumber).replace(/\D/g, '');
values.hero_words_aria = esc(words.join(', '));
values.hero_sizer = esc(words.reduce((a, b) => (b.length > a.length ? b : a), '') + '.');
values.hero_words_html = words.map((w) => `<span class="rotator__word">${esc(w)}.</span>`).join('\n            ');

// Replaces {{key}} placeholders in index.html
const siteConfig = () => ({
  name: 'site-config',
  transformIndexHtml: (html) => html.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in values ? values[k] : m)),
});

export default defineConfig({
  // Served from the root of the custom domain (christianlawas.ae)
  base: process.env.BASE_PATH ?? '/',
  plugins: [siteConfig()],
  server: { host: true, port: 5173 },
  build: { assetsInlineLimit: 0 },
});
