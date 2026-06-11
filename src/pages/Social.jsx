import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Users, Search, UserPlus, UserCheck, Loader2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function Social() {
  const { user, profile, refetch } = useCurrentUser();
  const navigate = useNavigate();
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [following, setFollowing] = useState([]);
  const [followingProfiles, setFollowingProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(null);

  useEffect(() => {
    if (user && profile) loadFollowing();
  }, [user, profile]);

  const loadFollowing = async () => {
    setLoading(true);
    const f = profile?.following || [];
    setFollowing(f);
    if (f.length > 0) {
      const profiles = await Promise.all(
        f.map(uid => base44.entities.UserProfile.filter({ user_id: uid }).then(r => r[0]).catch(() => null))
      );
      setFollowingProfiles(profiles.filter(Boolean));
    } else {
      setFollowingProfiles([]);
    }
    setLoading(false);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQ.trim()) return;
    setSearching(true);
    try {
      const allProfiles = await base44.entities.UserProfile.list();
      const results = allProfiles.filter(p =>
        p.user_id !== user?.id &&
        p.username?.toLowerCase().includes(searchQ.toLowerCase())
      );
      setSearchResults(results);
    } finally {
      setSearching(false);
    }
  };

  const handleToggleFollow = async (targetProfile) => {
    if (!user || !profile) return;
    setToggling(targetProfile.user_id);
    try {
      const isFollowing = following.includes(targetProfile.user_id);
      const newFollowing = isFollowing
        ? following.filter(id => id !== targetProfile.user_id)
        : [...following, targetProfile.user_id];

      await base44.entities.UserProfile.update(profile.id, { following: newFollowing });
      setFollowing(newFollowing);
      await refetch();
      if (!isFollowing) {
        setFollowingProfiles(p => [...p, targetProfile]);
        toast.success(`Following ${targetProfile.username}`);
      } else {
        setFollowingProfiles(p => p.filter(fp => fp.user_id !== targetProfile.user_id));
        toast.success(`Unfollowed ${targetProfile.username}`);
      }
    } finally {
      setToggling(null);
    }
  };

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Users className="w-16 h-16 text-muted-foreground/30 mb-4" />
        <h2 className="text-xl font-heading font-bold">Social</h2>
        <p className="text-muted-foreground mt-2">Sign in to follow friends and compare libraries.</p>
      </div>
    );
  }

  const ProfileCard = ({ p, showCompare = false }) => {
    const isFollowed = following.includes(p.user_id);
    return (
      <div className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors">
        <Avatar className="w-10 h-10 shrink-0">
          <AvatarImage src={p.avatar_url} />
          <AvatarFallback className="bg-primary/20 text-primary font-semibold">
            {(p.username || 'U')[0].toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate">{p.username}</p>
          {p.bio && <p className="text-xs text-muted-foreground truncate">{p.bio}</p>}
        </div>
        <div className="flex gap-2 shrink-0">
          {showCompare && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs h-8"
              onClick={() => navigate(`/compare/${p.user_id}`)}
            >
              Compare <ArrowRight className="w-3 h-3" />
            </Button>
          )}
          <Button
            variant={isFollowed ? 'secondary' : 'default'}
            size="sm"
            className="gap-1.5 text-xs h-8"
            onClick={() => handleToggleFollow(p)}
            disabled={toggling === p.user_id}
          >
            {toggling === p.user_id ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : isFollowed ? (
              <><UserCheck className="w-3 h-3" /> Following</>
            ) : (
              <><UserPlus className="w-3 h-3" /> Follow</>
            )}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 pb-20 md:pb-6 max-w-2xl">
      <h1 className="text-2xl font-heading font-bold">Social</h1>

      {/* Search users */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold">Find Users</h2>
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={searchQ}
              onChange={e => setSearchQ(e.target.value)}
              placeholder="Search by username…"
              className="pl-9"
            />
          </div>
          <Button type="submit" disabled={searching}>
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
          </Button>
        </form>
        {searchResults.length > 0 && (
          <div className="space-y-2">
            {searchResults.map(p => (
              <ProfileCard key={p.id} p={p} showCompare={following.includes(p.user_id)} />
            ))}
          </div>
        )}
        {searchResults.length === 0 && searchQ && !searching && (
          <p className="text-sm text-muted-foreground">No users found for "{searchQ}".</p>
        )}
      </div>

      {/* Following */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold">Following ({following.length})</h2>
        {loading ? (
          <div className="space-y-2">
            {Array(3).fill(0).map((_, i) => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : followingProfiles.length === 0 ? (
          <p className="text-sm text-muted-foreground">You're not following anyone yet. Search for users above.</p>
        ) : (
          <div className="space-y-2">
            {followingProfiles.map(p => (
              <ProfileCard key={p.id} p={p} showCompare />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}