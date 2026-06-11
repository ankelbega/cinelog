import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { getTrending, discoverByGenres } from '@/lib/tmdb';
import MediaRow from '@/components/media/MediaRow';
import MediaDetailModal from '@/components/media/MediaDetailModal';
import { Sparkles, TrendingUp } from 'lucide-react';
import WatchChallengeWidget from '@/components/challenge/WatchChallengeWidget';

const TOP_GENRE_LABELS = {
  28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime',
  18: 'Drama', 14: 'Fantasy', 27: 'Horror', 10749: 'Romance', 878: 'Sci-Fi',
  53: 'Thriller', 37: 'Western', 10765: 'Sci-Fi & Fantasy', 10759: 'Action & Adventure'
};

export default function Home() {
  const { user, profile } = useCurrentUser();
  const [rows, setRows] = useState([]);
  const [trending, setTrending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [libraryMap, setLibraryMap] = useState({});

  useEffect(() => {
    loadContent();
  }, [user]);

  const loadContent = async () => {
    setLoading(true);
    try {
      if (user) {
        const library = await base44.entities.LibraryEntry.filter({ user_id: user.id });
        const map = {};
        library.forEach(e => { map[e.tmdb_id] = e; });
        setLibraryMap(map);

        if (library.length > 0) {
          await loadPersonalized(library);
        } else {
          await loadTrending();
        }
      } else {
        await loadTrending();
      }
    } finally {
      setLoading(false);
    }
  };

  const loadTrending = async () => {
    const all = await getTrending('all', 'week');
    const results = all.results || [];
    const movies = results.filter(i => i.media_type === 'movie').slice(0, 20);
    const tv = results.filter(i => i.media_type === 'tv').slice(0, 20);
    setTrending([
      { title: '🔥 Trending Movies', items: movies },
      { title: '📺 Trending Series', items: tv },
    ]);
  };

  const loadPersonalized = async (library) => {
    // Compute genre frequency from library
    const genreCount = {};
    library.forEach(entry => {
      (entry.genres || []).forEach(g => {
        // Find genre ID from name
        const gId = Object.entries(TOP_GENRE_LABELS).find(([, v]) => v === g)?.[0];
        if (gId) genreCount[gId] = (genreCount[gId] || 0) + 1;
      });
    });

    const topGenreIds = Object.entries(genreCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([id]) => Number(id));

    const recs = [];

    if (topGenreIds.length > 0) {
      const [movieRecs, tvRecs] = await Promise.all([
        discoverByGenres(topGenreIds.slice(0, 2), 'movie'),
        discoverByGenres(topGenreIds.slice(0, 2), 'tv'),
      ]);

      const genreLabel = topGenreIds.slice(0, 2).map(id => TOP_GENRE_LABELS[id]).filter(Boolean).join(' & ');
      if (movieRecs.results?.length) {
        recs.push({
          title: `🎬 Because you like ${genreLabel}`,
          items: movieRecs.results.slice(0, 20).map(i => ({ ...i, media_type: 'movie' }))
        });
      }
      if (tvRecs.results?.length) {
        recs.push({
          title: `📺 Top ${genreLabel} Series`,
          items: tvRecs.results.slice(0, 20).map(i => ({ ...i, media_type: 'tv' }))
        });
      }
    }

    // Check if user likes anime
    const hasAnime = library.some(e => e.media_type === 'anime');
    if (hasAnime || genreCount['16'] > 0) {
      const animeRecs = await discoverByGenres([16], 'tv');
      if (animeRecs.results?.length) {
        recs.push({
          title: '🎌 Top Anime for you',
          items: animeRecs.results.slice(0, 20).map(i => ({ ...i, media_type: 'tv' }))
        });
      }
    }

    // Always add trending as final row
    const trendingAll = await getTrending('all', 'week');
    const trendingItems = (trendingAll.results || []).filter(i => i.media_type === 'movie' || i.media_type === 'tv').slice(0, 20);
    recs.push({
      title: '🔥 Trending Now',
      items: trendingItems
    });

    setRows(recs);
  };

  const displayRows = rows.length > 0 ? rows : trending;

  return (
    <div className="space-y-10 pb-20 md:pb-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/20 via-primary/5 to-background border border-border p-8 md:p-12">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-3">
            {user ? (
              <>
                <Sparkles className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium text-primary">Recommended for you</span>
              </>
            ) : (
              <>
                <TrendingUp className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium text-primary">Trending this week</span>
              </>
            )}
          </div>
          <h1 className="text-3xl md:text-5xl font-heading font-bold leading-tight">
            {user ? `Welcome back, ${profile?.username || 'Cinephile'}` : 'Your Personal Cinema Journal'}
          </h1>
          <p className="text-muted-foreground mt-2 max-w-lg text-sm md:text-base">
            {user
              ? 'Discover titles tailored to your taste.'
              : 'Track movies, series, and anime. Rate, review, and share your watchlists.'}
          </p>
        </div>
        {/* Decorative circles */}
        <div className="absolute right-0 top-0 w-64 h-64 rounded-full bg-primary/5 -translate-y-1/2 translate-x-1/2" />
        <div className="absolute right-16 bottom-0 w-40 h-40 rounded-full bg-primary/10 translate-y-1/2" />
      </div>

      {/* Watch Challenge */}
      {user && (
        <WatchChallengeWidget userId={user.id} library={Object.values(libraryMap)} />
      )}

      {/* Content rows */}
      {loading ? (
        <div className="space-y-10">
          {[1, 2, 3].map(i => (
            <MediaRow key={i} loading title="" items={[]} />
          ))}
        </div>
      ) : (
        <div className="space-y-10">
          {displayRows.map((row, i) => (
            <MediaRow
              key={i}
              title={row.title}
              items={row.items}
              libraryMap={libraryMap}
              onItemClick={setSelectedItem}
            />
          ))}
        </div>
      )}

      <MediaDetailModal
        item={selectedItem}
        isOpen={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        userId={user?.id}
        userProfile={profile}
        onLibraryUpdate={loadContent}
      />
    </div>
  );
}