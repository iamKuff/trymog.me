export function expectedScore(playerRating: number, opponentRating: number) {
  return 1 / (1 + 10 ** ((opponentRating - playerRating) / 400));
}

export function eloDelta(playerRating: number, opponentRating: number, result: 0 | 0.5 | 1) {
  const k = 24;
  return Math.round(k * (result - expectedScore(playerRating, opponentRating)));
}

export function resolveMatch(playerAScore: number, playerBScore: number) {
  if (playerAScore === playerBScore) {
    return {
      winnerSlot: null,
      playerAResult: 0.5 as const,
      playerBResult: 0.5 as const,
      summary: "Dead even. Both players landed the same solo score.",
    };
  }

  if (playerAScore > playerBScore) {
    return {
      winnerSlot: "a" as const,
      playerAResult: 1 as const,
      playerBResult: 0 as const,
      summary: "Player A edged the duel on the solo scan composite.",
    };
  }

  return {
    winnerSlot: "b" as const,
    playerAResult: 0 as const,
    playerBResult: 1 as const,
    summary: "Player B edged the duel on the solo scan composite.",
  };
}
