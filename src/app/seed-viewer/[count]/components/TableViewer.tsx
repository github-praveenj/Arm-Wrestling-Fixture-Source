'use client';

import { Fixture, Match, getNextMatch } from '@/app/seed/[count]/utils/fixtureUtils';
import React, { useEffect, useState, useRef } from 'react';

interface TableViewerProps {
  tableIndex: number;
}

export default function TableViewer({ tableIndex }: TableViewerProps) {
  const [fixture, setFixture] = useState<Fixture | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const ch = new BroadcastChannel(`fixture_channel_table_${tableIndex}`);
    bcRef.current = ch;

    ch.onmessage = (ev: MessageEvent) => {
      const data = ev.data;
      if (data?.type === 'fixture_update') {
        setFixture(data.fixture);
      }
    };

    return () => {
      ch.close();
      bcRef.current = null;
    };
  }, [tableIndex]);

  const resolveMatch = (fx: Fixture, info: ReturnType<typeof getNextMatch>): Match | null => {
    if (!info) return null;
    if (info.bracket === 'WB') {
      return fx.wb[info.round - 1]?.find((m) => m.id === info.id) || null;
    } else if (info.bracket === 'LB') {
      return fx.lb[info.round - 1]?.find((m) => m.id === info.id) || null;
    } else if (info.bracket === 'GF') {
      return fx.gf && fx.gf.id === info.id ? fx.gf : null;
    }
    return null;
  };

  // Strictly fetch 2 upcoming *real* matches using fixtureUtils
  const getUpcomingMatches = (fx: Fixture): Match[] => {
    const matches: Match[] = [];
    let tempFx = fx;

    // first upcoming
    const next1 = getNextMatch(tempFx);
    if (next1) {
      const m1 = resolveMatch(tempFx, next1);
      if (m1) matches.push(m1);
    }

    // To get the second upcoming, we need to "pretend" first one is played
    if (matches.length > 0) {
      const clone = structuredClone(tempFx) as Fixture;
      const first = resolveMatch(clone, next1!);
      if (first && !first.played) {
        first.played = true;
        first.winner = first.player1; // dummy advance
        first.loser = first.player2;
      }
      const next2 = getNextMatch(clone);
      if (next2) {
        const m2 = resolveMatch(clone, next2);
        if (m2) matches.push(m2);
      }
    }

    return matches;
  };

  const matches = fixture ? getUpcomingMatches(fixture) : [];
  const currentMatch = matches[0] || null;
  const nextMatch = matches[1] || null;

  return (
    <div className="bg-white p-4 rounded-xl shadow-md">
      <h4 className="font-semibold mb-2">Table {tableIndex + 1}</h4>

      {!fixture && (
        <div className="text-sm text-gray-500">Waiting for referee to upload players...</div>
      )}

      {fixture && !currentMatch && fixture.completed && (
        <div className="text-sm text-green-700 font-medium">
          Done with the category — Find the results below.
        </div>
      )}

      {/* Current Match */}
      {fixture && currentMatch && (
        <div className="mb-6">
          <p className="text-xs text-secondary mb-1">
            Category: <span className="font-medium">{fixture.category}</span>
          </p>

          <div className="border rounded p-3 bg-gray-50">
            <div className="text-sm font-medium mb-2">
              Current Match ({currentMatch.bracket} R{currentMatch.round})
            </div>

            <div className="flex flex-col md:flex-row md:items-center md:gap-4">
              <div className="flex-1 p-3 rounded bg-white shadow-sm text-center">
                {currentMatch.player1 ? currentMatch.player1.name : <span className="text-gray-400">TBD</span>}
              </div>

              <div className="text-xs text-center font-bold my-2 md:my-0">vs</div>

              <div className="flex-1 p-3 rounded bg-white shadow-sm text-center">
                {currentMatch.player2 ? currentMatch.player2.name : <span className="text-gray-400">TBD</span>}
              </div>
            </div>

            <div className="mt-2 text-xs text-gray-500">Match ID: {currentMatch.id}</div>
          </div>
        </div>
      )}

      {/* Next Match Preview */}
      {fixture && nextMatch && (
        <div className="mb-6">
          <div className="border rounded p-3 bg-gray-50">
            <div className="text-sm font-medium mb-2">
              Next Match ({nextMatch.bracket} R{nextMatch.round})
            </div>

            <div className="flex flex-col md:flex-row md:items-center md:gap-4">
              <div className="flex-1 p-3 rounded bg-white shadow-sm text-center">
                {nextMatch.player1 ? nextMatch.player1.name : <span className="text-gray-400">TBD</span>}
              </div>

              <div className="text-xs text-center font-bold my-2 md:my-0">vs</div>

              <div className="flex-1 p-3 rounded bg-white shadow-sm text-center">
                {nextMatch.player2 ? nextMatch.player2.name : <span className="text-gray-400">TBD</span>}
              </div>
            </div>

            <div className="mt-2 text-xs text-gray-500">Match ID: {nextMatch.id}</div>
          </div>
        </div>
      )}

      {/* Top 3 Winners */}
      {fixture && fixture.completed && fixture.top3.length > 0 && (
        <div className="mt-6 p-4 border rounded bg-yellow-50">
          <h5 className="font-semibold mb-2 text-center">Top 3 Winners</h5>
          <div className="flex justify-around items-center">
            {fixture.top3.map((player, idx) => (
              <div key={player.id} className="flex flex-col items-center">
                <div className="text-2xl">
                  {idx === 0 && '🥇'}
                  {idx === 1 && '🥈'}
                  {idx === 2 && '🥉'}
                </div>
                <div className="mt-1 font-medium">{player.name}</div>
                <div className="text-xs text-secondary">{player.teamOrDistrict}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
