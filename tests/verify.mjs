import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { MOODS } from '../src/config/moods.js';
import {
  filterAndRankMovies,
  getEra,
  getIntensityTier,
  pickNextMovie
} from '../src/services/recommender.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const moviesPath = path.resolve(__dirname, '../src/data/movies.json');
const movies = JSON.parse(await fs.readFile(moviesPath, 'utf-8'));

// 1. Dataset size & uniqueness
assert.ok(movies.length >= 1000, `Expected >= 1000 movies, got ${movies.length}`);
const ids = new Set(movies.map((m) => m.id));
const titles = new Set(movies.map((m) => m.title));
assert.equal(ids.size, movies.length, 'Duplicate movie IDs found');
assert.equal(titles.size, movies.length, 'Duplicate movie titles found');

const validMoodIds = new Set(MOODS.map((m) => m.id));

// 2. Schema validation
for (const m of movies) {
  assert.ok(m.id && m.title && m.director && m.synopsis, `Missing fields on ${m.id}`);
  assert.ok(m.year >= 1950 && m.year <= 2026, `Invalid year on ${m.id}`);
  assert.ok(m.imdbRating >= 1.0 && m.imdbRating <= 9.6, `Invalid rating on ${m.id}`);
  assert.ok(m.intensity >= 0 && m.intensity <= 100, `Invalid intensity on ${m.id}`);
  assert.ok(validMoodIds.has(m.primaryMood), `Invalid primaryMood on ${m.id}`);
  assert.ok(Array.isArray(m.cast) && m.cast.length >= 2, `Cast too short on ${m.id}`);
  assert.ok(Array.isArray(m.tags) && m.tags.length >= 2, `Tags too short on ${m.id}`);
  assert.ok(m.moodProfile && typeof m.moodProfile === 'object', `Missing moodProfile on ${m.id}`);
  assert.ok(
    typeof m.moodProfile[m.primaryMood] === 'number' &&
      m.moodProfile[m.primaryMood] >= 0 &&
      m.moodProfile[m.primaryMood] <= 100,
    `Invalid moodProfile primaryMood on ${m.id}`
  );
  for (const mood of m.moods) {
    assert.ok(
      typeof m.moodProfile[mood] === 'number' &&
        m.moodProfile[mood] >= 0 &&
        m.moodProfile[mood] <= 100,
      `Invalid moodProfile[${mood}] on ${m.id}`
    );
  }
}

// 3. Mood & intensity band coverage
for (const mood of MOODS) {
  const moodMovies = filterAndRankMovies({
    movies,
    moodId: mood.id,
    intensity: 50,
    minRating: 7.0,
    era: 'all',
    intensityTolerance: 100
  });
  assert.ok(moodMovies.length >= 15, `Mood ${mood.id} has only ${moodMovies.length} movies`);

  const tiers = new Set(moodMovies.map((m) => getIntensityTier(m.moodProfile[mood.id])));
  assert.ok(tiers.has('low'), `Mood ${mood.id} missing low intensity film`);
  assert.ok(tiers.has('balanced'), `Mood ${mood.id} missing balanced intensity film`);
  assert.ok(tiers.has('peak'), `Mood ${mood.id} missing peak intensity film`);
}

// 4. Strict rating & era filtering + intensity ranking
const highRated = filterAndRankMovies({
  movies,
  moodId: 'dimag',
  intensity: 85,
  minRating: 8.0,
  era: 'all'
});
assert.ok(highRated.every((m) => m.imdbRating >= 8.0), 'Rating filter leaked < 8.0');

const modernOnly = filterAndRankMovies({
  movies,
  moodId: 'sukoon',
  intensity: 50,
  minRating: 7.0,
  era: 'modern'
});
assert.ok(modernOnly.every((m) => getEra(m.year) === 'modern'), 'Era filter leaked non-modern');

const lowSukoon = filterAndRankMovies({
  movies,
  moodId: 'sukoon',
  intensity: 15,
  minRating: 7.0,
  era: 'all'
});
assert.ok(
  Math.abs(lowSukoon[0].intensity - 15) <= Math.abs(lowSukoon[lowSukoon.length - 1].intensity - 15),
  'Intensity ranking did not prioritize closest intensity'
);

// 5. Non-repeating cycle
const seenIds = new Set();
const picked = [];
for (let i = 0; i < highRated.length; i += 1) {
  const res = pickNextMovie({ rankedMovies: highRated, seenIds });
  assert.equal(res.cycled, false);
  assert.ok(!seenIds.has(res.movie.id), 'Repeated movie before cycle exhausted');
  seenIds.add(res.movie.id);
  picked.push(res.movie.id);
}
const wrapped = pickNextMovie({ rankedMovies: highRated, seenIds });
assert.equal(wrapped.cycled, true, 'Expected cycled: true after exhausting all matches');
assert.equal(wrapped.movie.id, picked[0], 'Expected cycle to wrap to first ranked movie');

// 6. Strict AND multi-mood blending + intensity window
const safarAansu = filterAndRankMovies({
  movies,
  moodIntensities: { safar: 50, aansu: 50 },
  minRating: 7.0,
  era: 'all'
});
assert.ok(safarAansu.length > 0 && safarAansu.length < 20, `Expected tight strict-AND count, got ${safarAansu.length}`);
assert.ok(
  safarAansu.every((m) => m.overlapCount === 2),
  'Expected strict AND: every result must match both safar and aansu'
);
assert.ok(
  !safarAansu.some((m) => m.id === 'oye-lucky-lucky-oye-2008'),
  'Oye Lucky! Lucky Oye! must not appear in safar + aansu'
);

const highJosh = filterAndRankMovies({
  movies,
  moodIntensities: { josh: 90 },
  minRating: 7.0,
  era: 'all'
});
assert.ok(
  !highJosh.some((m) => m.id === 'iqbal-2005'),
  'Intensity window should exclude low-intensity Iqbal (29) when josh=90'
);

const jabWeMet = movies.find((m) => m.id === 'jab-we-met-2007');
assert.ok(jabWeMet && !jabWeMet.moods.includes('safar'), 'Jab We Met must not be tagged under safar');

// 7. Every 2-mood pair (28) and 3-mood triple (56) returns >= 1 match at IMDb >= 7.0
for (let i = 0; i < MOODS.length; i += 1) {
  for (let j = i + 1; j < MOODS.length; j += 1) {
    const pairRes = filterAndRankMovies({
      movies,
      moodIntensities: { [MOODS[i].id]: 50, [MOODS[j].id]: 50 },
      minRating: 7.0,
      era: 'all'
    });
    assert.ok(pairRes.length >= 1, `2-mood pair ${MOODS[i].id} + ${MOODS[j].id} returned 0`);
    assert.equal(pairRes[0].matchTier, 'exact', `Expected exact match for ${MOODS[i].id} + ${MOODS[j].id}`);

    for (let k = j + 1; k < MOODS.length; k += 1) {
      const tripleRes = filterAndRankMovies({
        movies,
        moodIntensities: { [MOODS[i].id]: 50, [MOODS[j].id]: 50, [MOODS[k].id]: 50 },
        minRating: 7.0,
        era: 'all'
      });
      assert.ok(
        tripleRes.length >= 1,
        `3-mood triple ${MOODS[i].id} + ${MOODS[j].id} + ${MOODS[k].id} returned 0`
      );
      assert.ok(
        tripleRes.every((m) => m.overlapCount >= 2),
        '3-mood triple must never return 1-of-3 unrelated films'
      );
    }
  }
}

console.log(`All verification checks passed! (${movies.length} movies across ${MOODS.length} moods)`);
