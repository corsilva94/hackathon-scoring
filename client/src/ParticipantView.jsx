import { useState, useEffect } from 'react';
import socket from './socket';
import JoinPage from './pages/JoinPage';
import WaitPage from './pages/WaitPage';
import ScorePage from './pages/ScorePage';
import ResultsPage from './pages/ResultsPage';

function getScoredTeams() {
  try {
    return JSON.parse(localStorage.getItem('scoredTeams') || '[]');
  } catch {
    return [];
  }
}

function setScoredTeam(teamId) {
  const scored = getScoredTeams();
  if (!scored.includes(teamId)) {
    localStorage.setItem('scoredTeams', JSON.stringify([...scored, teamId]));
  }
}

export default function ParticipantView() {
  const [appState, setAppState] = useState(null);
  const [participant, setParticipant] = useState(() => {
    try {
      const saved = localStorage.getItem('participant');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [scoredTeams, setScoredTeams] = useState(getScoredTeams);

  useEffect(() => {
    socket.on('state:sync', (state) => {
      setAppState(state);
    });

    socket.on('scoring:opened', ({ team, teamId }) => {
      setAppState((prev) => ({ ...prev, activeTeamId: teamId }));
    });

    socket.on('scoring:closed', () => {
      setAppState((prev) => ({ ...prev, activeTeamId: null }));
    });

    socket.on('results:revealed', ({ results }) => {
      setAppState((prev) => ({ ...prev, resultsRevealed: true, results }));
    });

    socket.on('results:hidden', () => {
      setAppState((prev) => ({ ...prev, resultsRevealed: false, results: null }));
    });

    socket.on('teams:updated', (teams) => {
      setAppState((prev) => ({ ...prev, teams }));
    });

    return () => {
      socket.off('state:sync');
      socket.off('scoring:opened');
      socket.off('scoring:closed');
      socket.off('results:revealed');
      socket.off('results:hidden');
      socket.off('teams:updated');
    };
  }, []);

  if (!appState) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400 text-lg animate-pulse">Connecting...</div>
      </div>
    );
  }

  if (appState.resultsRevealed && appState.results) {
    return <ResultsPage results={appState.results} />;
  }

  if (!participant) {
    return (
      <JoinPage
        teams={appState.teams}
        onJoin={(p) => {
          localStorage.setItem('participant', JSON.stringify(p));
          setParticipant(p);
        }}
      />
    );
  }

  const activeTeam = appState.teams?.find((t) => t.id === appState.activeTeamId);
  const isOwnTeam = participant.teamId === appState.activeTeamId;
  const hasScored = scoredTeams.includes(appState.activeTeamId);

  if (appState.activeTeamId && activeTeam && !isOwnTeam && !hasScored) {
    return (
      <ScorePage
        team={activeTeam}
        participant={participant}
        onScored={() => {
          setScoredTeam(appState.activeTeamId);
          setScoredTeams(getScoredTeams());
        }}
      />
    );
  }

  return (
    <WaitPage
      participant={participant}
      activeTeam={activeTeam}
      isOwnTeam={isOwnTeam}
      hasScored={hasScored}
      onLeave={() => {
        localStorage.removeItem('participant');
        localStorage.removeItem('scoredTeams');
        setParticipant(null);
        setScoredTeams([]);
      }}
    />
  );
}
