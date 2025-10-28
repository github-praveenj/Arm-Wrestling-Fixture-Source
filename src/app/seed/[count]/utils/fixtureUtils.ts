export type BracketType = 'WB' | 'LB' | 'GF';

export interface Player {
  id: string;
  name: string;
  dob: string;
  teamOrDistrict: string;
  gender: string;
  category: string;
  weight: number;
  losses: number;
  eliminated?: boolean;
}

export interface Match {
  id: string;
  round: number;
  bracket: BracketType;
  player1: Player | null;
  player2: Player | null;
  winner?: Player | null;
  loser?: Player | null;
  played?: boolean;
}

export interface Fixture {
  players: Player[];
  wb: Match[][];
  lb: Match[][];
  gf: Match | null;
  gf2?: Match | null; 
  completed: boolean;
  top3: Player[];
  category: string;
  pendingWBLosers: Player[];    // WB losers waiting to be seeded into LB
  pendingLBWinners: Player[];  // LB winners waiting to seed next LB round
  heldWBFinalistLoser?: Player | null;
  gfPlayedCount?: number;      // Track number of GF matches played
}

export const parseCSV = (text: string): Player[] => {
  const [header, ...rows] = text.trim().split('\n').filter(Boolean);
  if (!header.toLowerCase().includes('name')) throw new Error('Invalid or missing CSV header');
  return rows.map((line, idx) => {
    const [name, dob, teamOrDistrict, gender, category, weightStr] = line.split(',');
    return {
      id: `P${idx + 1}`,
      name: name.trim(),
      dob: dob.trim(),
      teamOrDistrict: teamOrDistrict.trim(),
      gender: gender.trim(),
      category: category.trim(),
      weight: Number(weightStr.trim()),
      losses: 0,
      eliminated: false,
    };
  });
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------------- Generate Fixture ---------------- */
export function generateFixture(players: Player[]): Fixture {
  // ---------------- WB R1: CSV order, avoid same team/district ----------------
  const wb: Match[][] = [];
  const lb: Match[][] = [];

  const wbR1: Match[] = [];
  const canPair = (p1: Player, p2: Player) => p1.teamOrDistrict !== p2.teamOrDistrict;

  let i = 0;
  const orderedPlayers = [...players]; // CSV order

  while (i < orderedPlayers.length) {
    let player1 = orderedPlayers[i];
    let player2 = orderedPlayers[i + 1] || null;

    // Swap player2 if same team/district
    if (player2 && !canPair(player1, player2)) {
      for (let j = i + 2; j < orderedPlayers.length; j++) {
        if (canPair(player1, orderedPlayers[j])) {
          [orderedPlayers[i + 1], orderedPlayers[j]] = [orderedPlayers[j], orderedPlayers[i + 1]];
          player2 = orderedPlayers[i + 1];
          break;
        }
      }
    }

    if (player2) {
      wbR1.push({
        id: `WB-R1-M${Math.floor(i / 2) + 1}`,
        round: 1,
        bracket: 'WB',
        player1,
        player2,
        played: false,
      });
    } else {
      // Single player → bye
      wbR1.push({
        id: `WB-R1-M${Math.floor(i / 2) + 1}`,
        round: 1,
        bracket: 'WB',
        player1,
        player2: null,
        played: true,
        winner: player1,
        loser: null,
      });
    }
    i += 2;
  }

  wb[0] = wbR1;

  // ---------------- Rest of the code remains unchanged ----------------
  const winnersR1 = getWinnersOfRound(wbR1);
  if (winnersR1.length > 1) {
    const orderedWinners = reorderByeWinner(winnersR1, wbR1);
    wb[1] = buildWbRound(orderedWinners, 2);
  }

  return {
    players: orderedPlayers, // CSV order
    wb,
    lb,
    gf: null,
    completed: false,
    top3: [],
    category: players[0]?.category || 'Unknown',
    pendingWBLosers: [],
    pendingLBWinners: [],
    heldWBFinalistLoser: null,
    gfPlayedCount: 0,
  };
}

/* ---------------- Helpers ---------------- */
function allMatchesPlayed(round: Match[] | undefined): boolean {
  return !!round && round.length > 0 && round.every(m => m.played);
}
function getNonEliminatedLosersOfRound(round: Match[] | undefined): Player[] {
  if (!round) return [];
  return round.filter(m => m.played && m.loser && !m.loser.eliminated).map(m => m.loser!);
}
function getWinnersOfRound(round: Match[] | undefined): Player[] {
  if (!round) return [];
  return round.filter(m => m.played && m.winner && !m.winner.eliminated).map(m => m.winner!);
}
function reorderByeWinner(winners: Player[], completedRound: Match[]): Player[] {
  const byeMatch = completedRound.find(m => m.played && m.player2 === null);
  if (!byeMatch || !byeMatch.winner) return winners;
  const byePlayer = byeMatch.winner;
  const filteredWinners = winners.filter(p => p.id !== byePlayer.id);
  return [byePlayer, ...filteredWinners];
}
function buildWbRound(players: Player[], round: number): Match[] {
  const matches: Match[] = [];
  let i = 0;
  for (; i + 1 < players.length; i += 2) {
    matches.push({
      id: `WB-R${round}-M${matches.length + 1}`,
      round,
      bracket: 'WB',
      player1: players[i],
      player2: players[i + 1],
      played: false,
    });
  }
  if (i < players.length) {
    const byePlayer = players[i];
    matches.push({
      id: `WB-R${round}-M${matches.length + 1}`,
      round,
      bracket: 'WB',
      player1: byePlayer,
      player2: null,
      played: true,
      winner: byePlayer,
      loser: null,
    });
  }
  return matches;
}

/* ---------------- Report Results ---------------- */
export function reportMatchResult(fixture: Fixture, match: Match, winner: Player): Fixture {
  if (match.played) return fixture;
  match.played = true;
  match.winner = winner;
  match.loser = match.player1 && match.player1.id !== winner.id ? match.player1 : match.player2;
  if (match.loser) {
    match.loser.losses++;
    match.loser.eliminated = match.loser.losses >= 2;
  }
  const wb = fixture.wb;
  const lb = fixture.lb;

  if (match.bracket === 'WB') {
    const currRIndex = match.round - 1;
    const nextRIndex = match.round;
    if (match.loser && !match.loser.eliminated) fixture.pendingWBLosers.push(match.loser);
    if (allMatchesPlayed(wb[currRIndex])) {
      let winnersThisRound = getWinnersOfRound(wb[currRIndex]);
      if (winnersThisRound.length === 1) {
        const finalist = winnersThisRound[0];
        const finalistMatch = wb[currRIndex].find(m => m.played && m.winner?.id === finalist.id);
        if (finalistMatch?.loser && !finalistMatch.loser.eliminated) {
          const loserToHold = finalistMatch.loser;
          fixture.pendingWBLosers = fixture.pendingWBLosers.filter(p => p.id !== loserToHold.id);
          fixture.heldWBFinalistLoser = loserToHold;
        }
      }
      if (winnersThisRound.length === 1) {
        if (!fixture.gf) fixture.gf = { id: 'GF', round: 1, bracket: 'GF', player1: winnersThisRound[0], player2: null, played: false };
        else if (!fixture.gf.player1) fixture.gf.player1 = winnersThisRound[0];
        if (currRIndex === 1) {
          const losersWB1 = getNonEliminatedLosersOfRound(wb[0]);
          const losersWB2 = getNonEliminatedLosersOfRound(wb[1]);
          const lbPlayers = [...losersWB1, ...losersWB2].filter(p => p.id !== fixture.heldWBFinalistLoser?.id);
          if (lbPlayers.length > 0) fixture.lb[0] = buildLbRound(lbPlayers, 1);
          fixture.pendingWBLosers = [];
          fixture.pendingLBWinners = [];
        } else if (currRIndex >= 2) {
          const lbPlayers = [...fixture.pendingLBWinners, ...fixture.pendingWBLosers].filter(p => p.id !== fixture.heldWBFinalistLoser?.id);
          fixture.pendingWBLosers = [];
          fixture.pendingLBWinners = [];
          if (lbPlayers.length >= 2) fixture.lb[fixture.lb.length] = buildLbRound(lbPlayers, fixture.lb.length + 1);
          else if (lbPlayers.length === 1 && fixture.heldWBFinalistLoser) {
            fixture.lb[fixture.lb.length] = [{ id: `LB-R${fixture.lb.length + 1}-M1`, round: fixture.lb.length + 1, bracket: 'LB', player1: lbPlayers[0], player2: fixture.heldWBFinalistLoser, played: false }];
            fixture.heldWBFinalistLoser = null;
          } else if (lbPlayers.length === 1 && fixture.gf && !fixture.gf.player2) fixture.gf.player2 = lbPlayers[0];
        }
        return { ...fixture };
      }
      winnersThisRound = reorderByeWinner(winnersThisRound, wb[currRIndex]);
      wb[nextRIndex] = buildWbRound(winnersThisRound, nextRIndex + 1);
      if (currRIndex === 1) {
        const losersWB1 = getNonEliminatedLosersOfRound(wb[0]);
        const losersWB2 = getNonEliminatedLosersOfRound(wb[1]);
        const lbPlayers = [...losersWB1, ...losersWB2].filter(p => p.id !== fixture.heldWBFinalistLoser?.id);
        fixture.lb[0] = buildLbRound(lbPlayers, 1);
        fixture.pendingWBLosers = [];
        fixture.pendingLBWinners = [];
      } else if (currRIndex >= 2) {
        const lbPlayers = [...fixture.pendingLBWinners, ...fixture.pendingWBLosers].filter(p => p.id !== fixture.heldWBFinalistLoser?.id);
        fixture.pendingWBLosers = [];
        fixture.pendingLBWinners = [];
        if (lbPlayers.length > 0) fixture.lb[fixture.lb.length] = buildLbRound(lbPlayers, fixture.lb.length + 1);
      }
    }
    return { ...fixture };
  }

  if (match.bracket === 'LB') {
    const currRIndex = match.round - 1;
    if (allMatchesPlayed(lb[currRIndex])) {
      fixture.pendingLBWinners = getWinnersOfRound(lb[currRIndex]).filter(p => !p.eliminated);
      if (fixture.gf && fixture.gf.player1 && !fixture.gf.player2) {
        const lbPlayers = [...fixture.pendingLBWinners, ...fixture.pendingWBLosers].filter(p => p.id !== fixture.heldWBFinalistLoser?.id);
        fixture.pendingWBLosers = [];
        fixture.pendingLBWinners = [];
        if (lbPlayers.length === 1 && fixture.heldWBFinalistLoser) {
          fixture.lb[fixture.lb.length] = [{ id: `LB-R${fixture.lb.length + 1}-M1`, round: fixture.lb.length + 1, bracket: 'LB', player1: lbPlayers[0], player2: fixture.heldWBFinalistLoser, played: false }];
          fixture.heldWBFinalistLoser = null;
        } else if (lbPlayers.length === 1 && fixture.gf && !fixture.gf.player2) fixture.gf.player2 = lbPlayers[0];
        else if (lbPlayers.length > 1) fixture.lb[fixture.lb.length] = buildLbRound(lbPlayers, fixture.lb.length + 1);
      }
    }
    return { ...fixture };
  }

  if (match.bracket === 'GF') {
    fixture.gfPlayedCount = (fixture.gfPlayedCount ?? 0) + 1;

    // If WB finalist wins → tournament ends
    if (match.winner && match.winner.id === match.player1?.id) {
      fixture.completed = true;
      const lastLbRound = fixture.lb.at(-1) || [];
      const lbSemi = lastLbRound.at(-1);
      fixture.top3 = [match.winner, match.loser!, lbSemi?.loser || null].filter(Boolean) as Player[];
      return { ...fixture };
    }

    // If LB finalist wins the *first* GF → schedule reset GF
    if (fixture.gfPlayedCount === 1 && match.winner && match.winner.id === match.player2?.id) {
      fixture.gf = {
        id: `GF-Reset`,
        round: 2,
        bracket: 'GF',
        player1: match.player1,
        player2: match.player2,
        played: false,
      };
      return { ...fixture };
    }

    // If LB finalist wins reset GF → tournament ends
    if (fixture.gfPlayedCount >= 2) {
      fixture.completed = true;
      const lastLbRound = fixture.lb.at(-1) || [];
      const lbSemi = lastLbRound.at(-1);
      fixture.top3 = [match.winner!, match.loser!, lbSemi?.loser || null].filter(Boolean) as Player[];
      return { ...fixture };
    }
  }

  return { ...fixture };
}

/* ---------------- LB Builder (Fix for odd players) ---------------- */
function buildLbRound(players: Player[], round: number): Match[] {
  const matches: Match[] = [];
  let i = 0;
  for (; i + 1 < players.length; i += 2) {
    matches.push({ id: `LB-R${round}-M${matches.length + 1}`, round, bracket: 'LB', player1: players[i], player2: players[i + 1], played: false });
  }
  if (i < players.length) {
    const byePlayer = players[i];
    matches.push({ id: `LB-R${round}-M${matches.length + 1}`, round, bracket: 'LB', player1: byePlayer, player2: null, played: true, winner: byePlayer, loser: null });
  }
  return matches;
}

/* ---------------- Completion ---------------- */
export function isFixtureComplete(fixture: Fixture): boolean {
  return fixture.completed;
}

/* ---------------- Next Match Scheduling ---------------- */
export function getNextMatch(fixture: Fixture): { bracket: BracketType; round: number; id: string } | null {
  const maxRounds = Math.max(fixture.wb.length, fixture.lb.length);
  for (let r = 0; r < maxRounds; r++) {
    const wbRound = fixture.wb[r];
    if (wbRound) for (const m of wbRound) if (!m.played && m.player1 && m.player2) return { bracket: 'WB', round: r + 1, id: m.id };
    const lbRound = fixture.lb[r];
    if (lbRound) for (const m of lbRound) if (!m.played && m.player1 && m.player2) return { bracket: 'LB', round: r + 1, id: m.id };
  }
  if (fixture.gf && !fixture.gf.played && fixture.gf.player1 && fixture.gf.player2) return { bracket: 'GF', round: fixture.gf.round, id: fixture.gf.id };
  return null;
}
