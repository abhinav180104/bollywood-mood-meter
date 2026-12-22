import { MOODS } from '../config/moods.js';

export function renderMoodGrid(container, { selectedMoodIds, maxMoods = 3, onToggle }) {
  container.innerHTML = '';
  const isAtCap = selectedMoodIds.length >= maxMoods;

  MOODS.forEach((mood) => {
    const isSelected = selectedMoodIds.includes(mood.id);
    const isCapped = !isSelected && isAtCap;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `mood-tile${isSelected ? ' is-selected' : ''}${isCapped ? ' is-capped' : ''}`;
    card.setAttribute('aria-pressed', String(isSelected));
    if (isCapped) {
      card.setAttribute('aria-disabled', 'true');
      card.title = `Max ${maxMoods} moods selected`;
    }
    card.dataset.moodId = mood.id;
    card.style.setProperty('--tile-color', mood.color);
    card.style.setProperty('--tile-rgb', mood.glowRgb);

    card.innerHTML = `
      <div class="mood-tile__top">
        <span class="mood-tile__index">${mood.index}</span>
        <span class="mood-tile__devanagari" lang="hi">${mood.devanagari}</span>
      </div>
      <div class="mood-tile__title">${mood.name}</div>
      <div class="mood-tile__english">${mood.englishLabel}</div>
      <p class="mood-tile__desc">${mood.description}</p>
    `;

    card.addEventListener('click', () => {
      if (!isCapped) onToggle(mood.id);
    });
    container.appendChild(card);
  });
}
