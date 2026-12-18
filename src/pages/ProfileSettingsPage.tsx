import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCircle2, LogOut, RotateCcw, User } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';

export const ProfilePage: React.FC = () => {
  const { user, updateUser } = useDemoStore();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [tagline, setTagline] = useState(user.tagline);
  const [location, setLocation] = useState(user.location);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser({
      name: name.trim() || user.name,
      email: email.trim() || user.email,
      tagline: tagline.trim(),
      location: location.trim(),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="space-y-2">
          <Badge tone="blush">Demo Identity</Badge>
          <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            Your Profile
          </h1>
        </div>

        <DemoBanner message="Profile edits are stored locally in your browser. No backend account persistence is active in Phase 1." />

        <Card className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-4 border-b border-[#D99AA8]/30 pb-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#651D32] font-serif text-2xl font-bold text-[#D4B16A]">
              {user.initials}
            </div>
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">{user.name}</h2>
              <p className="text-sm text-[#6E4F58]">{user.email}</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-medium text-[#651D32] mb-1">
                  Display Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-email" className="block text-xs font-medium text-[#651D32] mb-1">
                  Email Address
                </label>
                <input
                  id="prof-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-location" className="block text-xs font-medium text-[#651D32] mb-1">
                Location
              </label>
              <input
                id="prof-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-tagline" className="block text-xs font-medium text-[#651D32] mb-1">
                Holiday Tagline
              </label>
              <input
                id="prof-tagline"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 px-4 py-2.5 text-sm focus:border-[#A51F38] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-4 pt-2">
              <Button type="submit">
                <User className="h-4 w-4" aria-hidden="true" />
                Save Profile (Demo)
              </Button>
              {saved && (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3f5239]">
                  <CheckCircle2 className="h-4 w-4 text-[#82977B]" aria-hidden="true" />
                  Updated locally
                </span>
              )}
            </div>
          </form>
        </Card>
      </div>
    </AppLayout>
  );
};

export const SettingsPage: React.FC = () => {
  const { user, updateUser, signOutDemo, resetDemoState } = useDemoStore();
  const navigate = useNavigate();
  const [savedNotice, setSavedNotice] = useState(false);

  const toggleNotification = (key: keyof typeof user.notifications) => {
    updateUser({
      notifications: {
        ...user.notifications,
        [key]: !user.notifications[key],
      },
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="space-y-2">
          <Badge tone="pine">Preferences</Badge>
          <h1 className="font-serif text-3xl font-bold text-[#651D32] sm:text-4xl">
            Account &amp; Demo Settings
          </h1>
        </div>

        <DemoBanner message="Notification toggles and account actions operate on local browser state only in Phase 1." />

        <Card className="p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Bell className="h-5 w-5 text-[#A51F38]" aria-hidden="true" />
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                Notification Preferences
              </h2>
            </div>
            {savedNotice && (
              <span className="text-xs font-medium text-[#3f5239]">Saved locally</span>
            )}
          </div>

          <div className="divide-y divide-[#D99AA8]/25">
            {(
              [
                ['eventReminders', 'Event & Exchange Reminders', 'Countdown alerts before your Secret Santa date'],
                ['wishlistUpdates', 'Wishlist Updates', 'Notice when circle members update their wishes'],
                ['adventDailyPrompt', 'Daily Advent Prompt', 'Gentle morning reminder when a new door unlocks'],
                ['giftDetectiveTips', 'Gift Detective Tips', 'Curated seasonal gifting inspiration'],
              ] as const
            ).map(([key, label, desc]) => (
              <div key={key} className="flex items-center justify-between gap-4 py-4">
                <div>
                  <p className="text-sm font-semibold text-[#651D32]">{label}</p>
                  <p className="text-xs text-[#6E4F58]">{desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={user.notifications[key]}
                  aria-label={label}
                  onClick={() => toggleNotification(key)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    user.notifications[key] ? 'bg-[#A51F38]' : 'bg-[#D99AA8]/50'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      user.notifications[key] ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 sm:p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#651D32]">
              Demo Session Controls
            </h2>
            <p className="text-xs text-[#6E4F58]">
              Reset sample data back to defaults or sign out of the demo session.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" size="sm" onClick={resetDemoState}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset Demo Data
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                signOutDemo();
                navigate('/login');
              }}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out (Demo)
            </Button>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
};
