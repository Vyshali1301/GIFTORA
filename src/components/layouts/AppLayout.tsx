import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarHeart,
  Gift,
  Heart,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  Settings,
  Snowflake,
  Sparkles,
  Star,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useDemoStore } from '../../context/DemoStoreContext';
import { isAwsBackendConfigured } from '../../services/awsConfig';
import { cognitoSignOut } from '../../services/cognitoAuth';
import { setStoredIdToken } from '../../services/giftoraApi';
import { BrandLogo } from '../ui/BrandLogo';

interface AppLayoutProps {
  children: React.ReactNode;
}

const APP_NAV_GROUPS = [
  {
    label: 'Village Hub',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: 'Create Event', to: '/events/create', icon: PlusCircle },
      { label: 'Join Event', to: '/events/join', icon: UserPlus },
    ],
  },
  {
    label: 'Gifting & Rituals',
    items: [
      { label: 'Preferences', to: '/preferences', icon: Heart },
      { label: 'Wishlist', to: '/wishlist', icon: Gift },
      { label: 'Secret Reveal', to: '/reveal', icon: Sparkles },
      { label: 'Gift Detective', to: '/gift-detective', icon: Search },
    ],
  },
  {
    label: 'Winter Magic',
    items: [
      { label: 'Advent Calendar', to: '/advent-calendar', icon: CalendarHeart },
      { label: 'Snow Globe', to: '/snow-globe', icon: Snowflake },
      { label: 'Constellation', to: '/constellation', icon: Star },
    ],
  },
  {
    label: 'Account',
    items: [
      { label: 'Profile', to: '/profile', icon: User },
      { label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
];

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, signOutDemo } = useDemoStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (isAwsBackendConfigured()) {
      setStoredIdToken(null);
      await cognitoSignOut();
    }
    signOutDemo();
    navigate('/login');
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between px-4 py-5">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <BrandLogo compact to="/dashboard" />
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-[#651D32] hover:bg-[#F3DDE1]/60"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Application Sidebar" className="space-y-5">
          {APP_NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#5C3E47]">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium leading-snug transition-all ${
                          isActive
                            ? 'bg-[#A51F38] text-[#FFF8F0] shadow-sm'
                            : 'text-[#651D32] hover:bg-[#F3DDE1]/65'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[#D99AA8]/35 pt-4">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[#6E4F58] hover:bg-[#F3DDE1]/50 hover:text-[#651D32]"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>Back to Landing</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[#A51F38] hover:bg-[#F3DDE1]/60 cursor-pointer"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FFF8F0] text-[#2D141C] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 xl:w-68 shrink-0 border-r border-[#D99AA8]/35 bg-white/80 backdrop-blur-sm">
        <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2D141C]/40 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#FFF8F0] border-r border-[#D99AA8]/40 overflow-y-auto">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-[#D99AA8]/30 bg-[#FFF8F0]/90 backdrop-blur-md">
          <div className="flex items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation sidebar"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-lg p-2 text-[#651D32] hover:bg-[#F3DDE1]/60"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#D4B16A]/50 bg-[#F3DDE1]/55 px-3 py-1 text-xs font-medium text-[#651D32]">
                <span className="h-2 w-2 rounded-full bg-[#82977B]" aria-hidden="true" />
                Local Workspace
              </span>
            </div>

            <Link
              to="/profile"
              className="flex items-center gap-2.5 rounded-full border border-[#D99AA8]/40 bg-white/80 py-1 pl-1.5 pr-3.5 hover:border-[#D4B16A] transition-colors"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#651D32] text-xs font-semibold text-[#FFF8F0]">
                {user.initials}
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-[#651D32]">
                {user.name}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 xl:px-10 lg:py-7">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
};
