import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { getPosterUrl } from '@/lib/tmdb';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { List, Plus, Share2, Trash2, Edit2, Loader2, Link, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { nanoid } from '@/lib/nanoid';

export default function Lists() {
  const { user } = useCurrentUser();
  const [lists, setLists] = useState([]);
  const [listItems, setListItems] = useState({});
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingList, setEditingList] = useState(null);
  const [selectedList, setSelectedList] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', is_public: true });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    if (user) loadLists();
  }, [user]);

  const loadLists = async () => {
    setLoading(true);
    const data = await base44.entities.CustomList.filter({ user_id: user.id });
    setLists(data);
    // Load items for each list
    const itemPromises = data.map(l =>
      base44.entities.ListItem.filter({ list_id: l.id }).then(items => [l.id, items])
    );
    const results = await Promise.all(itemPromises);
    const map = {};
    results.forEach(([id, items]) => { map[id] = items; });
    setListItems(map);
    setLoading(false);
  };

  const handleCreate = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const shareToken = nanoid(10);
      const newList = await base44.entities.CustomList.create({
        user_id: user.id,
        name: form.name.trim(),
        description: form.description.trim(),
        is_public: form.is_public,
        share_token: shareToken,
      });
      setLists(l => [newList, ...l]);
      setListItems(m => ({ ...m, [newList.id]: [] }));
      setShowCreate(false);
      setForm({ name: '', description: '', is_public: true });
      toast.success('List created');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    setSaving(true);
    try {
      const updated = await base44.entities.CustomList.update(editingList.id, {
        name: form.name.trim(),
        description: form.description.trim(),
        is_public: form.is_public,
      });
      setLists(l => l.map(li => li.id === updated.id ? updated : li));
      setEditingList(null);
      toast.success('List updated');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (listId) => {
    setDeleting(listId);
    try {
      await base44.entities.CustomList.delete(listId);
      // Also delete items
      const items = listItems[listId] || [];
      await Promise.all(items.map(i => base44.entities.ListItem.delete(i.id)));
      setLists(l => l.filter(li => li.id !== listId));
      if (selectedList?.id === listId) setSelectedList(null);
      toast.success('List deleted');
    } finally {
      setDeleting(null);
    }
  };

  const handleRemoveItem = async (listId, itemId) => {
    await base44.entities.ListItem.delete(itemId);
    setListItems(m => ({ ...m, [listId]: m[listId].filter(i => i.id !== itemId) }));
    toast.success('Removed from list');
  };

  const copyShareLink = (list) => {
    const url = `${window.location.origin}/list/${list.share_token}`;
    navigator.clipboard.writeText(url);
    toast.success('Share link copied!');
  };

  const openEdit = (list) => {
    setForm({ name: list.name, description: list.description || '', is_public: list.is_public !== false });
    setEditingList(list);
  };

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <List className="w-16 h-16 text-muted-foreground/30 mb-4" />
        <h2 className="text-xl font-heading font-bold">Custom Lists</h2>
        <p className="text-muted-foreground mt-2">Sign in to create and manage your lists.</p>
      </div>
    );
  }

  const ListForm = ({ onSubmit, onCancel }) => (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label>List Name</Label>
        <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Nice Thrillers" />
      </div>
      <div className="space-y-1.5">
        <Label>Description (optional)</Label>
        <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What's this list about?" rows={2} className="resize-none" />
      </div>
      <div className="flex items-center justify-between">
        <Label>Public list (shareable)</Label>
        <Switch checked={form.is_public} onCheckedChange={v => setForm(f => ({ ...f, is_public: v }))} />
      </div>
      <div className="flex gap-2">
        <Button onClick={onSubmit} disabled={saving || !form.name.trim()} className="flex-1">
          {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          Save
        </Button>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-heading font-bold">My Lists</h1>
        <Button onClick={() => { setForm({ name: '', description: '', is_public: true }); setShowCreate(true); }} className="gap-2">
          <Plus className="w-4 h-4" /> New List
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {Array(6).fill(0).map((_, i) => <div key={i} className="h-36 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : lists.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <List className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No lists yet. Create your first list to organize titles.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {lists.map(list => {
            const items = listItems[list.id] || [];
            return (
              <div
                key={list.id}
                className="bg-card border border-border rounded-xl p-4 hover:border-primary/30 transition-colors cursor-pointer group"
                onClick={() => setSelectedList(list)}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold truncate group-hover:text-primary transition-colors">{list.name}</h3>
                    {list.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{list.description}</p>}
                  </div>
                  <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={e => { e.stopPropagation(); openEdit(list); }}
                      className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                      aria-label="Edit list"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {list.is_public !== false && (
                      <button
                        onClick={e => { e.stopPropagation(); copyShareLink(list); }}
                        className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        aria-label="Copy share link"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={e => { e.stopPropagation(); handleDelete(list.id); }}
                      className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      aria-label="Delete list"
                    >
                      {deleting === list.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                {/* Poster thumbnails */}
                <div className="flex gap-1 mb-3">
                  {items.slice(0, 5).map(item => (
                    <div key={item.id} className="w-10 aspect-[2/3] rounded-md overflow-hidden bg-muted shrink-0">
                      {item.poster_path ? (
                        <img src={getPosterUrl(item.poster_path)} alt={item.title} className="w-full h-full object-cover" loading="lazy" />
                      ) : null}
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{items.length} title{items.length !== 1 ? 's' : ''}</span>
                  {list.is_public !== false ? (
                    <span className="flex items-center gap-1 text-primary"><Link className="w-3 h-3" /> Shareable</span>
                  ) : (
                    <span>Private</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create New List</DialogTitle></DialogHeader>
          <ListForm onSubmit={handleCreate} onCancel={() => setShowCreate(false)} />
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editingList} onOpenChange={() => setEditingList(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit List</DialogTitle></DialogHeader>
          <ListForm onSubmit={handleUpdate} onCancel={() => setEditingList(null)} />
        </DialogContent>
      </Dialog>

      {/* List detail dialog */}
      {selectedList && (
        <Dialog open onOpenChange={() => setSelectedList(null)}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <DialogTitle>{selectedList.name}</DialogTitle>
                  {selectedList.description && <p className="text-sm text-muted-foreground mt-1">{selectedList.description}</p>}
                </div>
                {selectedList.is_public !== false && (
                  <Button variant="outline" size="sm" className="shrink-0 gap-1.5" onClick={() => copyShareLink(selectedList)}>
                    <Share2 className="w-3.5 h-3.5" /> Share
                  </Button>
                )}
              </div>
            </DialogHeader>
            <div className="space-y-3">
              {(listItems[selectedList.id] || []).length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No titles in this list yet.</p>
              ) : (
                (listItems[selectedList.id] || []).map(item => (
                  <div key={item.id} className="flex gap-3 items-center p-2 rounded-lg hover:bg-muted/50 group">
                    {item.poster_path && (
                      <div className="w-10 aspect-[2/3] rounded-md overflow-hidden shrink-0">
                        <img src={getPosterUrl(item.poster_path)} alt={item.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.title}</p>
                      <p className="text-xs text-muted-foreground capitalize">{item.media_type} · {item.year}</p>
                    </div>
                    <button
                      onClick={() => handleRemoveItem(selectedList.id, item.id)}
                      className="w-7 h-7 flex items-center justify-center rounded-md opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      aria-label="Remove from list"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}