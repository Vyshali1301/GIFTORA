import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { DemoStoreProvider } from './context/DemoStoreContext';
import { LandingPage } from './pages/LandingPage';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { CreateEventPage } from './pages/CreateEventPage';
import { JoinEventPage } from './pages/JoinEventPage';
import { EventDetailsPage } from './pages/EventDetailsPage';
import { ParticipantsPage } from './pages/ParticipantsPage';
import { PreferencesPage } from './pages/PreferencesPage';
import { WishlistPage } from './pages/WishlistPage';
import { RevealPage } from './pages/RevealPage';
import { GiftDetectivePage } from './pages/GiftDetectivePage';
import { AdventCalendarPage } from './pages/AdventCalendarPage';
import { SnowGlobePage } from './pages/SnowGlobePage';
import { ConstellationPage } from './pages/ConstellationPage';
import { ProfilePage, SettingsPage } from './pages/ProfileSettingsPage';
import { AboutPage, HowItWorksPage, NotFoundPage } from './pages/InfoPages';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/about" element={<AboutPage />} />

      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/events" element={<Navigate to="/dashboard" replace />} />
      <Route path="/events/create" element={<CreateEventPage />} />
      <Route path="/events/join" element={<JoinEventPage />} />
      <Route path="/events/:eventId" element={<EventDetailsPage />} />
      <Route path="/events/:eventId/participants" element={<ParticipantsPage />} />

      <Route path="/preferences" element={<PreferencesPage />} />
      <Route path="/wishlist" element={<WishlistPage />} />
      <Route path="/reveal" element={<RevealPage />} />
      <Route path="/gift-detective" element={<GiftDetectivePage />} />
      <Route path="/advent-calendar" element={<AdventCalendarPage />} />
      <Route path="/snow-globe" element={<SnowGlobePage />} />
      <Route path="/constellation" element={<ConstellationPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/settings" element={<SettingsPage />} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <DemoStoreProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </DemoStoreProvider>
    </MotionConfig>
  );
};

export default App;
