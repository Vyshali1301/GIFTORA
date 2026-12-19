import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, Search, Sparkles, UserCheck } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';
import { DEMO_GIFT_SUGGESTIONS } from '../data/mockData';
import { rankGiftSuggestions, type ScoredGiftSuggestion } from '../utils/giftScoring';

function mapBudgetToTier(maxBudget?: number): 'all' | 'under-25' | '25-50' | '50-100' {
  if (!maxBudget) return 'all';
  if (maxBudget <= 25) return 'under-25';
  if (maxBudget <= 50) return '25-50';
  return '50-100';
}

export const GiftDetectivePage: React.FC = () => {
  const { events, getMyAssignmentForEvent, logActivity } = useDemoStore();
  const [searchParams] = useSearchParams();

  const initialEventId =
    searchParams.get('event') ??
    events.find((e) => e.matchingStatus === 'matched')?.id ??
    events[0]?.id ??
    '';

  const matchedAssignment = initialEventId
    ? getMyAssignmentForEvent(initialEventId)
    : { matched: false as const };
  const initialEvent = events.find((e) => e.id === initialEventId);

  const initialInterests = matchedAssignment.matched && matchedAssignment.recipient?.preferences
    ? [
        ...matchedAssignment.recipient.preferences.hobbies,
        matchedAssignment.recipient.preferences.likes,
      ]
        .filter(Boolean)
        .join(', ')
    : '';

  const [recipientName, setRecipientName] = useState(
    matchedAssignment.matched ? matchedAssignment.recipient?.name ?? '' : ''
  );
  const [interests, setInterests] = useState(initialInterests);
  const [dislikes, setDislikes] = useState(
    matchedAssignment.matched ? matchedAssignment.recipient?.preferences?.dislikes ?? '' : ''
  );
  const [budgetTier, setBudgetTier] = useState<'all' | 'under-25' | '25-50' | '50-100'>(
    matchedAssignment.matched ? mapBudgetToTier(initialEvent?.budgetMax) : '25-50'
  );
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(false);

  const initialResults = useMemo(
    () =>
      rankGiftSuggestions(DEMO_GIFT_SUGGESTIONS, {
        interests,
        dislikes,
        budgetTier,
        category,
      }),
    // Only compute once for initial render
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [results, setResults] = useState<ScoredGiftSuggestion[]>(initialResults);

  const handleLoadMatchedRecipient = () => {
    if (!matchedAssignment.matched || !matchedAssignment.recipient) return;
    const prefs = matchedAssignment.recipient.preferences;
    const nextInterests = prefs
      ? [...prefs.hobbies, prefs.likes].filter(Boolean).join(', ')
      : '';
    const nextDislikes = prefs?.dislikes ?? '';
    const nextBudget = mapBudgetToTier(initialEvent?.budgetMax);

    setRecipientName(matchedAssignment.recipient.name);
    setInterests(nextInterests);
    setDislikes(nextDislikes);
    setBudgetTier(nextBudget);
    setCategory('All');

    setResults(
      rankGiftSuggestions(DEMO_GIFT_SUGGESTIONS, {
        interests: nextInterests,
        dislikes: nextDislikes,
        budgetTier: nextBudget,
        category: 'All',
      })
    );
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      const scored = rankGiftSuggestions(DEMO_GIFT_SUGGESTIONS, {
        interests,
        dislikes,
        budgetTier,
        category,
      });
      setResults(scored);
      setLoading(false);
      logActivity({
        title: 'Gift Detective (Rule-Based Demo)',
        description: `Ranked ${scored.length} curated gift ideas${
          recipientName ? ` for ${recipientName}` : ''
        }.`,
        category: 'detective',
      });
    }, 350);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <Badge tone="gold">Rule-Based Demo Mode (No External AI)</Badge>
            <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
              Gift Detective
            </h1>
            <p className="text-sm text-[#5C3E47]">
              Scores our curated gift catalog using transparent keyword, category, dislike,
              and budget matching.
            </p>
          </div>

          {matchedAssignment.matched && matchedAssignment.recipient && (
            <Button variant="secondary" size="sm" onClick={handleLoadMatchedRecipient}>
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              Load {matchedAssignment.recipient.name.split(' ')[0]}’s Clues
            </Button>
          )}
        </div>

        <DemoBanner
          title="No Live AI API Connected"
          message="These recommendations use a deterministic, rule-based scorer over GIFTORA's curated catalog—no external AI model is called and no API keys are stored in the browser."
        />

        <Card className="p-6 sm:p-7">
          <form onSubmit={handleGenerate} className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-3">
              <label htmlFor="gd-recipient" className="block text-xs font-medium text-[#651D32] mb-1">
                Recipient Name (Optional)
              </label>
              <input
                id="gd-recipient"
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Enter recipient name"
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
                placeholder="e.g., sketching, coffee, candle, chocolate"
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

            <div className="md:col-span-9">
              <label htmlFor="gd-dislikes" className="block text-xs font-medium text-[#651D32] mb-1">
                Things to Avoid (Optional Penalty)
              </label>
              <input
                id="gd-dislikes"
                type="text"
                value={dislikes}
                onChange={(e) => setDislikes(e.target.value)}
                placeholder="e.g., candle, sugary, synthetic"
                className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-3.5 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-3 flex items-end justify-end">
              <Button type="submit" fullWidth disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Scoring Ideas...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Score Gift Ideas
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
        ) : results.length === 0 ? (
          <Card className="p-12 text-center space-y-3 border-dashed">
            <Search className="mx-auto h-9 w-9 text-[#D99AA8]" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-bold text-[#651D32]">
              No curated gifts match that exact filter
            </h2>
            <p className="text-sm text-[#5C3E47]">
              Try selecting "All Budgets" or "All Categories" to view all catalog items.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {results.map(({ item, score, explanation }) => (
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
                  <p className="text-sm leading-relaxed text-[#5C3E47]">
                    {item.reason}
                  </p>
                  <p className="rounded-lg bg-[#FFF8F0] border border-[#D4B16A]/35 px-3 py-2 text-xs text-[#651D32]">
                    <strong>Rule match ({score}%):</strong> {explanation}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D99AA8]/25 pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-[#FFF8F0] border border-[#D99AA8]/40 px-2 py-0.5 text-xs font-medium text-[#5C3E47]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="text-xs font-medium text-[#3f5239]">Curated</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};
