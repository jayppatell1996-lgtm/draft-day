/** Turns scoring tiers into rows for the rules page. Pure functions. */

/** Strike-rate tiers, highest first. Neighbouring tiers worth the same points become one row. */
export function strikeRateRows(tiers = []) {
  const sorted = [...tiers].sort((a, b) => b.minSr - a.minSr);
  const rows = [];
  for (const tier of sorted) {
    const last = rows[rows.length - 1];
    if (last && last.points === tier.points) {
      last.label = `${tier.minSr} or higher`;
    } else {
      rows.push({ label: `${tier.minSr} or higher`, points: tier.points });
    }
  }
  return rows;
}

/** Economy tiers, best first. Neighbouring tiers worth the same points become one row. */
export function economyRows(tiers = []) {
  const sorted = [...tiers].sort((a, b) => a.maxEconomy - b.maxEconomy);
  const groups = [];
  for (const tier of sorted) {
    const last = groups[groups.length - 1];
    if (last && last.points === tier.points) {
      last.max = tier.maxEconomy;
    } else {
      groups.push({ max: tier.maxEconomy, points: tier.points });
    }
  }
  return groups.map((group, index) => {
    const previous = groups[index - 1];
    const isOpenEnded = group.max >= 999;
    let label = `${group.max} or lower`;
    if (isOpenEnded) label = previous ? `Above ${previous.max}` : 'Any';
    return { label, points: group.points };
  });
}

export function formatPoints(points) {
  return points > 0 ? `+${points}` : String(points);
}
