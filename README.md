# Bollywood Mood Meter

A curated Hindi cinema recommender that matches films to your current vibe, mood intensity mix, and quality preferences.

## Features
- **8 Curated Moods:** Sukoon, Aashiqui, Josh, Hasna Zaroori Hai, Dimag Ki Batti, Aansu, Safar, and Purane Din.
- **Multi-Mood Blending (Up to 3 Vibes):** Combine up to 3 moods simultaneously with a dynamic **Per-Mood Mixer** (1–3 independent color-coded faders) and vector-distance ranking.
- **Quality & Era Filters:** Minimum IMDb rating filter (defaulting to `7.0+`) and release era filters (`All Eras`, `2015+`, `2000s`, `Pre-2000`).
- **171 Curated Hindi Films (1957–2024):** Zero-dependency static web app with a swappable `LocalJsonMovieProvider` / `TmdbMovieProvider` architecture.

## Local Development
```bash
npm run dev   # Starts local server at http://localhost:5173
npm test      # Runs dataset & recommender verification checks
```

## Hosting
Zero build step required—deployable directly as a static site on GitHub Pages, Vercel, or Netlify.
