const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ── League file store — persists cross-device on Replit ────────────────
const LEAGUES_FILE = path.join(__dirname, 'leagues.json');
function readLeagues() {
  try { return JSON.parse(fs.readFileSync(LEAGUES_FILE, 'utf8')); }
  catch { return {}; }
}
function writeLeagues(data) {
  try { fs.writeFileSync(LEAGUES_FILE, JSON.stringify(data)); } catch {}
}

// Save league (any user who joins/updates calls this)
app.post('/api/league/:code', (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const lg = req.body;
    if (!lg || !lg.code) return res.status(400).json({ error: 'Invalid league data' });
    const all = readLeagues();
    // Merge teams: keep all existing teams, add/update new ones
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
    writeLeagues(all);
    res.json({ ok: true, teams: lg.teams.length });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Load league
app.get('/api/league/:code', (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const all = readLeagues();
    const lg = all[code];
    if (!lg) return res.status(404).json({ error: 'League not found' });
    res.json(lg);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── User prefs (teamName etc) — keyed by ownerName+leagueCode ────────────
const PREFS_FILE = path.join(__dirname, 'user_prefs.json');
function readPrefs() { try { return JSON.parse(fs.readFileSync(PREFS_FILE,'utf8')); } catch { return {}; } }
function writePrefs(d) { try { fs.writeFileSync(PREFS_FILE, JSON.stringify(d)); } catch {} }

app.post('/api/prefs/:key', (req, res) => {
  try { const all=readPrefs(); all[req.params.key]=req.body; writePrefs(all); res.json({ok:true}); }
  catch(e){ res.status(500).json({error:e.message}); }
});
app.get('/api/prefs/:key', (req, res) => {
  try { const all=readPrefs(); res.json(all[req.params.key]||null); }
  catch(e){ res.status(500).json({error:e.message}); }
});

// ── Season stats — per league, shared across all devices ──────────────
const SEASON_FILE = path.join(__dirname, 'season_stats.json');
function readSeason() {
  try { return JSON.parse(fs.readFileSync(SEASON_FILE, 'utf8')); }
  catch { return {}; }
}
function writeSeason(data) {
  try { fs.writeFileSync(SEASON_FILE, JSON.stringify(data)); } catch {}
}

app.get('/api/season/:leagueCode', (req, res) => {
  try {
    const all = readSeason();
    res.json(all[req.params.leagueCode] || {players:{}, knownMatches:{}});
  } catch(e) { res.status(500).json({error:e.message}); }
});

app.post('/api/season/:leagueCode', (req, res) => {
  try {
    const all = readSeason();
    all[req.params.leagueCode] = req.body;
    writeSeason(all);
    res.json({ok: true});
  } catch(e) { res.status(500).json({error:e.message}); }
});

// ── Match scores (pStats) — shared so all users see player points ─────────
const SCORES_FILE = require('path').join(__dirname, 'match_scores.json');
function readScores(){ try{return JSON.parse(require('fs').readFileSync(SCORES_FILE,'utf8'));}catch{return{};} }
function writeScores(d){ try{require('fs').writeFileSync(SCORES_FILE,JSON.stringify(d));}catch{} }

app.post('/api/scores/:leagueCode', (req,res)=>{
  try{
    const all=readScores();
    all[req.params.leagueCode]={players:req.body.players,matchStatus:req.body.matchStatus,score:req.body.score,updatedAt:Date.now()};
    writeScores(all);
    res.json({ok:true});
  }catch(e){res.status(500).json({error:e.message});}
});

app.get('/api/scores/:leagueCode', (req,res)=>{
  try{
    const all=readScores();
    res.json(all[req.params.leagueCode]||null);
  }catch(e){res.status(500).json({error:e.message});}
});

// Proxy Anthropic API — keeps API key server-side
app.post('/api/messages', async (req, res) => {
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY || '',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (e) {
    res.status(500).json({ error: { message: e.message } });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('IPL Fantasy 2026 running on :' + PORT));
