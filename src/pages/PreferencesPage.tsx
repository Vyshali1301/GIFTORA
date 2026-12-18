import React, { useState } from 'react';
import { CheckCircle2, Heart, Plus, X } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';

const CATEGORY_OPTIONS = [
  'Books & Stationery',
  'Artisan Tea & Coffee',
  'Cozy Home',
  'Gourmet Treats',
  'Design Objects',
  'Skincare & Wellness',
  'Music & Vinyl',
  'Outdoor & Travel',
];

const COLOR_OPTIONS = [
  'Burgundy',
  'Warm Ivory',
  'Champagne Gold',
  'Forest Sage',
  'Dusty Rose',
  'Midnight Navy',
  'Charcoal',
];

export const PreferencesPage: React.FC = () => {
  const { preferences, updatePreferences } = useDemoStore();
  const [form, setForm] = useState(preferences);
  const [hobbyInput, setHobbyInput] = useState('');
  const [brandInput, setBrandInput] = useState('');
  const [saved, setSaved] = useState(false);

  const toggleItem = (field: 'favoriteCategories' | 'favoriteColors', value: string) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((x) => x !== value) : [...prev[field], value],
      };
    });
  };

  const addTag = (field: 'hobbies' | 'favoriteBrands', value: string, clear: () => void) => {
    const trimmed = value.trim();
    if (!trimmed || form[field].includes(trimmed)) return;
    setForm((prev) => ({ ...prev, [field]: [...prev[field], trimmed] }));
    clear();
  };

  const removeTag = (field: 'hobbies' | 'favoriteBrands', value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].filter((x) => x !== value),
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updatePreferences(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2">
          <Badge tone="cherry">Personal Taste Profile</Badge>
          <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            Gift Preferences
          </h1>
          <p className="text-sm leading-relaxed text-[#5C3E47]">
            Give your Secret Santa thoughtful clues about what makes you smile.
          </p>
        </div>

        <DemoBanner message="Preferences are saved to your local browser demo state." />

        <form onSubmit={handleSave} className="space-y-6">
          {/* Group 1: Categories & Colors */}
          <Card className="p-6 sm:p-7 space-y-6">
            <div className="border-b border-[#D99AA8]/30 pb-3">
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                1. Categories &amp; Color Palette
              </h2>
              <p className="mt-1 text-sm text-[#5C3E47]">
                Select the gift themes and tones you naturally gravitate toward.
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C3E47]">
                Favorite Categories
              </p>
              <div className="flex flex-wrap gap-2.5">
                {CATEGORY_OPTIONS.map((cat) => {
                  const selected = form.favoriteCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleItem('favoriteCategories', cat)}
                      className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-all cursor-pointer ${
                        selected
                          ? 'border-[#A51F38] bg-[#A51F38] text-[#FFF8F0] shadow-xs'
                          : 'border-[#D99AA8]/60 bg-[#FFF8F0] text-[#651D32] hover:bg-[#F3DDE1]/60'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C3E47]">
                Favorite Colors
              </p>
              <div className="flex flex-wrap gap-2.5">
                {COLOR_OPTIONS.map((col) => {
                  const selected = form.favoriteColors.includes(col);
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => toggleItem('favoriteColors', col)}
                      className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-all cursor-pointer ${
                        selected
                          ? 'border-[#651D32] bg-[#651D32] text-[#D4B16A] shadow-xs'
                          : 'border-[#D99AA8]/60 bg-[#FFF8F0] text-[#651D32] hover:bg-[#F3DDE1]/60'
                      }`}
                    >
                      {col}
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Group 2: Hobbies & Brands */}
          <Card className="p-6 sm:p-7 space-y-5">
            <div className="border-b border-[#D99AA8]/30 pb-3">
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                2. Hobbies &amp; Favorite Makers
              </h2>
              <p className="mt-1 text-sm text-[#5C3E47]">
                Share weekend rituals, creative pastimes, or trusted brands.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <label htmlFor="hobby-input" className="block text-sm font-semibold text-[#651D32]">
                  Hobbies &amp; Interests
                </label>
                <div className="flex gap-2">
                  <input
                    id="hobby-input"
                    type="text"
                    value={hobbyInput}
                    onChange={(e) => setHobbyInput(e.target.value)}
                    placeholder="Add a hobby..."
                    className="flex-1 rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => addTag('hobbies', hobbyInput, () => setHobbyInput(''))}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {form.hobbies.map((h) => (
                    <span
                      key={h}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#F3DDE1] px-3 py-1 text-xs font-medium text-[#651D32]"
                    >
                      {h}
                      <button
                        type="button"
                        aria-label={`Remove ${h}`}
                        onClick={() => removeTag('hobbies', h)}
                        className="hover:text-[#A51F38] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label htmlFor="brand-input" className="block text-sm font-semibold text-[#651D32]">
                  Favorite Makers &amp; Brands (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    id="brand-input"
                    type="text"
                    value={brandInput}
                    onChange={(e) => setBrandInput(e.target.value)}
                    placeholder="Add a brand..."
                    className="flex-1 rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => addTag('favoriteBrands', brandInput, () => setBrandInput(''))}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {form.favoriteBrands.map((b) => (
                    <span
                      key={b}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#D4B16A]/25 px-3 py-1 text-xs font-medium text-[#651D32]"
                    >
                      {b}
                      <button
                        type="button"
                        aria-label={`Remove ${b}`}
                        onClick={() => removeTag('favoriteBrands', b)}
                        className="hover:text-[#A51F38] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Group 3: Gift Notes & Dietary */}
          <Card className="p-6 sm:p-7 space-y-5">
            <div className="border-b border-[#D99AA8]/30 pb-3">
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                3. Gift Notes &amp; Dietary Details
              </h2>
              <p className="mt-1 text-sm text-[#5C3E47]">
                Help your Secret Santa choose with confidence.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="pref-likes" className="block text-sm font-medium text-[#651D32] mb-1.5">
                  Things I Love Receiving
                </label>
                <textarea
                  id="pref-likes"
                  rows={3}
                  value={form.likes}
                  onChange={(e) => setForm({ ...form, likes: e.target.value })}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm leading-relaxed focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="pref-dislikes" className="block text-sm font-medium text-[#651D32] mb-1.5">
                  Things to Avoid
                </label>
                <textarea
                  id="pref-dislikes"
                  rows={3}
                  value={form.dislikes}
                  onChange={(e) => setForm({ ...form, dislikes: e.target.value })}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm leading-relaxed focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="pref-dietary" className="block text-sm font-medium text-[#651D32] mb-1.5">
                Dietary &amp; Allergy Notes (Optional)
              </label>
              <input
                id="pref-dietary"
                type="text"
                value={form.dietaryNotes}
                onChange={(e) => setForm({ ...form, dietaryNotes: e.target.value })}
                className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
              />
            </div>
          </Card>

          <div className="flex flex-wrap items-center gap-4">
            <Button type="submit" size="lg">
              <Heart className="h-4 w-4" aria-hidden="true" />
              Save Demo Preferences
            </Button>
            {saved && (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3f5239]">
                <CheckCircle2 className="h-4 w-4 text-[#82977B]" aria-hidden="true" />
                Saved to local demo state
              </span>
            )}
          </div>
        </form>
      </div>
    </AppLayout>
  );
};
