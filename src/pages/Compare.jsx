import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { getPosterUrl } from '@/lib/tmdb';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Users, Film, Star, Clock, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Compare() {
  const { userId: otherUserId } = useParams();
  const { user, profile } = useCurrentUser();
  const [otherProfile, setOtherProfile] = useState(null);
  const [myLibrary, setMyLibrary] = useState([]);
  const [otherLibrary, setOtherLibrary] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && otherUserId) load();
  }, [user, otherUserId]);

  const load = async () => {
    setLoading(true);
    const [op, myLib, theirLib] = await Promise.all([
      base44.entities.UserProfile.filter({ user_id: otherUserId }).then(r => r[0]),
      base44.entities.LibraryEntry.filter({ user_id: user.id }),
      base44.entities.LibraryEntry.filter({ user_id: otherUserId }),
    ]);
    setOtherProfile(op);
    setMyLibrary(myLib);
    setOtherLibrary(theirLib);
    setLoading(false);
  };

  const myIds = new Set(myLibrary.map(e => e.tmdb_id));
  const theirIds = new Set(otherLibrary.map(e => e.tmdb_id));
  const commonIds = [...myIds].filter(id => theirIds.has(id));
  const commonEntries = myLibrary.filter(e => commonIds.includes(e.tmdb_id));

  const myAvg = (() => {
    const r = myLibrary.filter(e => e.personal_rating);
    return r.length ? (r.reduce((s, e) => s + e.personal_rating, 0) / r.length).toFixed(1) : '—';
  })();
  const theirAvg = (() => {
    const r = otherLibrary.filter(e => e.personal_rating);
    return r.length ? (r.reduce((s, e) => s + e.personal_rating, 0) / r.length).toFixed(1) : '—';
  })();

  const getTopGenres = (lib) => {
    const gc = {};
    lib.forEach(e => (e.genres || []).forEach(g => { gc[g] = (gc[g] || 0) + 1; }));
    return Object.entries(gc).sort(([, a], [, b]) => b - a).slice(0, 3).map(([g]) => g);
  };
  const myGenres = getTopGenres(myLibrary);
  const theirGenres = getTopGenres(otherLibrary);

  const myCompleted = myLibrary.filter(e => e.status === 'completed').length;
  const theirCompleted = otherLibrary.filter(e => e.status === 'completed').length;

  if (!user) return (
    <div className="text-center py-24 text-muted-foreground">
      <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
      <p>Sign in to compare libraries.</p>
    </div>
  );

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
    </div>
  );

  const UserHeader = ({ p, library, isMe }) => (
    <div className={cn('flex flex-col items-center gap-3 p-6 rounded-2xl border border-border bg-card', isMe && 'ring-2 ring-primary/30')}>
      <Avatar className="w-16 h-16">
        <AvatarImage src={p?.avatar_url} />
        <AvatarFallback className="bg-primary/20 text-primary text-xl font-bold">
          {(p?.username || 'U')[0].toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="text-center">
        <p className="font-semibold">{p?.username || 'Unknown'}</p>
        {isMe && <Badge variant="secondary" className="text-xs mt-1">You</Badge>}
      </div>
      <div className="w-full grid grid-cols-2 gap-2 text-center">
        <div className="bg-muted rounded-lg p-2">
          <p className="text-lg font-bold font-mono">{library.length}</p>
          <p className="text-xs text-muted-foreground">Total</p>
        </div>
        <div className="bg-muted rounded-lg p-2">
          <p className="text-lg font-bold font-mono">{library.filter(e => e.status === 'completed').length}</p>
          <p className="text-xs text-muted-foreground">Completed</p>
        </div>
      </div>
    </div>
  );

  const CompareRow = ({ label, myVal, theirVal, winner }) => (
    <div className="flex items-center gap-4">
      <div className={cn('flex-1 text-right text-sm font-semibold', winner === 'me' && 'text-primary')}>
        {winner === 'me' && <Trophy className="w-3.5 h-3.5 text-primary inline mr-1" />}
        {myVal}
      </div>
      <div className="w-32 text-center text-xs text-muted-foreground shrink-0">{label}</div>
      <div className={cn('flex-1 text-left text-sm font-semibold', winner === 'them' && 'text-primary')}>
        {theirVal}
        {winner === 'them' && <Trophy className="w-3.5 h-3.5 text-primary inline ml-1" />}
      </div>
    </div>
  );

  return (
    <div className="space-y-8 pb-20 md:pb-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-2">
        <Users className="w-5 h-5 text-primary" />
        <h1 className="text-2xl font-heading font-bold">Compare</h1>
      </div>

      {/* Profile headers */}
      <div className="grid grid-cols-2 gap-4">
        <UserHeader p={profile} library={myLibrary} isMe />
        <UserHeader p={otherProfile} library={otherLibrary} />
      </div>

      {/* Stats comparison */}
      <div className="bg-card border border-border rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-center text-muted-foreground uppercase tracking-wide">Head to Head</h2>
        <CompareRow
          label="Total Titles"
          myVal={myLibrary.length}
          theirVal={otherLibrary.length}
          winner={myLibrary.length > otherLibrary.length ? 'me' : myLibrary.length < otherLibrary.length ? 'them' : null}
        />
        <CompareRow
          label="Avg Rating"
          myVal={myAvg}
          theirVal={theirAvg}
          winner={parseFloat(myAvg) > parseFloat(theirAvg) ? 'me' : parseFloat(myAvg) < parseFloat(theirAvg) ? 'them' : null}
        />
        <CompareRow
          label="Completed"
          myVal={myCompleted}
          theirVal={theirCompleted}
          winner={myCompleted > theirCompleted ? 'me' : myCompleted < theirCompleted ? 'them' : null}
        />
        <CompareRow
          label="Movies"
          myVal={myLibrary.filter(e => e.media_type === 'movie').length}
          theirVal={otherLibrary.filter(e => e.media_type === 'movie').length}
        />
        <CompareRow
          label="Series"
          myVal={myLibrary.filter(e => e.media_type === 'tv').length}
          theirVal={otherLibrary.filter(e => e.media_type === 'tv').length}
        />
      </div>

      {/* Top genres */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs font-semibold text-muted-foreground mb-3">Top Genres ({profile?.username})</p>
          <div className="space-y-1.5">
            {myGenres.length > 0 ? myGenres.map(g => (
              <Badge key={g} variant="secondary" className="mr-1">{g}</Badge>
            )) : <p className="text-xs text-muted-foreground">No data yet</p>}
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs font-semibold text-muted-foreground mb-3">Top Genres ({otherProfile?.username})</p>
          <div className="space-y-1.5">
            {theirGenres.length > 0 ? theirGenres.map(g => (
              <Badge key={g} variant="secondary" className="mr-1">{g}</Badge>
            )) : <p className="text-xs text-muted-foreground">No data yet</p>}
          </div>
        </div>
      </div>

      {/* Titles in common */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold">
          Titles in Common
          <Badge variant="secondary" className="ml-2">{commonIds.length}</Badge>
        </h2>
        {commonIds.length === 0 ? (
          <p className="text-sm text-muted-foreground">No titles in common yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {commonEntries.slice(0, 10).map(entry => {
              const theirEntry = otherLibrary.find(e => e.tmdb_id === entry.tmdb_id);
              return (
                <div key={entry.tmdb_id} className="flex gap-3 p-3 rounded-xl bg-card border border-border">
                  {entry.poster_path && (
                    <img src={getPosterUrl(entry.poster_path)} alt={entry.title} className="w-10 aspect-[2/3] rounded-md object-cover shrink-0" loading="lazy" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{entry.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {entry.personal_rating && (
                        <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold">
                          You: {entry.personal_rating.toFixed(1)}
                        </span>
                      )}
                      {theirEntry?.personal_rating && (
                        <span className="text-xs bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded font-bold">
                          Them: {theirEntry.personal_rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}