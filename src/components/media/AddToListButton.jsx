import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { List, Plus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function AddToListButton({ userId, tmdbId, mediaType, title, posterPath, year }) {
  const [lists, setLists] = useState([]);
  const [listItems, setListItems] = useState({});
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [toggling, setToggling] = useState(null);

  useEffect(() => {
    if (open && userId) loadLists();
  }, [open, userId]);

  const loadLists = async () => {
    setLoading(true);
    try {
      const userLists = await base44.entities.CustomList.filter({ user_id: userId });
      setLists(userLists);
      // Check which lists already have this item
      const itemChecks = await Promise.all(
        userLists.map(l =>
          base44.entities.ListItem.filter({ list_id: l.id, tmdb_id: tmdbId }).then(items => [l.id, items.length > 0, items[0]?.id])
        )
      );
      const map = {};
      itemChecks.forEach(([id, has, itemId]) => { map[id] = { has, itemId }; });
      setListItems(map);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (list) => {
    if (!userId) return;
    setToggling(list.id);
    try {
      const state = listItems[list.id];
      if (state?.has) {
        await base44.entities.ListItem.delete(state.itemId);
        setListItems(m => ({ ...m, [list.id]: { has: false, itemId: null } }));
        toast.success(`Removed from "${list.name}"`);
      } else {
        const item = await base44.entities.ListItem.create({
          list_id: list.id,
          user_id: userId,
          tmdb_id: tmdbId,
          media_type: mediaType,
          title,
          poster_path: posterPath,
          year,
        });
        setListItems(m => ({ ...m, [list.id]: { has: true, itemId: item.id } }));
        toast.success(`Added to "${list.name}"`);
      }
    } finally {
      setToggling(null);
    }
  };

  if (!userId) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 text-xs h-8">
          <List className="w-3.5 h-3.5" /> Add to List
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 p-2">
        {loading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
          </div>
        ) : lists.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-3">No lists yet. Create one in Lists.</p>
        ) : (
          <div className="space-y-1">
            {lists.map(list => (
              <label
                key={list.id}
                className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted cursor-pointer text-sm"
              >
                <Checkbox
                  checked={listItems[list.id]?.has || false}
                  onCheckedChange={() => handleToggle(list)}
                  disabled={toggling === list.id}
                  id={`list-${list.id}`}
                />
                <span className="truncate">{list.name}</span>
                {toggling === list.id && <Loader2 className="w-3 h-3 animate-spin ml-auto" />}
              </label>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}