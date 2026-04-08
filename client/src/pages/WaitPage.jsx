export default function WaitPage({ participant, activeTeam, isOwnTeam, hasScored, onLeave }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md text-center">
        <div className="bg-gray-900 rounded-2xl p-8 border border-gray-800">
          {isOwnTeam && activeTeam ? (
            <>
              <div className="text-4xl mb-4">👀</div>
              <h2 className="text-xl font-bold text-white mb-2">Your Team is Up!</h2>
              <p className="text-gray-400">
                <span className="text-violet-400 font-semibold">{activeTeam.name}</span> is currently
                being scored. You can't vote for your own team — sit back and enjoy the demo!
              </p>
            </>
          ) : hasScored && activeTeam ? (
            <>
              <div className="text-4xl mb-4">✅</div>
              <h2 className="text-xl font-bold text-white mb-2">Score Submitted!</h2>
              <p className="text-gray-400">
                Thanks for scoring <span className="text-violet-400 font-semibold">{activeTeam.name}</span>.
                Waiting for the next demo...
              </p>
            </>
          ) : (
            <>
              <div className="text-4xl mb-4 animate-bounce">⏳</div>
              <h2 className="text-xl font-bold text-white mb-2">Waiting for Next Demo</h2>
              <p className="text-gray-400">
                The organizer will open scoring after the next team presents.
              </p>
            </>
          )}

          <div className="mt-6 pt-5 border-t border-gray-800 text-sm text-gray-500">
            Logged in as <span className="text-gray-300 font-medium">{participant.name}</span>
          </div>
        </div>

        <button
          onClick={onLeave}
          className="mt-4 text-gray-600 hover:text-gray-400 text-xs transition-colors"
        >
          Leave / Switch name
        </button>
      </div>
    </div>
  );
}
