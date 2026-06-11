import { useMemo } from 'react';
import { cn } from '@/lib/utils';

const DECADES = [1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];

export default function DecadeHeatmap({ library }) {
  const data = useMemo(() => {
    return DECADES.map(decade => {
      const inDecade = library.filter(e => {
        const y = parseInt(e.year);
        return !isNaN(y) && y >= decade && y < decade + 10;
      });
      return {
        decade,
        label: `${decade}s`,
        movies: inDecade.filter(e => e.media_type === 'movie').length,
        series: inDecade.filter(e => e.media_type === 'tv').length,
        anime: inDecade.filter(e => e.media_type === 'anime').length,
        total: inDecade.length,
      };
    }).filter(d => d.total > 0 || d.decade >= 1970);
  }, [library]);

  const maxTotal = Math.max(...data.map(d => d.total), 1);
  const dominantDecade = data.reduce((max, d) => d.total > max.total ? d : max, data[0]);

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-semibold">Decades Heatmap</h3>
        {dominantDecade?.total > 0 && (
          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
            🏆 {dominantDecade.label}
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground mb-4">Titles watched per decade</p>

      <div className="space-y-2">
        {data.map(d => {
          const widthPct = (d.total / maxTotal) * 100;
          const isDominant = d.decade === dominantDecade?.decade && dominantDecade?.total > 0;
          return (
            <div key={d.decade} className="flex items-center gap-3">
              <span className={cn('text-xs w-12 shrink-0 text-right', isDominant ? 'text-primary font-semibold' : 'text-muted-foreground')}>
                {d.label}
              </span>
              <div className="flex-1 h-6 bg-muted rounded-md overflow-hidden relative">
                {d.total > 0 && (
                  <div className="absolute inset-y-0 left-0 flex" style={{ width: `${widthPct}%` }}>
                    {/* Movies */}
                    {d.movies > 0 && (
                      <div
                        className="h-full bg-primary/70"
                        style={{ width: `${(d.movies / d.total) * 100}%` }}
                        title={`Movies: ${d.movies}`}
                      />
                    )}
                    {/* Series */}
                    {d.series > 0 && (
                      <div
                        className="h-full bg-blue-500/70"
                        style={{ width: `${(d.series / d.total) * 100}%` }}
                        title={`Series: ${d.series}`}
                      />
                    )}
                    {/* Anime */}
                    {d.anime > 0 && (
                      <div
                        className="h-full bg-pink-500/70"
                        style={{ width: `${(d.anime / d.total) * 100}%` }}
                        title={`Anime: ${d.anime}`}
                      />
                    )}
                  </div>
                )}
              </div>
              <span className={cn('text-xs w-6 shrink-0', isDominant ? 'text-primary font-semibold' : 'text-muted-foreground')}>
                {d.total || ''}
              </span>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex gap-4 mt-4">
        {[
          { color: 'bg-primary/70', label: 'Movies' },
          { color: 'bg-blue-500/70', label: 'Series' },
          { color: 'bg-pink-500/70', label: 'Anime' },
        ].map(l => (
          <div key={l.label} className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-sm ${l.color}`} />
            <span className="text-xs text-muted-foreground">{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}