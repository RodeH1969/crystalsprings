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
  if (!p.n || !p.x || p.x < Date.now()) return null;
  return { name: p.n };
}
function requireCrystal(req, res, next) {
  const u = crystalReadCookie(req);
  if (!u) return res.status(401).json({ error: 'Not signed in.' });
  req.crystalUser = { name: u.name };
  next();
}
const crystalTries = new Map(); // ip -> [timestamps]; 8 tries per 10 minutes


app.post('/api/crystal/login', (req, res) => {
  if (!CRYSTAL_PASSWORD) return res.status(500).json({ error: 'Sign-in is not set up yet.' });
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '?';
  const now = Date.now();
  const tries = (crystalTries.get(ip) || []).filter(t => now - t < 600000);
  if (tries.length >= 8) return res.status(429).json({ error: 'Too many tries. Wait a few minutes.' });
  const name = String((req.body && req.body.name) || '').trim().replace(/\s+/g, ' ').slice(0, 30);
  const password = String((req.body && req.body.password) || '');
  if (!name) return res.status(400).json({ error: 'Pop your name in.' });
  const a = crypto.createHash('sha256').update(password).digest();
  const b = crypto.createHash('sha256').update(CRYSTAL_PASSWORD).digest();
  if (!crypto.timingSafeEqual(a, b)) {
    tries.push(now); crystalTries.set(ip, tries);
    return res.status(401).json({ error: 'Wrong password.' });
  }
  const payload = Buffer.from(JSON.stringify({ n: name, x: now + CRYSTAL_DAYS * 86400000 })).toString('base64url');
  res.cookie(CRYSTAL_COOKIE, payload + '.' + crystalSign(payload), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax',
    maxAge: CRYSTAL_DAYS * 86400000, path: '/',
  });
  res.json({ ok: true, name });
});

app.get('/api/crystal/me', requireCrystal, (req, res) => res.json(req.crystalUser));
app.post('/api/crystal/logout', (req, res) => { res.clearCookie(CRYSTAL_COOKIE, { path: '/' }); res.json({ ok: true }); });


// ---------------------------------------------------------------------------
// Crystal Springs CTS — daily play. Episode video, scenario, 5 timed
// multiple-choice questions (20s each, timed by the server), score,
// certificate, leaderboard. One go per name per Brisbane day. No right/wrong
// feedback is ever sent back during the quiz. Answers live in
// data/crystalQuizzes.js and never leave the server.
// ---------------------------------------------------------------------------
const crystalQuizzes = require('./data/crystalQuizzes');
const CQ_MS = 20000, CQ_GRACE = 1500;
const cqToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Brisbane' });
const cqQuiz = () => crystalQuizzes.filter(q => q.launch <= cqToday()).sort((a, b) => (a.launch < b.launch ? 1 : -1))[0] || null;
const crystalDb = createClient(process.env.SUPABASE_URL || 'http://localhost', process.env.SUPABASE_KEY || 'missing');
const cqTable = () => crystalDb.from('strata_crystal_attempts');
const cqWrap = fn => async (req, res) => {
  try { await fn(req, res); }
  catch (e) { console.error('crystal:', e.message || e); res.status(500).json({ error: 'Something went wrong. Try again. [' + String((e && e.message) || e).slice(0, 120) + ']' }); }
};
async function cqAttempt(req) {
  const { data, error } = await cqTable().select('*').eq('day', cqToday()).eq('name_key', req.crystalUser.name.toLowerCase()).maybeSingle();
  if (error) throw error;
  return data;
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

app.get('/api/crystal/today', requireCrystal, cqWrap(async (req, res) => {
  const quiz = cqQuiz();
  if (!quiz) return res.json({ quiz: false });
  const att = await cqAttempt(req);
  const state = !att ? 'new' : att.finished_at ? 'done' : att.started_at ? 'playing' : 'new';
  res.json({ quiz: true, state, videoSeconds: quiz.videoSeconds });
}));

app.get('/api/crystal/video', requireCrystal, cqWrap(async (req, res) => {
  const quiz = cqQuiz();
  const att = quiz && await cqAttempt(req);
  if (!quiz || !att || !att.watch_at || att.finished_at) return res.status(403).json({ error: 'Not now.' });
  res.sendFile(path.join(__dirname, 'data', 'crystal', quiz.video));
}));

app.post('/api/crystal/watch', requireCrystal, cqWrap(async (req, res) => {
  const quiz = cqQuiz();
  if (!quiz) return res.status(404).json({ error: 'Nothing on today.' });
  let att = await cqAttempt(req);
  if (att && att.finished_at) return res.status(409).json({ error: 'You’ve had your go today. Back tomorrow.' });
  if (att && att.started_at) return res.json({ ok: true, resume: true });
  if (att) await cqSave(att.id, { watch_at: new Date().toISOString() });
  else {
    const { error } = await cqTable().insert({ day: cqToday(), name: req.crystalUser.name, name_key: req.crystalUser.name.toLowerCase(), quiz_id: quiz.id, watch_at: new Date().toISOString() });
    if (error) throw error;
  }
  res.json({ ok: true });
}));

app.post('/api/crystal/start', requireCrystal, cqWrap(async (req, res) => {
  const quiz = cqQuiz();
  const att = quiz && await cqAttempt(req);
  if (!att || att.finished_at) return res.status(409).json({ error: 'Not now.' });
  if (att.started_at) return res.json({ ok: true });
  if (!att.watch_at || Date.now() - new Date(att.watch_at).getTime() < (quiz.videoSeconds - 4) * 1000) return res.status(400).json({ error: 'Watch the whole episode first.' });
  await cqSave(att.id, { started_at: new Date().toISOString(), q_index: 0, q_shown_at: null });
  res.json({ ok: true });
}));

app.get('/api/crystal/peek-scenario', requireCrystal, cqWrap(async (req, res) => {
  const quiz = cqQuiz();
  const att = quiz && await cqAttempt(req);
  if (!att || !att.started_at || att.finished_at) return res.status(409).json({ error: 'Not now.' });
  res.json({ scenario: quiz.scenario });
}));

app.get('/api/crystal/question', requireCrystal, cqWrap(async (req, res) => {
  const quiz = cqQuiz();
  const att = quiz && await cqAttempt(req);
  if (!att || !att.started_at) return res.status(409).json({ error: 'Not now.' });
  await cqExpire(att, quiz);
  if (att.finished_at) return res.json({ done: true });
  if (!att.q_shown_at) { att.q_shown_at = new Date().toISOString(); await cqSave(att.id, { q_shown_at: att.q_shown_at }); }
  const q = quiz.questions[att.q_index];
  const remaining = Math.max(0, CQ_MS - (Date.now() - new Date(att.q_shown_at).getTime()));
  res.json({ done: false, index: att.q_index, total: quiz.questions.length, scenario: quiz.scenario, q: q.q, options: q.options, remainingMs: remaining });
}));

app.post('/api/crystal/answer', requireCrystal, cqWrap(async (req, res) => {
  const quiz = cqQuiz();
  const att = quiz && await cqAttempt(req);
  if (!att || !att.started_at || att.finished_at) return res.status(409).json({ error: 'Not now.' });
  await cqExpire(att, quiz);
  if (att.finished_at) return res.json({ done: true });
  if (!att.q_shown_at || Number(req.body && req.body.index) !== att.q_index) return res.status(409).json({ error: 'Out of step.' });
  const elapsed = Date.now() - new Date(att.q_shown_at).getTime();
  const c = Number(req.body.choice);
  const valid = Number.isInteger(c) && c >= 0 && c < quiz.questions[att.q_index].options.length && elapsed <= CQ_MS + CQ_GRACE;
  att.answers = att.answers.concat([{ c: valid ? c : null, ms: Math.min(elapsed, CQ_MS) }]);
  att.q_index += 1; att.q_shown_at = null;
  if (att.q_index >= quiz.questions.length) { await cqFinish(att, quiz); return res.json({ done: true }); }
  await cqSave(att.id, { answers: att.answers, q_index: att.q_index, q_shown_at: null });
  res.json({ done: false });
}));

async function cqBoards(day, me) {
  const { data, error } = await cqTable().select('name,score,total_ms').eq('day', day).not('finished_at', 'is', null)
    .order('score', { ascending: false }).order('total_ms', { ascending: true }).limit(100);
  if (error) throw error;
  // Week = Monday to Sunday (Brisbane). Totals of correct answers, then fastest total time.
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  const monday = d.toISOString().slice(0, 10);
  const wk = await cqTable().select('name,name_key,score,total_ms').gte('day', monday).lte('day', day).not('finished_at', 'is', null).limit(5000);
  if (wk.error) throw wk.error;
  const tot = {};
  for (const r of wk.data) {
    const t = tot[r.name_key] || (tot[r.name_key] = { name: r.name, score: 0, totalMs: 0, days: 0 });
    t.score += r.score; t.totalMs += r.total_ms; t.days += 1;
  }
  const week = Object.keys(tot).map(k => ({ ...tot[k], me: k === me }))
    .sort((a, b) => b.score - a.score || a.totalMs - b.totalMs).slice(0, 100);
  return { board: data.map(r => ({ name: r.name, score: r.score, totalMs: r.total_ms, me: r.name.toLowerCase() === me })), week };
}

app.get('/api/crystal/board', requireCrystal, cqWrap(async (req, res) => {
  res.json(await cqBoards(cqToday(), req.crystalUser.name.toLowerCase()));
}));

app.get('/api/crystal/result', requireCrystal, cqWrap(async (req, res) => {
  const att = await cqAttempt(req);
  if (!att || !att.finished_at) return res.status(409).json({ error: 'Finish the quiz first.' });
  const b = await cqBoards(att.day, req.crystalUser.name.toLowerCase());
  res.json({ name: att.name, day: att.day, score: att.score, total: 5, totalMs: att.total_ms, ...b });
}));



const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Crystal Springs CTS on ' + PORT));
