// Google sign-in for the IGNOU Archive static site.
//
// Flow:
//   1. Site sends the browser to  /auth/google/start?return=<page URL>
//   2. Worker sends the browser to Google, with a signed `state` value that
//      carries the return URL and an expiry (CSRF protection, no cookies).
//   3. Google sends the browser back to  /auth/google/callback?code=...&state=...
//   4. Worker exchanges the code for tokens (server-to-server, using the
//      client secret), checks the signed state, and redirects the browser to the
//      return URL with a signed session token in the URL fragment (#auth=...).
//      Fragments are never sent to servers, and the site stores the token.
//   5. Site calls /auth/me with  Authorization: Bearer <token>  to get the user.
//
// Secrets (set with `wrangler secret put`, never committed):
//   GOOGLE_CLIENT_SECRET, SESSION_SECRET (any long random string)
// Plain config (wrangler.toml [vars]):
//   GOOGLE_CLIENT_ID, REDIRECT_URI, ALLOWED_ORIGINS

const enc = new TextEncoder();
const dec = new TextDecoder();
const SESSION_DAYS = 90;
const STATE_MINUTES = 10;

// ---------- base64url helpers (UTF-8 safe) ----------

function bytesToB64url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlToBytes(s) {
  let b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function jsonToB64url(obj) {
  return bytesToB64url(enc.encode(JSON.stringify(obj)));
}

function b64urlToJson(s) {
  return JSON.parse(dec.decode(b64urlToBytes(s)));
}

// ---------- signed tokens (HMAC-SHA256) ----------

async function hmacKey(secret) {
  return crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']
  );
}

async function signToken(payload, secret) {
  const body = jsonToB64url(payload);
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(body));
  return body + '.' + bytesToB64url(new Uint8Array(sig));
}

// Returns the payload if the signature is valid and it has not expired, else null.
async function verifyToken(token, secret) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  let ok = false;
  try {
    ok = await crypto.subtle.verify(
      'HMAC', await hmacKey(secret), b64urlToBytes(sig), enc.encode(body)
    );
  } catch {
    return null;
  }
  if (!ok) return null;
  const payload = b64urlToJson(body);
  if (!payload.exp || Date.now() / 1000 > payload.exp) return null;
  return payload;
}

// ---------- helpers ----------

function allowedOrigins(env) {
  return env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
}

function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

function corsHeaders(env, requestOrigin) {
  if (requestOrigin && allowedOrigins(env).includes(requestOrigin)) {
    return {
      'Access-Control-Allow-Origin': requestOrigin,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, PUT, DELETE, POST, OPTIONS',
      'Vary': 'Origin',
    };
  }
  return {};
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });
}

// Send the browser back to the site with an error marker, when we know where it came from.
function backWithError(returnUrl) {
  const u = new URL(returnUrl);
  u.hash = 'auth_error=1';
  return Response.redirect(u.toString(), 302);
}

// ---------- routes ----------

async function handleStart(url, env) {
  const ret = url.searchParams.get('return') || '';
  const origin = originOf(ret);
  if (!origin || !allowedOrigins(env).includes(origin)) {
    return new Response('Sign-in is not allowed from this page.', { status: 400 });
  }
  const state = await signToken(
    { ret, nonce: crypto.randomUUID(), exp: Math.floor(Date.now() / 1000) + STATE_MINUTES * 60 },
    env.SESSION_SECRET
  );
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: env.REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });
  return Response.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + params, 302);
}

async function handleCallback(url, env) {
  const state = await verifyToken(url.searchParams.get('state') || '', env.SESSION_SECRET);
  if (!state) {
    return new Response('The sign-in link expired. Please try again.', { status: 400 });
  }
  const returnUrl = state.ret;

  if (url.searchParams.get('error') || !url.searchParams.get('code')) {
    return backWithError(returnUrl);
  }

  // Server-to-server exchange: the id_token comes straight from Google's token endpoint over TLS.
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: url.searchParams.get('code'),
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: env.REDIRECT_URI,
      grant_type: 'authorization_code',
    }),
  });
  if (!tokenRes.ok) return backWithError(returnUrl);

  const { id_token } = await tokenRes.json();
  const parts = (id_token || '').split('.');
  if (parts.length !== 3) return backWithError(returnUrl);
  const claims = b64urlToJson(parts[1]);

  const issuerOk = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com';
  const now = Math.floor(Date.now() / 1000);
  if (!issuerOk || claims.aud !== env.GOOGLE_CLIENT_ID || !claims.exp || claims.exp < now || !claims.sub) {
    return backWithError(returnUrl);
  }

  const session = await signToken(
    {
      sub: claims.sub,
      email: claims.email || '',
      name: claims.name || '',
      picture: claims.picture || '',
      exp: now + SESSION_DAYS * 86400,
    },
    env.SESSION_SECRET
  );

  const dest = new URL(returnUrl);
  dest.hash = 'auth=' + session;
  return Response.redirect(dest.toString(), 302);
}

async function handleMe(request, env) {
  const origin = request.headers.get('Origin');
  const cors = corsHeaders(env, origin);
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const p = token ? await verifyToken(token, env.SESSION_SECRET) : null;
  const user = p ? { sub: p.sub, email: p.email, name: p.name, picture: p.picture } : null;
  return json({ user }, 200, cors);
}

// ---------- student profile (stored in KV, one record per account) ----------

const PROFILE_FIELDS = ['enrollment', 'name', 'programme', 'courses', 'session', 'rc', 'study'];
const PROFILE_MAX_LEN = 120;

async function sessionFrom(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  return token ? verifyToken(token, env.SESSION_SECRET) : null;
}

async function handleGetProfile(request, env) {
  const cors = corsHeaders(env, request.headers.get('Origin'));
  const p = await sessionFrom(request, env);
  if (!p) return json({ error: 'not_signed_in' }, 401, cors);
  const raw = await env.PROFILES.get('profile:' + p.sub);
  return json({ profile: raw ? JSON.parse(raw) : {} }, 200, cors);
}

async function handlePutProfile(request, env) {
  const cors = corsHeaders(env, request.headers.get('Origin'));
  const p = await sessionFrom(request, env);
  if (!p) return json({ error: 'not_signed_in' }, 401, cors);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad_json' }, 400, cors);
  }

  const clean = {};
  for (const f of PROFILE_FIELDS) {
    const v = typeof body[f] === 'string' ? body[f].trim() : '';
    const max = f === 'courses' ? 400 : PROFILE_MAX_LEN;
    if (v.length > max) return json({ error: 'too_long', field: f }, 400, cors);
    if (v) clean[f] = v;
  }
  await env.PROFILES.put('profile:' + p.sub, JSON.stringify(clean));
  return json({ profile: clean }, 200, cors);
}

async function handleDeleteProfile(request, env) {
  const cors = corsHeaders(env, request.headers.get('Origin'));
  const p = await sessionFrom(request, env);
  if (!p) return json({ error: 'not_signed_in' }, 401, cors);
  await env.PROFILES.delete('profile:' + p.sub);
  await env.PROFILES.delete('saved:' + p.sub);
  return json({ ok: true }, 200, cors);
}

// ---------- saved courses and submitted assignments (one record per account) ----------

const SAVED_LISTS = { courses: 40, assignments: 200 };
const SAVED_MAX_ITEMS = 500;

async function handleGetSaved(request, env) {
  const cors = corsHeaders(env, request.headers.get('Origin'));
  const p = await sessionFrom(request, env);
  if (!p) return json({ error: 'not_signed_in' }, 401, cors);
  const raw = await env.PROFILES.get('saved:' + p.sub);
  const saved = raw ? JSON.parse(raw) : { courses: [], assignments: [] };
  return json({ saved }, 200, cors);
}

async function handlePutSaved(request, env) {
  const cors = corsHeaders(env, request.headers.get('Origin'));
  const p = await sessionFrom(request, env);
  if (!p) return json({ error: 'not_signed_in' }, 401, cors);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad_json' }, 400, cors);
  }

  const clean = { courses: [], assignments: [] };
  for (const [list, max] of Object.entries(SAVED_LISTS)) {
    const arr = Array.isArray(body[list]) ? body[list] : [];
    if (arr.length > SAVED_MAX_ITEMS) return json({ error: 'too_many', field: list }, 400, cors);
    const items = new Set();
    for (const x of arr) {
      if (typeof x !== 'string') continue;
      const v = x.trim();
      if (!v) continue;
      if (v.length > max) return json({ error: 'too_long', field: list }, 400, cors);
      items.add(v);
    }
    clean[list] = [...items];
  }
  await env.PROFILES.put('saved:' + p.sub, JSON.stringify(clean));
  return json({ saved: clean }, 200, cors);
}

// ---------- feedback: signed-in users only, rate limited, forwarded to Web3Forms ----------

const FB_PER_DAY = 5;          // messages per account per day (soft limit: KV is eventually consistent)
const FB_MAX_MSG = 2000;
const FB_TYPES = ['bug', 'suggestion', 'query', 'other'];

async function handleFeedback(request, env) {
  const cors = corsHeaders(env, request.headers.get('Origin'));
  const p = await sessionFrom(request, env);
  if (!p || !p.sub) return json({ error: 'sign_in_required' }, 401, cors);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400, cors); }
  const type = FB_TYPES.includes(body.type) ? body.type : 'other';
  const message = String(body.message || '').trim().slice(0, FB_MAX_MSG);
  const page = String(body.page || '').slice(0, 300);
  if (!message) return json({ error: 'empty' }, 400, cors);

  const key = 'fb:' + p.sub + ':' + new Date().toISOString().slice(0, 10);
  const count = parseInt((await env.PROFILES.get(key)) || '0', 10);
  if (count >= FB_PER_DAY) return json({ error: 'limit' }, 429, cors);
  await env.PROFILES.put(key, String(count + 1), { expirationTtl: 2 * 86400 });

  const who = p.name ? p.name + ' <' + p.email + '>' : p.email;
  const form = new URLSearchParams({
    access_key: env.WEB3FORMS_KEY || '',
    subject: 'IGNOU Archive feedback: ' + type,
    from_name: p.name || p.email || 'IGNOU Archive',
    email: p.email || '',
    message: 'Type: ' + type + '\n\nFrom: ' + who + '\n\n' + message + '\n\nPage: ' + page,
  });
  const r = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: form,
  });
  const j = await r.json().catch(() => ({}));
  if (!j.success) return json({ error: 'send_failed' }, 502, cors);
  return json({ ok: true }, 200, cors);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(env, origin) });
    }

    try {
      if (request.method === 'GET' && url.pathname === '/auth/google/start') {
        return await handleStart(url, env);
      }
      if (request.method === 'GET' && url.pathname === '/auth/google/callback') {
        return await handleCallback(url, env);
      }
      if (request.method === 'GET' && url.pathname === '/auth/me') {
        return await handleMe(request, env);
      }
      if (request.method === 'GET' && url.pathname === '/auth/profile') {
        return await handleGetProfile(request, env);
      }
      if (request.method === 'GET' && url.pathname === '/auth/saved') {
        return await handleGetSaved(request, env);
      }
      if (request.method === 'PUT' && url.pathname === '/auth/saved') {
        return await handlePutSaved(request, env);
      }
      if (request.method === 'DELETE' && url.pathname === '/auth/profile') {
        return await handleDeleteProfile(request, env);
      }
      if (request.method === 'POST' && url.pathname === '/auth/feedback') {
        return await handleFeedback(request, env);
      }
      if (request.method === 'PUT' && url.pathname === '/auth/profile') {
        return await handlePutProfile(request, env);
      }
    } catch {
      return json({ error: 'server_error' }, 500, corsHeaders(env, origin));
    }

    return new Response('Not found', { status: 404 });
  },
};
