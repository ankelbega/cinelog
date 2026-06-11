import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Outlet } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { applyTheme, getStoredTheme, storeTheme } from '@/lib/theme';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Home, Search, BookOpen, BarChart3, Users, List, Moon, Sun, Film, LogOut, User } from 'lucide-react';
import SearchBar from '@/components/search/SearchBar';
import { cn } from '@/lib/utils';
import { SpoilerFreeProvider } from '@/lib/SpoilerFreeContext';

const NAV_ITEMS = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/library', icon: BookOpen, label: 'Library' },
  { to: '/lists', icon: List, label: 'Lists' },
  { to: '/stats', icon: BarChart3, label: 'Stats' },
  { to: '/social', icon: Users, label: 'Social' },
];

export default function AppLayout() {
  const { user, profile, refetch } = useCurrentUser();
  const [theme, setTheme] = useState(getStoredTheme);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (profile?.theme && profile.theme !== theme) {
      setTheme(profile.theme);
    }
  }, [profile]);

  const toggleTheme = async () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    storeTheme(newTheme);
    if (profile) {
      await base44.entities.UserProfile.update(profile.id, { theme: newTheme });
    }
  };

  const handleLogout = () => {
    base44.auth.logout('/');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top navbar */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Film className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-heading text-xl font-bold hidden sm:block">CineLog</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1 ml-4">
            {NAV_ITEMS.map(({ to, icon: NavIcon, label }) => (
              <Link key={to} to={to}>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    'gap-2',
                    location.pathname === to && 'bg-primary/10 text-primary'
                  )}
                >
                  <NavIcon className="w-4 h-4" />
                  {label}
                </Button>
              </Link>
            ))}
          </nav>

          {/* Search */}
          <div className="flex-1 max-w-md ml-auto mr-2">
            <SearchBar />
          </div>

          {/* Theme toggle + User */}
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <Avatar className="w-8 h-8">
                      <AvatarImage src={profile?.avatar_url} />
                      <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                        {(profile?.username || user.full_name || 'U')[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={() => navigate('/profile')}>
                    <User className="w-4 h-4 mr-2" /> Profile
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                    <LogOut className="w-4 h-4 mr-2" /> Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button size="sm" onClick={() => navigate('/login')}>Sign In</Button>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <SpoilerFreeProvider profile={profile} onUpdate={refetch}>
          <Outlet />
        </SpoilerFreeProvider>
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-20 border-t border-border bg-background/95 backdrop-blur-sm">
        <div className="flex items-center justify-around h-16 px-2">
          {NAV_ITEMS.map(({ to, icon: NavIcon, label }) => (
            <Link key={to} to={to} className="flex flex-col items-center gap-1 py-2 px-3">
              <NavIcon className={cn(
                'w-5 h-5',
                location.pathname === to ? 'text-primary' : 'text-muted-foreground'
              )} />
              <span className={cn(
                'text-xs',
                location.pathname === to ? 'text-primary font-medium' : 'text-muted-foreground'
              )}>{label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}