import React, { useState } from 'react';
import { Loader2, Search, Sparkles } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';
import { DEMO_GIFT_SUGGESTIONS, DEMO_REVEAL_RECIPIENT } from '../data/mockData';
import type { GiftSuggestion } from '../types/giftora';

export const GiftDetectivePage: React.FC = () => {
  const { logActivity } = useDemoStore();
  const [recipientName, setRecipientName] = useState(DEMO_REVEAL_RECIPIENT.name);
  const [interests, setInterests] = useState('Architectural sketching, pour-over coffee, vinyl jazz');
  const [budgetTier, setBudgetTier] = useState<'all' | 'under-25' | '25-50' | '50-100'>('25-50');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(true);
  const [results, setResults] = useState<GiftSuggestion[]>(
    DEMO_GIFT_SUGGESTIONS.filter((g) => g.budgetTier === '25-50')
  );

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      const filtered = DEMO_GIFT_SUGGESTIONS.filter((item) => {
        const budgetMatch = budgetTier === 'all' || item.budgetTier === budgetTier;
        const catMatch = category === 'All' || item.category === category;
        return budgetMatch && catMatch;
      });
      setResults(filtered);
      setHasSearched(true);
      setLoading(false);
      logActivity({
        title: 'AI Gift Detective Preview',
        description: `Filtered ${filtered.length} sample gift ideas for ${recipientName || 'recipient'}.`,
        category: 'detective',
      });
    }, 550);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="space-y-2">
          <Badge tone="gold">Phase 1 Frontend Preview</Badge>
          <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            AI Gift Detective
          </h1>
          <p className="text-sm text-[#6E4F58]">
            Explore curated sample gift recommendations tailored by interests, category, and budget.
          </p>
        </div>

        <DemoBanner
          title="Sample Suggestions Only"
          message="No live AI API or external inference is connected in Phase 1. Suggestions below are predefined demo items structured for Phase 3 AI integration."
        />

        <Card className="p-6 sm:p-7">
          <form onSubmit={handleGenerate} className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-3">
              <label htmlFor="gd-recipient" className="block text-xs font-medium text-[#651D32] mb-1">
                Recipient Context
              </label>
              <input
                id="gd-recipient"
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="gd-interests" className="block text-xs font-medium text-[#651D32] mb-1">
                Interests &amp; Clues
              </label>
              <input
                id="gd-interests"
                type="text"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="e.g., cozy reading, tea, sketching"
                className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="gd-budget" className="block text-xs font-medium text-[#651D32] mb-1">
                Budget Range
              </label>
              <select
                id="gd-budget"
                value={budgetTier}
                onChange={(e) => setBudgetTier(e.target.value as typeof budgetTier)}
                className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
              >
                <option value="all">All Budgets</option>
                <option value="under-25">Under $25</option>
                <option value="25-50">$25 – $50</option>
                <option value="50-100">$50 – $100</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="gd-category" className="block text-xs font-medium text-[#651D32] mb-1">
                Gift Category
              </label>
              <select
                id="gd-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
              >
                <option value="All">All Categories</option>
                <option value="Books & Stationery">Books &amp; Stationery</option>
                <option value="Specialty Coffee">Specialty Coffee</option>
                <option value="Cozy Home">Cozy Home</option>
                <option value="Gourmet Treats">Gourmet Treats</option>
              </select>
            </div>

            <div className="md:col-span-12 flex justify-end pt-1">
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Curating Demo Ideas...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Generate Gift Ideas (Demo)
                  </>
                )}
              </Button>
            </div>
          </form>
        </Card>

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <Card key={n} className="p-6 space-y-3 animate-pulse">
                <div className="h-4 w-24 rounded bg-[#F3DDE1]" />
                <div className="h-6 w-3/4 rounded bg-[#F3DDE1]" />
                <div className="h-12 w-full rounded bg-[#F3DDE1]/60" />
              </Card>
            ))}
          </div>
        ) : hasSearched && results.length === 0 ? (
          <Card className="p-12 text-center space-y-3 border-dashed">
            <Search className="mx-auto h-9 w-9 text-[#D99AA8]" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-bold text-[#651D32]">
              No sample gifts match that exact filter
            </h2>
            <p className="text-sm text-[#6E4F58]">
              Try selecting "All Budgets" or "All Categories" to view all demo suggestions.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {results.map((item) => (
              <Card key={item.id} hoverable className="p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="blush">{item.category}</Badge>
                    <span className="font-serif text-lg font-bold text-[#A51F38]">
                      {item.priceLabel}
                    </span>
                  </div>
                  <h2 className="font-serif text-xl font-bold text-[#651D32]">
                    {item.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#6E4F58]">
                    {item.reason}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D99AA8]/25 pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-[#FFF8F0] border border-[#D99AA8]/40 px-2 py-0.5 text-[11px] font-medium text-[#6E4F58]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-[#82977B]">Demo Idea</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};
