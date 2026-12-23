import { getMoodById } from './config/moods.js';
import { LocalJsonMovieProvider } from './services/movieProvider.js';
import { filterAndRankMovies, pickNextMovie } from './services/recommender.js';
import { renderMoodGrid } from './ui/moodGrid.js';
import { renderIntensitySlider } from './ui/intensitySlider.js';
import { renderFilterBar } from './ui/filterBar.js';
import { renderMovieCard } from './ui/movieCard.js';

const MAX_MOODS = 3;

const state = {
  movies: [],
  selectedMoodIds: [],
  moodIntensities: {},
  minRating: 6.0,
  era: 'all',
  allowPartial: false,
  seenIds: new Set(),
  hasRecommended: false,
  currentPick: null
};

const provider = new LocalJsonMovieProvider('./src/data/movies.json');

const moodGridEl = document.getElementById('mood-grid');
const moodMetaEl = document.getElementById('mood-selection-meta');
const sliderRootEl = document.getElementById('intensity-slider-root');
const filterRootEl = document.getElementById('filter-bar-root');
const recSectionEl = document.getElementById('recommendation-section');
const movieCardRootEl = document.getElementById('movie-card-root');

function getSelectedMoods() {
  return state.selectedMoodIds.map((id) => getMoodById(id));
}

function getActiveIntensityMap() {
  const map = {};
  for (const id of state.selectedMoodIds) {
    map[id] = state.moodIntensities[id] ?? 50;
  }
  return map;
}

function applyAmbientTheme() {
  const moods = getSelectedMoods();
  const root = document.documentElement;

  if (moods.length === 0) {
    root.style.setProperty('--mood-rgb', '212, 162, 76');
    root.style.setProperty('--mood-secondary-rgb', '212, 162, 76');
    root.style.setProperty('--mood-color', '#d4a24c');
    root.style.setProperty('--mood-secondary', '#d4a24c');
    root.style.setProperty('--intensity-pct', '50%');
    root.style.setProperty('--intensity-glow', '0.08');
    return;
  }

  const primary = moods[0];
  const secondary = moods[1] || moods[0];
  const activeValues = state.selectedMoodIds.map((id) => state.moodIntensities[id] ?? 50);
  const avgIntensity = activeValues.reduce((a, b) => a + b, 0) / activeValues.length;

  root.style.setProperty('--mood-rgb', primary.glowRgb);
  root.style.setProperty('--mood-secondary-rgb', secondary.glowRgb);
  root.style.setProperty('--mood-color', primary.color);
  root.style.setProperty('--mood-secondary', secondary.color);
  root.style.setProperty('--intensity-pct', `${activeValues[0]}%`);
  root.style.setProperty('--intensity-glow', (0.10 + (avgIntensity / 100) * 0.12).toFixed(3));
}

function getRankedMatches() {
  return filterAndRankMovies({
    movies: state.movies,
    moodIntensities: getActiveIntensityMap(),
    minRating: state.minRating,
    era: state.era,
    allowPartial: state.allowPartial
  });
}

function renderMoodMeta() {
  const count = state.selectedMoodIds.length;
  if (count === 0) {
    moodMetaEl.innerHTML = `<span class="meta-count">0 / ${MAX_MOODS} SELECTED &middot; PICK 1&ndash;${MAX_MOODS} VIBES</span>`;
    return;
  }
  moodMetaEl.innerHTML = `
    <span class="meta-count">${count} / ${MAX_MOODS} SELECTED</span>
    <button type="button" id="reset-moods-btn" class="meta-reset-btn">Reset</button>
  `;
  moodMetaEl.querySelector('#reset-moods-btn').addEventListener('click', () => {
    state.selectedMoodIds = [];
    state.seenIds.clear();
    state.hasRecommended = false;
    recSectionEl.classList.add('hidden');
    renderAllControls();
  });
}

function renderFilters() {
  const matches = getRankedMatches();
  const exactBlendCount = matches.filter((m) => m.isExactBlend).length;

  renderFilterBar(filterRootEl, {
    minRating: state.minRating,
    era: state.era,
    matchCount: matches.length,
    matchTier: matches[0]?.matchTier || 'exact',
    selectedMoodCount: state.selectedMoodIds.length,
    onRatingChange: (rating) => {
      state.minRating = rating;
      state.allowPartial = false;
      state.seenIds.clear();
      renderFilters();
      if (state.hasRecommended) recommendMovie(false);
    },
    onEraChange: (era) => {
      state.era = era;
      state.allowPartial = false;
      state.seenIds.clear();
      renderFilters();
      if (state.hasRecommended) recommendMovie(false);
    },
    onRecommend: () => recommendMovie(true)
  });
}

function recommendMovie(shouldScroll = true) {
  if (state.selectedMoodIds.length === 0) return;
  state.hasRecommended = true;
  const rankedMovies = getRankedMatches();
  const pick = pickNextMovie({ rankedMovies, seenIds: state.seenIds });

  if (pick.cycled) {
    state.seenIds.clear();
  }
  if (pick.movie) {
    state.seenIds.add(pick.movie.id);
  }
  state.currentPick = pick;

  recSectionEl.classList.remove('hidden');
  renderMovieCard(movieCardRootEl, {
    movie: pick.movie,
    selectedMoods: getSelectedMoods(),
    index: pick.index,
    total: pick.total,
    cycled: pick.cycled,
    onNext: () => recommendMovie(false),
    onResetMood: () => {
      state.hasRecommended = false;
      state.seenIds.clear();
      recSectionEl.classList.add('hidden');
      document.getElementById('step-mood').scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    onClearEra: () => {
      state.era = 'all';
      state.seenIds.clear();
      renderFilters();
      recommendMovie(false);
    },
    onLowerRating: () => {
      state.minRating = state.minRating <= 6.0 ? 0 : 6.0;
      state.allowPartial = false;
      state.seenIds.clear();
      renderFilters();
      recommendMovie(false);
    },
    onAllowPartial: () => {
      state.allowPartial = true;
      state.seenIds.clear();
      renderFilters();
      recommendMovie(false);
    }
  });

  if (shouldScroll) {
    recSectionEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function toggleMood(moodId) {
  const exists = state.selectedMoodIds.includes(moodId);
  if (exists) {
    state.selectedMoodIds = state.selectedMoodIds.filter((id) => id !== moodId);
  } else {
    if (state.selectedMoodIds.length >= MAX_MOODS) return;
    if (state.moodIntensities[moodId] === undefined) {
      state.moodIntensities[moodId] = 50;
    }
    state.selectedMoodIds = [...state.selectedMoodIds, moodId];
  }
  state.allowPartial = false;
  state.seenIds.clear();
  if (state.selectedMoodIds.length === 0) {
    state.hasRecommended = false;
    recSectionEl.classList.add('hidden');
  }
  renderAllControls();
  if (state.hasRecommended && state.selectedMoodIds.length > 0) {
    recommendMovie(false);
  }
}

function renderAllControls() {
  const moods = getSelectedMoods();
  applyAmbientTheme();
  renderMoodMeta();

  renderMoodGrid(moodGridEl, {
    selectedMoodIds: state.selectedMoodIds,
    maxMoods: MAX_MOODS,
    onToggle: toggleMood
  });

  renderIntensitySlider(sliderRootEl, {
    moods,
    moodIntensities: getActiveIntensityMap(),
    onChange: (moodId, val) => {
      state.moodIntensities[moodId] = val;
      state.allowPartial = false;
      state.seenIds.clear();
      applyAmbientTheme();
      renderFilters();
    },
    onEqualize: () => {
      for (const id of state.selectedMoodIds) {
        state.moodIntensities[id] = 50;
      }
      state.seenIds.clear();
      renderAllControls();
      if (state.hasRecommended) {
        recommendMovie(false);
      }
    }
  });

  renderFilters();
}

async function init() {
  try {
    state.movies = await provider.getMovies();
    const stampEl = document.getElementById('catalogue-stamp');
    if (stampEl && state.movies.length > 0) {
      const years = state.movies.map((m) => m.year);
      const minYear = Math.min(...years);
      const maxYear = Math.max(...years);
      stampEl.textContent = `${state.movies.length} FILMS \u00B7 ${minYear}\u2013${maxYear}`;
    }
    renderAllControls();
  } catch (err) {
    console.error(err);
    movieCardRootEl.innerHTML = `<div class="dossier dossier--empty"><p>Unable to load movies dataset. Please refresh.</p></div>`;
    recSectionEl.classList.remove('hidden');
  }
}

init();
