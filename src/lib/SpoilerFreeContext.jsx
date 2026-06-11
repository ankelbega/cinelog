import { createContext, useContext, useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

const SpoilerFreeContext = createContext({ spoilerFree: false, toggle: () => {} });

export function SpoilerFreeProvider({ children, profile, onUpdate }) {
  const [spoilerFree, setSpoilerFree] = useState(profile?.spoiler_free_mode ?? false);

  useEffect(() => {
    setSpoilerFree(profile?.spoiler_free_mode ?? false);
  }, [profile?.spoiler_free_mode]);

  const toggle = async () => {
    if (!profile) return;
    const newVal = !spoilerFree;
    setSpoilerFree(newVal);
    await base44.entities.UserProfile.update(profile.id, { spoiler_free_mode: newVal });
    onUpdate?.();
  };

  return (
    <SpoilerFreeContext.Provider value={{ spoilerFree, toggle }}>
      {children}
    </SpoilerFreeContext.Provider>
  );
}

export const useSpoilerFree = () => useContext(SpoilerFreeContext);