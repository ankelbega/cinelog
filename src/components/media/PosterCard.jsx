import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Film, Tv, EyeOff } from 'lucide-react';
import { getPosterUrl } from '@/lib/tmdb';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { useSpoilerFree } from '@/lib/SpoilerFreeContext';

export default function PosterCard({ item, mediaType, libraryEntry, onClick }) {
  const { spoilerFree } = useSpoilerFree();
  const [imgError, setImgError] = useState(false);
  const posterUrl = getPosterUrl(item.poster_path);
  const title = item.title || item.name;
  const year = (item.release_date || item.first_air_date || '').slice(0, 4);
  const rating = item.vote_average?.toFixed(1);
  const type = mediaType || item.media_type;

  const handleClick = () => {
    if (onClick) onClick(item);
  };

  const statusColors = {
    watching: 'bg-blue-500',
    completed: 'bg-green-500',
    plan_to_watch: 'bg-yellow-500',
    dropped: 'bg-red-500'
  };

  return (
    <div
      onClick={handleClick}
      className="group relative cursor-pointer select-none"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
    >
      <div className="relative overflow-hidden rounded-lg bg-muted aspect-[2/3]">
        {!imgError && posterUrl ? (
          <img
            src={posterUrl}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-muted">
            {type === 'movie' ? (
              <Film className="w-8 h-8 text-muted-foreground" />
            ) : (
              <Tv className="w-8 h-8 text-muted-foreground" />
            )}
            <span className="text-xs text-muted-foreground text-center px-2 line-clamp-3">{title}</span>
          </div>
        )}

        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end p-3">
          <div className="w-full">
            <p className="text-white text-sm font-semibold line-clamp-2">{title}</p>
            {year && <p className="text-white/70 text-xs mt-0.5">{year}</p>}
          </div>
        </div>

        {/* TMDB rating badge */}
        {rating && Number(rating) > 0 && (
          <div className="absolute top-2 left-2 flex items-center gap-1 bg-black/75 rounded-md px-1.5 py-0.5">
            <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
            <span className="text-white text-xs font-semibold">{rating}</span>
          </div>
        )}

        {/* Library status dot */}
        {libraryEntry && (
          <div className={cn(
            'absolute top-2 right-2 w-2.5 h-2.5 rounded-full ring-2 ring-black/50',
            statusColors[libraryEntry.status] || 'bg-muted'
          )} />
        )}

        {/* Personal rating */}
        {libraryEntry?.personal_rating && (
          <div className="absolute bottom-2 right-2 bg-primary text-primary-foreground rounded-md px-1.5 py-0.5 text-xs font-bold">
            {libraryEntry.personal_rating.toFixed(1)}
          </div>
        )}

        {/* Spoiler-free indicator */}
        {spoilerFree && !(libraryEntry?.status === 'watching' || libraryEntry?.status === 'completed') && (
          <div className="absolute bottom-2 left-2 bg-black/70 text-white rounded-md p-0.5" title="Spoiler-Free protected">
            <EyeOff className="w-3 h-3" />
          </div>
        )}
      </div>
      <div className="mt-2 space-y-0.5">
        <p className="text-sm font-medium truncate">{title}</p>
        <p className="text-xs text-muted-foreground">{year}</p>
      </div>
    </div>
  );
}