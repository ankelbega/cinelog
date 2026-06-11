import { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Target, Trophy, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const MILESTONES = [0.25, 0.5, 0.75, 1.0];
const MILESTONE_LABELS = { 0.25: '25%', 0.5: 'Halfway!', 0.75: '75%', 1.0: '🎉 Goal Reached!' };

export default function WatchChallengeWidget({ userId, library }) {
  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [goal, setGoal] = useState('');
  const [saving, setSaving] = useState(false);
  const prevProgressRef = useRef(null);
  const year = new Date().getFullYear();

  const watched = library.filter(e => e.status === 'completed' || e.status === 'watching').length;
  const watchedMovies = library.filter(e => e.media_type === 'movie' && (e.status === 'completed' || e.status === 'watching')).length;
  const watchedSeries = library.filter(e => e.media_type === 'tv' && (e.status === 'completed' || e.status === 'watching')).length;
  const watchedAnime = library.filter(e => e.media_type === 'anime' && (e.status === 'completed' || e.status === 'watching')).length;

  // Filter to current year only
  const watchedThisYear = library.filter(e => {
    const added = new Date(e.created_date);
    return added.getFullYear() === year && (e.status === 'completed' || e.status === 'watching');
  }).length;

  useEffect(() => {
    if (userId) loadChallenge();
  }, [userId]);

  // Check milestones when watched changes
  useEffect(() => {
    if (!challenge || !watched) return;
    const progress = watchedThisYear / challenge.goal;
    const prev = prevProgressRef.current;
    if (prev !== null) {
      for (const m of MILESTONES) {
        if (prev < m && progress >= m) {
          toast.success(MILESTONE_LABELS[m], { duration: 5000 });
        }
      }
    }
    prevProgressRef.current = progress;
  }, [watchedThisYear, challenge]);

  const loadChallenge = async () => {
    setLoading(true);
    const challenges = await base44.entities.WatchChallenge.filter({ user_id: userId, year });
    if (challenges.length > 0) {
      setChallenge(challenges[0]);
      prevProgressRef.current = watchedThisYear / challenges[0].goal;
    }
    setLoading(false);
  };

  const handleSave = async () => {
    const g = parseInt(goal);
    if (!g || g < 1) return;
    setSaving(true);
    try {
      if (challenge) {
        const updated = await base44.entities.WatchChallenge.update(challenge.id, { goal: g });
        setChallenge(updated);
      } else {
        const created = await base44.entities.WatchChallenge.create({ user_id: userId, year, goal: g });
        setChallenge(created);
      }
      setGoal('');
      toast.success('Challenge saved!');
    } catch {
      toast.error('Failed to save challenge');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return null;

  if (!challenge) {
    return (
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Target className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold">{year} Watch Challenge</h3>
        </div>
        <p className="text-xs text-muted-foreground mb-3">Set a goal for how many titles you want to watch this year.</p>
        <div className="flex gap-2">
          <Input
            type="number"
            min="1"
            placeholder="e.g. 52"
            value={goal}
            onChange={e => setGoal(e.target.value)}
            className="h-8 text-sm"
          />
          <Button size="sm" onClick={handleSave} disabled={saving || !goal}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Set Goal'}
          </Button>
        </div>
      </div>
    );
  }

  const progress = Math.min(watchedThisYear / challenge.goal, 1);
  const pct = Math.round(progress * 100);

  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {pct >= 100 ? <Trophy className="w-4 h-4 text-yellow-500" /> : <Target className="w-4 h-4 text-primary" />}
          <h3 className="text-sm font-semibold">{year} Watch Challenge</h3>
        </div>
        <span className="text-xs text-muted-foreground">
          <span className="font-bold text-foreground">{watchedThisYear}</span> / {challenge.goal}
        </span>
      </div>

      {/* Main progress bar */}
      <div className="h-3 bg-muted rounded-full overflow-hidden mb-1">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-700',
            pct >= 100 ? 'bg-yellow-500' : 'bg-primary'
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground mb-4">{pct}% complete</p>

      {/* Breakdown */}
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          { label: '🎬 Movies', val: watchedMovies },
          { label: '📺 Series', val: watchedSeries },
          { label: '🎌 Anime', val: watchedAnime },
        ].map(({ label, val }) => (
          <div key={label} className="bg-muted/50 rounded-lg p-2">
            <p className="text-sm font-bold tabular-nums">{val}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}