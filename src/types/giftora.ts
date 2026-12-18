export type EventStatus = 'upcoming' | 'active' | 'completed';
export type DeliveryMode = 'in-person' | 'shipped' | 'hybrid';
export type ParticipantStatus = 'joined' | 'invited' | 'preferences-set';
export type WishlistPriority = 'high' | 'medium' | 'low';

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
  exchangePreferences: string;
  exclusionRules: string;
  participants: Participant[];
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

export interface DemoRevealRecipient {
  isDemoPreview: true;
  name: string;
  initials: string;
  eventName: string;
  city: string;
  bio: string;
  preferences: GiftPreferences;
  wishlistPreview: WishlistItem[];
}
