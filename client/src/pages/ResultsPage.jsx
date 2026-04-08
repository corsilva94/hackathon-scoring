const CATS = [
  { key: 'problemClarity', label: 'Problem Clarity' },
  { key: 'workingSolution', label: 'Working Solution' },
  { key: 'businessImpact', label: 'Business Impact' },
  { key: 'wowFactor', label: 'Wow Factor' },
];

const MEDALS = ['🥇', '🥈', '🥉'];

function Bar({ value, max = 5 }) {
  const pct = (value / max) * 100;
  return (
    <div className="w-full bg-gray-800 rounded-full h-1.5 overflow-hidden">
      <div
        className="h-1.5 rounded-full bg-violet-500 transition-all duration-700"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function ResultsPage({ results }) {
  if (!results || results.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400">No results yet.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-start p-4 pt-8">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🏆</div>
          <h1 className="text-3xl font-bold text-white">Final Results</h1>
          <p className="text-gray-400 mt-1">AI Hackathon Rankings</p>
        </div>

        <div className="space-y-4">
          {results.map((entry, idx) => (
            <div
              key={entry.team.id}
              className={`rounded-2xl p-5 border ${
                idx === 0
                  ? 'bg-gradient-to-br from-yellow-950/60 to-gray-900 border-yellow-700/40'
                  : idx === 1
                  ? 'bg-gradient-to-br from-gray-800/60 to-gray-900 border-gray-600/40'
                  : idx === 2
                  ? 'bg-gradient-to-br from-orange-950/40 to-gray-900 border-orange-800/30'
                  : 'bg-gray-900 border-gray-800'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{MEDALS[idx] || `#${idx + 1}`}</span>
                  <div>
                    <h2 className="font-bold text-white text-lg leading-tight">{entry.team.name}</h2>
                    <p className="text-gray-500 text-xs">{entry.count} vote{entry.count !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">{entry.overall.toFixed(2)}</div>
                  <div className="text-gray-500 text-xs">/ 5.00</div>
                </div>
              </div>

              <div className="space-y-2">
                {CATS.map((cat) => (
                  <div key={cat.key} className="flex items-center gap-3">
                    <span className="text-gray-400 text-xs w-32 shrink-0">{cat.label}</span>
                    <Bar value={entry.averages[cat.key]} />
                    <span className="text-gray-300 text-xs w-8 text-right shrink-0">
                      {entry.averages[cat.key].toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <p className="text-center text-gray-600 text-xs mt-6">
          Congrats to all teams!
        </p>
      </div>
    </div>
  );
}
