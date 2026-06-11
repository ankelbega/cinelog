import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

export const useCurrentUser = () => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = async () => {
    try {
      const me = await base44.auth.me();
      setUser(me);
      if (me) {
        const profiles = await base44.entities.UserProfile.filter({ user_id: me.id });
        if (profiles.length > 0) {
          setProfile(profiles[0]);
        } else {
          // Auto-create profile for new users
          const newProfile = await base44.entities.UserProfile.create({
            user_id: me.id,
            username: me.full_name || me.email?.split('@')[0] || 'user',
            avatar_url: me.avatar_url || null,
            theme: 'dark'
          });
          setProfile(newProfile);
        }
      }
    } catch {
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  return { user, profile, loading, refetch: fetchUser };
};