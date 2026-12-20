import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCircle2, LogOut, RotateCcw, Settings, Sparkles, User } from 'lucide-react';
import { AppLayout } from '../components/layouts/AppLayout';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { SceneTransition } from '../components/motion/SceneTransition';
import { useDemoStore } from '../context/DemoStoreContext';
import { isAwsBackendConfigured } from '../services/awsConfig';
import { cognitoSignOut } from '../services/cognitoAuth';
import { setStoredIdToken } from '../services/giftoraApi';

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
      <SceneTransition className="mx-auto max-w-3xl space-y-6">
        {/* Character Profile Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D4B16A]/55 bg-gradient-to-br from-[#2b0d17] via-[#54172b] to-[#651D32] p-6 sm:p-8 text-[#FFF8F0] shadow-[0_20px_48px_-16px_rgba(43,13,23,0.45)]">
          <AtmosphericBackdrop variant="twilight" particleCount={12} />
          <div className="relative z-10 flex items-center gap-5">
            <motion.div
              whileHover={{ scale: 1.06, rotate: [0, -4, 4, 0] }}
              className="flex h-18 w-18 shrink-0 items-center justify-center rounded-2xl border-2 border-[#D4B16A]/80 bg-gradient-to-br from-[#A51F38] to-[#651D32] font-serif text-2xl font-bold text-[#FFF8F0] shadow-[0_0_24px_rgba(212,177,106,0.35)]"
            >
              {user.initials}
            </motion.div>
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#D4B16A]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Your GIFTORA Identity
              </p>
              <h1 className="font-serif text-3xl font-bold">{user.name}</h1>
              <p className="text-sm text-[#F3DDE1]/85">{user.email}</p>
            </div>
          </div>
        </section>

        <DemoBanner
          title="Local Storage Notice"
          message="Profile edits are stored locally in your browser without a remote backend."
        />

        <Card className="p-6 sm:p-8">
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

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button type="submit">
                <User className="h-4 w-4" aria-hidden="true" />
                Save Profile
              </Button>
              <AnimatePresence>
                {saved && (
                  <motion.span
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#82977B]/45 bg-[#82977B]/15 px-3 py-1 text-sm font-medium text-[#3f5239]"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#82977B]" aria-hidden="true" />
                    Updated locally
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </form>
        </Card>
      </SceneTransition>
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
      <SceneTransition className="mx-auto max-w-3xl space-y-6">
        <section className="relative overflow-hidden rounded-3xl border border-[#D4B16A]/50 bg-gradient-to-br from-[#2b0d17] via-[#54172b] to-[#651D32] p-6 sm:p-7 text-[#FFF8F0] shadow-[0_20px_48px_-16px_rgba(43,13,23,0.45)]">
          <AtmosphericBackdrop variant="twilight" particleCount={10} />
          <div className="relative z-10 space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#D4B16A]">
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              Quiet Study
            </p>
            <h1 className="font-serif text-3xl font-bold sm:text-4xl">
              Account &amp; Settings
            </h1>
          </div>
        </section>

        <DemoBanner
          title="Local Storage Notice"
          message="Notification toggles and account settings are stored locally in this browser."
        />

        <Card className="p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Bell className="h-5 w-5 text-[#A51F38]" aria-hidden="true" />
              <h2 className="font-serif text-2xl font-bold text-[#651D32]">
                Notification Preferences
              </h2>
            </div>
            <AnimatePresence>
              {savedNotice && (
                <motion.span
                  initial={{ opacity: 0, x: 6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-xs font-medium text-[#3f5239]"
                >
                  Saved locally
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <div className="divide-y divide-[#D99AA8]/25">
            {(
              [
                ['eventReminders', 'Event & Exchange Reminders', 'Countdown alerts before your Secret Santa date'],
                ['wishlistUpdates', 'Wishlist Updates', 'Notice when circle members update their wishes'],
                ['adventDailyPrompt', 'Daily Advent Prompt', 'Gentle morning reminder when a new window unlocks'],
                ['giftDetectiveTips', 'Gift Detective Tips', 'Curated seasonal gifting inspiration'],
              ] as const
            ).map(([key, label, desc]) => (
              <div key={key} className="flex items-center justify-between gap-4 py-4">
                <div>
                  <p className="text-sm font-semibold text-[#651D32]">{label}</p>
                  <p className="text-xs text-[#5C3E47]">{desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={user.notifications[key]}
                  aria-label={label}
                  onClick={() => toggleNotification(key)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                    user.notifications[key] ? 'bg-[#A51F38]' : 'bg-[#D99AA8]/55'
                  }`}
                >
                  <motion.span
                    layout
                    transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs ${
                      user.notifications[key] ? 'ml-auto' : ''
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
              Session &amp; Data Controls
            </h2>
            <p className="text-xs text-[#5C3E47]">
              Reset local workspace data back to defaults or sign out of this browser session.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" size="sm" onClick={resetDemoState}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset Local Data
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                if (isAwsBackendConfigured()) {
                  setStoredIdToken(null);
                  await cognitoSignOut();
                }
                signOutDemo();
                navigate('/login');
              }}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </Button>
          </div>
        </Card>
      </SceneTransition>
    </AppLayout>
  );
};
