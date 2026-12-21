// Crystal Springs CTS — standalone app. Staff-only daily episode + quiz.
// Env on Render: CRYSTAL_PASSWORD, SUPABASE_URL, SUPABASE_KEY (service_role key).
const express = require('express');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '10kb' }));
app.use((req, res, next) => { res.set('X-Robots-Tag', 'noindex'); next(); });
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/crystal', (req, res) => res.redirect('/'));
app.get('/healthz', (req, res) => res.send('ok'));

// ---------------------------------------------------------------------------
// Crystal Springs CTS — staff-only. One shared password (CRYSTAL_PASSWORD, set
// in Render) plus the person's name, then a signed 30-day cookie. Changing the
// password signs everyone out. Every /api/crystal/* route except login uses
// requireCrystal.
// ---------------------------------------------------------------------------
const crypto = require('crypto');
const CRYSTAL_PASSWORD = process.env.CRYSTAL_PASSWORD || '';
const CRYSTAL_ADMIN_PASSWORD = process.env.CRYSTAL_ADMIN_PASSWORD || ''; // demo mode: every episode, replayable, kept off the boards
const CRYSTAL_COOKIE = 'crystal';
const CRYSTAL_DAYS = 30;

function crystalSign(v) {
  return crypto.createHmac('sha256', 'crystal:' + CRYSTAL_PASSWORD).update(v).digest('base64url');
}
function crystalReadCookie(req) {
  const m = /(?:^|;\s*)crystal=([^;]+)/.exec(req.headers.cookie || '');
  if (!m || !CRYSTAL_PASSWORD) return null;
  const [payload, sig] = decodeURIComponent(m[1]).split('.');
  if (!payload || !sig) return null;
  const good = crystalSign(payload);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  let p;
  try { p = JSON.parse(Buffer.from(payload, 'base64url').toString()); } catch { return null; }
  if (!p.n || !p.e || !p.x || p.x < Date.now()) return null;
  return { name: p.n, email: p.e, admin: !!p.a };
}
function requireCrystal(req, res, next) {
  const u = crystalReadCookie(req);
  if (!u) return res.status(401).json({ error: 'Not signed in.' });
  req.crystalUser = { name: u.name, email: u.email, admin: u.admin, demo: u.admin || u.email.startsWith('guest:') };
  next();
}
// Guests: 50 codes worked out from the password (nothing stored). Guest N signs in with code N. Admin can see the list.
const CRYSTAL_GUESTS = 50;
function crystalGuestCodes() {
  const al = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: CRYSTAL_GUESTS }, (_, i) => {
    const h = crypto.createHmac('sha256', 'guest:' + CRYSTAL_PASSWORD).update('guest ' + (i + 1)).digest();
    return Array.from({ length: 6 }, (_, k) => al[h[k] % al.length]).join('');
  });
}
const crystalTries = new Map(); // ip -> [timestamps]; 8 tries per 10 minutes


app.post('/api/crystal/login', (req, res) => {
  if (!CRYSTAL_PASSWORD) return res.status(500).json({ error: 'Sign-in is not set up yet.' });
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '?';
  const now = Date.now();
  const tries = (crystalTries.get(ip) || []).filter(t => now - t < 600000);
  if (tries.length >= 8) return res.status(429).json({ error: 'Too many tries. Wait a few minutes.' });
  const gcode = String((req.body && req.body.code) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (gcode) { // guest: just a code, no email
    const n = crystalGuestCodes().findIndex(c => c === gcode) + 1;
    if (!n) { tries.push(now); crystalTries.set(ip, tries); return res.status(401).json({ error: 'That code isn’t right.' }); }
    const gname = 'Guest ' + n;
    const gp = Buffer.from(JSON.stringify({ n: gname, e: 'guest:' + n, x: now + CRYSTAL_DAYS * 86400000, a: 0 })).toString('base64url');
    res.cookie(CRYSTAL_COOKIE, gp + '.' + crystalSign(gp), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: CRYSTAL_DAYS * 86400000, path: '/' });
    return res.json({ ok: true, name: gname, admin: false });
  }
  const name = String((req.body && req.body.name) || '').trim().replace(/\s+/g, ' ').slice(0, 30);
  const password = String((req.body && req.body.password) || '');
  const email = String((req.body && req.body.email) || '').trim().toLowerCase().slice(0, 100);
  if (!name) return res.status(400).json({ error: 'Pop your name in.' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Pop your email in.' });
  const a = crypto.createHash('sha256').update(password).digest();
  const b = crypto.createHash('sha256').update(CRYSTAL_PASSWORD).digest();
  const isAdmin = !!CRYSTAL_ADMIN_PASSWORD && crypto.timingSafeEqual(a, crypto.createHash('sha256').update(CRYSTAL_ADMIN_PASSWORD).digest());
  if (!crypto.timingSafeEqual(a, b) && !isAdmin) {
    tries.push(now); crystalTries.set(ip, tries);
    return res.status(401).json({ error: 'Wrong password.' });
  }
  const payload = Buffer.from(JSON.stringify({ n: name, e: email, x: now + CRYSTAL_DAYS * 86400000, a: isAdmin ? 1 : 0 })).toString('base64url');
  res.cookie(CRYSTAL_COOKIE, payload + '.' + crystalSign(payload), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax',
    maxAge: CRYSTAL_DAYS * 86400000, path: '/',
  });
  res.json({ ok: true, name, admin: isAdmin });
});

app.get('/api/crystal/guest-codes', requireCrystal, (req, res) => {
  if (!req.crystalUser.admin) return res.status(403).json({ error: 'No.' });
  res.json(crystalGuestCodes().map((code, i) => ({ name: 'Guest ' + (i + 1), code })));
});
app.get('/api/crystal/me', requireCrystal, (req, res) => res.json(req.crystalUser));
app.post('/api/crystal/logout', (req, res) => { res.clearCookie(CRYSTAL_COOKIE, { path: '/' }); res.json({ ok: true }); });


// ---------------------------------------------------------------------------
// Crystal Springs CTS — levels and stages. Each episode + quiz is a STAGE; five
// stages make a LEVEL. All five stages of a level open together on its Monday
// (Brisbane) and can be played as fast as people like that week; the next level
// opens the following Monday. Each stage: episode video, scenario, 5 timed
// multiple-choice questions (30s each, timed by the server), score, certificate.
// Leaderboards: one per stage and one per level (score, then total time).
// One go per person per stage. Answers live in data/crystalQuizzes.js and
// never leave the server. Per-question times are kept in the attempt's answers.
// ---------------------------------------------------------------------------
const fs = require('fs');
const crystalQuizzes = require('./data/crystalQuizzes').slice().sort((a, b) => a.id - b.id);
const CQ_PER_LEVEL = 5;
// The last stage of a level is the finale: its score counts double on the level board.
const cqWeight = q => (cqStageOf(q) === CQ_PER_LEVEL ? 2 : 1);
const CQ_MS = 30000, CQ_GRACE = 1500;
const cqToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Brisbane' });
const cqMonday = day => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
// Playing runs Monday to Friday (Brisbane). Weekends are closed; results and boards stay viewable.
const cqWeekend = () => { const d = new Date(cqToday() + 'T12:00:00Z').getUTCDay(); return d === 0 || d === 6; };
const cqLevelOf = q => Math.ceil(q.id / CQ_PER_LEVEL);
const cqStageOf = q => ((q.id - 1) % CQ_PER_LEVEL) + 1;
const cqAddDays = (day, n) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// Level 1 opens on the date the admin sets with "Start for staff" (nothing is on for staff until then).
// Each later level opens a week after the last unless set below (e.g. the SSKB Christmas break).
const CQ_LEVEL_OPENS = { 2: '2027-01-04' };
const CQ_NEVER = '9999-12-31';
const cqStart = { v: null }; // the staff start date, kept in the database (row '_setting:start')
const cqLevelStart = level => {
  if (!cqStart.v) return CQ_NEVER;
  if (level <= 1) return cqStart.v;
  return CQ_LEVEL_OPENS[level] || cqAddDays(cqLevelStart(level - 1), 7);
};
const cqLaunched = () => crystalQuizzes.filter(q => cqLevelStart(cqLevelOf(q)) <= cqToday());
// This week's level: every stage of it is playable from Monday to Friday.
const cqWeek = () => { const m = cqMonday(cqToday()); return cqLaunched().filter(q => cqLevelStart(cqLevelOf(q)) >= m); };
// The level the boards show by default: this week's, else the latest one that has opened.
const cqCurrentLevel = () => { const w = cqWeek(); if (w.length) return cqLevelOf(w[0]); const l = cqLaunched(); return l.length ? cqLevelOf(l[l.length - 1]) : null; };
// One person = one email. name_key holds the lowercase email (admin demo plays get an 'admin:' prefix).
const cqKey = req => (req.crystalUser.demo ? 'admin:' : '') + req.crystalUser.email;
const cqPlayable = req => (req.crystalUser.demo ? crystalQuizzes : cqWeek());
const cqById = id => crystalQuizzes.find(q => q.id === id);
const cqTeaserFile = id => path.join(__dirname, 'data', 'crystal', 'teaser-' + id + '.jpg');
// Crystal Springs CTS has its own separate Supabase project (not shared with anything else).
const crystalDb = createClient(process.env.SUPABASE_URL || 'http://localhost', process.env.SUPABASE_KEY || 'missing');
const cqTable = () => crystalDb.from('strata_crystal_attempts');
async function cqLoadStart() {
  try {
    const { data, error } = await cqTable().select('name').eq('name_key', '_setting:start').limit(1);
    if (!error) cqStart.v = data && data[0] && /^\d{4}-\d{2}-\d{2}$/.test(data[0].name) ? data[0].name : null;
  } catch (_) {}
}
async function cqSetStart(date) {
  await cqTable().delete().eq('name_key', '_setting:start');
  if (date) { const { error } = await cqTable().insert({ day: cqToday(), name: date, name_key: '_setting:start', quiz_id: 0 }); if (error) throw error; }
  cqStart.v = date || null;
}
cqLoadStart(); setInterval(cqLoadStart, 30000);
const cqWrap = fn => async (req, res) => {
  try { await fn(req, res); }
  catch (e) { console.error('crystal:', e.message || e); res.status(500).json({ error: 'Something went wrong. Try again. [' + String((e && e.message) || e).slice(0, 120) + ']' }); }
};
// All of this person's attempts at this week's quizzes.
async function cqMine(req) {
  const ids = cqPlayable(req).map(q => q.id);
  if (!ids.length) return [];
  const { data, error } = await cqTable().select('*').eq('name_key', cqKey(req)).in('quiz_id', ids);
  if (error) throw error;
  return data;
}
// The attempt in progress: one already started, otherwise the one most recently opened.
function cqOpen(list) {
  const open = list.filter(a => !a.finished_at);
  return open.find(a => a.started_at) || open.sort((a, b) => (a.watch_at < b.watch_at ? 1 : -1))[0] || null;
}
async function cqCtx(req) {
  const list = await cqMine(req);
  const att = cqOpen(list);
  return { list, att, quiz: att ? cqById(att.quiz_id) : null };
}
async function cqSave(id, patch) {
  const { error } = await cqTable().update(patch).eq('id', id);
  if (error) throw error;
}
// Questions whose time ran out while the player was away count as wrong.
async function cqExpire(att, quiz) {
  const now = Date.now();
  let changed = false;
  while (att.q_index < quiz.questions.length && att.q_shown_at && now - new Date(att.q_shown_at).getTime() > CQ_MS + CQ_GRACE) {
    att.answers = att.answers.concat([{ c: null, ms: CQ_MS }]);
    att.q_index += 1; att.q_shown_at = null; changed = true;
  }
  if (att.q_index >= quiz.questions.length && !att.finished_at) await cqFinish(att, quiz);
  else if (changed) await cqSave(att.id, { answers: att.answers, q_index: att.q_index, q_shown_at: att.q_shown_at });
}
async function cqFinish(att, quiz) {
  att.score = att.answers.reduce((n, a, i) => n + (a.c === quiz.questions[i].correct ? 1 : 0), 0);
  att.total_ms = att.answers.reduce((n, a) => n + (a.ms || 0), 0);
  att.finished_at = new Date().toISOString();
  await cqSave(att.id, { answers: att.answers, q_index: att.q_index, q_shown_at: null, score: att.score, total_ms: att.total_ms, finished_at: att.finished_at });
}

// One go only. If a player leaves a quiz part-way, it is scored as it stands: what they
// answered counts, everything else is wrong and costs the full 30 seconds. No retry.
async function cqForfeit(att, quiz) {
  const now = Date.now();
  if (att.q_index < quiz.questions.length && att.q_shown_at) {
    att.answers = att.answers.concat([{ c: null, ms: Math.min(now - new Date(att.q_shown_at).getTime(), CQ_MS) }]);
    att.q_index += 1; att.q_shown_at = null;
  }
  while (att.q_index < quiz.questions.length) { att.answers = att.answers.concat([{ c: null, ms: CQ_MS }]); att.q_index += 1; }
  await cqFinish(att, quiz);
}
async function cqForfeitOpen(req) {
  if (req.crystalUser.demo) return;
  const { data, error } = await cqTable().select('*').eq('name_key', cqKey(req)).not('started_at', 'is', null).is('finished_at', null);
  if (error) throw error;
  for (const att of data) { const quiz = cqById(att.quiz_id); if (quiz) await cqForfeit(att, quiz); }
}

app.get('/api/crystal/today', requireCrystal, cqWrap(async (req, res) => {
  await cqForfeitOpen(req);
  const list = await cqMine(req);
  const quizzes = cqPlayable(req);
  const levelNums = [...new Set(quizzes.map(cqLevelOf))].sort((a, b) => a - b);
  const levels = levelNums.map(L => ({
    level: L,
    start: cqLevelStart(L),
    stages: Array.from({ length: CQ_PER_LEVEL }, (_, i) => {
      const q = crystalQuizzes.find(x => cqLevelOf(x) === L && cqStageOf(x) === i + 1);
      const finale = i + 1 === CQ_PER_LEVEL;
      if (!q || !quizzes.includes(q)) return { stage: i + 1, coming: true, finale };
      const a = list.find(x => x.quiz_id === q.id);
      const state = !a ? 'new' : a.finished_at ? 'done' : a.started_at ? 'playing' : 'new';
      return { stage: i + 1, id: q.id, finale, state, score: a && a.finished_at ? a.score : null, total: q.questions.length };
    }),
  }));
  levels.forEach(l => { l.complete = l.stages.every(x => x.state === 'done'); });
  const nxt = crystalQuizzes.find(q => cqLevelStart(cqLevelOf(q)) > cqToday());
  const teaser = nxt && cqLevelStart(cqLevelOf(nxt)) !== CQ_NEVER && fs.existsSync(cqTeaserFile(nxt.id)) ? { id: nxt.id, launch: cqLevelStart(cqLevelOf(nxt)) } : null;
  const nOpen = cqLevelStart((levelNums.length ? Math.max(...levelNums) : 0) + 1);
  res.json({ levels, nextOpen: nOpen === CQ_NEVER ? null : nOpen, teaser, nextLaunch: nxt && cqLevelStart(cqLevelOf(nxt)) !== CQ_NEVER ? cqLevelStart(cqLevelOf(nxt)) : null, admin: !!req.crystalUser.admin, startDate: req.crystalUser.admin ? cqStart.v : undefined, demo: !!req.crystalUser.demo, weekend: cqWeekend() && !req.crystalUser.demo && !req.crystalUser.admin });
}));

app.get('/api/crystal/teaser/:id', requireCrystal, cqWrap(async (req, res) => {
  const q = cqById(Number(req.params.id));
  if (!q || cqLevelStart(cqLevelOf(q)) <= cqToday() || !fs.existsSync(cqTeaserFile(q.id))) return res.status(404).end();
  res.sendFile(cqTeaserFile(q.id));
}));

// The character who walks in and introduces the quiz (optional per quiz).
app.get('/api/crystal/intro', requireCrystal, cqWrap(async (req, res) => {
  const { att, quiz } = await cqCtx(req);
  if (!att || !quiz || !quiz.intro || !att.started_at) return res.status(403).json({ error: 'Not now.' });
  res.sendFile(path.join(__dirname, 'data', 'crystal', quiz.intro));
}));

app.get('/api/crystal/video', requireCrystal, cqWrap(async (req, res) => {
  const { att, quiz } = await cqCtx(req);
  if (!att || !quiz || !att.watch_at) return res.status(403).json({ error: 'Not now.' });
  res.sendFile(path.join(__dirname, 'data', 'crystal', quiz.video));
}));

app.post('/api/crystal/watch', requireCrystal, cqWrap(async (req, res) => {
  const quiz = (cqWeekend() && !req.crystalUser.demo ? [] : cqPlayable(req)).find(q => q.id === Number(req.body && req.body.quizId));
  if (!quiz) return res.status(404).json({ error: cqWeekend() ? 'Back Monday.' : 'That episode isn’t available.' });
  if (req.crystalUser.demo) { // demo mode: always a clean run
    const { error: de } = await cqTable().delete().eq('name_key', cqKey(req)).eq('quiz_id', quiz.id);
    if (de) throw de;
    const { error: de2 } = await cqTable().delete().eq('name_key', cqKey(req)).is('finished_at', null);
    if (de2) throw de2;
  }
  await cqForfeitOpen(req);
  const list = await cqMine(req);
  const mine = list.find(a => a.quiz_id === quiz.id);
  if (mine && mine.finished_at) return res.status(409).json({ error: 'You’ve already done that one.' });
  if (mine && mine.started_at) return res.json({ ok: true, resume: true });
  if (list.some(a => a.started_at && !a.finished_at && a.quiz_id !== quiz.id)) return res.status(409).json({ error: 'Finish your other quiz first.' });
  const now = new Date().toISOString();
  if (mine) await cqSave(mine.id, { watch_at: now });
  else {
    const { error } = await cqTable().insert({ day: cqToday(), name: req.crystalUser.name, name_key: cqKey(req), quiz_id: quiz.id, watch_at: now });
    if (error) throw error;
  }
  res.json({ ok: true });
}));

app.post('/api/crystal/start', requireCrystal, cqWrap(async (req, res) => {
  const { att, quiz } = await cqCtx(req);
  if (!att || !quiz) return res.status(409).json({ error: 'Not now.' });
  if (att.started_at) return res.json({ ok: true });
  if (!att.watch_at || Date.now() - new Date(att.watch_at).getTime() < (quiz.videoSeconds - 4) * 1000) return res.status(400).json({ error: 'Watch the whole episode first.' });
  await cqSave(att.id, { started_at: new Date().toISOString(), q_index: 0, q_shown_at: null });
  res.json({ ok: true });
}));

app.get('/api/crystal/peek-scenario', requireCrystal, cqWrap(async (req, res) => {
  const { att, quiz } = await cqCtx(req);
  if (!att || !quiz || !att.started_at) return res.status(409).json({ error: 'Not now.' });
  res.json({ scenario: quiz.scenario, intro: !!quiz.intro });
}));

app.get('/api/crystal/question', requireCrystal, cqWrap(async (req, res) => {
  const { att, quiz } = await cqCtx(req);
  if (!att || !quiz || !att.started_at) return res.status(409).json({ error: 'Not now.' });
  await cqExpire(att, quiz);
  if (att.finished_at) return res.json({ done: true });
  if (!att.q_shown_at) { att.q_shown_at = new Date().toISOString(); await cqSave(att.id, { q_shown_at: att.q_shown_at }); }
  const q = quiz.questions[att.q_index];
  const remaining = Math.max(0, CQ_MS - (Date.now() - new Date(att.q_shown_at).getTime()));
  res.json({ done: false, index: att.q_index, total: quiz.questions.length, scenario: quiz.scenario, q: q.q, options: q.options, remainingMs: remaining });
}));

app.post('/api/crystal/answer', requireCrystal, cqWrap(async (req, res) => {
  const { att, quiz } = await cqCtx(req);
  if (!att || !quiz || !att.started_at) return res.status(409).json({ error: 'Not now.' });
  await cqExpire(att, quiz);
  if (att.finished_at) return res.json({ done: true });
  if (!att.q_shown_at || Number(req.body && req.body.index) !== att.q_index) return res.status(409).json({ error: 'Out of step.' });
  const elapsed = Date.now() - new Date(att.q_shown_at).getTime();
  const c = Number(req.body.choice);
  const valid = Number.isInteger(c) && c >= 0 && c < quiz.questions[att.q_index].options.length && elapsed <= CQ_MS + CQ_GRACE;
  const right = quiz.questions[att.q_index].correct; // shown after each answer so people learn
  att.answers = att.answers.concat([{ c: valid ? c : null, ms: Math.min(elapsed, CQ_MS) }]);
  att.q_index += 1; att.q_shown_at = null;
  const fb = { right, picked: valid ? c : null };
  if (att.q_index >= quiz.questions.length) { await cqFinish(att, quiz); return res.json({ done: true, ...fb }); }
  await cqSave(att.id, { answers: att.answers, q_index: att.q_index, q_shown_at: null });
  res.json({ done: false, ...fb });
}));

// Boards for one level: a board for each stage, and a level board that adds up
// every stage a person has finished (score first, then total time).
async function cqBoards(me, wantLevel) {
  const open = [...new Set(cqLaunched().map(cqLevelOf))].sort((a, b) => a - b);
  const level = open.includes(wantLevel) ? wantLevel : cqCurrentLevel();
  if (!level) return { level: null, levels: open, stages: [], levelBoard: [] };
  const quizzes = crystalQuizzes.filter(q => cqLevelOf(q) === level);
  const { data, error } = await cqTable().select('name,name_key,quiz_id,score,total_ms').in('quiz_id', quizzes.map(q => q.id))
    .not('finished_at', 'is', null).not('name_key', 'like', 'admin:%').not('name_key', 'like', 'guest:%').limit(10000);
  if (error) throw error;
  const rank = (a, b) => b.score - a.score || a.totalMs - b.totalMs;
  const stages = quizzes.map(q => ({
    stage: cqStageOf(q), id: q.id,
    board: data.filter(r => r.quiz_id === q.id).map(r => ({ name: r.name, score: r.score, totalMs: r.total_ms, me: r.name_key === me })).sort(rank).slice(0, 100),
  }));
  const tot = {};
  for (const r of data) {
    const t = tot[r.name_key] || (tot[r.name_key] = { name: r.name, score: 0, totalMs: 0, stages: 0 });
    const wq = cqById(r.quiz_id);
    t.score += r.score * (wq ? cqWeight(wq) : 1); t.totalMs += r.total_ms; t.stages += 1;
  }
  const levelBoard = Object.keys(tot).map(k => ({ ...tot[k], me: k === me })).sort(rank).slice(0, 100);
  return { level, levels: open, stages, levelBoard };
}

// Admin only: who has played, newest first (for knowing who took part each day).
app.get('/api/crystal/players', requireCrystal, cqWrap(async (req, res) => {
  if (!req.crystalUser.admin) return res.status(403).json({ error: 'No.' });
  const { data, error } = await cqTable().select('name,name_key,quiz_id,day,score,finished_at,created_at').not('name_key', 'like', 'admin:%').not('name_key', 'like', '_setting:%')
    .order('created_at', { ascending: false }).limit(500);
  if (error) throw error;
  res.json(data.map(r => { const q = cqById(r.quiz_id); return { name: r.name, email: r.name_key, quizId: r.quiz_id, level: q ? cqLevelOf(q) : null, stage: q ? cqStageOf(q) : null, day: r.day, score: r.finished_at ? r.score : null }; }));
}));

// Admin only: set the day the first level opens for staff (or clear it).
app.post('/api/crystal/start-date', requireCrystal, cqWrap(async (req, res) => {
  if (!req.crystalUser.admin) return res.status(403).json({ error: 'No.' });
  const d = req.body && req.body.date ? String(req.body.date) : '';
  if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return res.status(400).json({ error: 'Bad date.' });
  await cqSetStart(d || null);
  res.json({ ok: true, startDate: cqStart.v });
}));

// Admin only: wipe one person's attempt at one stage so they can play it again.
app.post('/api/crystal/reset', requireCrystal, cqWrap(async (req, res) => {
  if (!req.crystalUser.admin) return res.status(403).json({ error: 'No.' });
  const email = String((req.body && req.body.email) || '').trim().toLowerCase();
  const quizId = Number(req.body && req.body.quizId);
  if (!email || !cqById(quizId) || email.startsWith('admin:')) return res.status(400).json({ error: 'Bad request.' });
  const { error } = await cqTable().delete().eq('name_key', email).eq('quiz_id', quizId);
  if (error) throw error;
  res.json({ ok: true });
}));

app.get('/api/crystal/board', requireCrystal, cqWrap(async (req, res) => {
  res.json(await cqBoards(req.crystalUser.email, Number(req.query.level)));
}));

app.get('/api/crystal/result', requireCrystal, cqWrap(async (req, res) => {
  const list = (await cqMine(req)).filter(a => a.finished_at);
  const want = Number(req.query.quiz);
  const att = want ? list.find(a => a.quiz_id === want) : list.sort((a, b) => (a.finished_at < b.finished_at ? 1 : -1))[0];
  if (!att) return res.status(409).json({ error: 'Finish the quiz first.' });
  const quiz = cqById(att.quiz_id);
  const b = await cqBoards(req.crystalUser.email, cqLevelOf(quiz));
  res.json({ name: att.name, day: att.day, level: cqLevelOf(quiz), stage: cqStageOf(quiz), score: att.score, total: quiz.questions.length, totalMs: att.total_ms, ...b });
}));

// Level certificate: only once every stage of the level has been finished.
app.get('/api/crystal/level-result', requireCrystal, cqWrap(async (req, res) => {
  const level = Number(req.query.level);
  const quizzes = crystalQuizzes.filter(q => cqLevelOf(q) === level);
  if (quizzes.length < CQ_PER_LEVEL) return res.status(409).json({ error: 'Not every stage is out yet.' });
  const done = (await cqMine(req)).filter(a => a.finished_at && quizzes.some(q => q.id === a.quiz_id));
  if (done.length < quizzes.length) return res.status(409).json({ error: 'Finish every stage first.' });
  const score = done.reduce((n, a) => n + a.score * cqWeight(cqById(a.quiz_id)), 0);
  const max = quizzes.reduce((n, q) => n + q.questions.length * cqWeight(q), 0);
  const totalMs = done.reduce((n, a) => n + (a.total_ms || 0), 0);
  const day = done.map(a => a.day).sort().pop();
  res.json({ kind: 'level', name: done[0].name, level, score, total: max, totalMs, day });
}));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Crystal Springs CTS on ' + PORT));
