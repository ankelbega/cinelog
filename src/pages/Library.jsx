import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { getPosterUrl } from '@/lib/tmdb';
import MediaDetailModal from '@/components/media/MediaDetailModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BookOpen, Search, Star, Tv, Film, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'watching', label: 'Watching', color: 'bg-blue-500' },
  { value: 'completed', label: 'Completed', color: 'bg-green-500' },
  { value: 'plan_to_watch', label: 'Plan to Watch', color: 'bg-yellow-500' },
  { value: 'dropped', label: 'Dropped', color: 'bg-red-500' },
];

const TYPE_OPTIONS = [
  { value: 'all', label: 'All Types' },
  { value: 'movie', label: '🎬 Movies' },
  { value: 'tv', label: '📺 Series' },
  { value: 'anime', label: '🎌 Anime' },
];

const SORT_OPTIONS = [
  { value: 'recent', label: 'Recently Added' },
  { value: 'rating_desc', label: 'Rating: High → Low' },
  { value: 'rating_asc', label: 'Rating: Low → High' },
  { value: 'title', label: 'Title A–Z' },
];

export default function Library() {
  const { user, profile } = useCurrentUser();
  const [library, setLibrary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const [search, setSearch] = useState('');
  const [selectedEntry, setSelectedEntry] = useState(null);

  useEffect(() => {
    if (user) loadLibrary();
  }, [user]);

  const loadLibrary = async () => {
    setLoading(true);
    try {
      const entries = await base44.entities.LibraryEntry.filter({ user_id: user.id });
      setLibrary(entries);
    } finally {
      setLoading(false);
    }
  };

  const filtered = library
    .filter(e => statusFilter === 'all' || e.status === statusFilter)
    .filter(e => typeFilter === 'all' || e.media_type === typeFilter)
    .filter(e => !search || e.title?.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'rating_desc') return (b.personal_rating || 0) - (a.personal_rating || 0);
      if (sortBy === 'rating_asc') return (a.personal_rating || 0) - (b.personal_rating || 0);
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
      return new Date(b.created_date) - new Date(a.created_date);
    });

  const counts = {
    all: library.length,
    watching: library.filter(e => e.status === 'watching').length,
    completed: library.filter(e => e.status === 'completed').length,
    plan_to_watch: library.filter(e => e.status === 'plan_to_watch').length,
    dropped: library.filter(e => e.status === 'dropped').length,
  };

  const statusColors = {
    watching: 'bg-blue-500/10 text-blue-600 border-blue-200',
    completed: 'bg-green-500/10 text-green-600 border-green-200',
    plan_to_watch: 'bg-yellow-500/10 text-yellow-600 border-yellow-200',
    dropped: 'bg-red-500/10 text-red-600 border-red-200',
  };

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <BookOpen className="w-16 h-16 text-muted-foreground/30 mb-4" />
        <h2 className="text-xl font-heading font-bold">Your Library</h2>
        <p className="text-muted-foreground mt-2">Sign in to track movies, series, and anime.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-heading font-bold">My Library</h1>
        <span className="text-sm text-muted-foreground">{library.length} titles</span>
      </div>

      {/* Status tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {STATUS_OPTIONS.map(s => (
          <Button
            key={s.value}
            variant={statusFilter === s.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setStatusFilter(s.value)}
            className="shrink-0 gap-1.5"
          >
            {s.color && <span className={cn('w-2 h-2 rounded-full', s.color)} />}
            {s.label}
            <span className="text-xs opacity-70">({counts[s.value] || 0})</span>
          </Button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search library…" className="pl-9 h-8" />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-36 h-8 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TYPE_OPTIONS.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-44 h-8 text-sm">
            <SlidersHorizontal className="w-3 h-3 mr-1.5" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array(12).fill(0).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-[2/3] rounded-lg bg-muted animate-pulse" />
              <div className="h-3 w-3/4 bg-muted rounded animate-pulse" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>{search ? `No results for "${search}"` : 'No titles in this category yet.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filtered.map(entry => (
            <div
              key={entry.id}
              onClick={() => setSelectedEntry(entry)}
              className="group cursor-pointer space-y-2"
            >
              <div className="relative rounded-lg overflow-hidden aspect-[2/3] bg-muted">
                {entry.poster_path ? (
                  <img
                    src={getPosterUrl(entry.poster_path)}
                    alt={entry.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    {entry.media_type === 'movie' ? <Film className="w-8 h-8 text-muted-foreground" /> : <Tv className="w-8 h-8 text-muted-foreground" />}
                  </div>
                )}
                {/* Status indicator */}
                <div className={cn(
                  'absolute top-2 left-2 text-xs font-semibold px-1.5 py-0.5 rounded-md border',
                  statusColors[entry.status]
                )}>
                  {entry.status === 'plan_to_watch' ? 'PTW' :
                   entry.status === 'watching' ? '▶' :
                   entry.status === 'completed' ? '✓' : '✗'}
                </div>
                {/* Rating */}
                {entry.personal_rating && (
                  <div className="absolute bottom-2 right-2 bg-primary text-primary-foreground rounded-md px-1.5 py-0.5 text-xs font-bold">
                    {entry.personal_rating.toFixed(1)}
                  </div>
                )}
                {/* Progress for TV */}
                {(entry.season_progress || entry.episode_progress) && (
                  <div className="absolute bottom-2 left-2 bg-black/75 text-white rounded-md px-1.5 py-0.5 text-xs font-semibold">
                    S{entry.season_progress || 1}E{entry.episode_progress || 1}
                  </div>
                )}
              </div>
              <div>
                <p className="text-xs font-medium truncate group-hover:text-primary transition-colors">{entry.title}</p>
                <p className="text-xs text-muted-foreground">{entry.year}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Fake item modal (re-uses MediaDetailModal by building fake TMDB item from entry) */}
      {selectedEntry && (
        <MediaDetailModal
          item={{
            id: selectedEntry.tmdb_id,
            title: selectedEntry.title,
            name: selectedEntry.title,
            media_type: selectedEntry.media_type === 'anime' ? 'tv' : selectedEntry.media_type,
            poster_path: selectedEntry.poster_path,
            vote_average: selectedEntry.tmdb_rating,
            genre_ids: [],
            release_date: selectedEntry.year ? `${selectedEntry.year}-01-01` : '',
            first_air_date: selectedEntry.year ? `${selectedEntry.year}-01-01` : '',
            origin_country: selectedEntry.media_type === 'anime' ? ['JP'] : [],
          }}
          isOpen={!!selectedEntry}
          onClose={() => setSelectedEntry(null)}
          userId={user?.id}
          userProfile={profile}
          onLibraryUpdate={loadLibrary}
        />
      )}
    </div>
  );
}