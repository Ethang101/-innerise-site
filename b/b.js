// innerise.app/b/<code>: asks the server for the business behind the code (not signed in: name, description, website only).
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '/dashboard/config.js';

const APP_STORE = 'https://innerise.app/get/';
const PLAY = 'https://play.google.com/store/apps/details?id=com.ethang101.innerise';
const $ = (id) => document.getElementById(id);
const raw = decodeURIComponent((location.pathname.split('/b/')[1] || '').split('/')[0] || '').toLowerCase();
const code = /^[a-hjkmnp-z2-9]{8}$/.test(raw) ? raw : null;

function show(title, lead, note) {
  $('title').textContent = title;
  if (lead != null) $('lead').textContent = lead;
  if (note != null) $('note').textContent = note;
}

async function open() {
  if (!code) { show('Get InneRISE', null, 'This link looks incomplete. Ask the business for its InneRISE QR code again.'); return; }
  let res;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/org_link_open`, {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    res = r.ok ? await r.json() : null;
  } catch { res = null; }
  if (!res) return; // the page still offers the app
  if (res.error === 'replaced') { show('This code was replaced', 'The business has a new InneRISE QR code. Ask for the new one, or find them in the app.', ''); return; }
  if (res.error) { show('Get InneRISE', 'This link isn\'t active. You can still get the app and find rewards near you.', ''); return; }
  const b = res.business || {};
  if (b.name) { show(b.name, `Get the InneRISE app to see ${b.name}'s rewards, Challenges and scavenger hunts, and join in.`); document.title = `${b.name} on InneRISE`; }
  if (b.about) { $('about').textContent = b.about; $('about').hidden = false; }
  if (b.website && /^https:\/\//.test(b.website)) {
    const a = document.createElement('a');
    a.href = b.website; a.rel = 'noopener nofollow'; a.textContent = b.website.replace(/^https:\/\//, '');
    $('site').append(a); $('site').hidden = false;
  }
}

const ua = navigator.userAgent || '';
const android = /Android/i.test(ua);
const apple = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document);
const btn = (href, text, alt) => { const a = document.createElement('a'); a.className = `btn${alt ? ' alt' : ''}`; a.href = href; a.textContent = text; return a; };
const box = $('buttons');
if (android) box.append(btn(PLAY, 'Get InneRISE on Google Play'));
else if (apple) box.append(btn(APP_STORE, 'Get InneRISE for iPhone'));
else box.append(btn(APP_STORE, 'Get InneRISE for iPhone'), btn(PLAY, 'Get InneRISE on Google Play', true));
open();
