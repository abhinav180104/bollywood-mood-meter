const RATING_OPTIONS = [
  { label: 'Any', value: 0 },
  { label: '5.0+', value: 5.0 },
  { label: '6.0+', value: 6.0 },
  { label: '7.0+', value: 7.0 },
  { label: '7.5+', value: 7.5 },
  { label: '8.0+', value: 8.0 }
];

const ERA_OPTIONS = [
  { label: 'All Eras', value: 'all' },
  { label: '2015+', value: 'modern' },
  { label: '2000s', value: '2000s' },
  { label: 'Pre-2000', value: 'classic' }
];

export function renderFilterBar(
  container,
  {
    minRating,
    era,
    matchCount,
    matchTier = 'exact',
    selectedMoodCount = 1,
    onRatingChange,
    onEraChange,
    onRecommend
  }
) {
  const isDisabled = selectedMoodCount === 0;
  const matchSummary = isDisabled
    ? 'Select at least 1 vibe to match films'
    : matchCount === 0
      ? '0 exact matches for this mix'
      : matchTier === 'closest-blend'
        ? `<span class="match-count">${matchCount}</span> closest blends &middot; 2 of 3 moods`
        : `<span class="match-count">${matchCount}</span> ${matchCount === 1 ? 'film' : 'films'} matching your mix`;

  container.innerHTML = `
    <div class="filter-stack">
      <div class="filter-block">
        <span class="filter-caption">Minimum Rating</span>
        <div class="segmented-row" role="group" aria-label="Minimum IMDb rating">
          ${RATING_OPTIONS.map(
            (opt) => `
            <button
              type="button"
              class="seg-btn${minRating === opt.value ? ' is-active' : ''}"
              data-rating="${opt.value}"
            >${opt.label}</button>`
          ).join('')}
        </div>
      </div>

      <div class="filter-block">
        <span class="filter-caption">Release Era</span>
        <div class="segmented-row" role="group" aria-label="Release era">
          ${ERA_OPTIONS.map(
            (opt) => `
            <button
              type="button"
              class="seg-btn${era === opt.value ? ' is-active' : ''}"
              data-era="${opt.value}"
            >${opt.label}</button>`
          ).join('')}
        </div>
      </div>
    </div>

    <div class="console-action">
      <div class="match-line" aria-live="polite">
        ${matchSummary}
      </div>
      <button type="button" id="recommend-btn" class="primary-cta"${isDisabled ? ' disabled' : ''}>
        Recommend a Movie
      </button>
    </div>
  `;

  container.querySelectorAll('[data-rating]').forEach((btn) => {
    btn.addEventListener('click', () => onRatingChange(Number(btn.dataset.rating)));
  });

  container.querySelectorAll('[data-era]').forEach((btn) => {
    btn.addEventListener('click', () => onEraChange(btn.dataset.era));
  });

  container.querySelector('#recommend-btn').addEventListener('click', onRecommend);
}
