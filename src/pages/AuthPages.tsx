import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Sparkles, User } from 'lucide-react';
import { PublicLayout } from '../components/layouts/PublicLayout';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { useDemoStore } from '../context/DemoStoreContext';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('clara.vance@giftora.demo');
  const [password, setPassword] = useState('WinterHearth2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const { signInDemo } = useDemoStore();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    signInDemo(email);
    navigate('/dashboard');
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
        <Card className="p-7 sm:p-9 space-y-6">
          <div className="text-center space-y-2">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#651D32] text-[#D4B16A]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="font-serif text-3xl font-bold text-[#651D32]">
              Welcome Back
            </h1>
            <p className="text-sm text-[#6E4F58]">
              Sign in to explore your GIFTORA Christmas village.
            </p>
          </div>

          <DemoBanner
            title="Demo Authentication"
            message="This is a frontend-only demonstration. No real credentials are sent or verified."
          />

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#651D32] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#6E4F58]" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 py-2.5 pl-10 pr-4 text-sm text-[#2D141C] focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-sm font-medium text-[#651D32]">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#A51F38] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#6E4F58]" aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 py-2.5 pl-10 pr-11 text-sm text-[#2D141C] focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 p-1 text-[#6E4F58] hover:text-[#651D32] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" fullWidth size="lg">
              Enter Demo Dashboard
            </Button>
          </form>

          <p className="text-center text-sm text-[#6E4F58]">
            New to GIFTORA?{' '}
            <Link to="/register" className="font-semibold text-[#A51F38] hover:underline">
              Create a demo account
            </Link>
          </p>
        </Card>
      </div>
    </PublicLayout>
  );
};

export const RegisterPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const { signInDemo } = useDemoStore();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your display name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    signInDemo(email, name);
    navigate('/dashboard');
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
        <Card className="p-7 sm:p-9 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="font-serif text-3xl font-bold text-[#651D32]">
              Join GIFTORA
            </h1>
            <p className="text-sm text-[#6E4F58]">
              Create your local demo profile to host or join Secret Santa events.
            </p>
          </div>

          <DemoBanner
            title="Demo Registration"
            message="Creates a local browser-only demo profile; no backend account is created."
          />

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-[#651D32] mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-[#6E4F58]" aria-hidden="true" />
                <input
                  id="reg-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 py-2.5 pl-10 pr-4 text-sm text-[#2D141C] focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  placeholder="Clara Vance"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-[#651D32] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#6E4F58]" aria-hidden="true" />
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 py-2.5 pl-10 pr-4 text-sm text-[#2D141C] focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-[#651D32] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#6E4F58]" aria-hidden="true" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 py-2.5 pl-10 pr-11 text-sm text-[#2D141C] focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  placeholder="Minimum 6 characters"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 p-1 text-[#6E4F58] hover:text-[#651D32] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-sm font-medium text-[#651D32] mb-1.5">
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 py-2.5 px-4 text-sm text-[#2D141C] focus:border-[#A51F38] focus:bg-white focus:outline-none"
                placeholder="Re-enter password"
              />
            </div>

            <Button type="submit" fullWidth size="lg">
              Create Demo Account
            </Button>
          </form>

          <p className="text-center text-sm text-[#6E4F58]">
            Already have a demo profile?{' '}
            <Link to="/login" className="font-semibold text-[#A51F38] hover:underline">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </PublicLayout>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
        <Card className="p-7 sm:p-9 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="font-serif text-3xl font-bold text-[#651D32]">
              Reset Password
            </h1>
            <p className="text-sm text-[#6E4F58]">
              Preview the password recovery flow for GIFTORA.
            </p>
          </div>

          {submitted ? (
            <div className="space-y-4">
              <div
                role="status"
                className="rounded-xl border border-[#82977B]/50 bg-[#82977B]/15 p-4 text-sm text-[#2D141C]"
              >
                <p className="font-semibold text-[#3f5239]">Demo Reset Preview</p>
                <p className="mt-1">
                  If this were connected to an authentication service, a reset link would
                  be sent to <span className="font-medium">{email}</span>.
                </p>
              </div>
              <Link to="/login" className="block">
                <Button variant="outline" fullWidth>
                  Return to Login
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
                >
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="reset-email" className="block text-sm font-medium text-[#651D32] mb-1.5">
                  Email Address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#D99AA8]/60 bg-[#FFF8F0]/60 py-2.5 px-4 text-sm text-[#2D141C] focus:border-[#A51F38] focus:bg-white focus:outline-none"
                  placeholder="you@example.com"
                />
              </div>

              <Button type="submit" fullWidth size="lg">
                Send Demo Reset Link
              </Button>

              <p className="text-center text-sm text-[#6E4F58]">
                Remembered your password?{' '}
                <Link to="/login" className="font-semibold text-[#A51F38] hover:underline">
                  Back to Login
                </Link>
              </p>
            </form>
          )}
        </Card>
      </div>
    </PublicLayout>
  );
};
