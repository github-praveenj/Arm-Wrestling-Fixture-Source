"use client";

import { useState, useEffect, useRef } from "react";
import {
  parseCSV,
  generateFixture,
  reportMatchResult,
  isFixtureComplete,
  Fixture,
  Player,
  Match,
  BracketType,
  getNextMatch,
} from "../utils/fixtureUtils";
import FixtureEditor from "./FixtureEditor";
import { FiRefreshCw } from "react-icons/fi";

export default function TableSplit({ tableIndex }: { tableIndex: number }) {
  const [csvText, setCsvText] = useState("");
  const [fixture, setFixture] = useState<Fixture | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [matchPointer, setMatchPointer] = useState<{
    bracket: BracketType;
    roundIdx: number;
    matchIdx: number;
  } | null>(null);

  const bcRef = useRef<BroadcastChannel | null>(null);

  // 🔒 Load fixture from backup (if exists)
  useEffect(() => {
    try {
      const backup = localStorage.getItem("fixtures_backup");
      if (backup) {
        const parsed = JSON.parse(backup);
        if (parsed[`table_${tableIndex}`]) {
          const fx: Fixture = parsed[`table_${tableIndex}`];
          setFixture(fx);
          setMatchPointer(findMatchPointerFromFixture(fx));
        }
      }
    } catch (err) {
      console.warn("Failed to load fixture backup:", err);
    }
  }, [tableIndex]);

  // 🔒 Save fixture to backup whenever it changes
  useEffect(() => {
    if (!fixture) return;
    try {
      const backup = localStorage.getItem("fixtures_backup");
      const parsed = backup ? JSON.parse(backup) : {};
      parsed[`table_${tableIndex}`] = fixture;
      localStorage.setItem("fixtures_backup", JSON.stringify(parsed));
    } catch (err) {
      console.warn("Failed to save fixture backup:", err);
    }
  }, [fixture, tableIndex]);

  useEffect(() => {
    const ch = new BroadcastChannel(`fixture_channel_table_${tableIndex}`);
    bcRef.current = ch;
    return () => {
      ch.close();
      bcRef.current = null;
    };
  }, [tableIndex]);

  const getCurrentMatch = (): Match | null => {
    if (!fixture || !matchPointer) return null;
    const { bracket, roundIdx, matchIdx } = matchPointer;
    if (bracket === "WB" && fixture.wb?.[roundIdx])
      return fixture.wb[roundIdx][matchIdx] || null;
    if (bracket === "LB" && fixture.lb?.[roundIdx])
      return fixture.lb[roundIdx][matchIdx] || null;
    if (bracket === "GF" && fixture.gf) return fixture.gf;
    return null;
  };

  const findMatchPointerFromFixture = (fx: Fixture) => {
    if (!fx) return null;

    let nextMatch: any = null;
    try {
      nextMatch = getNextMatch(fx);
    } catch (err) {
      console.warn("getNextMatch failed:", err);
      return null;
    }

    if (!nextMatch) return null;
    const { bracket, round, id } = nextMatch;
    if (bracket === "GF")
      return { bracket: "GF" as BracketType, roundIdx: 0, matchIdx: 0 };

    const rounds = bracket === "WB" ? fx.wb : fx.lb;
    if (!rounds || !Array.isArray(rounds)) return null;

    const roundIdx = round - 1;
    const roundMatches = rounds[roundIdx] || [];
    const matchIdx = roundMatches.findIndex((m) => m.id === id);
    if (matchIdx === -1) return null;

    return { bracket, roundIdx, matchIdx };
  };

  const broadcastFixture = (fx: Fixture | null) => {
    try {
      bcRef.current?.postMessage({ type: "fixture_update", fixture: fx });
    } catch (err) {
      console.warn("Broadcast failed", err);
    }
  };

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      setCsvText(text);
      const players = parseCSV(text);
      const fx = generateFixture(players);
      setFixture(fx);
      setMatchPointer(findMatchPointerFromFixture(fx));
      broadcastFixture(fx);
    };
    reader.readAsText(file);
  };

  const handleMatchResult = (winner: Player) => {
    if (!fixture) return;
    const curr = getCurrentMatch();
    if (!curr || curr.played) return;
    const updated = reportMatchResult(fixture, curr, winner);
    setFixture(updated);
    if (isFixtureComplete(updated)) setMatchPointer(null);
    else setMatchPointer(findMatchPointerFromFixture(updated));
    broadcastFixture(updated);
  };

  const handleStartNewCategory = () => {
    setCsvText("");
    setFixture(null);
    setMatchPointer(null);
    setConfirmOpen(false);

    try {
      const backup = localStorage.getItem("fixtures_backup");
      if (backup) {
        const parsed = JSON.parse(backup);
        delete parsed[`table_${tableIndex}`];
        localStorage.setItem("fixtures_backup", JSON.stringify(parsed));
      }
    } catch (err) {
      console.warn("Failed to clear backup:", err);
    }
  };

  const currentMatch = getCurrentMatch();
  const canDownload = !!fixture && isFixtureComplete(fixture);

  return (
    <div className="bg-white p-6 rounded-xl shadow-xl mb-6 relative">
      {/* Header row with Table number and Reset button */}
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-indigo-700">
          Table {tableIndex + 1}
        </h3>
        {fixture && (
          <button
            onClick={() => setConfirmOpen(true)}
            title="Start New Category"
            className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-800 shadow-sm transition transform hover:scale-110"
          >
            <FiRefreshCw size={18} />
          </button>
        )}
      </div>

      {/* Upload Section */}
      {!fixture && (
        <input
          type="file"
          accept=".csv"
          onChange={handleCSVUpload}
          className="mb-4"
        />
      )}

      {/* Current Match Section */}
      {fixture && !fixture.completed && currentMatch && (
        <div>
          <p className="mb-2 font-semibold text-indigo-600">
            Category: <span className="font-normal">{fixture.category}</span>
          </p>
          <h4 className="font-bold text-lg mb-2">Current Match</h4>
          <div className="flex gap-6">
            {[currentMatch.player1, currentMatch.player2]
              .filter(Boolean)
              .map((p) => (
                <button
                  key={`${p!.id}-${currentMatch.id}`}
                  onClick={() => handleMatchResult(p!)}
                  className="bg-indigo-100 px-5 py-2 rounded border font-medium text-indigo-700 hover:bg-indigo-200"
                  disabled={fixture.completed || currentMatch.played}
                >
                  {p!.name}
                </button>
              ))}
            {!currentMatch.player2 && (
              <span className="text-green-700 font-bold">BYE</span>
            )}
          </div>
        </div>
      )}

      {/* Top 3 Winners */}
      {fixture && fixture.completed && fixture.top3?.length > 0 && (
        <div className="mt-6 p-4 border rounded bg-yellow-50">
          <h4 className="font-semibold mb-2 text-center">Top 3 Winners</h4>
          <div className="flex justify-around items-center">
            {fixture.top3.map((player, idx) => (
              <div key={player.id} className="flex flex-col items-center">
                <div className="text-2xl">
                  {idx === 0 && "🥇"}
                  {idx === 1 && "🥈"}
                  {idx === 2 && "🥉"}
                </div>
                <div className="mt-1 font-medium">{player.name}</div>
                <div className="text-xs text-secondary">
                  {player.teamOrDistrict}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Buttons */}
      {fixture && (
        <div className="mt-4 flex gap-3 items-center">
          <button
            onClick={() => setModalOpen(true)}
            className="text-sm text-indigo-600 underline hover:text-indigo-800"
          >
            View Fixture
          </button>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl shadow-xl w-80 text-center">
            <p className="mb-4 text-gray-700">
              Are you sure you want to start a new category? <br />
              Make sure you downloaded the current fixture before proceeding.
            </p>
            <div className="flex justify-around mt-4">
              <button
                onClick={handleStartNewCategory}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg"
              >
                Yes
              </button>
              <button
                onClick={() => setConfirmOpen(false)}
                className="bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-lg"
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}

      <FixtureEditor
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        fixture={fixture}
        canDownload={canDownload}
      />
    </div>
  );
}
