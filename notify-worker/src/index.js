// Notice alerts for the IGNOU Archive: students subscribe for a Regional Centre, a study centre or a programme,
// and get a Telegram message or an email when a new notice matches. Runs on Cloudflare Workers.
// Secrets (set with `wrangler secret put`): TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, RESEND_API_KEY, SIGNING_SECRET.

const SEEN_KEY = 'seen';
const MAX_SEEN = 500;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      if (url.pathname === '/subscribe' && request.method === 'POST') return json(await subscribe(request, env), 200, cors);
      if (url.pathname === '/confirm' && request.method === 'GET') return confirmEmail(url, env);
      if (url.pathname === '/unsubscribe' && request.method === 'GET') return unsubscribeEmail(url, env);
      if (url.pathname === '/telegram' && request.method === 'POST') return telegramWebhook(request, env);
      return new Response('Not found', { status: 404 });
    } catch (err) {
      return json({ ok: false, message: 'Something went wrong. Please try again.' }, 500, cors);
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(checkNotices(env));
  },
};

// ---- Subscribing ----

async function subscribe(request, env) {
  // Rate limit: at most 5 requests per IP per hour, so the form cannot be used to flood an inbox.
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rlKey = 'rl:' + ip + ':' + Math.floor(Date.now() / 3600000);
  const hits = Number(await env.SUBS.get(rlKey)) || 0;
  if (hits >= 5) return { ok: false, message: 'Too many requests. Try again in an hour.' };
  await env.SUBS.put(rlKey, String(hits + 1), { expirationTtl: 3600 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return { ok: false, message: 'Invalid request.' };
  const filter = cleanFilter(body.filter);
  if (!filter) return { ok: false, message: 'Choose a valid Regional Centre, study centre or programme.' };
  const token = randomHex(24);
  if (body.channel === 'email') {
    const address = String(body.address || '').trim().toLowerCase();
    if (address.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return { ok: false, message: 'Enter a valid email address.' };
    await env.SUBS.put('pending:' + token, JSON.stringify({ channel: 'email', address, filter }), { expirationTtl: 86400 });
    const confirm = env.PUBLIC_URL + '/confirm?t=' + token;
    await sendEmail(env, address, 'Confirm your IGNOU Archive alerts',
      'Confirm that you want notice alerts from the IGNOU Archive:\n\n' + confirm + '\n\nThe link expires in 24 hours. If you did not ask for this, ignore this email.');
    return { ok: true, message: 'Check your email and open the confirmation link.' };
  }
  if (body.channel === 'telegram') {
    await env.SUBS.put('pending:' + token, JSON.stringify({ channel: 'telegram', filter }), { expirationTtl: 86400 });
    return { ok: true, link: 'https://t.me/' + env.TELEGRAM_BOT_USERNAME + '?start=' + token, message: 'Open Telegram and press Start.' };
  }
  return { ok: false, message: 'Choose Telegram or email.' };
}

function cleanFilter(f) {
  if (!f || typeof f !== 'object') return null;
  const rc = String(f.rc || '').slice(0, 60);
  const centre = String(f.centre || '').trim();
  const programme = String(f.programme || '').trim().toUpperCase();
  if (centre && !/^[0-9A-Za-z-]{1,12}$/.test(centre)) return null;
  if (programme && !/^[A-Z0-9-]{1,20}$/.test(programme)) return null;
  return { rc, centre, programme };
}

async function confirmEmail(url, env) {
  const token = url.searchParams.get('t') || '';
  const raw = /^[0-9a-f]{48}$/.test(token) ? await env.SUBS.get('pending:' + token) : null;
  if (!raw) return page('This confirmation link has expired.', 'Subscribe again from the Notices tab.');
  const pending = JSON.parse(raw);
  const key = 'em:' + randomHex(12);
  await env.SUBS.put(key, JSON.stringify({ address: pending.address, filter: pending.filter }));
  await env.SUBS.delete('pending:' + token);
  const unsub = env.PUBLIC_URL + '/unsubscribe?id=' + encodeURIComponent(key) + '&k=' + (await sign(env, key));
  return page('Alerts are on.', 'You will get an email when a new notice matches your choice. <a href="' + unsub + '">Stop these alerts</a>.');
}

async function unsubscribeEmail(url, env) {
  const id = url.searchParams.get('id') || '';
  const k = url.searchParams.get('k') || '';
  if (!id.startsWith('em:') || k !== (await sign(env, id))) return page('This link is not valid.', '');
  await env.SUBS.delete(id);
  return page('Alerts are off.', 'You will no longer get these notice emails.');
}

// ---- Telegram ----

async function telegramWebhook(request, env) {
  if (request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.TELEGRAM_WEBHOOK_SECRET) return new Response('Forbidden', { status: 403 });
  const update = await request.json().catch(() => null);
  const msg = update && update.message;
  if (!msg || !msg.chat) return new Response('ok');
  const chatId = String(msg.chat.id);
  const text = String(msg.text || '').trim();
  if (text.startsWith('/start')) {
    const token = text.split(/\s+/)[1] || '';
    const raw = /^[0-9a-f]{48}$/.test(token) ? await env.SUBS.get('pending:' + token) : null;
    if (!raw) return sendTelegram(env, chatId, 'This link has expired. Subscribe again from the Notices tab.');
    const pending = JSON.parse(raw);
    await env.SUBS.put('tg:' + chatId, JSON.stringify({ filter: pending.filter }));
    await env.SUBS.delete('pending:' + token);
    return sendTelegram(env, chatId, 'Alerts are on. You will get a message when a new notice matches your choice. Send /stop to turn them off.');
  }
  if (text === '/stop') {
    await env.SUBS.delete('tg:' + chatId);
    return sendTelegram(env, chatId, 'Alerts are off.');
  }
  return new Response('ok');
}

async function sendTelegram(env, chatId, text) {
  await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/sendMessage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
  });
  return new Response('ok');
}

// ---- Checking notices (scheduled) ----

async function checkNotices(env) {
  const res = await fetch(env.NOTICES_URL, { cf: { cacheTtl: 0 } });
  if (!res.ok) return;
  const data = await res.json();
  const notices = Array.isArray(data.notices) ? data.notices : [];
  const seenRaw = await env.SUBS.get(SEEN_KEY);
  const firstRun = seenRaw === null;
  const seen = new Set(seenRaw ? JSON.parse(seenRaw) : []);
  const fresh = notices.filter((n) => !seen.has(noticeId(n)));
  // On the first run, record what is already published without alerting anyone.
  if (!firstRun && fresh.length) {
    const subs = await listSubscribers(env);
    for (const n of fresh) {
      const matches = subs.filter((s) => matchNotice(n, s.filter));
      for (const s of matches) await deliver(env, s, n);
    }
  }
  const all = notices.map(noticeId).concat([...seen]);
  await env.SUBS.put(SEEN_KEY, JSON.stringify([...new Set(all)].slice(0, MAX_SEEN)));
}

function noticeId(n) {
  return [n.date || '', n.title || '', n.category || '', n.rc || ''].join('|');
}

// Same rules as the Notices tab: a notice with no sessions or programmes applies to every choice.
function matchNotice(n, f) {
  if (f.rc && n.rc && n.rc !== f.rc) return false;
  const sessions = Array.isArray(n.sessions) ? n.sessions : [];
  if (f.centre && sessions.length && !sessions.some((s) => String(s.centre) === f.centre)) return false;
  const progs = Array.isArray(n.programmes) ? n.programmes.map((p) => String(p).toUpperCase()) : [];
  if (f.programme && progs.length && !progs.includes(f.programme)) return false;
  return true;
}

async function listSubscribers(env) {
  const out = [];
  for (const prefix of ['tg:', 'em:']) {
    let cursor;
    do {
      const page = await env.SUBS.list({ prefix, cursor });
      for (const k of page.keys) {
        const v = await env.SUBS.get(k.name);
        if (!v) continue;
        out.push({ key: k.name, ...JSON.parse(v) });
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
  }
  return out;
}

async function deliver(env, s, n) {
  const when = n.date ? ' (' + n.date + ')' : '';
  const text = (n.title || 'New notice') + when + (n.rc ? '\nRegional Centre: ' + n.rc : '') + '\n\n' + 'Read it on the IGNOU Archive Notices tab.';
  if (s.key.startsWith('tg:')) return sendTelegram(env, s.key.slice(3), text);
  if (s.key.startsWith('em:')) {
    const unsub = env.PUBLIC_URL + '/unsubscribe?id=' + encodeURIComponent(s.key) + '&k=' + (await sign(env, s.key));
    return sendEmail(env, s.address, 'New IGNOU notice: ' + (n.title || ''), text + '\n\nStop these alerts: ' + unsub);
  }
}

// ---- Helpers ----

async function sendEmail(env, to, subject, text) {
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, text }),
  });
}

async function sign(env, value) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.SIGNING_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomHex(bytes) {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = String(env.SITE_ORIGINS || '').split(',').map((s) => s.trim());
  return {
    'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
}

function page(title, html) {
  const safeTitle = String(title).replace(/[<>&]/g, '');
  return new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + safeTitle + '</title>' +
    '<body style="font-family:system-ui,sans-serif;max-width:34rem;margin:3rem auto;padding:0 1rem;line-height:1.5"><h1>' + safeTitle + '</h1><p>' + html + '</p>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}
