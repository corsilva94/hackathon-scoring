import { useState, useEffect } from 'react';
import socket from '../socket';
import ResultsPage from './ResultsPage';

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState('');

  const [teams, setTeams] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [activeTeamId, setActiveTeamId] = useState(null);
  const [resultsRevealed, setResultsRevealed] = useState(false);
  const [results, setResults] = useState(null);
  const [scoreCounts, setScoreCounts] = useState({});

  const [newTeamName, setNewTeamName] = useState('');
  const [addingTeam, setAddingTeam] = useState(false);
  const [teamError, setTeamError] = useState('');

  const [actionLoading, setActionLoading] = useState('');
  const [actionError, setActionError] = useState('');
  const [previewResults, setPreviewResults] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  useEffect(() => {
    socket.on('state:sync', (state) => {
      setTeams(state.teams || []);
      setParticipants(state.participants || []);
      setActiveTeamId(state.activeTeamId);
      setResultsRevealed(state.resultsRevealed);
      setResults(state.results);
      setScoreCounts(state.scoreCounts || {});
    });

    socket.on('teams:updated', (t) => setTeams(t));
    socket.on('participants:updated', (p) => setParticipants(p));
    socket.on('scoring:opened', ({ teamId }) => setActiveTeamId(teamId));
    socket.on('scoring:closed', () => setActiveTeamId(null));
    socket.on('results:revealed', ({ results: r }) => {
      setResultsRevealed(true);
      setResults(r);
    });
    socket.on('results:hidden', () => {
      setResultsRevealed(false);
      setResults(null);
    });
    socket.on('scores:updated', ({ counts }) => setScoreCounts(counts));

    return () => {
      socket.off('state:sync');
      socket.off('teams:updated');
      socket.off('participants:updated');
      socket.off('scoring:opened');
      socket.off('scoring:closed');
      socket.off('results:revealed');
      socket.off('results:hidden');
      socket.off('scores:updated');
    };
  }, []);

  function handleAuth(e) {
    e.preventDefault();
    // Test auth by attempting a no-op admin action
    socket.emit('admin:closeScoring', { password }, (res) => {
      if (res?.error === 'Invalid password') {
        setAuthError('Incorrect password.');
      } else {
        setAuthed(true);
      }
    });
  }

  function addTeam(e) {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    setAddingTeam(true);
    setTeamError('');
    socket.emit('admin:addTeam', { name: newTeamName.trim(), password }, (res) => {
      setAddingTeam(false);
      if (res?.error) {
        setTeamError(res.error);
      } else {
        setNewTeamName('');
      }
    });
  }

  function removeTeam(teamId) {
    if (!confirm('Remove this team? All their scores will be deleted.')) return;
    socket.emit('admin:removeTeam', { teamId, password }, (res) => {
      if (res?.error) setActionError(res.error);
    });
  }

  function openScoring(teamId) {
    setActionLoading(teamId);
    setActionError('');
    socket.emit('admin:openScoring', { teamId, password }, (res) => {
      setActionLoading('');
      if (res?.error) setActionError(res.error);
    });
  }

  function closeScoring() {
    setActionLoading('close');
    setActionError('');
    socket.emit('admin:closeScoring', { password }, (res) => {
      setActionLoading('');
      if (res?.error) setActionError(res.error);
    });
  }

  function revealResults() {
    if (!confirm('Reveal results to all participants? This will show the leaderboard to everyone.')) return;
    socket.emit('admin:reveal', { password }, (res) => {
      if (res?.error) setActionError(res.error);
    });
  }

  function hideResults() {
    socket.emit('admin:hideResults', { password }, (res) => {
      if (res?.error) setActionError(res.error);
    });
  }

  function resetAll() {
    if (!confirm('RESET everything? This deletes all teams, participants, and scores. Cannot be undone.')) return;
    socket.emit('admin:reset', { password }, (res) => {
      if (res?.error) setActionError(res.error);
    });
  }

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <div className="text-center mb-6">
            <div className="text-4xl mb-2">🔐</div>
            <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
          </div>
          <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
            <form onSubmit={handleAuth} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
                  autoFocus
                />
              </div>
              {authError && <p className="text-red-400 text-sm">{authError}</p>}
              <button
                type="submit"
                className="w-full bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2.5 rounded-lg transition-colors"
              >
                Enter
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const activeTeam = teams.find((t) => t.id === activeTeamId);

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6 pt-2">
          <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
          <span className="text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded">
            {participants.length} participant{participants.length !== 1 ? 's' : ''}
          </span>
        </div>

        {actionError && (
          <div className="bg-red-900/30 border border-red-800 rounded-lg px-4 py-3 text-red-300 text-sm mb-4">
            {actionError}
          </div>
        )}

        {/* Active Scoring Status */}
        <div className={`rounded-xl p-4 mb-5 border ${
          activeTeam
            ? 'bg-green-950/40 border-green-700/40'
            : 'bg-gray-900 border-gray-800'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider font-medium mb-0.5">Scoring Status</p>
              {activeTeam ? (
                <p className="text-white font-semibold">
                  Open for <span className="text-green-400">{activeTeam.name}</span>
                </p>
              ) : (
                <p className="text-gray-400">Scoring is closed</p>
              )}
            </div>
            {activeTeam && (
              <button
                onClick={closeScoring}
                disabled={actionLoading === 'close'}
                className="bg-gray-700 hover:bg-gray-600 text-white text-sm px-4 py-1.5 rounded-lg transition-colors disabled:opacity-50"
              >
                Close Scoring
              </button>
            )}
          </div>
        </div>

        {/* Teams */}
        <div className="bg-gray-900 rounded-xl border border-gray-800 mb-5">
          <div className="p-4 border-b border-gray-800">
            <h2 className="font-semibold text-white">Teams</h2>
          </div>

          {teams.length === 0 ? (
            <p className="text-gray-500 text-sm p-4">No teams yet. Add one below.</p>
          ) : (
            <div className="divide-y divide-gray-800">
              {teams.map((team) => {
                const count = scoreCounts[team.id] || 0;
                const isActive = team.id === activeTeamId;
                return (
                  <div key={team.id} className="flex items-center justify-between p-4 gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white truncate">{team.name}</p>
                      <p className="text-xs text-gray-500">
                        {count} score{count !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isActive ? (
                        <span className="text-xs bg-green-900/50 text-green-400 border border-green-800 px-2 py-1 rounded">
                          Active
                        </span>
                      ) : (
                        <button
                          onClick={() => openScoring(team.id)}
                          disabled={!!actionLoading}
                          className="text-sm bg-violet-700 hover:bg-violet-600 text-white px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {actionLoading === team.id ? 'Opening...' : 'Open Scoring'}
                        </button>
                      )}
                      <button
                        onClick={() => removeTeam(team.id)}
                        className="text-gray-600 hover:text-red-400 transition-colors p-1"
                        title="Remove team"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="p-4 border-t border-gray-800">
            <form onSubmit={addTeam} className="flex gap-2">
              <input
                type="text"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="Team name..."
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 text-sm"
                maxLength={60}
              />
              <button
                type="submit"
                disabled={addingTeam || !newTeamName.trim()}
                className="bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Add
              </button>
            </form>
            {teamError && <p className="text-red-400 text-xs mt-2">{teamError}</p>}
          </div>
        </div>

        {/* Results Section */}
        <div className="bg-gray-900 rounded-xl border border-gray-800 mb-5 p-4">
          <h2 className="font-semibold text-white mb-3">Results</h2>
          <div className="space-y-2">
            {!resultsRevealed && (
              <button
                onClick={() => {
                  setLoadingPreview(true);
                  socket.emit('admin:getResults', { password }, (res) => {
                    setLoadingPreview(false);
                    if (res?.error) setActionError(res.error);
                    else setPreviewResults(res.results);
                  });
                }}
                disabled={loadingPreview}
                className="w-full bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white py-2.5 rounded-lg font-medium transition-colors text-sm"
              >
                {loadingPreview ? 'Loading...' : 'Preview Scores (admin only)'}
              </button>
            )}
            {resultsRevealed ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-green-400 text-sm">
                  <span>Results are live — all participants can see the leaderboard.</span>
                </div>
                <button
                  onClick={hideResults}
                  className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2.5 rounded-lg font-medium transition-colors text-sm"
                >
                  Hide Results
                </button>
              </div>
            ) : (
              <button
                onClick={revealResults}
                className="w-full bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 text-white py-3 rounded-xl font-bold text-lg transition-all"
              >
                Reveal Results
              </button>
            )}
          </div>
        </div>

        {/* Results Preview for Admin */}
        {(previewResults || results) && (previewResults || results).length > 0 && (
          <div className="mb-5">
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="font-semibold text-white">
                {resultsRevealed ? 'Live Results' : 'Score Preview (only you can see this)'}
              </h2>
              {!resultsRevealed && previewResults && (
                <button
                  onClick={() => setPreviewResults(null)}
                  className="text-gray-500 hover:text-gray-300 text-xs transition-colors"
                >
                  Hide
                </button>
              )}
            </div>
            <ResultsPage results={previewResults || results} />
          </div>
        )}

        {/* Danger Zone */}
        <div className="bg-gray-900 rounded-xl border border-red-900/30 p-4">
          <h2 className="font-semibold text-red-400 mb-3">Danger Zone</h2>
          <button
            onClick={resetAll}
            className="w-full bg-red-950/50 hover:bg-red-900/50 border border-red-800 text-red-400 py-2.5 rounded-lg font-medium transition-colors text-sm"
          >
            Reset Everything
          </button>
        </div>
      </div>
    </div>
  );
}
