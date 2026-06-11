import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Heart, Star, MessageSquare, Loader2, Crown } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

export default function ReviewsSection({ tmdbId, mediaType, userId, userProfile }) {
  const [reviews, setReviews] = useState([]);
  const [likes, setLikes] = useState({});
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('most_liked');
  const [writing, setWriting] = useState(false);
  const [content, setContent] = useState('');
  const [rating, setRating] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (tmdbId) loadReviews();
  }, [tmdbId]);

  const loadReviews = async () => {
    setLoading(true);
    const [all, userLikes] = await Promise.all([
      base44.entities.Review.filter({ tmdb_id: tmdbId }),
      userId ? base44.entities.ReviewLike.filter({ user_id: userId }) : Promise.resolve([])
    ]);
    setReviews(all);
    const likeMap = {};
    userLikes.forEach(l => { likeMap[l.review_id] = l.id; });
    setLikes(likeMap);
    setLoading(false);
  };

  const handleLike = async (review) => {
    if (!userId) { toast.error('Sign in to like reviews'); return; }
    if (review.user_id === userId) return;
    const existingLikeId = likes[review.id];
    if (existingLikeId) {
      await base44.entities.ReviewLike.delete(existingLikeId);
      await base44.entities.Review.update(review.id, { likes_count: Math.max(0, (review.likes_count || 0) - 1) });
      setLikes(l => { const n = {...l}; delete n[review.id]; return n; });
      setReviews(r => r.map(rv => rv.id === review.id ? {...rv, likes_count: Math.max(0, (rv.likes_count||0)-1)} : rv));
    } else {
      const newLike = await base44.entities.ReviewLike.create({ review_id: review.id, user_id: userId });
      await base44.entities.Review.update(review.id, { likes_count: (review.likes_count || 0) + 1 });
      setLikes(l => ({...l, [review.id]: newLike.id}));
      setReviews(r => r.map(rv => rv.id === review.id ? {...rv, likes_count: (rv.likes_count||0)+1} : rv));
    }
  };

  const handleSubmit = async () => {
    if (!content.trim()) return;
    if (!userId) { toast.error('Sign in to write a review'); return; }
    setSubmitting(true);
    try {
      await base44.entities.Review.create({
        user_id: userId,
        username: userProfile?.username || 'Anonymous',
        avatar_url: userProfile?.avatar_url || null,
        cinema_personality_title: userProfile?.cinema_personality?.title || null,
        tmdb_id: tmdbId,
        media_type: mediaType,
        rating: rating ? parseFloat(rating) : null,
        content: content.trim(),
        likes_count: 0,
      });
      setContent('');
      setRating('');
      setWriting(false);
      toast.success('Review posted!');
      loadReviews();
    } catch {
      toast.error('Failed to post review');
    } finally {
      setSubmitting(false);
    }
  };

  const sorted = [...reviews].sort((a, b) => {
    if (sort === 'most_liked') return (b.likes_count||0) - (a.likes_count||0);
    if (sort === 'most_recent') return new Date(b.created_date) - new Date(a.created_date);
    if (sort === 'highest_rated') return (b.rating||0) - (a.rating||0);
    if (sort === 'lowest_rated') return (a.rating||0) - (b.rating||0);
    return 0;
  });

  const topReview = sorted[0];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Community Reviews ({reviews.length})
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="h-7 text-xs w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="most_liked">Most Liked</SelectItem>
              <SelectItem value="most_recent">Most Recent</SelectItem>
              <SelectItem value="highest_rated">Highest Rated</SelectItem>
              <SelectItem value="lowest_rated">Lowest Rated</SelectItem>
            </SelectContent>
          </Select>
          {userId && (
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setWriting(w => !w)}>
              Write Review
            </Button>
          )}
        </div>
      </div>

      {/* Write review */}
      {writing && (
        <div className="border border-border rounded-xl p-4 space-y-3 bg-muted/30">
          <div className="flex items-center gap-2">
            <input
              type="number" min="1" max="10" step="0.1"
              value={rating}
              onChange={e => setRating(e.target.value)}
              placeholder="Rating (optional)"
              className="h-8 w-36 rounded-md border border-input bg-transparent px-3 text-sm"
            />
          </div>
          <Textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="Share your thoughts…"
            rows={3}
            className="resize-none text-sm"
          />
          <div className="flex gap-2 justify-end">
            <Button size="sm" variant="ghost" onClick={() => setWriting(false)}>Cancel</Button>
            <Button size="sm" onClick={handleSubmit} disabled={submitting || !content.trim()} className="gap-1">
              {submitting && <Loader2 className="w-3 h-3 animate-spin" />}
              Post
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
          <Loader2 className="w-3 h-3 animate-spin" /> Loading reviews…
        </div>
      ) : sorted.length === 0 ? (
        <p className="text-xs text-muted-foreground italic py-2">No reviews yet. Be the first!</p>
      ) : (
        <div className="space-y-3">
          {sorted.map((review, idx) => {
            const isTop = review.id === topReview?.id && (topReview?.likes_count || 0) > 0;
            const isOwn = review.user_id === userId;
            const liked = !!likes[review.id];
            return (
              <div
                key={review.id}
                className={cn(
                  'rounded-xl border p-4 space-y-2',
                  isTop && idx === 0 ? 'border-primary/30 bg-primary/5' : 'border-border bg-card'
                )}
              >
                {isTop && idx === 0 && (
                  <div className="flex items-center gap-1 text-xs text-primary font-semibold">
                    <Crown className="w-3 h-3" /> Top Review
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <Avatar className="w-8 h-8 shrink-0">
                    <AvatarImage src={review.avatar_url} />
                    <AvatarFallback className="text-xs bg-primary/20 text-primary">
                      {(review.username || '?')[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{review.username || 'Anonymous'}</span>
                      {review.cinema_personality_title && (
                        <Badge variant="outline" className="text-xs py-0">{review.cinema_personality_title}</Badge>
                      )}
                      {review.rating && (
                        <span className="flex items-center gap-0.5 text-xs">
                          <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                          <span className="font-semibold">{review.rating.toFixed(1)}</span>
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground ml-auto">
                        {formatDistanceToNow(new Date(review.created_date), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{review.content}</p>
                    <div className="flex items-center gap-1 mt-2">
                      <button
                        onClick={() => handleLike(review)}
                        disabled={isOwn}
                        className={cn(
                          'flex items-center gap-1 text-xs rounded-md px-2 py-1 transition-colors',
                          liked ? 'text-red-500 bg-red-500/10' : 'text-muted-foreground hover:text-red-500 hover:bg-red-500/10',
                          isOwn && 'opacity-40 cursor-not-allowed'
                        )}
                        title={isOwn ? "Can't like your own review" : liked ? 'Unlike' : 'Like'}
                      >
                        <Heart className={cn('w-3.5 h-3.5', liked && 'fill-current')} />
                        <span>{review.likes_count || 0}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}