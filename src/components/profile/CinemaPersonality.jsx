import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, RefreshCw, Loader2, Share2, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

function analyzeLibrary(library) {
  const genreCount = {};
  library.forEach(e => (e.genres || []).forEach(g => { genreCount[g] = (genreCount[g] || 0) + 1; }));
  const topGenres = Object.entries(genreCount).sort(([,a],[,b]) => b-a).slice(0,3).map(([g]) => g);

  const rated = library.filter(e => e.personal_rating);
  const avgRating = rated.length ? (rated.reduce((s,e) => s + e.personal_rating, 0) / rated.length).toFixed(1) : null;

  const movies = library.filter(e => e.media_type === 'movie').length;
  const series = library.filter(e => e.media_type === 'tv').length;
  const anime = library.filter(e => e.media_type === 'anime').length;
  const total = library.length;

  const decades = {};
  library.forEach(e => {
    const y = parseInt(e.year);
    if (!isNaN(y)) { const d = Math.floor(y/10)*10; decades[d] = (decades[d]||0)+1; }
  });
  const topDecade = Object.entries(decades).sort(([,a],[,b]) => b-a)[0]?.[0];

  const hiddenGems = library.filter(e => e.personal_rating >= 8 && e.tmdb_rating && e.tmdb_rating < 7).length;

  return { topGenres, avgRating, movies, series, anime, total, topDecade, hiddenGems };
}

export default function CinemaPersonality({ userId, profile, library, onUpdate }) {
  const [generating, setGenerating] = useState(false);
  const personality = profile?.cinema_personality;

  const shouldRegenerate = !personality ||
    (library.length - (personality.library_size_at_generation || 0)) >= 10;

  const canGenerate = library.filter(e => e.personal_rating).length >= 10;

  const generate = async () => {
    if (!canGenerate) {
      toast.error('Rate at least 10 titles to generate your Cinema Personality');
      return;
    }
    setGenerating(true);
    try {
      const analysis = analyzeLibrary(library);
      const prompt = `Analyze this user's cinema taste and generate a fun "Cinema Personality" profile.

Library analysis:
- Total titles: ${analysis.total}
- Movies: ${analysis.movies}, Series: ${analysis.series}, Anime: ${analysis.anime}
- Top genres: ${analysis.topGenres.join(', ') || 'mixed'}
- Average personal rating: ${analysis.avgRating || 'unknown'}
- Favorite decade: ${analysis.topDecade ? analysis.topDecade + 's' : 'mixed'}
- Hidden gems discovered (high personal rating, lower TMDB rating): ${analysis.hiddenGems}

Generate a creative cinema personality. Examples of personality types: "The Noir Philosopher", "Anime Purist", "90s Nostalgic", "Blockbuster Hunter", "Slow Cinema Devotee", "Horror Survivor", "Comfort Rewatch King", "Indie Soul", "Genre Blender", "Prestige Drama Devotee".

Return JSON with:
- title: a creative 2-4 word personality title
- description: exactly 2 sentences describing their taste
- traits: array of exactly 3 short trait strings (e.g. "Genre purist", "Ratings hawk", "Binge marathoner")`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            description: { type: 'string' },
            traits: { type: 'array', items: { type: 'string' } }
          }
        }
      });

      const newPersonality = {
        ...result,
        generated_at: new Date().toISOString(),
        library_size_at_generation: library.length,
      };

      await base44.entities.UserProfile.update(profile.id, { cinema_personality: newPersonality });
      onUpdate?.();
      toast.success('Cinema Personality generated!');
    } catch {
      toast.error('Failed to generate personality');
    } finally {
      setGenerating(false);
    }
  };

  const copyShareText = () => {
    if (!personality) return;
    navigator.clipboard.writeText(
      `My Cinema Personality: "${personality.title}" 🎬\n${personality.description}\nTraits: ${personality.traits?.join(' · ')}\n\nVia CineLog`
    );
    toast.success('Copied to clipboard!');
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold">Cinema Personality</h3>
        </div>
        {personality && (
          <div className="flex gap-2">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={copyShareText} title="Share">
              <Copy className="w-3.5 h-3.5" />
            </Button>
            {shouldRegenerate && (
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={generate} disabled={generating} title="Regenerate">
                {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              </Button>
            )}
          </div>
        )}
      </div>

      {personality ? (
        <div className="space-y-3">
          <div className="bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 rounded-xl p-4">
            <p className="text-lg font-heading font-bold text-primary">{personality.title}</p>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{personality.description}</p>
          </div>
          {personality.traits?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {personality.traits.map((t, i) => (
                <Badge key={i} variant="secondary" className="text-xs">{t}</Badge>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            Generated with {personality.library_size_at_generation} titles
            {shouldRegenerate && ' · Library grew significantly — regenerate!'}
          </p>
        </div>
      ) : (
        <div className="text-center py-4">
          {canGenerate ? (
            <>
              <p className="text-sm text-muted-foreground mb-3">Discover your cinematic identity based on your library.</p>
              <Button onClick={generate} disabled={generating} className="gap-2">
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {generating ? 'Analyzing…' : 'Generate My Personality'}
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Rate at least <span className="font-semibold text-foreground">10 titles</span> to unlock your Cinema Personality.
            </p>
          )}
        </div>
      )}
    </div>
  );
}