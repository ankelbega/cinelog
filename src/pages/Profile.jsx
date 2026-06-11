import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User, Edit2, Save, X, Loader2, Camera, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import BadgesSection from '@/components/profile/BadgesSection';
import WatchChallengeWidget from '@/components/challenge/WatchChallengeWidget';
import CinemaPersonality from '@/components/profile/CinemaPersonality';
import { useSpoilerFree } from '@/lib/SpoilerFreeContext';

export default function Profile() {
  const { user, profile, refetch } = useCurrentUser();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ username: '', bio: '', avatar_url: '' });
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [stats, setStats] = useState(null);
  const [library, setLibrary] = useState([]);
  const { spoilerFree, toggle: toggleSpoilerFree } = useSpoilerFree();

  useEffect(() => {
    if (profile) {
      setForm({
        username: profile.username || '',
        bio: profile.bio || '',
        avatar_url: profile.avatar_url || '',
      });
    }
  }, [profile]);

  useEffect(() => {
    if (user) loadStats();
  }, [user]);

  const loadStats = async () => {
    const entries = await base44.entities.LibraryEntry.filter({ user_id: user.id });
    setLibrary(entries);
    setStats({
      total: entries.length,
      movies: entries.filter(e => e.media_type === 'movie').length,
      series: entries.filter(e => e.media_type === 'tv').length,
      anime: entries.filter(e => e.media_type === 'anime').length,
      completed: entries.filter(e => e.status === 'completed').length,
    });
  };

  const handleSave = async () => {
    if (!form.username.trim()) {
      toast.error('Username is required');
      return;
    }
    setSaving(true);
    try {
      await base44.entities.UserProfile.update(profile.id, {
        username: form.username.trim(),
        bio: form.bio.trim(),
        avatar_url: form.avatar_url,
      });
      await refetch();
      setEditing(false);
      toast.success('Profile updated');
    } catch {
      toast.error('Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setForm(f => ({ ...f, avatar_url: file_url }));
      toast.success('Avatar uploaded');
    } catch {
      toast.error('Failed to upload avatar');
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <User className="w-16 h-16 text-muted-foreground/30 mb-4" />
        <p className="text-muted-foreground">Sign in to view your profile.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-20 md:pb-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-heading font-bold">My Profile</h1>
        {!editing ? (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)} className="gap-2">
            <Edit2 className="w-4 h-4" /> Edit
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" onClick={handleSave} disabled={saving} className="gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEditing(false)}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Avatar + Name */}
      <div className="flex items-center gap-6 p-6 bg-card border border-border rounded-2xl">
        <div className="relative">
          <Avatar className="w-20 h-20">
            <AvatarImage src={form.avatar_url || profile?.avatar_url} />
            <AvatarFallback className="bg-primary/20 text-primary text-2xl font-bold">
              {(profile?.username || user.full_name || 'U')[0].toUpperCase()}
            </AvatarFallback>
          </Avatar>
          {editing && (
            <label className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full cursor-pointer">
              {uploadingAvatar ? (
                <Loader2 className="w-5 h-5 text-white animate-spin" />
              ) : (
                <Camera className="w-5 h-5 text-white" />
              )}
              <input type="file" accept="image/*" className="sr-only" onChange={handleAvatarUpload} />
            </label>
          )}
        </div>
        <div className="flex-1 min-w-0">
          {editing ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Username</Label>
                <Input value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} placeholder="username" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Bio</Label>
                <Textarea value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} placeholder="Tell the world about your taste…" rows={2} className="resize-none text-sm" />
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-xl font-semibold">{profile?.username}</h2>
              <p className="text-sm text-muted-foreground mt-1">{user.email}</p>
              {profile?.bio && <p className="text-sm text-muted-foreground mt-2">{profile.bio}</p>}
            </>
          )}
        </div>
      </div>

      {/* Stats overview */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total', value: stats.total },
            { label: 'Movies', value: stats.movies },
            { label: 'Series', value: stats.series },
            { label: 'Anime', value: stats.anime },
            { label: 'Completed', value: stats.completed },
          ].map(s => (
            <div key={s.label} className="bg-card border border-border rounded-xl p-4 text-center">
              <p className="text-2xl font-bold font-mono tabular-nums">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Cinema Personality */}
      {user && profile && library.length > 0 && (
        <CinemaPersonality userId={user.id} profile={profile} library={library} onUpdate={refetch} />
      )}

      {/* Watch Challenge */}
      {user && library && (
        <WatchChallengeWidget userId={user.id} library={library} />
      )}

      {/* Badges */}
      {user && library && (
        <BadgesSection userId={user.id} library={library} />
      )}

      {/* Spoiler-Free Mode */}
      <div className="flex items-center justify-between p-4 bg-card border border-border rounded-xl">
        <div className="flex items-center gap-3">
          {spoilerFree ? <EyeOff className="w-4 h-4 text-primary" /> : <Eye className="w-4 h-4 text-muted-foreground" />}
          <div>
            <p className="text-sm font-medium">Spoiler-Free Mode</p>
            <p className="text-xs text-muted-foreground">Hides synopses and reviews for titles you haven't watched</p>
          </div>
        </div>
        <button
          onClick={toggleSpoilerFree}
          className={cn(
            'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
            spoilerFree ? 'bg-primary' : 'bg-muted'
          )}
        >
          <span className={cn(
            'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
            spoilerFree ? 'translate-x-6' : 'translate-x-1'
          )} />
        </button>
      </div>

      {/* Public profile link */}
      <div className="p-4 bg-muted/50 border border-border rounded-xl">
        <p className="text-xs font-medium text-muted-foreground">Your public profile</p>
        <p className="text-sm font-mono mt-1 break-all text-primary">
          {window.location.origin}/u/{profile?.username}
        </p>
      </div>
    </div>
  );
}