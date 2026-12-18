import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { Button } from '../ui/Button';

interface PublicLayoutProps {
  children: React.ReactNode;
}

const PUBLIC_NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Features', to: '/#features' },
  { label: 'About', to: '/about' },
];

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8F0] text-[#2D141C]">
      <header className="sticky top-0 z-40 border-b border-[#D99AA8]/30 bg-[#FFF8F0]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <BrandLogo showTagline />

          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7">
            {PUBLIC_NAV_LINKS.map((item) =>
              item.to.includes('#') ? (
                <a
                  key={item.label}
                  href={item.to}
                  className="text-sm font-medium text-[#6E4F58] hover:text-[#A51F38] transition-colors"
                >
                  {item.label}
                </a>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={({ isActive }) =>
                    `text-sm font-medium transition-colors ${
                      isActive ? 'text-[#A51F38]' : 'text-[#6E4F58] hover:text-[#A51F38]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
              Login
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/dashboard')}>
              Get Started
            </Button>
          </div>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center rounded-lg p-2 text-[#651D32] hover:bg-[#F3DDE1]/60"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#D99AA8]/30 bg-[#FFF8F0] px-4 py-4 space-y-3">
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-2">
              {PUBLIC_NAV_LINKS.map((item) =>
                item.to.includes('#') ? (
                  <a
                    key={item.label}
                    href={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-[#651D32] hover:bg-[#F3DDE1]/50"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-[#651D32] hover:bg-[#F3DDE1]/50"
                  >
                    {item.label}
                  </Link>
                )
              )}
            </nav>
            <div className="flex flex-col gap-2 pt-2 border-t border-[#D99AA8]/30">
              <Button
                variant="outline"
                fullWidth
                onClick={() => {
                  setMobileOpen(false);
                  navigate('/login');
                }}
              >
                Login
              </Button>
              <Button
                variant="primary"
                fullWidth
                onClick={() => {
                  setMobileOpen(false);
                  navigate('/dashboard');
                }}
              >
                Get Started
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#D99AA8]/35 bg-[#651D32] text-[#FFF8F0]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-2 space-y-3">
              <div className="font-serif text-2xl font-bold tracking-[0.14em] text-[#FFF8F0]">
                GIFTORA
              </div>
              <p className="text-sm text-[#D4B16A] font-medium">Every Gift Has a Story.</p>
              <p className="max-w-md text-sm leading-relaxed text-[#F3DDE1]/85">
                An editorial, warm Christmas Secret Santa sanctuary designed for memorable
                exchanges, thoughtful wishlists, and winter wonder.
              </p>
            </div>

            <div>
              <h3 className="font-serif text-base font-semibold text-[#D4B16A] mb-3">
                Explore
              </h3>
              <ul className="space-y-2 text-sm text-[#F3DDE1]/85">
                <li>
                  <Link to="/how-it-works" className="hover:text-[#FFF8F0] transition-colors">
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#FFF8F0] transition-colors">
                    About GIFTORA
                  </Link>
                </li>
                <li>
                  <Link to="/dashboard" className="hover:text-[#FFF8F0] transition-colors">
                    Demo Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/advent-calendar" className="hover:text-[#FFF8F0] transition-colors">
                    Advent Calendar
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-serif text-base font-semibold text-[#D4B16A] mb-3">
                Experience
              </h3>
              <ul className="space-y-2 text-sm text-[#F3DDE1]/85">
                <li>
                  <Link to="/events/create" className="hover:text-[#FFF8F0] transition-colors">
                    Create Event
                  </Link>
                </li>
                <li>
                  <Link to="/events/join" className="hover:text-[#FFF8F0] transition-colors">
                    Join with Code
                  </Link>
                </li>
                <li>
                  <Link to="/gift-detective" className="hover:text-[#FFF8F0] transition-colors">
                    AI Gift Detective
                  </Link>
                </li>
                <li>
                  <Link to="/snow-globe" className="hover:text-[#FFF8F0] transition-colors">
                    Snow Globe
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#F3DDE1]/15 pt-6 text-xs text-[#F3DDE1]/70 sm:flex-row sm:items-center">
            <p>© 2026 GIFTORA — Phase 1 Frontend Showcase (Local Demo Mode).</p>
            <p>Crafted with Warm Ivory, Cherry Red &amp; Champagne Gold.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
