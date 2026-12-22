export class LocalJsonMovieProvider {
  constructor(url = './src/data/movies.json') {
    this.url = url;
    this.cache = null;
  }

  async getMovies() {
    if (this.cache) {
      return this.cache;
    }
    const response = await fetch(this.url);
    if (!response.ok) {
      throw new Error(`Failed to load movie dataset (${response.status})`);
    }
    const data = await response.json();
    this.cache = data;
    return data;
  }
}

/**
 * Clean drop-in adapter skeleton for future TMDB API integration.
 * Swap `new LocalJsonMovieProvider()` in `src/main.js` with `new TmdbMovieProvider(apiKey)`
 * without changing any UI or recommender logic.
 */
export const TMDB_GENRE_MAP = {
  35: 'hasna',
  18: 'aansu',
  10749: 'aashiqui',
  28: 'josh',
  53: 'dimag',
  9648: 'dimag',
  12: 'safar'
};

export class TmdbMovieProvider {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseUrl = 'https://api.themoviedb.org/3';
  }

  normalizeTmdbMovie(raw) {
    const year = raw.release_date ? Number(raw.release_date.slice(0, 4)) : 2020;
    const mappedMoods = (raw.genre_ids || [])
      .map((id) => TMDB_GENRE_MAP[id])
      .filter(Boolean);
    const primaryMood = mappedMoods[0] || (year < 2000 ? 'purane-din' : 'sukoon');
    const moods = mappedMoods.length ? [...new Set(mappedMoods)] : [primaryMood];
    const moodProfile = Object.fromEntries(moods.map((m) => [m, 50]));

    return {
      id: `tmdb-${raw.id}`,
      title: raw.title,
      year,
      runtime: '2h 15m',
      runtimeMinutes: 135,
      imdbRating: Number((raw.vote_average || 7.0).toFixed(1)),
      director: 'TMDB Director',
      cast: ['Featured Cast'],
      primaryMood,
      moods,
      intensity: 50,
      moodProfile,
      synopsis: raw.overview || 'Critically acclaimed Hindi cinema.',
      tags: ['Hindi Cinema', year < 2000 ? 'Classic' : 'Featured']
    };
  }

  async getMovies() {
    if (!this.apiKey) {
      throw new Error('TMDB API key is required for TmdbMovieProvider.');
    }
    const url = `${this.baseUrl}/discover/movie?api_key=${encodeURIComponent(this.apiKey)}&with_original_language=hi&sort_by=vote_average.desc&vote_count.gte=150`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`TMDB request failed (${response.status})`);
    }
    const payload = await response.json();
    return (payload.results || []).map((item) => this.normalizeTmdbMovie(item));
  }
}
