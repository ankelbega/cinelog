import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { BADGE_DEFINITIONS, computeEarnedBadges } from '@/lib/badges';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function BadgesSection({ userId, library }) {
  const [earnedKeys, setEarnedKeys] = useState(new Set());

  useEffect(() => {
    if (!userId || !library) return;
    syncBadges();
  }, [userId, library]);

  const syncBadges = async () => {
    const existing = await base44.entities.UserBadge.filter({ user_id: userId });
    const existingKeys = new Set(existing.map(b => b.badge_key));

    const nowEarned = computeEarnedBadges(library);

    // Award new badges
    const newOnes = nowEarned.filter(k => !existingKeys.has(k));
    for (const key of newOnes) {
      await base44.entities.UserBadge.create({
        user_id: userId,
        badge_key: key,
        earned_at: new Date().toISOString(),
      });
      const def = BADGE_DEFINITIONS.find(b => b.key === key);
      if (def) toast.success(`${def.emoji} Badge unlocked: ${def.label}!`, { duration: 4000 });
    }

    setEarnedKeys(new Set([...existingKeys, ...newOnes]));
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <h3 className="text-sm font-semibold mb-4">Badges</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {BADGE_DEFINITIONS.map(badge => {
          const earned = earnedKeys.has(badge.key);
          return (
            <div
              key={badge.key}
              className={cn(
                'flex items-start gap-3 p-3 rounded-xl border transition-all',
                earned
                  ? 'border-primary/30 bg-primary/5'
                  : 'border-border bg-muted/30 opacity-50 grayscale'
              )}
              title={badge.description}
            >
              <span className="text-2xl leading-none">{badge.emoji}</span>
              <div className="min-w-0">
                <p className={cn('text-xs font-semibold truncate', !earned && 'text-muted-foreground')}>
                  {badge.label}
                </p>
                <p className="text-xs text-muted-foreground leading-snug mt-0.5 line-clamp-2">
                  {badge.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}