export function getEra(year) {
  if (year >= 2015) return 'modern';
  if (year >= 2000) return '2000s';
  return 'classic';
}

export function getIntensityTier(value) {
  if (value <= 33) return 'low';
  if (value <= 66) return 'balanced';
  return 'peak';
}

export function getIntensityTierLabel(value) {
  const tier = getIntensityTier(value);
  if (tier === 'low') return 'Low / Subtle';
  if (tier === 'balanced') return 'Balanced';
  return 'Peak / Intense';
}

export function computeMatchScore(movie, activeMoods, avgIntensityDiff, overlapCount) {
  const totalSelected = activeMoods.length || 1;
  const isExact = overlapCount === totalSelected;
  const primaryBonus = activeMoods.includes(movie.primaryMood) ? 3 : 0;
  const ratingBonus = Math.max(0, (movie.imdbRating - 7.0) * 2);

  const raw = Math.round(98 - avgIntensityDiff * 0.85 + primaryBonus + ratingBonus);
  const clamped = Math.max(55, Math.min(99, raw));
  return isExact ? clamped : Math.min(82, clamped);
}

export function filterAndRankMovies({
  movies,
  moodId,
  moodIds,
  moodIntensities,
  intensity = 50,
  minRating = 7.0,
  era = 'all',
  intensityTolerance = 35,
  allowPartial = false
}) {
  const hasMap = moodIntensities && Object.keys(moodIntensities).length > 0;
  const activeMoods = hasMap
    ? Object.keys(moodIntensities)
    : Array.isArray(moodIds) && moodIds.length
      ? moodIds
      : moodId
        ? [moodId]
        : [];

  if (activeMoods.length === 0) return [];

  const candidates = [];

  for (const movie of movies) {
    if (movie.imdbRating < minRating) continue;
    if (era !== 'all' && getEra(movie.year) !== era) continue;

    const matchedMoods = activeMoods.filter(
      (id) => movie.primaryMood === id || movie.moods.includes(id)
    );
    if (matchedMoods.length === 0) continue;

    const isExactBlend = matchedMoods.length === activeMoods.length;
    if (!allowPartial && !isExactBlend) continue;

    let maxDiff = 0;
    let totalDiff = 0;
    for (const id of matchedMoods) {
      const movieVal = movie.moodProfile?.[id] ?? movie.intensity;
      const targetVal = moodIntensities?.[id] ?? intensity;
      const diff = Math.abs(movieVal - targetVal);
      if (diff > maxDiff) maxDiff = diff;
      totalDiff += diff;
    }

    const avgIntensityDiff = totalDiff / matchedMoods.length;
    const overlapCount = matchedMoods.length;

    candidates.push({
      ...movie,
      matchedMoods,
      overlapCount,
      isExactBlend,
      maxDiff,
      avgIntensityDiff,
      matchScore: computeMatchScore(movie, activeMoods, avgIntensityDiff, overlapCount)
    });
  }

  const withinWindow = candidates.filter((m) => m.maxDiff <= intensityTolerance);
  const finalPool = withinWindow.length > 0 ? withinWindow : candidates;

  return finalPool.sort((a, b) => {
    if (a.overlapCount !== b.overlapCount) {
      return b.overlapCount - a.overlapCount;
    }
    if (a.avgIntensityDiff !== b.avgIntensityDiff) {
      return a.avgIntensityDiff - b.avgIntensityDiff;
    }
    const primaryA = activeMoods.includes(a.primaryMood) ? 1 : 0;
    const primaryB = activeMoods.includes(b.primaryMood) ? 1 : 0;
    if (primaryA !== primaryB) return primaryB - primaryA;

    return b.imdbRating - a.imdbRating;
  });
}

export function pickNextMovie({ rankedMovies, seenIds }) {
  if (!rankedMovies.length) {
    return { movie: null, cycled: false, index: 0, total: 0 };
  }

  const unseen = rankedMovies.filter((m) => !seenIds.has(m.id));
  if (unseen.length > 0) {
    const movie = unseen[0];
    const index = rankedMovies.findIndex((m) => m.id === movie.id) + 1;
    return { movie, cycled: false, index, total: rankedMovies.length };
  }

  return {
    movie: rankedMovies[0],
    cycled: true,
    index: 1,
    total: rankedMovies.length
  };
}
