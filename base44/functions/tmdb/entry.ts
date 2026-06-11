import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const API_KEY = Deno.env.get('TMDB_API_KEY');

async function tmdbFetch(path, params = {}) {
  const url = new URL(`${TMDB_BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json' }
  });
  if (!res.ok) throw new Error(`TMDB ${res.status}: ${path}`);
  return res.json();
}

Deno.serve(async (req) => {
  try {
    const { action, params = {} } = await req.json();

    let data;
    switch (action) {
      case 'trending':
        data = await tmdbFetch(`/trending/${params.media_type || 'all'}/${params.time_window || 'week'}`);
        break;
      case 'search':
        data = await tmdbFetch('/search/multi', { query: params.query, page: params.page || 1 });
        break;
      case 'discover_movies':
        data = await tmdbFetch('/discover/movie', { sort_by: params.sort_by || 'popularity.desc', page: params.page || 1, with_genres: params.with_genres });
        break;
      case 'discover_tv':
        data = await tmdbFetch('/discover/tv', { sort_by: params.sort_by || 'popularity.desc', page: params.page || 1, with_genres: params.with_genres });
        break;
      case 'movie_details':
        data = await tmdbFetch(`/movie/${params.id}`, { append_to_response: 'external_ids' });
        break;
      case 'tv_details':
        data = await tmdbFetch(`/tv/${params.id}`, { append_to_response: 'external_ids' });
        break;
      case 'genres':
        const [movies, tv] = await Promise.all([
          tmdbFetch('/genre/movie/list'),
          tmdbFetch('/genre/tv/list'),
        ]);
        data = { movie: movies.genres, tv: tv.genres };
        break;
      case 'watch_providers':
        const providerPath = params.media_type === 'movie'
          ? `/movie/${params.id}/watch/providers`
          : `/tv/${params.id}/watch/providers`;
        data = await tmdbFetch(providerPath);
        break;
      default:
        return Response.json({ error: 'Unknown action' }, { status: 400 });
    }

    return Response.json(data);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});