import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { getMovieDetails, getTvDetails, getPosterUrl, getBackdropUrl, formatRuntime, getGenreNames, isAnime } from '@/lib/tmdb';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Star, ExternalLink, Clock, Film, Tv, Plus, Check, Loader2, X, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import AddToListButton from '@/components/media/AddToListButton';
import WatchProviders from '@/components/media/WatchProviders';
import ReviewsSection from '@/components/media/ReviewsSection';
import { useSpoilerFree } from '@/lib/SpoilerFreeContext';

const STATUS_OPTIONS = [
  { value: 'watching', label: 'Watching' },
  { value: 'completed', label: 'Completed' },
  { value: 'plan_to_watch', label: 'Plan to Watch' },
  { value: 'dropped', label: 'Dropped' },
];

export default function MediaDetailModal({ item, isOpen, onClose, userId, userProfile, onLibraryUpdate }) {
  const { spoilerFree } = useSpoilerFree();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [libraryEntry, setLibraryEntry] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    status: 'plan_to_watch',
    personal_rating: '',
    personal_review: '',
    season_progress: '',
    episode_progress: '',
  });

  const mediaType = item?.media_type === 'movie' ? 'movie' : (isAnime(item || {}) ? 'anime' : 'tv');
  const isTV = mediaType === 'tv' || mediaType === 'anime';

  useEffect(() => {
    if (!item || !isOpen) return;
    loadDetails();
    if (userId) loadLibraryEntry();
  }, [item, isOpen, userId]);

  const loadDetails = async () => {
    setLoading(true);
    try {
      let d;
      if (item.media_type === 'movie') {
        d = await getMovieDetails(item.id);
      } else {
        d = await getTvDetails(item.id);
      }
      setDetails(d);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadLibraryEntry = async () => {
    const entries = await base44.entities.LibraryEntry.filter({ user_id: userId, tmdb_id: item.id });
    if (entries.length > 0) {
      const entry = entries[0];
      setLibraryEntry(entry);
      setForm({
        status: entry.status,
        personal_rating: entry.personal_rating?.toString() || '',
        personal_review: entry.personal_review || '',
        season_progress: entry.season_progress?.toString() || '',
        episode_progress: entry.episode_progress?.toString() || '',
      });
    }
  };

  const handleSave = async () => {
    if (!userId) {
      toast.error('Please sign in to track media');
      return;
    }
    setSaving(true);
    try {
      const genres = getGenreNames(item.genre_ids || (details?.genres || []).map(g => g.id));
      const entryData = {
        user_id: userId,
        tmdb_id: item.id,
        media_type: mediaType,
        title: item.title || item.name,
        poster_path: item.poster_path,
        year: (item.release_date || item.first_air_date || '').slice(0, 4),
        genres,
        status: form.status,
        tmdb_rating: item.vote_average,
        imdb_id: details?.external_ids?.imdb_id || details?.imdb_id || null,
        runtime: details?.runtime || details?.episode_run_time?.[0] || null,
      };
      if (form.personal_rating) entryData.personal_rating = parseFloat(form.personal_rating);
      if (form.personal_review) entryData.personal_review = form.personal_review;
      if (isTV) {
        if (form.season_progress) entryData.season_progress = parseInt(form.season_progress);
        if (form.episode_progress) entryData.episode_progress = parseInt(form.episode_progress);
      }

      let updated;
      if (libraryEntry) {
        updated = await base44.entities.LibraryEntry.update(libraryEntry.id, entryData);
        toast.success('Library entry updated');
      } else {
        updated = await base44.entities.LibraryEntry.create(entryData);
        toast.success('Added to library');
      }
      setLibraryEntry(updated);
      onLibraryUpdate?.();
    } catch (e) {
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!libraryEntry) return;
    setSaving(true);
    try {
      await base44.entities.LibraryEntry.delete(libraryEntry.id);
      setLibraryEntry(null);
      setForm({ status: 'plan_to_watch', personal_rating: '', personal_review: '', season_progress: '', episode_progress: '' });
      toast.success('Removed from library');
      onLibraryUpdate?.();
    } catch {
      toast.error('Failed to remove');
    } finally {
      setSaving(false);
    }
  };

  if (!item) return null;

  const title = item.title || item.name;
  const year = (item.release_date || item.first_air_date || '').slice(0, 4);
  const overview = item.overview;
  const genres = getGenreNames(item.genre_ids || (details?.genres || []).map(g => g.id));
  const backdropUrl = getBackdropUrl(details?.backdrop_path || item.backdrop_path);
  const posterUrl = getPosterUrl(item.poster_path);
  const imdbId = details?.external_ids?.imdb_id || details?.imdb_id;
  const runtime = details?.runtime || details?.episode_run_time?.[0];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
        {/* Backdrop */}
        {backdropUrl && (
          <div className="relative h-48 overflow-hidden rounded-t-lg">
            <img src={backdropUrl} alt="" className="w-full h-full object-cover" aria-hidden="true" />
            <div className="absolute inset-0 bg-gradient-to-t from-popover via-popover/60 to-transparent" />
          </div>
        )}

        <div className={`p-6 ${backdropUrl ? '-mt-16 relative' : ''}`}>
          <div className="flex gap-4">
            {/* Poster */}
            <div className="shrink-0 w-28 rounded-lg overflow-hidden shadow-xl">
              {posterUrl ? (
                <img src={posterUrl} alt={title} className="w-full aspect-[2/3] object-cover" />
              ) : (
                <div className="w-full aspect-[2/3] bg-muted flex items-center justify-center">
                  <Film className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-xl font-heading leading-tight">{title}</DialogTitle>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {year && <span className="text-sm text-muted-foreground">{year}</span>}
                <Badge variant="secondary" className="text-xs capitalize">
                  {mediaType === 'anime' ? '🎌 Anime' : mediaType === 'movie' ? '🎬 Movie' : '📺 Series'}
                </Badge>
                {runtime && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" /> {formatRuntime(runtime)}
                  </span>
                )}
                {item.vote_average > 0 && (
                  <span className="flex items-center gap-1 text-xs">
                    <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                    <span className="font-semibold">{item.vote_average?.toFixed(1)}</span>
                    <span className="text-muted-foreground">({item.vote_count?.toLocaleString()} votes)</span>
                  </span>
                )}
                {imdbId && (
                  <a
                    href={`https://www.imdb.com/title/${imdbId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-yellow-500 hover:text-yellow-400 transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" /> IMDb
                  </a>
                )}
              </div>
              {genres.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {genres.map(g => (
                    <Badge key={g} variant="outline" className="text-xs">{g}</Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Overview — respect spoiler-free */}
          {overview && (() => {
            const isSafe = libraryEntry && (libraryEntry.status === 'watching' || libraryEntry.status === 'completed');
            if (spoilerFree && !isSafe) {
              return (
                <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground italic bg-muted/50 rounded-lg px-4 py-3">
                  <EyeOff className="w-4 h-4 shrink-0" />
                  Spoiler-Free Mode is on — mark as Watching or Completed to reveal the synopsis.
                </div>
              );
            }
            return <p className="text-sm text-muted-foreground mt-4 leading-relaxed">{overview}</p>;
          })()}

          {/* Where to Watch */}
          {details && (
            <div className="mt-4 pt-4 border-t border-border">
              <WatchProviders
                tmdbId={item.id}
                mediaType={item.media_type === 'movie' ? 'movie' : 'tv'}
              />
            </div>
          )}

          {/* Add to list */}
          {userId && details && (
            <div className="mt-3">
              <AddToListButton
                userId={userId}
                tmdbId={item.id}
                mediaType={mediaType}
                title={title}
                posterPath={item.poster_path}
                year={year}
              />
            </div>
          )}

          {/* Community Reviews */}
          <div className="mt-6 pt-4 border-t border-border">
            {(() => {
              const isSafe = libraryEntry && (libraryEntry.status === 'watching' || libraryEntry.status === 'completed');
              if (spoilerFree && !isSafe) {
                return (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground italic">
                    <EyeOff className="w-4 h-4 shrink-0" /> Reviews hidden in Spoiler-Free Mode.
                  </div>
                );
              }
              return (
                <ReviewsSection
                  tmdbId={item.id}
                  mediaType={mediaType}
                  userId={userId}
                  userProfile={userProfile}
                />
              );
            })()}
          </div>

          {/* Library controls */}
          {userId && (
            <div className="mt-6 space-y-4 border-t border-border pt-4">
              <h3 className="text-sm font-semibold">My Library</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm(f => ({ ...f, status: v }))}>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map(o => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">My Rating (1.0 – 10.0)</Label>
                  <Input
                    type="number"
                    min="1" max="10" step="0.1"
                    value={form.personal_rating}
                    onChange={(e) => setForm(f => ({ ...f, personal_rating: e.target.value }))}
                    placeholder="e.g. 8.5"
                    className="h-8 text-sm"
                  />
                </div>
              </div>
              {isTV && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Season</Label>
                    <Input
                      type="number" min="1"
                      value={form.season_progress}
                      onChange={(e) => setForm(f => ({ ...f, season_progress: e.target.value }))}
                      placeholder="e.g. 2"
                      className="h-8 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Episode</Label>
                    <Input
                      type="number" min="1"
                      value={form.episode_progress}
                      onChange={(e) => setForm(f => ({ ...f, episode_progress: e.target.value }))}
                      placeholder="e.g. 5"
                      className="h-8 text-sm"
                    />
                  </div>
                </div>
              )}
              <div className="space-y-1.5">
                <Label className="text-xs">Private Note / Review</Label>
                <Textarea
                  value={form.personal_review}
                  onChange={(e) => setForm(f => ({ ...f, personal_review: e.target.value }))}
                  placeholder="Write your thoughts…"
                  rows={3}
                  className="text-sm resize-none"
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSave} disabled={saving} className="flex-1 gap-2">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : libraryEntry ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  {libraryEntry ? 'Update' : 'Add to Library'}
                </Button>
                {libraryEntry && (
                  <Button variant="destructive" size="sm" onClick={handleRemove} disabled={saving}>
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}