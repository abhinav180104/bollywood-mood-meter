import { getIntensityTier, getIntensityTierLabel } from '../services/recommender.js';

const PRESETS = [
  { label: 'Subtle', value: 20 },
  { label: 'Balanced', value: 50 },
  { label: 'Intense', value: 85 }
];

function shortTierLabel(val) {
  const tier = getIntensityTier(val);
  if (tier === 'low') return 'Subtle';
  if (tier === 'balanced') return 'Balanced';
  return 'Peak';
}

function buildMixSummary(moods, moodIntensities) {
  return moods
    .map((m) => `${shortTierLabel(moodIntensities[m.id] ?? 50)} ${m.name}`)
    .join(' \u00B7 ');
}

export function renderIntensitySlider(
  container,
  { moods, moodIntensities, onChange, onEqualize }
) {
  if (moods.length === 0) {
    container.innerHTML = `
      <div class="mixer-empty">
        Select 1 to 3 moods to tune your intensity mix.
      </div>
    `;
    return;
  }

  if (moods.length === 1) {
    const mood = moods[0];
    const intensity = moodIntensities[mood.id] ?? 50;
    const tier = getIntensityTier(intensity);
    const tierLabel = getIntensityTierLabel(intensity);
    const flavorText = mood.intensityLabels[tier];

    container.innerHTML = `
      <div class="fader-block">
        <div class="fader-readout-row">
          <div>
            <span class="fader-tier" id="intensity-tier-badge">${tierLabel}</span>
            <p class="fader-caption" id="intensity-flavor">${flavorText}</p>
          </div>
          <div class="fader-num" id="intensity-score-pill">${String(intensity).padStart(2, '0')}<span>/100</span></div>
        </div>

        <div class="fader-track-wrap">
          <input
            type="range"
            id="intensity-range"
            class="fader-range"
            min="0"
            max="100"
            value="${intensity}"
            aria-label="${mood.name} intensity from 0 to 100"
          />
          <div class="fader-ticks" aria-hidden="true">
            <span>0</span>
            <span>25</span>
            <span>50</span>
            <span>75</span>
            <span>100</span>
          </div>
        </div>

        <div class="segmented-row" role="group" aria-label="Quick intensity presets">
          ${PRESETS.map(
            (p) => `
            <button
              type="button"
              class="seg-btn${Math.abs(intensity - p.value) <= 10 ? ' is-active' : ''}"
              data-preset="${p.value}"
            >
              ${p.label}
            </button>`
          ).join('')}
        </div>
      </div>
    `;

    const rangeEl = container.querySelector('#intensity-range');
    const scorePill = container.querySelector('#intensity-score-pill');
    const tierBadge = container.querySelector('#intensity-tier-badge');
    const flavorEl = container.querySelector('#intensity-flavor');

    rangeEl.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      const nextTier = getIntensityTier(val);
      scorePill.innerHTML = `${String(val).padStart(2, '0')}<span>/100</span>`;
      tierBadge.textContent = getIntensityTierLabel(val);
      flavorEl.textContent = mood.intensityLabels[nextTier];

      container.querySelectorAll('.seg-btn').forEach((btn) => {
        const pVal = Number(btn.dataset.preset);
        btn.classList.toggle('is-active', Math.abs(val - pVal) <= 10);
      });

      onChange(mood.id, val);
    });

    container.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.preset);
        rangeEl.value = String(val);
        rangeEl.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
    return;
  }

  // Multi-mood Per-Mood Mixer (2-3 independent color-coded faders)
  container.innerHTML = `
    <div class="mixer-header">
      <span class="mixer-summary" id="mixer-summary">${buildMixSummary(moods, moodIntensities)}</span>
      <button type="button" id="mixer-equalize-btn" class="mixer-equalize-btn">Equalize</button>
    </div>
    <div class="mixer-stack">
      ${moods
        .map((mood) => {
          const val = moodIntensities[mood.id] ?? 50;
          return `
            <div class="mixer-channel" style="--channel-color: ${mood.color}; --channel-pct: ${val}%">
              <div class="mixer-channel__top">
                <div class="mixer-channel__label">
                  <span class="mixer-channel__dot" aria-hidden="true"></span>
                  <span class="mixer-channel__name">${mood.name}</span>
                  <span class="mixer-channel__tier" data-tier-for="${mood.id}">${shortTierLabel(val)}</span>
                </div>
                <span class="mixer-channel__val" data-val-for="${mood.id}">${String(val).padStart(2, '0')}</span>
              </div>
              <input
                type="range"
                class="mixer-range"
                min="0"
                max="100"
                value="${val}"
                data-mood-id="${mood.id}"
                aria-label="${mood.name} intensity from 0 to 100"
              />
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  const summaryEl = container.querySelector('#mixer-summary');
  const liveIntensities = { ...moodIntensities };

  container.querySelectorAll('.mixer-range').forEach((rangeEl) => {
    rangeEl.addEventListener('input', (e) => {
      const moodId = e.target.dataset.moodId;
      const val = Number(e.target.value);
      liveIntensities[moodId] = val;
      const channelEl = e.target.closest('.mixer-channel');
      channelEl.style.setProperty('--channel-pct', `${val}%`);

      const valEl = container.querySelector(`[data-val-for="${moodId}"]`);
      const tierEl = container.querySelector(`[data-tier-for="${moodId}"]`);
      if (valEl) valEl.textContent = String(val).padStart(2, '0');
      if (tierEl) tierEl.textContent = shortTierLabel(val);

      summaryEl.textContent = buildMixSummary(moods, liveIntensities);

      onChange(moodId, val);
    });
  });

  container.querySelector('#mixer-equalize-btn').addEventListener('click', onEqualize);
}
