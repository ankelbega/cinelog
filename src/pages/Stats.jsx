import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Film, Tv, Star, Clock, TrendingUp, BarChart3 } from 'lucide-react';
import DecadeHeatmap from '@/components/stats/DecadeHeatmap';
import { cn } from '@/lib/utils';

const COLORS = ['hsl(25,95%,58%)', 'hsl(200,80%,55%)', 'hsl(160,60%,50%)', 'hsl(280,65%,65%)', 'hsl(340,75%,60%)', 'hsl(50,90%,55%)', 'hsl(120,60%,50%)', 'hsl(230,70%,60%)'];

export default function Stats() {
  const { user } = useCurrentUser();
  const [library, setLibrary] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) loadLibrary();
  }, [user]);

  const loadLibrary = async () => {
    setLoading(true);
    const entries = await base44.entities.LibraryEntry.filter({ user_id: user.id });
    setLibrary(entries);
    setLoading(false);
  };

  const movies = library.filter(e => e.media_type === 'movie');
  const tv = library.filter(e => e.media_type === 'tv');
  const anime = library.filter(e => e.media_type === 'anime');
  const completed = library.filter(e => e.status === 'completed');

  const totalMinutes = completed.reduce((sum, e) => sum + (e.runtime || 0), 0);
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);

  const avgRating = (() => {
    const rated = library.filter(e => e.personal_rating);
    if (!rated.length) return null;
    return (rated.reduce((s, e) => s + e.personal_rating, 0) / rated.length).toFixed(1);
  })();

  const genreCount = {};
  library.forEach(e => {
    (e.genres || []).forEach(g => {
      genreCount[g] = (genreCount[g] || 0) + 1;
    });
  });
  const topGenres = Object.entries(genreCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([name, value]) => ({ name, value }));

  const ratingBuckets = Array.from({ length: 9 }, (_, i) => {
    const min = i + 1;
    const max = min + 1;
    return {
      label: `${min}-${max}`,
      count: library.filter(e => e.personal_rating >= min && e.personal_rating < max).length
    };
  });

  const statusData = [
    { name: 'Watching', value: library.filter(e => e.status === 'watching').length, color: 'hsl(200,80%,55%)' },
    { name: 'Completed', value: library.filter(e => e.status === 'completed').length, color: 'hsl(160,60%,50%)' },
    { name: 'Plan to Watch', value: library.filter(e => e.status === 'plan_to_watch').length, color: 'hsl(50,90%,55%)' },
    { name: 'Dropped', value: library.filter(e => e.status === 'dropped').length, color: 'hsl(0,70%,60%)' },
  ].filter(d => d.value > 0);

  const highestRated = [...library].filter(e => e.personal_rating).sort((a, b) => b.personal_rating - a.personal_rating).slice(0, 5);
  const recentlyAdded = [...library].sort((a, b) => new Date(b.created_date) - new Date(a.created_date)).slice(0, 5);

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <BarChart3 className="w-16 h-16 text-muted-foreground/30 mb-4" />
        <h2 className="text-xl font-heading font-bold">Statistics</h2>
        <p className="text-muted-foreground mt-2">Sign in to view your watch statistics.</p>
      </div>
    );
  }

  const StatCard = ({ icon: StatIcon, label, value, sub }) => (
    <div className="bg-card border border-border rounded-xl p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold mt-1 font-mono tabular-nums">{value ?? '—'}</p>
          {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
        </div>
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <StatIcon className="w-4 h-4 text-primary" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 pb-20 md:pb-6">
      <h1 className="text-2xl font-heading font-bold">My Statistics</h1>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array(8).fill(0).map((_, i) => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard icon={Film} label="Movies" value={movies.length} sub={`${movies.filter(e=>e.status==='completed').length} completed`} />
            <StatCard icon={Tv} label="Series" value={tv.length} sub={`${tv.filter(e=>e.status==='completed').length} completed`} />
            <StatCard icon={Tv} label="Anime" value={anime.length} sub={`${anime.filter(e=>e.status==='completed').length} completed`} />
            <StatCard icon={Star} label="Avg Rating" value={avgRating} sub="personal score" />
            <StatCard icon={Clock} label="Total Hours" value={totalHours.toLocaleString()} sub={totalDays > 0 ? `${totalDays} days` : undefined} />
            <StatCard icon={TrendingUp} label="Total Titles" value={library.length} sub="in library" />
            <StatCard icon={Star} label="Highest Rated" value={highestRated[0]?.personal_rating?.toFixed(1)} sub={highestRated[0]?.title} />
            <StatCard icon={Film} label="Completed" value={completed.length} sub="total finished" />
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Genre distribution */}
            {topGenres.length > 0 && (
              <div className="bg-card border border-border rounded-xl p-5">
                <h3 className="text-sm font-semibold mb-4">Genre Distribution</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={topGenres} cx="50%" cy="50%" innerRadius={50} outerRadius={90} dataKey="value" paddingAngle={3}>
                      {topGenres.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v, n) => [v, n]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-1 mt-2">
                  {topGenres.slice(0, 6).map((g, i) => (
                    <div key={g.name} className="flex items-center gap-1.5 text-xs">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="truncate text-muted-foreground">{g.name} ({g.value})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Status breakdown */}
            {statusData.length > 0 && (
              <div className="bg-card border border-border rounded-xl p-5">
                <h3 className="text-sm font-semibold mb-4">Status Breakdown</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} dataKey="value" paddingAngle={3}>
                      {statusData.map((d, i) => <Cell key={i} fill={d.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-1 mt-2">
                  {statusData.map(d => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.color }} />
                      <span className="truncate text-muted-foreground">{d.name} ({d.value})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Rating distribution */}
          {library.some(e => e.personal_rating) && (
            <div className="bg-card border border-border rounded-xl p-5">
              <h3 className="text-sm font-semibold mb-4">Rating Distribution</h3>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={ratingBuckets} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(25,95%,58%)" radius={[4, 4, 0, 0]} name="Titles" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Top genres list */}
          {topGenres.length > 0 && (
            <div className="bg-card border border-border rounded-xl p-5">
              <h3 className="text-sm font-semibold mb-4">Top 5 Genres</h3>
              <div className="space-y-3">
                {topGenres.slice(0, 5).map((g, i) => {
                  const max = topGenres[0].value;
                  return (
                    <div key={g.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{g.name}</span>
                        <span className="text-muted-foreground">{g.value}</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${(g.value / max) * 100}%`, background: COLORS[i] }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Decade Heatmap */}
          {library.length > 0 && (
            <DecadeHeatmap library={library} />
          )}

          {/* Highest rated + recent */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {highestRated.length > 0 && (
              <div className="bg-card border border-border rounded-xl p-5">
                <h3 className="text-sm font-semibold mb-4">Highest Rated</h3>
                <div className="space-y-3">
                  {highestRated.map(e => (
                    <div key={e.id} className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{e.title}</p>
                        <p className="text-xs text-muted-foreground capitalize">{e.media_type} · {e.year}</p>
                      </div>
                      <div className="shrink-0 bg-primary text-primary-foreground rounded-md px-2 py-1 text-xs font-bold">
                        {e.personal_rating.toFixed(1)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {recentlyAdded.length > 0 && (
              <div className="bg-card border border-border rounded-xl p-5">
                <h3 className="text-sm font-semibold mb-4">Recently Added</h3>
                <div className="space-y-3">
                  {recentlyAdded.map(e => (
                    <div key={e.id} className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{e.title}</p>
                        <p className="text-xs text-muted-foreground capitalize">{e.media_type} · {e.year}</p>
                      </div>
                      <div className={cn(
                        'shrink-0 text-xs font-semibold px-2 py-1 rounded-md',
                        e.status === 'completed' ? 'bg-green-500/10 text-green-600' :
                        e.status === 'watching' ? 'bg-blue-500/10 text-blue-600' :
                        e.status === 'plan_to_watch' ? 'bg-yellow-500/10 text-yellow-600' :
                        'bg-red-500/10 text-red-600'
                      )}>
                        {e.status.replace(/_/g, ' ')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {library.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Add titles to your library to see statistics.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}