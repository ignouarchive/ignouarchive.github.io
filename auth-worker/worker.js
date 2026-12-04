/* Sign-in backend for ignouarchive (Cloudflare Worker).
 * Holds the OAuth client secrets, exchanges provider codes, checks WhatsApp one-time codes,
 * and returns a signed session token to the site.
 *
 * Secrets (set with: npx wrangler secret put NAME):
 *   SESSION_SECRET                      long random string
 *   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
 *   MS_CLIENT_ID, MS_CLIENT_SECRET          (Outlook / personal Microsoft accounts)
 *   YAHOO_CLIENT_ID, YAHOO_CLIENT_SECRET
 *   ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET
 *   WA_TOKEN, WA_PHONE_NUMBER_ID, WA_OTP_TEMPLATE (approved authentication template name)
 * Vars (wrangler.toml): SITE (comma-separated list of site origins), ZOHO_ACCOUNTS
 * Optional KV binding OTP_KV: enables per-number limits on WhatsApp codes (strongly recommended).
 *
 * Redirect URI to register with every provider: https://<worker-host>/auth/callback
 */

const enc = new TextEncoder();
const dec = new TextDecoder();
const now = () => Math.floor(Date.now() / 1000);

function b64u(bytes) {
  let s = '';
  for (const c of new Uint8Array(bytes)) s += String.fromCharCode(c);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64u(str) {
  let s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });
}
function text(msg, status = 400) {
  return new Response(msg, { status, headers: { 'content-type': 'text/plain' } });
}

// ---- signed session tokens (HMAC-SHA256) ----
async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
async function signToken(env, payload) {
  const body = b64u(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(env.SESSION_SECRET), enc.encode(body));
  return body + '.' + b64u(sig);
}
async function readToken(env, token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return null;
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(env.SESSION_SECRET), unb64u(sig), enc.encode(body));
  if (!ok) return null;
  const p = JSON.parse(dec.decode(unb64u(body)));
  if (p.exp && now() > p.exp) return null;
  return p;
}

// ---- encrypted challenges for WhatsApp (the code must not be recoverable from what the browser holds) ----
async function aesKey(env) {
  const h = await crypto.subtle.digest('SHA-256', enc.encode(env.SESSION_SECRET));
  return crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function seal(env, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(env), enc.encode(JSON.stringify(obj)));
  return b64u(iv) + '.' + b64u(ct);
}
async function open(env, sealed) {
  try {
    const [iv, ct] = String(sealed || '').split('.');
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(iv) }, await aesKey(env), unb64u(ct));
    const obj = JSON.parse(dec.decode(pt));
    if (obj.exp && now() > obj.exp) return null;
    return obj;
  } catch (e) {
    return null;
  }
}

// ---- providers ----
const PROVIDERS = {
  google: { scope: 'openid email profile', id: 'GOOGLE_CLIENT_ID', secret: 'GOOGLE_CLIENT_SECRET' },
  outlook: { scope: 'openid email profile', id: 'MS_CLIENT_ID', secret: 'MS_CLIENT_SECRET' },
  yahoo: { scope: 'openid email profile', id: 'YAHOO_CLIENT_ID', secret: 'YAHOO_CLIENT_SECRET' },
  zoho: { scope: 'AaaServer.profile.READ', id: 'ZOHO_CLIENT_ID', secret: 'ZOHO_CLIENT_SECRET' },
};

function endpoints(p, env) {
  switch (p) {
    case 'google': return { auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token' };
    case 'outlook': return {
      auth: 'https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize',
      token: 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token',
    };
    case 'yahoo': return {
      auth: 'https://api.login.yahoo.com/oauth2/request_auth',
      token: 'https://api.login.yahoo.com/oauth2/get_token',
      userinfo: 'https://api.login.yahoo.com/openid/v1/userinfo',
    };
    case 'zoho': {
      const base = env.ZOHO_ACCOUNTS || 'https://accounts.zoho.in';
      return { auth: base + '/oauth/v2/auth', token: base + '/oauth/v2/token', userinfo: base + '/oauth/user/info' };
    }
  }
  return null;
}

function sites(env) {
  return String(env.SITE || '').split(',').map((x) => x.trim()).filter(Boolean);
}
function allowedReturn(ret, env) {
  return typeof ret === 'string' && sites(env).some((site) => ret === site || ret.startsWith(site + '/'));
}
function callbackUrl(url) {
  return url.origin + '/auth/callback';
}

function decodeJwtPayload(jwt) {
  return JSON.parse(dec.decode(unb64u(String(jwt).split('.')[1])));
}

async function handleStart(url, env) {
  const p = url.searchParams.get('p');
  const ret = url.searchParams.get('ret') || '';
  const cfg = PROVIDERS[p];
  if (!cfg) return text('Unknown provider');
  if (!allowedReturn(ret, env)) return text('Return address not allowed');
  if (!env[cfg.id]) return text('Provider not configured', 503);
  const state = await signToken(env, { p, r: ret, n: crypto.randomUUID(), exp: now() + 600 });
  const q = new URLSearchParams({
    client_id: env[cfg.id],
    redirect_uri: callbackUrl(url),
    response_type: 'code',
    scope: cfg.scope,
    state,
  });
  if (p === 'google') q.set('prompt', 'select_account');
  return Response.redirect(endpoints(p, env).auth + '?' + q.toString(), 302);
}

function failRedirect(env, ret, code) {
  if (allowedReturn(ret, env)) return Response.redirect(ret + '#authError=' + encodeURIComponent(code), 302);
  return text('Sign-in failed');
}

function normaliseClaims(p, c) {
  if (p === 'zoho') return { sub: c.ZUID, email: c.Email, name: c.Display_Name };
  if (p === 'outlook') return { sub: c.sub, email: c.email || c.preferred_username, name: c.name, picture: '' };
  return c;
}

async function handleCallback(request, env) {
  const url = new URL(request.url);
  let params;
  if (request.method === 'POST') params = Object.fromEntries(await request.formData());
  else params = Object.fromEntries(url.searchParams);

  const st = await readToken(env, params.state);
  if (!st || !PROVIDERS[st.p] || !allowedReturn(st.r, env)) return text('Sign-in link expired. Start again from the site.');
  if (params.error) return failRedirect(env, st.r, 'token');

  const cfg = PROVIDERS[st.p];
  const e = endpoints(st.p, env);
  const form = new URLSearchParams({
    grant_type: 'authorization_code',
    code: params.code || '',
    redirect_uri: callbackUrl(url),
    client_id: env[cfg.id],
    client_secret: env[cfg.secret],
  });
  const tr = await fetch(e.token, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' }, body: form });
  const tj = await tr.json().catch(() => ({}));
  if (!tr.ok || (!tj.access_token && !tj.id_token)) return failRedirect(env, st.r, 'token');

  // The tokens come straight from the provider's token endpoint over TLS, so reading the id_token
  // payload without re-checking its signature is what OpenID Connect allows here.
  let claims = tj.id_token ? decodeJwtPayload(tj.id_token) : {};
  if (e.userinfo && !claims.sub && tj.access_token) {
    const ur = await fetch(e.userinfo, { headers: { authorization: 'Bearer ' + tj.access_token } });
    claims = await ur.json().catch(() => ({}));
  }
  claims = normaliseClaims(st.p, claims);
  if (!claims.sub) return failRedirect(env, st.r, 'token');

  const user = {
    id: st.p + ':' + claims.sub,
    provider: st.p,
    name: claims.name || '',
    email: claims.email || '',
    picture: claims.picture || '',
  };
  const token = await signToken(env, { u: user, exp: now() + 30 * 86400 });
  return Response.redirect(st.r + '#auth=' + encodeURIComponent(token), 302);
}

async function handleMe(request, env) {
  const auth = request.headers.get('authorization') || '';
  const p = await readToken(env, auth.replace(/^Bearer /, ''));
  if (!p || !p.u) return json({ error: 'signed_out' }, 401);
  return json({ user: p.u });
}

// ---- WhatsApp one-time code ----
async function waSend(env, digits, code) {
  const r = await fetch('https://graph.facebook.com/v21.0/' + env.WA_PHONE_NUMBER_ID + '/messages', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + env.WA_TOKEN, 'content-type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: digits,
      type: 'template',
      template: {
        // Must match an approved AUTHENTICATION template in your WhatsApp Business account.
        name: env.WA_OTP_TEMPLATE || 'login_code',
        language: { code: 'en' },
        components: [
          { type: 'body', parameters: [{ type: 'text', text: code }] },
          { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: code }] },
        ],
      },
    }),
  });
  return r.ok;
}

async function waStart(request, env) {
  const body = await request.json().catch(() => ({}));
  const digits = String(body.phone || '').replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return json({ error: 'bad_phone' }, 400);
  if (env.OTP_KV) {
    const k = 'waS:' + digits;
    const n = Number((await env.OTP_KV.get(k)) || 0);
    if (n >= 3) return json({ error: 'too_many' }, 429);
    await env.OTP_KV.put(k, String(n + 1), { expirationTtl: 600 });
  }
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  if (!(await waSend(env, digits, code))) return json({ error: 'send_failed' }, 502);
  const challenge = await seal(env, { ph: digits, code, exp: now() + 300 });
  return json({ challenge });
}

async function waVerify(request, env) {
  const body = await request.json().catch(() => ({}));
  const c = await open(env, body.challenge);
  if (!c) return json({ error: 'expired' }, 400);
  if (env.OTP_KV) {
    const k = 'waV:' + c.ph;
    const n = Number((await env.OTP_KV.get(k)) || 0);
    if (n >= 5) return json({ error: 'too_many' }, 429);
    await env.OTP_KV.put(k, String(n + 1), { expirationTtl: 600 });
  }
  if (String(body.code || '').trim() !== c.code) return json({ error: 'wrong_code' }, 400);
  const user = { id: 'wa:' + c.ph, provider: 'whatsapp', name: '', email: '', picture: '', phone_tail: c.ph.slice(-4) };
  const token = await signToken(env, { u: user, exp: now() + 30 * 86400 });
  return json({ token, user });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const reqOrigin = request.headers.get('origin') || '';
    const cors = {
      'access-control-allow-origin': sites(env).includes(reqOrigin) ? reqOrigin : (sites(env)[0] || ''),
      'vary': 'origin',
      'access-control-allow-headers': 'content-type, authorization',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      let res;
      if (url.pathname === '/auth/start' && request.method === 'GET') res = await handleStart(url, env);
      else if (url.pathname === '/auth/callback') res = await handleCallback(request, env);
      else if (url.pathname === '/auth/me' && request.method === 'GET') res = await handleMe(request, env);
      else if (url.pathname === '/auth/wa/start' && request.method === 'POST') res = await waStart(request, env);
      else if (url.pathname === '/auth/wa/verify' && request.method === 'POST') res = await waVerify(request, env);
      else res = text('Not found', 404);
      if (res.status === 302) return res;
      const h = new Headers(res.headers);
      for (const [k, v] of Object.entries(cors)) h.set(k, v);
      return new Response(res.body, { status: res.status, headers: h });
    } catch (err) {
      return json({ error: 'server' }, 500);
    }
  },
};
