import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, Monitor } from 'lucide-react';

const LOGO_BASE = 'https://image.tmdb.org/t/p/w45';

// Detect country from browser locale
function getBrowserCountry() {
  const lang = navigator.language || 'en-US';
  const parts = lang.split('-');
  return parts.length > 1 ? parts[1].toUpperCase() : 'US';
}

export default function WatchProviders({ tmdbId, mediaType, userCountry }) {
  const [providers, setProviders] = useState(null);
  const [loading, setLoading] = useState(true);
  const country = userCountry || getBrowserCountry();

  useEffect(() => {
    if (!tmdbId) return;
    loadProviders();
  }, [tmdbId, mediaType]);

  const loadProviders = async () => {
    setLoading(true);
    try {
      const res = await base44.functions.invoke('tmdb', {
        action: 'watch_providers',
        params: { id: tmdbId, media_type: mediaType === 'movie' ? 'movie' : 'tv' }
      });
      setProviders(res.data?.results || {});
    } catch {
      setProviders({});
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
        <Loader2 className="w-3 h-3 animate-spin" /> Loading streaming info…
      </div>
    );
  }

  const countryData = providers?.[country];

  if (!countryData) {
    return (
      <p className="text-xs text-muted-foreground italic py-1">
        Not available for streaming in your region ({country}).
      </p>
    );
  }

  const sections = [
    { key: 'flatrate', label: 'Stream' },
    { key: 'rent', label: 'Rent' },
    { key: 'buy', label: 'Buy' },
  ].filter(s => countryData[s.key]?.length > 0);

  if (!sections.length) {
    return (
      <p className="text-xs text-muted-foreground italic py-1">
        Not available for streaming in your region ({country}).
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Monitor className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Where to Watch ({country})</span>
      </div>
      {sections.map(({ key, label }) => (
        <div key={key}>
          <p className="text-xs text-muted-foreground mb-1.5">{label}</p>
          <div className="flex flex-wrap gap-2">
            {countryData[key].map(p => (
              <a
                key={p.provider_id}
                href={countryData.link}
                target="_blank"
                rel="noopener noreferrer"
                title={p.provider_name}
                className="group flex items-center gap-1.5 bg-muted hover:bg-secondary rounded-lg px-2 py-1 transition-colors"
              >
                {p.logo_path ? (
                  <img src={`${LOGO_BASE}${p.logo_path}`} alt={p.provider_name} className="w-5 h-5 rounded" />
                ) : null}
                <span className="text-xs font-medium truncate max-w-[80px]">{p.provider_name}</span>
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}