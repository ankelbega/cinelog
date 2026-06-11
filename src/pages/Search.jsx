import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

import { base44 } from '@/api/base44Client';
import { searchMulti, getPosterUrl, getGenreNames, isAnime } from '@/lib/tmdb';
import { useCurrentUser } from '@/lib/useCurrentUser';
import MediaDetailModal from '@/components/media/MediaDetailModal';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Search, Star, Film, Tv, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [libraryMap, setLibraryMap] = useState({});
  const { user, profile } = useCurrentUser();
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) {
      setQuery(q);
      doSearch(q);
    }
  }, [searchParams.get('q')]);

  useEffect(() => {
    if (user) loadLibraryMap();
  }, [user]);

  const loadLibraryMap = async () => {
    const library = await base44.entities.LibraryEntry.filter({ user_id: user.id });
    const map = {};
    library.forEach(e => { map[e.tmdb_id] = e; });
    setLibraryMap(map);
  };

  const doSearch = async (q) => {
    if (!q.trim()) return;
    setLoading(true);
    try {
      const res = await searchMulti(q);
      setResults(res);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setSearchParams({ q: query });
    }
  };

  const filtered = results.filter(r => {
    if (filter === 'all') return true;
    if (filter === 'movie') return r.media_type === 'movie';
    if (filter === 'anime') return r.media_type === 'tv' && isAnime(r);
    if (filter === 'tv') return r.media_type === 'tv' && !isAnime(r);
    return true;
  });

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <div>
        <h1 className="text-2xl font-heading font-bold mb-4">Search</h1>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search movies, series, anime…"
              className="pl-9"
            />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
          </Button>
        </form>
      </div>

      {results.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {['all', 'movie', 'tv', 'anime'].map(f => (
            <Button
              key={f}
              variant={filter === f ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(f)}
              className="capitalize"
            >
              {f === 'all' ? 'All' : f === 'movie' ? '🎬 Movies' : f === 'tv' ? '📺 Series' : '🎌 Anime'}
            </Button>
          ))}
          <span className="text-sm text-muted-foreground self-center ml-2">{filtered.length} results</span>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      )}

      {!loading && filtered.length === 0 && query && (
        <div className="text-center py-16 text-muted-foreground">
          <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No results for "{query}"</p>
        </div>
      )}

      <div className="space-y-3">
        {filtered.map(item => {
          const type = item.media_type === 'movie' ? 'movie' : isAnime(item) ? 'anime' : 'tv';
          const title = item.title || item.name;
          const year = (item.release_date || item.first_air_date || '').slice(0, 4);
          const genres = getGenreNames(item.genre_ids);
          const entry = libraryMap[item.id];

          return (
            <div
              key={`${item.id}-${item.media_type}`}
              onClick={() => setSelectedItem(item)}
              className="flex gap-4 p-3 rounded-xl bg-card border border-border hover:border-primary/30 cursor-pointer transition-colors duration-150 group"
            >
              {/* Poster */}
              <div className="shrink-0 w-16 rounded-lg overflow-hidden bg-muted">
                {item.poster_path ? (
                  <img
                    src={getPosterUrl(item.poster_path)}
                    alt={title}
                    className="w-full aspect-[2/3] object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full aspect-[2/3] flex items-center justify-center">
                    {type === 'movie' ? <Film className="w-6 h-6 text-muted-foreground" /> : <Tv className="w-6 h-6 text-muted-foreground" />}
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="flex-1 min-w-0 py-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">{title}</h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {year && <span className="text-xs text-muted-foreground">{year}</span>}
                      <Badge variant="secondary" className="text-xs py-0">
                        {type === 'anime' ? '🎌 Anime' : type === 'movie' ? '🎬 Movie' : '📺 Series'}
                      </Badge>
                      {item.vote_average > 0 && (
                        <span className="flex items-center gap-1 text-xs">
                          <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                          {item.vote_average?.toFixed(1)}
                          <span className="text-muted-foreground">({item.vote_count?.toLocaleString()})</span>
                        </span>
                      )}
                    </div>
                    {genres.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {genres.slice(0, 4).map(g => (
                          <Badge key={g} variant="outline" className="text-xs py-0">{g}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  {entry && (
                    <div className={cn(
                      'shrink-0 text-xs font-semibold px-2 py-1 rounded-md',
                      entry.status === 'completed' ? 'bg-green-500/10 text-green-600' :
                      entry.status === 'watching' ? 'bg-blue-500/10 text-blue-600' :
                      entry.status === 'plan_to_watch' ? 'bg-yellow-500/10 text-yellow-600' :
                      'bg-red-500/10 text-red-600'
                    )}>
                      {entry.personal_rating ? `★ ${entry.personal_rating.toFixed(1)}` : entry.status.replace(/_/g, ' ')}
                    </div>
                  )}
                </div>
                {item.overview && (
                  <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{item.overview}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <MediaDetailModal
        item={selectedItem}
        isOpen={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        userId={user?.id}
        userProfile={profile}
        onLibraryUpdate={loadLibraryMap}
      />
    </div>
  );
}