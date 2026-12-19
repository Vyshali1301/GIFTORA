import type { GiftSuggestion } from '../types/giftora';

export interface ScoredGiftSuggestion {
  item: GiftSuggestion;
  score: number;
  matchedTerms: string[];
  explanation: string;
}

export interface GiftScoreQuery {
  interests: string;
  dislikes?: string;
  budgetTier: 'all' | 'under-25' | '25-50' | '50-100';
  category: string;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3);
}

/**
 * Rule-based personalized gift suggestion scorer.
 * Clearly deterministic and transparent — does NOT invoke any external AI model.
 */
export function rankGiftSuggestions(
  catalog: GiftSuggestion[],
  query: GiftScoreQuery
): ScoredGiftSuggestion[] {
  const interestTokens = new Set(tokenize(query.interests));
  const dislikeTokens = new Set(tokenize(query.dislikes ?? ''));

  const filtered = catalog.filter((item) => {
    const budgetOk = query.budgetTier === 'all' || item.budgetTier === query.budgetTier;
    const categoryOk = query.category === 'All' || item.category === query.category;
    return budgetOk && categoryOk;
  });

  const scored = filtered.map((item): ScoredGiftSuggestion => {
    const haystack = `${item.title} ${item.category} ${item.reason} ${item.tags.join(' ')}`.toLowerCase();
    const matchedTerms: string[] = [];
    let score = 20; // Base score for passing budget & category filters

    for (const token of interestTokens) {
      if (haystack.includes(token)) {
        score += 18;
        matchedTerms.push(token);
      }
    }

    let penaltyCount = 0;
    for (const bad of dislikeTokens) {
      if (haystack.includes(bad)) {
        score -= 22;
        penaltyCount += 1;
      }
    }

    const boundedScore = Math.max(5, Math.min(99, score));
    const uniqueMatched = Array.from(new Set(matchedTerms)).slice(0, 3);

    let explanation: string;
    if (uniqueMatched.length > 0) {
      explanation = `Matches clue${uniqueMatched.length > 1 ? 's' : ''}: ${uniqueMatched.join(', ')} (${item.priceLabel}).`;
    } else if (penaltyCount > 0) {
      explanation = `Filtered to budget, though it overlaps with a noted dislike — review carefully.`;
    } else {
      explanation = `Fits your selected budget (${item.priceLabel}) and category (${item.category}).`;
    }

    return {
      item,
      score: boundedScore,
      matchedTerms: uniqueMatched,
      explanation,
    };
  });

  return scored.sort((a, b) => b.score - a.score);
}
