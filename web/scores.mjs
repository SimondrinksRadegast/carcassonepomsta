export function breakdown(history, player) {
  const sums = { edges: 0, closed: 0, final: 0 };
  for (const event of history) {
    if (event.player === player) sums.edges += event.score;
    for (const bonus of event.bonuses) {
      if (bonus.player === player) sums.closed += bonus.points;
    }
    for (const bonus of event.finalBonuses) {
      if (bonus.player === player) sums.final += bonus.points;
    }
  }
  return sums;
}

export function ranking(scores) {
  const order = scores.map((score, player) => ({ player, score }));
  order.sort((a, b) => b.score - a.score);
  let rank = 1;
  return order.map(({ player, score }, index) => {
    if (index && score !== order[index - 1].score) rank = index + 1;
    return { player, score, rank };
  });
}
