//C:\AW_Fixture_Application\aw-fixture-app\src\app\seed\[count]\components\FixtureBracket.tsx
'use client';
import React from 'react';
import { Fixture, Match } from '../utils/fixtureUtils';

function renderBracket(bracket: Match[][], name: string, color: string) {
  return (
    <div className="mb-8">
      <h4 className={`font-bold text-lg mb-2 text-${color}-700`}>{name}</h4>
      <div className="flex gap-8">
        {bracket.map((rnd, idx) => (
          <div key={idx} className="flex flex-col gap-3">
            <h5 className={`text-${color}-600 font-semibold mb-1 text-center`}>
              R{idx + 1}
            </h5>
            {rnd.map((m, mi) => (
              <div
                key={mi}
                className={`rounded bg-${color}-100 px-3 py-2 shadow`}
              >
                <div className="font-medium text-sm">
                  {(m.player1?.name || 'NONE')} <br /> vs <br /> {(m.player2?.name || 'NONE')}
                </div>
                {m.winner && (
                  <div className="text-green-700 text-xs mt-1">
                    Winner: {m.winner.name}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function FixtureBracket({ fixture }: { fixture: Fixture }) {
  if (!fixture) return null;

  // ✅ Handle Final / Final 2
  const gfLabel = (() => {
    if (!fixture.gf) return null;
    if ((fixture.gf.round ?? 1) >= 2) return 'Final 2';
    return 'Final';
  })();

  return (
    <div>
      {renderBracket(fixture.wb, 'Winners Bracket', 'indigo')}
      {fixture.lb && fixture.lb.length > 0 && renderBracket(fixture.lb, 'Losers Bracket', 'red')}
      {fixture.gf && (
        <div className="mt-8 p-4 rounded bg-yellow-100">
          <h4 className="font-bold text-lg text-yellow-700 mb-2">
            Grand Final ({gfLabel})
          </h4>
          <div>
            {fixture.gf.player1?.name || 'TBD'} vs {fixture.gf.player2?.name || 'TBD'}
          </div>
          {fixture.gf.winner && (
            <div className="mt-2 text-green-700 font-semibold">
              Champion: {fixture.gf.winner.name}
            </div>
          )}
        </div>
      )}
      {fixture.completed && fixture.top3.length > 1 && (
        <div className="mt-6">
          <h5 className="font-bold text-green-900">🏆 Final Standings</h5>
          <ul>
            <li>🥇 1st: {fixture.top3[0]?.name}</li>
            <li>🥈 2nd: {fixture.top3[1]?.name}</li>
            <li>🥉 3rd: {fixture.top3[2]?.name}</li>
          </ul>
        </div>
      )}
    </div>
  );
}
