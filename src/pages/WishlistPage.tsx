import React, { useState } from 'react';
import { Edit2, Gift, Plus, Trash2 } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';
import type { WishlistPriority } from '../types/giftora';

export const WishlistPage: React.FC = () => {
  const { wishlist, addWishlistItem, updateWishlistItem, removeWishlistItem } = useDemoStore();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Books & Stationery');
  const [priceEstimate, setPriceEstimate] = useState('$30');
  const [priority, setPriority] = useState<WishlistPriority>('medium');
  const [note, setNote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a gift title.');
      return;
    }
    setError('');
    if (editingId) {
      updateWishlistItem(editingId, {
        title: title.trim(),
        category,
        priceEstimate: priceEstimate.trim() || '$25',
        priority,
        note: note.trim(),
      });
      setEditingId(null);
    } else {
      addWishlistItem({
        title: title.trim(),
        category,
        priceEstimate: priceEstimate.trim() || '$25',
        priority,
        note: note.trim(),
      });
    }
    setTitle('');
    setNote('');
  };

  const startEdit = (id: string) => {
    const item = wishlist.find((w) => w.id === id);
    if (!item) return;
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setPriceEstimate(item.priceEstimate);
    setPriority(item.priority);
    setNote(item.note);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="space-y-2">
          <Badge tone="gold">Personal Wishes</Badge>
          <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            My Christmas Wishlist
          </h1>
          <p className="text-sm text-[#6E4F58]">
            Curate thoughtful gift ideas to inspire your Secret Santa.
          </p>
        </div>

        <DemoBanner message="Wishlist additions, edits, and removals are stored in local browser demo state." />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Add / Edit Form */}
          <Card className="lg:col-span-4 p-6 h-fit space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#651D32]">
              {editingId ? 'Edit Wishlist Item' : 'Add a Wish'}
            </h2>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-3 py-2 text-xs text-[#A51F38]"
              >
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              <div>
                <label htmlFor="wish-title" className="block text-xs font-medium text-[#651D32] mb-1">
                  Gift Title *
                </label>
                <input
                  id="wish-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Linen-bound poetry journal"
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="wish-cat" className="block text-xs font-medium text-[#651D32] mb-1">
                    Category
                  </label>
                  <select
                    id="wish-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  >
                    <option>Books &amp; Stationery</option>
                    <option>Cozy Home</option>
                    <option>Artisan Tea &amp; Coffee</option>
                    <option>Gourmet Treats</option>
                    <option>Design Objects</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="wish-price" className="block text-xs font-medium text-[#651D32] mb-1">
                    Est. Price
                  </label>
                  <input
                    id="wish-price"
                    type="text"
                    value={priceEstimate}
                    onChange={(e) => setPriceEstimate(e.target.value)}
                    className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="wish-priority" className="block text-xs font-medium text-[#651D32] mb-1">
                  Priority
                </label>
                <select
                  id="wish-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as WishlistPriority)}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                >
                  <option value="high">High — Most Wished For</option>
                  <option value="medium">Medium — Would Love</option>
                  <option value="low">Low — Nice Surprise</option>
                </select>
              </div>

              <div>
                <label htmlFor="wish-note" className="block text-xs font-medium text-[#651D32] mb-1">
                  Helpful Note
                </label>
                <textarea
                  id="wish-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Color, size, or scent preference..."
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex gap-2">
                <Button type="submit" fullWidth>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {editingId ? 'Save Changes' : 'Add to Wishlist'}
                </Button>
                {editingId && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setEditingId(null);
                      setTitle('');
                      setNote('');
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Card>

          {/* Wishlist Items */}
          <div className="lg:col-span-8 space-y-4">
            {wishlist.length === 0 ? (
              <Card className="p-12 text-center space-y-2 border-dashed">
                <Gift className="mx-auto h-9 w-9 text-[#D99AA8]" aria-hidden="true" />
                <p className="font-serif text-xl font-bold text-[#651D32]">
                  Your wishlist is empty
                </p>
                <p className="text-sm text-[#6E4F58]">
                  Add a few thoughtful wishes on the left to help your Secret Santa.
                </p>
              </Card>
            ) : (
              wishlist.map((item) => (
                <Card key={item.id} hoverable className="p-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={item.priority === 'high' ? 'cherry' : item.priority === 'medium' ? 'gold' : 'pine'}>
                        {item.priority} priority
                      </Badge>
                      <span className="text-xs text-[#6E4F58]">{item.category}</span>
                      <span className="text-xs font-semibold text-[#651D32]">
                        {item.priceEstimate}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#651D32]">
                      {item.title}
                    </h3>
                    {item.note && (
                      <p className="text-sm text-[#6E4F58]">{item.note}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-label={`Edit ${item.title}`}
                      onClick={() => startEdit(item.id)}
                      className="rounded-lg p-2 text-[#651D32] hover:bg-[#F3DDE1]/60 cursor-pointer"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${item.title}`}
                      onClick={() => removeWishlistItem(item.id)}
                      className="rounded-lg p-2 text-[#6E4F58] hover:bg-[#F3DDE1]/60 hover:text-[#A51F38] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
