// IGNOU Archive database worker.
// Daily cron: fetches the IGNOU "Current Assignments" page, parses it, and
// syncs D1 (table assignments). Rows that disappear from the page are
// archived, never deleted. A run that looks broken writes nothing.

const SOURCE_URL = 'https://www.ignou.ac.in/studentService/download/assignments';
const MIN_ROWS = 1000;          // fewer parsed rows than this = page broken, abort
const MAX_ARCHIVE_SHARE = 0.5;  // archiving more than half the current rows = abort
const CHUNK = 90;               // D1 batch size
const ALLOWED_ORIGINS = ['https://ignouarchive.github.io', 'https://archive.letsprepare.in'];

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENT[e.toLowerCase()] ?? m;
  });
}

// Text only. Removes comments and tags, decodes entities, and repeats until the
// text stops changing (so encoded markup such as &lt;!-- --&gt; is removed too),
// then drops any angle brackets left over. No stored value can contain markup.
// The scans below use indexOf, not regexes, so they stay linear on bad input.
function stripComments(s) {
  let out = '';
  let i = 0;
  for (;;) {
    const a = s.indexOf('<!--', i);
    if (a < 0) return out + s.slice(i);
    out += s.slice(i, a);
    const b = s.indexOf('-->', a + 4);
    if (b < 0) return out;
    i = b + 3;
  }
}

function stripTags(s) {
  let out = '';
  let i = 0;
  for (;;) {
    const a = s.indexOf('<', i);
    if (a < 0) return out + s.slice(i);
    out += s.slice(i, a) + ' ';
    const b = s.indexOf('>', a + 1);
    if (b < 0) return out;
    i = b + 1;
  }
}

function cleanText(html) {
  let s = String(html);
  let prev;
  do {
    prev = s;
    s = decode(stripTags(stripComments(s)));
  } while (s !== prev);
  return s
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitList(s) {
  return s.split(',').map((x) => x.trim()).filter(Boolean);
}

// Linear-time split of an HTML table into the elements named by tag
// (e.g. 'tr' or 'td'). Splits on the closing tag instead of using a regex with
// a lazy [\s\S]*? span, which can slow down quadratically on malformed input.
function splitElements(html, tag) {
  const str = String(html);
  const open = new RegExp('<' + tag + '\\b[^>]*>', 'i');
  const close = new RegExp('</' + tag + '\\s*>', 'gi');
  const out = [];
  let pos = 0;
  let c;
  while ((c = close.exec(str))) {
    const seg = str.slice(pos, c.index);
    const o = open.exec(seg);
    if (o) out.push(seg.slice(o.index) + c[0]);
    pos = close.lastIndex;
  }
  return out;
}

// Pure function: HTML of the listing page -> array of row objects.
// Column layout (16 cells): 0 no, 1 programmes, 2 course, 3 medium, 4 PDF link,
// 5 sessions, 6 max marks, 7 weightage, 8 due June, 9 due Dec, 10 last modified.
// Cells 11-15 are hidden search keys and are ignored.
export function parseListing(html) {
  const out = [];
  const rows = splitElements(html, 'tr');
  for (const row of rows) {
    const cells = splitElements(row, 'td');
    if (cells.length < 11) continue;
    const href = (cells[4].match(/href\s*=\s*"([^"]+)"/i) || [])[1];
    if (!href || !/\.pdf/i.test(href)) continue; // header and layout rows
    const t = cells.map(cleanText);
    out.push({
      url: decode(href).trim(),
      course: t[2],
      programmes: splitList(t[1]),
      medium: t[3] || null,
      sessions: splitList(t[5]),
      max_marks: t[6] || null,
      weightage: t[7] || null,
      due_june: t[8] || null,
      due_dec: t[9] || null,
      last_modified: t[10] || null,
    });
  }
  return out;
}

// Row identity: one listing row = PDF + course + programme list + medium + sessions.
// The same PDF can legitimately appear under several course codes or programmes.
function rowKey(r) {
  return [r.url, r.course, r.programmes.join(','), r.medium, r.sessions.join(',')].join('|');
}

// dd-mm-yyyy -> sortable yyyymmdd (empty if unknown)
function modKey(s) {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(s || '');
  return m ? m[3] + m[2] + m[1] : '';
}

// The fields that count as a change.
function signature(r) {
  return JSON.stringify([
    r.course, r.programmes, r.medium, r.sessions, r.max_marks,
    r.weightage, r.due_june, r.due_dec, r.last_modified,
  ]);
}

function rowFromDb(d) {
  return {
    url: d.url,
    course: d.course,
    programmes: JSON.parse(d.programmes),
    medium: d.medium,
    sessions: d.sessions ? JSON.parse(d.sessions) : [],
    max_marks: d.max_marks,
    weightage: d.weightage,
    due_june: d.due_june,
    due_dec: d.due_dec,
    last_modified: d.last_modified,
  };
}

async function fetchSource() {
  const res = await fetch(SOURCE_URL, {
    headers: {
      'User-Agent': 'IGNOU-Archive-DB/1.0 (+https://ignouarchive.github.io)',
      Accept: 'text/html',
    },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error('source HTTP ' + res.status);
  return res.text();
}

export async function runUpdate(env, trigger) {
  const db = env.DB;
  const now = new Date().toISOString();
  const summary = { source: SOURCE_URL, trigger, started_at: now };
  try {
    const html = await fetchSource();
    const parsed = parseListing(html);
    if (parsed.length < MIN_ROWS) {
      throw new Error('only ' + parsed.length + ' rows parsed, expected at least ' + MIN_ROWS + '; nothing written');
    }

    // Deduplicate by row key. When repeats differ, keep the most recently modified.
    const byKey = new Map();
    let conflicts = 0;
    for (const r of parsed) {
      const k = rowKey(r);
      const prev = byKey.get(k);
      if (!prev) byKey.set(k, r);
      else if (signature(prev) !== signature(r)) {
        conflicts++;
        if (modKey(r.last_modified) > modKey(prev.last_modified)) byKey.set(k, r);
      }
    }

    const existing = new Map();
    const { results: current } = await db
      .prepare(
        'SELECT row_key, status, url, course, programmes, medium, sessions, max_marks, weightage, due_june, due_dec, last_modified FROM assignments',
      )
      .all();
    for (const d of current) existing.set(d.row_key, { status: d.status, row: rowFromDb(d) });

    const stamp = now;
    const upserts = [];
    let added = 0, changed = 0, reactivated = 0;
    for (const [k, r] of byKey) {
      const old = existing.get(k);
      if (!old) {
        added++;
        upserts.push(upsertStmt(db, k, r, stamp));
      } else if (old.status !== 'current' || signature(old.row) !== signature(r)) {
        if (old.status !== 'current') reactivated++;
        else changed++;
        upserts.push(upsertStmt(db, k, r, stamp));
      }
    }

    const toArchive = [];
    for (const [k, old] of existing) {
      if (old.status === 'current' && !byKey.has(k)) toArchive.push(k);
    }
    const currentCount = [...existing.values()].filter((e) => e.status === 'current').length;
    if (currentCount > 0 && toArchive.length > currentCount * MAX_ARCHIVE_SHARE) {
      throw new Error('would archive ' + toArchive.length + ' of ' + currentCount + ' current rows; nothing written');
    }

    // Write: upserts, archives, then bump last_seen on everything still listed.
    const stmts = upserts.concat(
      toArchive.map((k) => db.prepare("UPDATE assignments SET status='archived' WHERE row_key=?").bind(k)),
      [db.prepare("UPDATE assignments SET last_seen=? WHERE status='current'").bind(stamp)],
    );
    for (let i = 0; i < stmts.length; i += CHUNK) {
      await db.batch(stmts.slice(i, i + CHUNK));
    }

    Object.assign(summary, {
      status: 'ok',
      finished_at: new Date().toISOString(),
      source_rows: parsed.length,
      unique_rows: byKey.size,
      conflicts,
      added,
      changed,
      archived: toArchive.length,
      reactivated,
    });
  } catch (err) {
    Object.assign(summary, {
      status: 'failed',
      finished_at: new Date().toISOString(),
      error: String(err && err.message ? err.message : err).slice(0, 500),
    });
  }
  await db
    .prepare(
      'INSERT INTO runs (started_at, finished_at, source, source_rows, added, changed, archived, reactivated, status, error) VALUES (?,?,?,?,?,?,?,?,?,?)',
    )
    .bind(
      summary.started_at,
      summary.finished_at || null,
      summary.source,
      summary.source_rows ?? null,
      summary.added ?? null,
      summary.changed ?? null,
      summary.archived ?? null,
      summary.reactivated ?? null,
      summary.status,
      summary.error ?? null,
    )
    .run();
  return summary;
}

function upsertStmt(db, k, r, stamp) {
  return db
    .prepare(
      'INSERT INTO assignments (row_key, url, course, programmes, medium, sessions, max_marks, weightage, due_june, due_dec, last_modified, status, first_seen, last_seen) ' +
      "VALUES (?,?,?,?,?,?,?,?,?,?,?, 'current', ?, ?) " +
      'ON CONFLICT(row_key) DO UPDATE SET ' +
      'max_marks=excluded.max_marks, weightage=excluded.weightage, ' +
      'due_june=excluded.due_june, due_dec=excluded.due_dec, last_modified=excluded.last_modified, ' +
      "sessions=excluded.sessions, medium=excluded.medium, status='current', last_seen=excluded.last_seen",
    )
    .bind(
      k, r.url, r.course, JSON.stringify(r.programmes), r.medium,
      JSON.stringify(r.sessions), r.max_marks, r.weightage, r.due_june, r.due_dec,
      r.last_modified, stamp, stamp,
    );
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const h = { Vary: 'Origin' };
  if (ALLOWED_ORIGINS.includes(origin)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
  }
  return h;
}

function json(body, status, extra) {
  return new Response(JSON.stringify(body), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, extra || {}),
  });
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runUpdate(env, 'cron'));
  },

  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (request.method === 'GET' && url.pathname === '/api/assignments') {
      const status = url.searchParams.get('status') || 'current';
      const where = status === 'all' ? '1=1' : status === 'archived' ? "status='archived'" : "status='current'";
      const { results } = await env.DB.prepare(
        'SELECT url, course, programmes, medium, sessions, max_marks, weightage, due_june, due_dec, last_modified, status, first_seen, last_seen ' +
        'FROM assignments WHERE ' + where + ' ORDER BY course, medium, url',
      ).all();
      const rows = results.map((d) => Object.assign(rowFromDb(d), { status: d.status, first_seen: d.first_seen, last_seen: d.last_seen }));
      const last = await env.DB.prepare("SELECT finished_at FROM runs WHERE status='ok' ORDER BY id DESC LIMIT 1").first();
      return json(
        { updated: last ? last.finished_at : null, count: rows.length, rows },
        200,
        Object.assign({}, cors, { 'Cache-Control': 'public, max-age=600' }),
      );
    }

    if (request.method === 'GET' && url.pathname === '/api/runs') {
      const { results } = await env.DB.prepare(
        'SELECT id, started_at, finished_at, source_rows, added, changed, archived, reactivated, status, error FROM runs ORDER BY id DESC LIMIT 30',
      ).all();
      return json({ runs: results }, 200, Object.assign({}, cors, { 'Cache-Control': 'no-store' }));
    }

    if (request.method === 'POST' && url.pathname === '/run') {
      const auth = request.headers.get('Authorization') || '';
      if (!env.RUN_TOKEN || auth !== 'Bearer ' + env.RUN_TOKEN) return json({ error: 'unauthorized' }, 401, cors);
      const summary = await runUpdate(env, 'manual');
      // The full error is kept in the runs table; the caller gets a generic message.
      // Allow-list of fields only. A failed run gets a fixed message, never the raw error.
      const reply = {
        trigger: 'manual',
        status: summary.status,
        started_at: summary.started_at,
        finished_at: summary.finished_at ?? null,
        source_rows: summary.source_rows ?? null,
        unique_rows: summary.unique_rows ?? null,
        conflicts: summary.conflicts ?? null,
        added: summary.added ?? null,
        changed: summary.changed ?? null,
        archived: summary.archived ?? null,
        reactivated: summary.reactivated ?? null,
      };
      if (summary.status !== 'ok') reply.error = 'update failed; see the runs table';
      return json(reply, summary.status === 'ok' ? 200 : 500, cors);
    }

    return json({ error: 'not found' }, 404, cors);
  },
};
