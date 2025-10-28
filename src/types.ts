export interface Participant {
  id: number;
  name: string;
}

export interface Match {
  player1: Participant | null;
  player2: Participant | null;
}

export interface Fixture {
  winnersBracket: Match[][];
  losersBracket: Match[][];
}
