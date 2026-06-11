import { base44 } from '@/api/base44Client';

const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';
const TMDB_IMAGE_ORIGINAL = 'https://image.tmdb.org/t/p/original';

export const getPosterUrl = (path) => path ? `${TMDB_IMAGE_BASE}${path}` : null;
export const getBackdropUrl = (path) => path ? `${TMDB_IMAGE_ORIGINAL}${path}` : null;

// All TMDB calls go through the backend function
const tmdb = async (action, params = {}) => {
  const res = await base44.functions.invoke('tmdb', { action, params });
  return res.data;
};

export const searchMulti = async (query) => {
  if (!query.trim()) return [];
  const res = await tmdb('search', { query });
  return (res.results || []).filter(r => r.media_type === 'movie' || r.media_type === 'tv');
};

export const getMovieDetails = async (id) => {
  return await tmdb('movie_details', { id });
};

export const getTvDetails = async (id) => {
  return await tmdb('tv_details', { id });
};

export const discoverByGenres = async (genreIds, mediaType = 'movie', page = 1) => {
  const action = mediaType === 'movie' ? 'discover_movies' : 'discover_tv';
  return await tmdb(action, { with_genres: genreIds.join(','), sort_by: 'popularity.desc', page });
};

export const getTrending = async (mediaType = 'all', timeWindow = 'week') => {
  return await tmdb('trending', { media_type: mediaType, time_window: timeWindow });
};

export const getGenres = async (mediaType = 'movie') => {
  const res = await tmdb('genres');
  return { genres: mediaType === 'movie' ? res.movie : res.tv };
};

export const isAnime = (item) => {
  const originCountries = item.origin_country || [];
  const genreIds = item.genre_ids || (item.genres || []).map(g => g.id);
  return item.media_type === 'tv' && (
    originCountries.includes('JP') ||
    genreIds.includes(16)
  );
};

export const getMediaType = (item) => {
  if (item.media_type === 'movie') return 'movie';
  if (item.media_type === 'tv') {
    return isAnime(item) ? 'anime' : 'tv';
  }
  return item.media_type;
};

export const formatRuntime = (minutes) => {
  if (!minutes) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
};

export const GENRE_MAP = {
  28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime',
  99: 'Documentary', 18: 'Drama', 10751: 'Family', 14: 'Fantasy', 36: 'History',
  27: 'Horror', 10402: 'Music', 9648: 'Mystery', 10749: 'Romance', 878: 'Sci-Fi',
  10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western',
  10759: 'Action & Adventure', 10762: 'Kids', 10763: 'News', 10764: 'Reality',
  10765: 'Sci-Fi & Fantasy', 10766: 'Soap', 10767: 'Talk', 10768: 'War & Politics'
};

export const getGenreNames = (genreIds) => {
  return (genreIds || []).map(id => GENRE_MAP[id] || '').filter(Boolean);
};