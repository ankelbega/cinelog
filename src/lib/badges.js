export const BADGE_DEFINITIONS = [
  {
    key: 'first_watch',
    label: 'First Watch',
    emoji: '🎬',
    description: 'Added your first title to the library',
    check: (library) => library.length >= 1,
  },
  {
    key: 'binge_starter',
    label: 'Binge Starter',
    emoji: '📺',
    description: 'Watched 10 titles',
    check: (library) => library.filter(e => e.status === 'completed' || e.status === 'watching').length >= 10,
  },
  {
    key: 'cinephile',
    label: 'Cinephile',
    emoji: '🎭',
    description: '50 titles in your library',
    check: (library) => library.length >= 50,
  },
  {
    key: 'century_club',
    label: 'Century Club',
    emoji: '💯',
    description: '100 titles in your library',
    check: (library) => library.length >= 100,
  },
  {
    key: 'anime_master',
    label: 'Anime Master',
    emoji: '🎌',
    description: '25 anime completed',
    check: (library) => library.filter(e => e.media_type === 'anime' && e.status === 'completed').length >= 25,
  },
  {
    key: 'horror_survivor',
    label: 'Horror Survivor',
    emoji: '👻',
    description: '15 horror titles watched',
    check: (library) => library.filter(e => (e.genres || []).includes('Horror') && (e.status === 'completed' || e.status === 'watching')).length >= 15,
  },
  {
    key: 'hidden_gem_hunter',
    label: 'Hidden Gem Hunter',
    emoji: '💎',
    description: '10 titles with high personal rating but low TMDB popularity',
    check: (library) => library.filter(e => e.personal_rating >= 8 && e.tmdb_rating && e.tmdb_rating < 7).length >= 10,
  },
  {
    key: 'decade_traveler',
    label: 'Decade Traveler',
    emoji: '🕰️',
    description: 'Watched titles from 5 different decades',
    check: (library) => {
      const decades = new Set(library.filter(e => e.year).map(e => Math.floor(parseInt(e.year) / 10) * 10));
      return decades.size >= 5;
    },
  },
  {
    key: 'critic',
    label: 'Critic',
    emoji: '✍️',
    description: 'Written 20 personal reviews',
    check: (library) => library.filter(e => e.personal_review && e.personal_review.trim().length > 10).length >= 20,
  },
  {
    key: 'binge_king',
    label: 'Binge King',
    emoji: '👑',
    description: 'Completed a TV series with 5+ seasons',
    check: (library) => library.filter(e => (e.media_type === 'tv' || e.media_type === 'anime') && e.status === 'completed' && (e.season_progress || 0) >= 5).length >= 1,
  },
];

export function computeEarnedBadges(library) {
  return BADGE_DEFINITIONS.filter(b => b.check(library)).map(b => b.key);
}