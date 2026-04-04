const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ── Helper: read/write JSON files ─────────────────────────────────────────
function readJson(file) { try { return JSON.parse(fs.readFileSync(file,'utf8')); } catch { return {}; } }
function writeJson(file, data) { try { fs.writeFileSync(file, JSON.stringify(data)); } catch {} }

const LEAGUES_FILE = path.join(__dirname, 'leagues.json');
const SEASON_FILE  = path.join(__dirname, 'season_stats.json');
const PREFS_FILE   = path.join(__dirname, 'user_prefs.json');
const SCORES_FILE  = path.join(__dirname, 'match_scores.json');

// ── League endpoints ──────────────────────────────────────────────────────
app.post('/api/league/:code', (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const lg = req.body;
    if (!lg || !lg.code) return res.status(400).json({ error: 'Invalid league data' });
    const all = readJson(LEAGUES_FILE);
    const existing = all[code];
    if (existing && existing.teams) {
      const merged = [...existing.teams];
      (lg.teams || []).forEach(t => {
        const idx = merged.findIndex(e => e.ownerName === t.ownerName);
        if (idx >= 0) merged[idx] = t; else merged.push(t);
      });
      lg.teams = merged;
    }
    all[code] = lg;
    writeJson(LEAGUES_FILE, all);
    res.json({ ok: true, teams: lg.teams ? lg.teams.length : 0 });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/league/:code', (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const all = readJson(LEAGUES_FILE);
    const lg = all[code];
    if (!lg) return res.status(404).json({ error: 'League not found' });
    res.json(lg);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── User prefs ────────────────────────────────────────────────────────────
app.post('/api/prefs/:key', (req, res) => {
  try { const all=readJson(PREFS_FILE); all[req.params.key]=req.body; writeJson(PREFS_FILE,all); res.json({ok:true}); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.get('/api/prefs/:key', (req, res) => {
  try { const all=readJson(PREFS_FILE); res.json(all[req.params.key]||null); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ── Season stats ──────────────────────────────────────────────────────────
app.get('/api/season/:leagueCode', (req, res) => {
  try { const all=readJson(SEASON_FILE); res.json(all[req.params.leagueCode]||{players:{},knownMatches:{}}); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.post('/api/season/:leagueCode', (req, res) => {
  try { const all=readJson(SEASON_FILE); all[req.params.leagueCode]=req.body; writeJson(SEASON_FILE,all); res.json({ok:true}); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ── Match scores ──────────────────────────────────────────────────────────
app.post('/api/scores/:leagueCode', (req, res) => {
  try {
    const all = readJson(SCORES_FILE);
    all[req.params.leagueCode] = { players:req.body.players, matchStatus:req.body.matchStatus, score:req.body.score, updatedAt:Date.now() };
    writeJson(SCORES_FILE, all);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.get('/api/scores/:leagueCode', (req, res) => {
  try { const all=readJson(SCORES_FILE); res.json(all[req.params.leagueCode]||null); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// ── CricAPI scorecard — real cricket data, no AI token limits ────────────
const TEAM_MAP = {
  RCB:["Royal Challengers","Royal Challengers Bengaluru","Royal Challengers Bangalore"],
  SRH:["Sunrisers Hyderabad"],
  MI: ["Mumbai Indians"],
  KKR:["Kolkata Knight Riders"],
  CSK:["Chennai Super Kings"],
  RR: ["Rajasthan Royals"],
  GT: ["Gujarat Titans"],
  PBKS:["Punjab Kings","Kings XI Punjab"],
  DC: ["Delhi Capitals","Delhi Daredevils"],
  LSG:["Lucknow Super Giants"],
};
function matchesTeam(name, code) {
  return (TEAM_MAP[code]||[]).some(t => name.toLowerCase().includes(t.toLowerCase()));
}

app.get('/api/cricapi/score', async (req, res) => {
  try {
    const KEY = process.env.CRICAPI_KEY || '';
    if (!KEY) return res.status(500).json({ error: 'CRICAPI_KEY not set in Replit Secrets' });

    const { t1, t2 } = req.query;
    const BASE = 'https://api.cricapi.com/v1';

    // Step 1: find the match
    const mRes = await fetch(`${BASE}/currentMatches?apikey=${KEY}&offset=0`);
    const mData = await mRes.json();
    if (mData.status !== 'success') return res.status(502).json({ error: 'CricAPI: '+mData.status, info: mData.info });

    const matches = mData.data || [];
    let found = matches.find(m => {
      const n = m.name || '';
      return (matchesTeam(n,t1) && matchesTeam(n,t2)) || (matchesTeam(n,t2) && matchesTeam(n,t1));
    });
    if (!found) {
      found = matches.find(m => m.matchType==='t20' && (m.name||'').toLowerCase().includes('indian premier') &&
        (matchesTeam(m.name||'',t1) || matchesTeam(m.name||'',t2)));
    }
    if (!found) {
      return res.json({ matchStatus:'Not Started', score:'', players:{},
        info:'Match not found', available: matches.filter(m=>m.matchType==='t20').map(m=>m.name).slice(0,8) });
    }

    // Step 2: fetch scorecard
    const scRes = await fetch(`${BASE}/match_scorecard?apikey=${KEY}&id=${found.id}`);
    const scData = await scRes.json();
    if (scData.status !== 'success') return res.status(502).json({ error: 'Scorecard error: '+scData.status });

    const info = scData.data;
    const scorecard = info?.scorecard || [];

    // Match status
    const rawStatus = info?.status || found.status || '';
    let matchStatus = 'Not Started';
    if (/won/i.test(rawStatus)||/result/i.test(rawStatus)) matchStatus = 'Complete';
    else if (/live|progress/i.test(rawStatus)||info?.matchStarted) matchStatus = 'Live';
    else if (/innings break/i.test(rawStatus)) matchStatus = 'Innings Break';
    else if (scorecard.length > 0) matchStatus = 'Live';

    // Score string
    const scoreArr = info?.score || [];
    const score = scoreArr.map(s => {
      const team = (s.inning||'').replace(/ Inning \d$/,'');
      return `${team} ${s.r}/${s.w} (${s.o})`;
    }).join(' | ') || info?.status || '';

    // Build player stats
    const players = {};
    for (const inn of scorecard) {
      for (const b of (inn.batting||[])) {
        const name = b.batsman?.name || ''; if (!name) continue;
        const ex = players[name] || {};
        players[name] = { ...ex, r:b.r??0, b:b.b??0, '4s':b['4s']??0, '6s':b['6s']??0,
          sr:b.sr??0, out: b.dismissal && b.dismissal!=='not out' && b.dismissal!=='',
          ov:ex.ov??0, w:ex.w??0, eco:ex.eco??0, m:ex.m??0, lb:ex.lb??0, ct:ex.ct??0, st:ex.st??0 };
        const dis = (b.dismissal||'').toLowerCase();
        if ((dis==='lbw'||dis==='bowled') && b.bowler?.name) {
          const bp = players[b.bowler.name] || {};
          players[b.bowler.name] = { ...bp, lb:(bp.lb||0)+1 };
        }
        if (dis.includes('catch') && b.catcher?.name) {
          const fp = players[b.catcher.name] || {};
          players[b.catcher.name] = { ...fp, ct:(fp.ct||0)+1 };
        }
        if (dis.includes('stump') && b.catcher?.name) {
          const fp = players[b.catcher.name] || {};
          players[b.catcher.name] = { ...fp, st:(fp.st||0)+1 };
        }
      }
      for (const bw of (inn.bowling||[])) {
        const name = bw.bowler?.name || ''; if (!name) continue;
        const ex = players[name] || {};
        players[name] = { ...ex, ov:bw.o??0, w:bw.w??0, eco:bw.eco??0, m:bw.m??0,
          r:ex.r??0, b:ex.b??0, '4s':ex['4s']??0, '6s':ex['6s']??0,
          sr:ex.sr??0, out:ex.out??false, lb:ex.lb??0, ct:ex.ct??0, st:ex.st??0 };
      }
    }

    res.json({ matchStatus, score, players, matchName: found.name, matchId: found.id });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── Anthropic API proxy ───────────────────────────────────────────────────
app.post('/api/messages', async (req, res) => {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY || (req.headers['x-api-key']) || '';
    if (!apiKey) return res.status(401).json({ error: { message: 'Missing API key' } });
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'web-search-2025-03-05',
      },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (e) { res.status(500).json({ error: { message: e.message } }); }
});

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('IPL Fantasy 2026 on :' + PORT));
