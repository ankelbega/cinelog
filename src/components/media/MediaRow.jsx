import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import PosterCard from './PosterCard';

export default function MediaRow({ title, items = [], libraryMap = {}, onItemClick, loading }) {
  const scrollRef = useRef(null);

  const scroll = (dir) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: dir * 280, behavior: 'smooth' });
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-6 w-48 rounded bg-muted animate-pulse" />
        <div className="flex gap-3 overflow-hidden">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="shrink-0 w-36">
              <div className="aspect-[2/3] rounded-lg bg-muted animate-pulse" />
              <div className="h-3 w-24 bg-muted rounded mt-2 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!items.length) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">{title}</h2>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" className="w-7 h-7" onClick={() => scroll(-1)} aria-label="Scroll left">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" className="w-7 h-7" onClick={() => scroll(1)} aria-label="Scroll right">
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {items.map((item) => (
          <div key={`${item.id}-${item.media_type}`} className="shrink-0 w-36">
            <PosterCard
              item={item}
              mediaType={item.media_type}
              libraryEntry={libraryMap[item.id]}
              onClick={onItemClick}
            />
          </div>
        ))}
      </div>
    </div>
  );
}