const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const os = require('os');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin';

const state = {
  teams: [],
  participants: [],
  scores: [],
  activeTeamId: null,
  resultsRevealed: false,
};

function computeResults() {
  const CATS = ['problemClarity', 'workingSolution', 'businessImpact', 'wowFactor'];
  return state.teams
    .map((team) => {
      const teamScores = state.scores.filter((s) => s.teamId === team.id);
      if (teamScores.length === 0) {
        return {
          team,
          averages: { problemClarity: 0, workingSolution: 0, businessImpact: 0, wowFactor: 0 },
          overall: 0,
          count: 0,
        };
      }
      const averages = {};
      for (const cat of CATS) {
        averages[cat] = teamScores.reduce((sum, s) => sum + s.ratings[cat], 0) / teamScores.length;
      }
      const overall = Object.values(averages).reduce((a, b) => a + b, 0) / CATS.length;
      return { team, averages, overall, count: teamScores.length };
    })
    .sort((a, b) => b.overall - a.overall);
}

function getScoreCounts() {
  const counts = {};
  for (const team of state.teams) {
    counts[team.id] = state.scores.filter((s) => s.teamId === team.id).length;
  }
  return counts;
}

io.on('connection', (socket) => {
  socket.emit('state:sync', {
    teams: state.teams,
    participants: state.participants.map((p) => ({ id: p.id, name: p.name, teamId: p.teamId })),
    activeTeamId: state.activeTeamId,
    resultsRevealed: state.resultsRevealed,
    results: state.resultsRevealed ? computeResults() : null,
    scoreCounts: getScoreCounts(),
  });

  socket.on('participant:register', ({ name, teamId }, cb) => {
    if (!name || !teamId) return cb({ error: 'Name and team are required' });
    const trimmed = name.trim();
    const existing = state.participants.find(
      (p) => p.name.toLowerCase() === trimmed.toLowerCase() && p.teamId === teamId
    );
    if (existing) return cb({ participantId: existing.id });
    const participant = { id: uuidv4(), name: trimmed, teamId };
    state.participants.push(participant);
    io.emit('participants:updated', state.participants.map((p) => ({ id: p.id, name: p.name, teamId: p.teamId })));
    cb({ participantId: participant.id });
  });

  socket.on('score:submit', ({ participantId, teamId, ratings }, cb) => {
    const participant = state.participants.find((p) => p.id === participantId);
    if (!participant) return cb && cb({ error: 'Participant not found' });
    if (participant.teamId === teamId) return cb && cb({ error: 'Cannot score your own team' });
    if (state.activeTeamId !== teamId) return cb && cb({ error: 'Scoring is not open for this team' });
    const alreadyScored = state.scores.find((s) => s.participantId === participantId && s.teamId === teamId);
    if (alreadyScored) return cb && cb({ error: 'Already scored this team' });

    const CATS = ['problemClarity', 'workingSolution', 'businessImpact', 'wowFactor'];
    for (const cat of CATS) {
      const val = ratings[cat];
      if (!Number.isInteger(val) || val < 1 || val > 5) {
        return cb && cb({ error: `Invalid rating for ${cat}` });
      }
    }

    state.scores.push({ participantId, teamId, ratings });
    io.emit('scores:updated', { teamId, counts: getScoreCounts() });
    cb && cb({ success: true });
  });

  socket.on('admin:addTeam', ({ name, password }, cb) => {
    if (password !== ADMIN_PASSWORD) return cb({ error: 'Invalid password' });
    if (!name || !name.trim()) return cb({ error: 'Team name is required' });
    const team = { id: uuidv4(), name: name.trim() };
    state.teams.push(team);
    io.emit('teams:updated', state.teams);
    io.emit('scoreCounts:updated', getScoreCounts());
    cb({ success: true, team });
  });

  socket.on('admin:removeTeam', ({ teamId, password }, cb) => {
    if (password !== ADMIN_PASSWORD) return cb({ error: 'Invalid password' });
    state.teams = state.teams.filter((t) => t.id !== teamId);
    state.scores = state.scores.filter((s) => s.teamId !== teamId);
    if (state.activeTeamId === teamId) state.activeTeamId = null;
    io.emit('teams:updated', state.teams);
    io.emit('scoring:closed');
    io.emit('scoreCounts:updated', getScoreCounts());
    cb({ success: true });
  });

  socket.on('admin:openScoring', ({ teamId, password }, cb) => {
    if (password !== ADMIN_PASSWORD) return cb({ error: 'Invalid password' });
    const team = state.teams.find((t) => t.id === teamId);
    if (!team) return cb({ error: 'Team not found' });
    state.activeTeamId = teamId;
    io.emit('scoring:opened', { team, teamId });
    cb({ success: true });
  });

  socket.on('admin:closeScoring', ({ password }, cb) => {
    if (password !== ADMIN_PASSWORD) return cb({ error: 'Invalid password' });
    state.activeTeamId = null;
    io.emit('scoring:closed');
    cb({ success: true });
  });

  socket.on('admin:getResults', ({ password }, cb) => {
    if (password !== ADMIN_PASSWORD) return cb({ error: 'Invalid password' });
    cb({ success: true, results: computeResults() });
  });

  socket.on('admin:reveal', ({ password }, cb) => {
    if (password !== ADMIN_PASSWORD) return cb({ error: 'Invalid password' });
    state.resultsRevealed = true;
    const results = computeResults();
    io.emit('results:revealed', { results });
    cb({ success: true, results });
  });

  socket.on('admin:hideResults', ({ password }, cb) => {
    if (password !== ADMIN_PASSWORD) return cb({ error: 'Invalid password' });
    state.resultsRevealed = false;
    io.emit('results:hidden');
    cb({ success: true });
  });

  socket.on('admin:reset', ({ password }, cb) => {
    if (password !== ADMIN_PASSWORD) return cb({ error: 'Invalid password' });
    state.teams = [];
    state.participants = [];
    state.scores = [];
    state.activeTeamId = null;
    state.resultsRevealed = false;
    io.emit('state:sync', {
      teams: [],
      participants: [],
      activeTeamId: null,
      resultsRevealed: false,
      results: null,
      scoreCounts: {},
    });
    cb({ success: true });
  });
});

// Serve client in production
const clientDist = path.join(__dirname, '../client/dist');
app.use(express.static(clientDist));
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`\nHackathon Scoring Server running!\n`);
  console.log(`  Local:   http://localhost:${PORT}`);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`  Network: http://${net.address}:${PORT}  <-- share this with participants`);
      }
    }
  }
  console.log(`\n  Admin:   http://localhost:${PORT}/admin`);
  console.log(`  Password: ${ADMIN_PASSWORD}\n`);
});
