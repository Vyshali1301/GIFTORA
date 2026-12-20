export type EventStatus = 'upcoming' | 'active' | 'completed';
export type DeliveryMode = 'in-person' | 'shipped' | 'hybrid';
export type ParticipantStatus = 'joined' | 'invited' | 'preferences-set' | 'withdrawn';
export type WishlistPriority = 'high' | 'medium' | 'low';
export type WithdrawalScenario =
  | 'before-matching'
  | 'after-matching-no-reveals'
  | 'after-matching-partial-reveal';
export type WithdrawalPolicy = 'preserve-revealed' | 'controlled-rematch';

export interface NotificationSettings {
  eventReminders: boolean;
  wishlistUpdates: boolean;
  adventDailyPrompt: boolean;
  giftDetectiveTips: boolean;
}

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  tagline: string;
  location: string;
  notifications: NotificationSettings;
}

export interface Participant {
  id: string;
  name: string;
  email: string;
  initials: string;
  status: ParticipantStatus;
  role: 'host' | 'member';
  note?: string;
  city?: string;
  bio?: string;
  preferences?: GiftPreferences;
  wishlistPreview?: WishlistItem[];
}

export interface ExclusionRule {
  id: string;
  giverId: string;
  receiverId: string;
  bidirectional: boolean;
}

export interface GiftEvent {
  id: string;
  name: string;
  description: string;
  eventDate: string;
  exchangeDate: string;
  budgetMin: number;
  budgetMax: number;
  currency: string;
  deliveryMode: DeliveryMode;
  participantLimit: number;
  status: EventStatus;
  inviteCode: string;
  organizerId?: string;
  activeMemberCount?: number;
  exchangePreferences: string;
  exclusionRules: string;
  exclusions?: ExclusionRule[];
  matchingStatus?: 'not-run' | 'matched';
  matchedAt?: string;
  version?: number;
  participants: Participant[];
}

export interface WithdrawalAuditRecord {
  id: string;
  eventId: string;
  withdrawnParticipantId: string;
  withdrawnParticipantName: string;
  scenario: WithdrawalScenario;
  policyApplied: WithdrawalPolicy;
  strategy:
    | 'removed-before-matching'
    | 'full-rematch-unrevealed'
    | 'minimal-splice'
    | 'constrained-resolve-preserved-revealed'
    | 'controlled-rematch'
    | 'rejected';
  affectedParticipantCount: number;
  preservedRevealCount: number;
  timestamp: string;
  idempotencyKey: string;
  summary: string;
}

export interface ParticipantNotification {
  id: string;
  eventId: string;
  recipientParticipantId: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'action-required';
  createdAt: string;
  read: boolean;
}

export interface GiftPreferences {
  favoriteCategories: string[];
  hobbies: string[];
  favoriteColors: string[];
  favoriteBrands: string[];
  likes: string;
  dislikes: string;
  dietaryNotes: string;
}

export interface WishlistItem {
  id: string;
  title: string;
  category: string;
  priceEstimate: string;
  priority: WishlistPriority;
  note: string;
  link?: string;
}

export interface GiftSuggestion {
  id: string;
  title: string;
  category: string;
  budgetTier: 'under-25' | '25-50' | '50-100' | '100-plus';
  priceLabel: string;
  reason: string;
  tags: string[];
}

export interface AdventDoor {
  day: number;
  title: string;
  message: string;
  activity: string;
  unlockedByDemoDate: boolean;
}

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  category: 'event' | 'wishlist' | 'advent' | 'detective';
}

export interface MatchingResultSuccess {
  ok: true;
  /** Maps giver participantId -> receiver participantId */
  assignments: Record<string, string>;
}

export interface MatchingResultFailure {
  ok: false;
  error: string;
  reason:
    | 'insufficient-participants'
    | 'duplicate-participants'
    | 'no-valid-receiver'
    | 'unsatisfiable-constraints';
}

export type MatchingResult = MatchingResultSuccess | MatchingResultFailure;
