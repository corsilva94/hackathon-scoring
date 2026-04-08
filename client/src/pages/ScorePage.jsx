import { useState } from 'react';
import socket from '../socket';

const CATEGORIES = [
  {
    key: 'problemClarity',
    label: 'Problem Clarity',
    description: 'Did they clearly explain the workflow they were solving & why it matters?',
  },
  {
    key: 'workingSolution',
    label: 'Working Solution',
    description: 'Does their tool actually run and do what it was built to do?',
  },
  {
    key: 'businessImpact',
    label: 'Business Impact',
    description: 'How much time, effort, or cost could this realistically save?',
  },
  {
    key: 'wowFactor',
    label: 'Wow Factor',
    description: 'Did it surprise you? Would people actually want to use it?',
  },
];

function StarRating({ value, onChange }) {
  const [hovered, setHovered] = useState(0);

  return (
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = n <= (hovered || value);
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            onMouseEnter={() => setHovered(n)}
            onMouseLeave={() => setHovered(0)}
            className={`w-10 h-10 rounded-lg text-lg font-bold transition-all ${
              active
                ? 'bg-violet-600 text-white scale-105 shadow-lg shadow-violet-900'
                : 'bg-gray-800 text-gray-500 hover:bg-gray-700'
            }`}
          >
            {n}
          </button>
        );
      })}
    </div>
  );
}

export default function ScorePage({ team, participant, onScored }) {
  const [ratings, setRatings] = useState({
    problemClarity: 0,
    workingSolution: 0,
    businessImpact: 0,
    wowFactor: 0,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const allRated = Object.values(ratings).every((v) => v > 0);

  function handleSubmit(e) {
    e.preventDefault();
    if (!allRated) return setError('Please rate all 4 categories before submitting.');
    setSubmitting(true);
    setError('');
    socket.emit(
      'score:submit',
      { participantId: participant.id, teamId: team.id, ratings },
      (res) => {
        setSubmitting(false);
        if (res?.error) {
          setError(res.error);
        } else {
          onScored();
        }
      }
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-start p-4 pt-8">
      <div className="w-full max-w-lg">
        <div className="text-center mb-6">
          <p className="text-gray-500 text-sm uppercase tracking-widest font-medium mb-1">Now Scoring</p>
          <h1 className="text-3xl font-bold text-white">{team.name}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {CATEGORIES.map((cat) => (
            <div key={cat.key} className="bg-gray-900 rounded-xl p-5 border border-gray-800">
              <div className="mb-3">
                <h3 className="font-semibold text-white">{cat.label}</h3>
                <p className="text-gray-400 text-sm mt-0.5">{cat.description}</p>
              </div>
              <StarRating
                value={ratings[cat.key]}
                onChange={(val) => setRatings((r) => ({ ...r, [cat.key]: val }))}
              />
              {ratings[cat.key] > 0 && (
                <p className="text-xs text-gray-500 mt-2">
                  {['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'][ratings[cat.key]]}
                </p>
              )}
            </div>
          ))}

          {error && (
            <div className="bg-red-900/30 border border-red-800 rounded-lg px-4 py-3 text-red-300 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!allRated || submitting}
            className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl text-lg transition-colors"
          >
            {submitting ? 'Submitting...' : 'Submit Scores'}
          </button>

          {!allRated && (
            <p className="text-center text-gray-600 text-xs">
              Rate all 4 categories to submit ({Object.values(ratings).filter((v) => v > 0).length}/4)
            </p>
          )}
        </form>

        <p className="text-center text-gray-600 text-xs mt-4">
          Scoring as <span className="text-gray-400">{participant.name}</span>
        </p>
      </div>
    </div>
  );
}
