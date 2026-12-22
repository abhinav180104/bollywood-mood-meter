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
assert.ok(movies.length >= 150, `Expected >= 150 movies, got ${movies.length}`);
const ids = new Set(movies.map((m) => m.id));
const titles = new Set(movies.map((m) => m.title));
assert.equal(ids.size, movies.length, 'Duplicate movie IDs found');
assert.equal(titles.size, movies.length, 'Duplicate movie titles found');

const validMoodIds = new Set(MOODS.map((m) => m.id));

// 2. Schema validation
for (const m of movies) {
  assert.ok(m.id && m.title && m.director && m.synopsis, `Missing fields on ${m.id}`);
  assert.ok(m.year >= 1950 && m.year <= 2026, `Invalid year on ${m.id}`);
  assert.ok(m.imdbRating >= 7.0 && m.imdbRating <= 9.5, `Invalid rating on ${m.id}`);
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
    era: 'all'
  });
  assert.ok(moodMovies.length >= 20, `Mood ${mood.id} has only ${moodMovies.length} movies`);

  const tiers = new Set(moodMovies.map((m) => getIntensityTier(m.intensity)));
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

// 6. Multi-mood blending
const blended = filterAndRankMovies({
  movies,
  moodIds: ['aashiqui', 'safar'],
  intensity: 50,
  minRating: 7.0,
  era: 'all'
});
assert.ok(blended.length > 0, 'Expected blended results for aashiqui + safar');
assert.equal(blended[0].overlapCount, 2, 'Expected exact blend (overlapCount === 2) ranked first');
assert.ok(
  blended.every((m, idx) => idx === 0 || m.overlapCount <= blended[idx - 1].overlapCount),
  'Expected overlapCount to be sorted descending'
);

const blendedFiltered = filterAndRankMovies({
  movies,
  moodIds: ['hasna', 'sukoon'],
  intensity: 50,
  minRating: 8.0,
  era: '2000s'
});
assert.ok(
  blendedFiltered.every((m) => m.imdbRating >= 8.0 && getEra(m.year) === '2000s'),
  'Multi-mood blend leaked rating or era filter'
);

// 7. Asymmetric per-mood vector ranking
const highRomanceLowComedy = filterAndRankMovies({
  movies,
  moodIntensities: { aashiqui: 85, hasna: 30 },
  minRating: 7.0,
  era: 'all'
});
const lowRomanceHighComedy = filterAndRankMovies({
  movies,
  moodIntensities: { aashiqui: 35, hasna: 80 },
  minRating: 7.0,
  era: 'all'
});
assert.ok(highRomanceLowComedy.length > 0 && lowRomanceHighComedy.length > 0);
assert.ok(
  highRomanceLowComedy[0].avgIntensityDiff <= highRomanceLowComedy[1].avgIntensityDiff,
  'Expected vector distance to be sorted ascending'
);

console.log(`All verification checks passed! (${movies.length} movies across ${MOODS.length} moods)`);
