import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { getPosterUrl } from '@/lib/tmdb';
import { Film, Tv, List, ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function PublicList() {
  const { token } = useParams();
  const [list, setList] = useState(null);
  const [items, setItems] = useState([]);
  const [ownerProfile, setOwnerProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    loadList();
  }, [token]);

  const loadList = async () => {
    setLoading(true);
    try {
      const lists = await base44.entities.CustomList.filter({ share_token: token });
      if (!lists.length || lists[0].is_public === false) {
        setNotFound(true);
        return;
      }
      const l = lists[0];
      setList(l);
      const [listItems, profiles] = await Promise.all([
        base44.entities.ListItem.filter({ list_id: l.id }),
        base44.entities.UserProfile.filter({ user_id: l.user_id }),
      ]);
      setItems(listItems);
      setOwnerProfile(profiles[0] || null);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 text-center p-4">
        <List className="w-16 h-16 text-muted-foreground/30" />
        <h1 className="text-2xl font-heading font-bold">List Not Found</h1>
        <p className="text-muted-foreground">This list is private or doesn't exist.</p>
        <Link to="/"><Button>Go Home</Button></Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <Link to="/">
            <Button variant="ghost" size="sm" className="gap-1.5">
              <ArrowLeft className="w-4 h-4" /> CineLog
            </Button>
          </Link>
        </div>

        <div className="space-y-2">
          <Badge variant="secondary" className="text-xs">Public List</Badge>
          <h1 className="text-3xl font-heading font-bold">{list?.name}</h1>
          {list?.description && <p className="text-muted-foreground">{list.description}</p>}
          {ownerProfile && (
            <p className="text-sm text-muted-foreground">
              by <span className="font-medium text-foreground">{ownerProfile.username}</span>
            </p>
          )}
          <p className="text-sm text-muted-foreground">{items.length} title{items.length !== 1 ? 's' : ''}</p>
        </div>

        {/* Poster grid */}
        {items.length === 0 ? (
          <p className="text-muted-foreground">This list is empty.</p>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
            {items.map(item => (
              <div key={item.id} className="group space-y-2">
                <div className="aspect-[2/3] rounded-lg overflow-hidden bg-muted">
                  {item.poster_path ? (
                    <img
                      src={getPosterUrl(item.poster_path)}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      {item.media_type === 'movie' ? <Film className="w-6 h-6 text-muted-foreground" /> : <Tv className="w-6 h-6 text-muted-foreground" />}
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium truncate">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.year}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}