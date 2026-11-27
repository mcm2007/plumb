/**
 * PLUMB Scoring & Tier Engine
 * Exact formula: score = max(0, Math.round(100 - (sum(|guess_i - real_i|) / 2)))
 */

export function getTier(score) {
  if (score >= 95) return { id: 'plumb', label: 'Plumb', emoji: '💎', color: '#0E7490' };
  if (score >= 85) return { id: 'calibrado', label: 'Calibrado', emoji: '🟢', color: '#15803D' };
  if (score >= 70) return { id: 'proximo', label: 'Próximo', emoji: '🟡', color: '#B45309' };
  return { id: 'desequilibrado', label: 'Desequilibrado', emoji: '🔴', color: '#B91C1C' };
}

export function getTotalTier(totalScore, roundCount = 5) {
  const avg = totalScore / Math.max(1, roundCount);
  return getTier(avg);
}

/**
 * Evaluates a player's guesses against a round's true segments.
 * Accepts guesses as array of { label, value } or array of numbers aligned to segments.
 */
export function evaluateRound(round, rawGuesses) {
  const realSegments = round.segments;
  const guessByIndex = new Map();
  const guessByLabel = new Map();

  if (Array.isArray(rawGuesses)) {
    if (typeof rawGuesses[0] === 'number') {
      realSegments.forEach((_, idx) => {
        guessByIndex.set(idx, Number(rawGuesses[idx]) || 0);
      });
    } else {
      rawGuesses.forEach((g, arrIdx) => {
        if (!g) return;
        const val = Number(g.value) || 0;
        const idx = Number.isInteger(g.index) ? g.index : arrIdx;
        guessByIndex.set(idx, val);
        if (typeof g.label === 'string') {
          guessByLabel.set(g.label, val);
        }
      });
    }
  }

  let totalAbsDiff = 0;
  const breakdown = realSegments.map((seg, idx) => {
    const guessed = guessByLabel.has(seg.label)
      ? guessByLabel.get(seg.label)
      : guessByIndex.has(idx)
        ? guessByIndex.get(idx)
        : 0;
    const diff = Math.abs(guessed - seg.value);
    totalAbsDiff += diff;
    return {
      index: idx,
      label: seg.label,
      color: seg.color,
      texture: seg.texture || 'none',
      real: seg.value,
      guess: guessed,
      diff,
      is_gem: idx === round.gem_segment_index,
    };
  });

  const score = Math.max(0, Math.round(100 - totalAbsDiff / 2));
  const gemSegment = breakdown[round.gem_segment_index];
  const gemHit = gemSegment ? gemSegment.diff <= 2 : false;
  const tier = getTier(score);

  return {
    round_id: round.id,
    score,
    tier,
    gem_hit: gemHit,
    gem_segment_index: round.gem_segment_index,
    gem_label: gemSegment?.label ?? null,
    gem_diff: gemSegment?.diff ?? null,
    fact: round.fact,
    source_note: round.source_note || '',
    segments: breakdown,
  };
}

/**
 * Computes real-time global percentile from stored scores for a puzzle/round.
 * Returns integer 1..99 representing "Melhor do que X% dos jogadores hoje".
 */
export function computePercentile(score, allScores) {
  if (!allScores || allScores.length === 0) {
    const approx = Math.round(100 / (1 + Math.exp(-(score - 74) / 10)));
    return Math.min(99, Math.max(1, approx));
  }
  const lower = allScores.filter((s) => s < score).length;
  const equal = allScores.filter((s) => s === score).length;
  const raw = ((lower + equal * 0.5) / allScores.length) * 100;
  return Math.min(99, Math.max(1, Math.round(raw)));
}
