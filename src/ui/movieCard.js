import { getMoodById } from '../config/moods.js';

export function renderMovieCard(
  container,
  {
    movie,
    selectedMoods,
    index,
    total,
    cycled,
    onNext,
    onResetMood,
    onClearEra,
    onLowerRating,
    onAllowPartial
  }
) {
  const primarySelected = selectedMoods[0];

  if (!movie) {
    const moodNames = selectedMoods.map((m) => m.name).join(' + ');
    container.innerHTML = `
      <div class="dossier dossier--empty reveal-in">
        <p class="dossier-kicker">NO EXACT MATCH</p>
        <h3 class="empty-heading">No films match this exact filter combination.</h3>
        <p class="empty-copy">
          Broaden the release era or lower the IMDb threshold to see ${moodNames} recommendations.
        </p>
        <div class="dossier-actions">
          ${selectedMoods.length > 1 ? `<button type="button" class="primary-cta primary-cta--inline" id="empty-allow-partial">Show Closest Partial Matches</button>` : ''}
          <button type="button" class="quiet-btn" id="empty-all-eras">Show All Eras</button>
          <button type="button" class="quiet-btn" id="empty-lower-rating">Set IMDb 7.0+</button>
        </div>
      </div>
    `;

    const partialBtn = container.querySelector('#empty-allow-partial');
    if (partialBtn && onAllowPartial) {
      partialBtn.addEventListener('click', onAllowPartial);
    }
    container.querySelector('#empty-all-eras').addEventListener('click', onClearEra);
    container.querySelector('#empty-lower-rating').addEventListener('click', onLowerRating);
    return;
  }

  const pickNum = String(index).padStart(2, '0');
  const totalNum = String(total).padStart(2, '0');
  const matchedIds = movie.matchedMoods?.length ? movie.matchedMoods : [movie.primaryMood];
  const matchedMoodObjs = matchedIds.map((id) => getMoodById(id));
  const posterMoodLabel = matchedMoodObjs.map((m) => m.name).join(' + ');
  const subMoodLabel =
    matchedMoodObjs.length > 1
      ? matchedMoodObjs
          .map((m) => `${m.name} ${movie.moodProfile?.[m.id] ?? movie.intensity}`)
          .join(' \u00B7 ')
      : `${primarySelected.name} (${primarySelected.englishLabel})`;

  container.innerHTML = `
    <article class="dossier reveal-in">
      <div class="poster-plate">
        <div class="poster-plate__frame">
          <span class="poster-plate__year">${movie.year}</span>
          <div class="poster-plate__center">
            <span class="poster-plate__mood">${posterMoodLabel}</span>
            <h2 class="poster-plate__title">${movie.title}</h2>
          </div>
          <span class="poster-plate__dir">DIRECTED BY ${movie.director.toUpperCase()}</span>
        </div>
      </div>

      <div class="dossier-body">
        <div class="dossier-top">
          <span class="pick-slate">PICK ${pickNum} OF ${totalNum}${movie.matchTier === 'closest-blend' ? ' &middot; 2 OF 3 MOODS' : ''}${cycled ? ' &middot; CYCLED' : ''}</span>
          <div class="dossier-scores">
            <span class="match-tag">${movie.matchScore}% Match</span>
            <span class="imdb-tag" aria-label="IMDb rating ${movie.imdbRating}">IMDb ${movie.imdbRating.toFixed(1)}</span>
          </div>
        </div>

        <div class="dossier-headline">
          <h3 class="dossier-title">${movie.title}</h3>
          <p class="dossier-sub">${movie.year} &middot; ${movie.runtime} &middot; ${subMoodLabel}</p>
        </div>

        <div class="dossier-synopsis">
          <span class="meta-label">Why It Fits Right Now</span>
          <p>${movie.synopsis}</p>
        </div>

        <div class="dossier-credits">
          <div class="credit-row">
            <span class="meta-label">Director</span>
            <span class="meta-val">${movie.director}</span>
          </div>
          <div class="credit-row">
            <span class="meta-label">Starring</span>
            <span class="meta-val">${movie.cast.join(', ')}</span>
          </div>
        </div>

        <div class="dossier-tags" aria-label="Vibe tags">
          ${movie.tags.map((tag) => `<span class="micro-tag">${tag}</span>`).join('')}
        </div>

        <div class="dossier-actions">
          <button type="button" id="next-movie-btn" class="primary-cta primary-cta--inline">
            Give Me Another
          </button>
          <button type="button" id="change-mood-btn" class="quiet-btn">
            Change Mood
          </button>
        </div>
      </div>
    </article>
  `;

  container.querySelector('#next-movie-btn').addEventListener('click', onNext);
  container.querySelector('#change-mood-btn').addEventListener('click', onResetMood);
}
