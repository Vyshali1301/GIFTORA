import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Lock, Mail, MailCheck, Sparkles, User } from 'lucide-react';
import { PublicLayout } from '../components/layouts/PublicLayout';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DemoBanner } from '../components/ui/DemoBanner';
import { AtmosphericBackdrop } from '../components/motion/AtmosphericBackdrop';
import { useDemoStore } from '../context/DemoStoreContext';
import { isAwsBackendConfigured } from '../services/awsConfig';
import {
  cognitoConfirmForgotPassword,
  cognitoConfirmSignUp,
  cognitoForgotPassword,
  cognitoResendConfirmationCode,
  cognitoSignIn,
  cognitoSignUp,
  validateCognitoPassword,
} from '../services/cognitoAuth';

const AuthShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const tabs = [
    { label: 'Login', to: '/login' },
    { label: 'Register', to: '/register' },
    { label: 'Reset', to: '/forgot-password' },
  ];

  return (
    <PublicLayout>
      <div className="relative overflow-hidden bg-gradient-to-b from-[#2b0d17] via-[#4a1627] to-[#651D32] px-4 py-14 sm:py-20 min-h-[calc(100vh-140px)] flex items-center justify-center">
        <AtmosphericBackdrop variant="kingdom" particleCount={18} />

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-md space-y-4"
        >
          {/* Animated Entryway Tab Switcher */}
          <div className="mx-auto grid grid-cols-3 rounded-2xl border border-[#D4B16A]/40 bg-[#240a13]/70 p-1 backdrop-blur-xs">
            {tabs.map((tab) => {
              const active = pathname === tab.to;
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`relative rounded-xl py-2 text-center text-xs font-semibold transition-colors ${
                    active ? 'text-[#2D141C]' : 'text-[#F3DDE1]/85 hover:text-[#FFF8F0]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-tab-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-xl bg-[#D4B16A]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </Link>
              );
            })}
          </div>

          <Card className="p-7 sm:p-9 space-y-6 border-[#D4B16A]/55 bg-[#FFF8F0]/96 shadow-[0_28px_64px_-16px_rgba(0,0,0,0.5)]">
            {children}
          </Card>
        </motion.div>
      </div>
    </PublicLayout>
  );
};

export const LoginPage: React.FC = () => {
  const cloudEnabled = isAwsBackendConfigured();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const { loginAccount, signInDemo } = useDemoStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInfoMessage('');
    if (!cloudEnabled) {
      const res = loginAccount(email, password);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setError('');
      navigate('/dashboard');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setError('');
    setSubmitting(true);
    const res = await cognitoSignIn(email, password);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      if (res.code === 'UserNotConfirmedException') {
        setNeedsVerification(true);
      }
      return;
    }

    signInDemo(res.user.email, res.user.name);
    navigate('/dashboard');
  };

  const handleVerifyAndLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const confirm = await cognitoConfirmSignUp(email, verificationCode);
    if (!confirm.ok) {
      setSubmitting(false);
      setError(confirm.error);
      return;
    }
    const loginRes = await cognitoSignIn(email, password);
    setSubmitting(false);
    if (!loginRes.ok) {
      setNeedsVerification(false);
      setInfoMessage('Email verified! Please sign in with your password.');
      return;
    }
    signInDemo(loginRes.user.email, loginRes.user.name);
    navigate('/dashboard');
  };

  const handleResendCode = async () => {
    setError('');
    const res = await cognitoResendConfirmationCode(email);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setInfoMessage('A fresh verification code has been sent to your email.');
  };

  if (needsVerification) {
    return (
      <AuthShell>
        <div className="text-center space-y-2">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A51F38] to-[#651D32] text-[#D4B16A] shadow-sm">
            <MailCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="font-serif text-3xl font-bold text-[#651D32]">Verify Email</h1>
          <p className="text-sm text-[#5C3E47]">
            Enter the code sent to <strong className="text-[#651D32]">{email}</strong>.
          </p>
        </div>
        {error && (
          <div role="alert" className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]">
            {error}
          </div>
        )}
        {infoMessage && (
          <div role="status" className="rounded-xl border border-[#82977B]/50 bg-[#82977B]/15 px-4 py-3 text-sm text-[#3f5239]">
            {infoMessage}
          </div>
        )}
        <form onSubmit={handleVerifyAndLogin} className="space-y-4" noValidate>
          <div>
            <label htmlFor="login-verify-code" className="block text-sm font-medium text-[#651D32] mb-1.5">
              Verification Code
            </label>
            <input
              id="login-verify-code"
              type="text"
              inputMode="numeric"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              className="w-full rounded-xl border border-[#D99AA8]/60 bg-white py-2.5 px-4 text-center font-mono text-base tracking-[0.2em] text-[#2D141C] focus:border-[#A51F38] focus:outline-none"
              placeholder="123456"
            />
          </div>
          <Button type="submit" fullWidth size="lg" disabled={submitting}>
            {submitting ? 'Verifying…' : 'Verify & Sign In'}
          </Button>
          <button
            type="button"
            onClick={handleResendCode}
            className="w-full text-center text-xs font-medium text-[#A51F38] hover:underline cursor-pointer"
          >
            Resend verification code
          </button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div className="text-center space-y-2">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A51F38] to-[#651D32] text-[#D4B16A] shadow-sm">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="font-serif text-3xl font-bold text-[#651D32]">
          Welcome Back
        </h1>
        <p className="text-sm text-[#5C3E47]">
          Sign in to enter your GIFTORA Christmas village.
        </p>
      </div>

      {!cloudEnabled && (
        <DemoBanner
          title="Browser Session Notice"
          message="Each browser tab keeps an independent signed-in session. Profiles in this deployment are stored locally in your browser."
        />
      )}

      {infoMessage && (
        <div role="status" className="rounded-xl border border-[#82977B]/50 bg-[#82977B]/15 px-4 py-3 text-sm text-[#3f5239]">
          {infoMessage}
        </div>
      )}

      {error && (
        <motion.div
          key={error}
          initial={{ x: -5, opacity: 0 }}
          animate={{ x: [0, -5, 5, -3, 0], opacity: 1 }}
          role="alert"
          className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
        >
          {error}
        </motion.div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="block text-sm font-medium text-[#651D32] mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#5C3E47]" aria-hidden="true" />
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#D99AA8]/60 bg-white py-2.5 pl-10 pr-4 text-sm text-[#2D141C] focus:border-[#A51F38] focus:outline-none"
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
            <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#5C3E47]" aria-hidden="true" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#D99AA8]/60 bg-white py-2.5 pl-10 pr-11 text-sm text-[#2D141C] focus:border-[#A51F38] focus:outline-none"
              placeholder="Enter your password"
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-2.5 p-1 text-[#5C3E47] hover:text-[#651D32] cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" fullWidth size="lg" disabled={submitting}>
          {submitting ? 'Signing In…' : 'Enter Santa’s Kingdom'}
        </Button>
      </form>

      <p className="text-center text-sm text-[#5C3E47]">
        New to GIFTORA?{' '}
        <Link to="/register" className="font-semibold text-[#A51F38] hover:underline">
          {cloudEnabled ? 'Create an account' : 'Create a local profile'}
        </Link>
      </p>
    </AuthShell>
  );
};

export const RegisterPage: React.FC = () => {
  const cloudEnabled = isAwsBackendConfigured();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<'register' | 'verify'>('register');
  const [verificationCode, setVerificationCode] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const { registerAccount, signInDemo } = useDemoStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your display name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (cloudEnabled) {
      const policyError = validateCognitoPassword(password);
      if (policyError) {
        setError(policyError);
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setError('');
      setSubmitting(true);
      const res = await cognitoSignUp(name, email, password);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.userConfirmed) {
        const loginRes = await cognitoSignIn(email, password);
        if (loginRes.ok) {
          signInDemo(loginRes.user.email, loginRes.user.name);
          navigate('/dashboard');
          return;
        }
      }
      setInfoMessage('We sent a verification code to your email address.');
      setStep('verify');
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
    const res = registerAccount(name, email, password);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError('');
    navigate('/dashboard');
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const confirm = await cognitoConfirmSignUp(email, verificationCode);
    if (!confirm.ok) {
      setSubmitting(false);
      setError(confirm.error);
      return;
    }
    const loginRes = await cognitoSignIn(email, password);
    setSubmitting(false);
    if (!loginRes.ok) {
      navigate('/login');
      return;
    }
    signInDemo(loginRes.user.email, loginRes.user.name);
    navigate('/dashboard');
  };

  const handleResend = async () => {
    setError('');
    const res = await cognitoResendConfirmationCode(email);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setInfoMessage('A new verification code has been sent.');
  };

  if (step === 'verify') {
    return (
      <AuthShell>
        <div className="text-center space-y-2">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A51F38] to-[#651D32] text-[#D4B16A] shadow-sm">
            <MailCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="font-serif text-3xl font-bold text-[#651D32]">
            Verify Your Email
          </h1>
          <p className="text-sm text-[#5C3E47]">
            Enter the 6-digit code sent to <strong className="text-[#651D32]">{email}</strong>.
          </p>
        </div>

        {infoMessage && (
          <div role="status" className="rounded-xl border border-[#82977B]/50 bg-[#82977B]/15 px-4 py-3 text-sm text-[#3f5239]">
            {infoMessage}
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]">
            {error}
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4" noValidate>
          <div>
            <label htmlFor="reg-verify-code" className="block text-sm font-medium text-[#651D32] mb-1.5">
              Verification Code
            </label>
            <input
              id="reg-verify-code"
              type="text"
              inputMode="numeric"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              className="w-full rounded-xl border border-[#D99AA8]/60 bg-white py-2.5 px-4 text-center font-mono text-base tracking-[0.2em] text-[#2D141C] focus:border-[#A51F38] focus:outline-none"
              placeholder="123456"
            />
          </div>
          <Button type="submit" fullWidth size="lg" disabled={submitting}>
            {submitting ? 'Verifying…' : 'Confirm & Enter GIFTORA'}
          </Button>
          <button
            type="button"
            onClick={handleResend}
            className="w-full text-center text-xs font-medium text-[#A51F38] hover:underline cursor-pointer"
          >
            Resend verification code
          </button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div className="text-center space-y-2">
        <h1 className="font-serif text-3xl font-bold text-[#651D32]">
          Join GIFTORA
        </h1>
        <p className="text-sm text-[#5C3E47]">
          {cloudEnabled
            ? 'Create your account to host or join Secret Santa circles.'
            : 'Create a local profile to host or join Secret Santa circles.'}
        </p>
      </div>

      {!cloudEnabled && (
        <DemoBanner
          title="Account Storage Notice"
          message="Profiles are saved in your browser for this session. Do not reuse a sensitive personal password."
        />
      )}

      {error && (
        <motion.div
          key={error}
          initial={{ x: -5, opacity: 0 }}
          animate={{ x: [0, -5, 5, -3, 0], opacity: 1 }}
          role="alert"
          className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
        >
          {error}
        </motion.div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reg-name" className="block text-sm font-medium text-[#651D32] mb-1.5">
            Full Name
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-3 h-4 w-4 text-[#5C3E47]" aria-hidden="true" />
            <input
              id="reg-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#D99AA8]/60 bg-white py-2.5 pl-10 pr-4 text-sm text-[#2D141C] focus:border-[#A51F38] focus:outline-none"
              placeholder="Clara Vance"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-sm font-medium text-[#651D32] mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#5C3E47]" aria-hidden="true" />
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#D99AA8]/60 bg-white py-2.5 pl-10 pr-4 text-sm text-[#2D141C] focus:border-[#A51F38] focus:outline-none"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-sm font-medium text-[#651D32] mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#5C3E47]" aria-hidden="true" />
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#D99AA8]/60 bg-white py-2.5 pl-10 pr-11 text-sm text-[#2D141C] focus:border-[#A51F38] focus:outline-none"
              placeholder={
                cloudEnabled ? '8+ chars, uppercase, lowercase & number' : 'Minimum 6 characters'
              }
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-2.5 p-1 text-[#5C3E47] hover:text-[#651D32] cursor-pointer"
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
            className="w-full rounded-xl border border-[#D99AA8]/60 bg-white py-2.5 px-4 text-sm text-[#2D141C] focus:border-[#A51F38] focus:outline-none"
            placeholder="Re-enter password"
          />
        </div>

        <Button type="submit" fullWidth size="lg" disabled={submitting}>
          {submitting
            ? 'Creating Account…'
            : cloudEnabled
              ? 'Create Account'
              : 'Create Local Profile'}
        </Button>
      </form>

      <p className="text-center text-sm text-[#5C3E47]">
        Already have a profile?{' '}
        <Link to="/login" className="font-semibold text-[#A51F38] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const cloudEnabled = isAwsBackendConfigured();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<'request' | 'confirm' | 'done'>('request');

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    if (!cloudEnabled) {
      setStep('done');
      return;
    }

    setSubmitting(true);
    const res = await cognitoForgotPassword(email);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setStep('confirm');
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await cognitoConfirmForgotPassword(email, code, newPassword);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setStep('done');
  };

  return (
    <AuthShell>
      <div className="text-center space-y-2">
        <h1 className="font-serif text-3xl font-bold text-[#651D32]">
          Reset Password
        </h1>
        <p className="text-sm text-[#5C3E47]">
          {cloudEnabled
            ? 'Recover access to your GIFTORA account.'
            : 'Password recovery flow (local-only preview).'}
        </p>
      </div>

      {step === 'done' ? (
        <div className="space-y-4">
          <div
            role="status"
            className="rounded-xl border border-[#82977B]/50 bg-[#82977B]/15 p-4 text-sm text-[#2D141C]"
          >
            {cloudEnabled ? (
              <>
                <p className="font-semibold text-[#3f5239]">Password Updated</p>
                <p className="mt-1">
                  Your password has been reset. You can now sign in with your new password.
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold text-[#3f5239]">Local Recovery Notice</p>
                <p className="mt-1">
                  No backend email service is connected in this local browser workspace, so
                  no email was sent to <span className="font-medium">{email}</span>.
                </p>
              </>
            )}
          </div>
          <Link to="/login" className="block">
            <Button variant="outline" fullWidth>
              Return to Login
            </Button>
          </Link>
        </div>
      ) : step === 'confirm' ? (
        <form onSubmit={handleConfirm} className="space-y-4" noValidate>
          {error && (
            <div role="alert" className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="reset-code" className="block text-sm font-medium text-[#651D32] mb-1.5">
              Verification Code
            </label>
            <input
              id="reset-code"
              type="text"
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full rounded-xl border border-[#D99AA8]/60 bg-white py-2.5 px-4 text-sm text-[#2D141C] focus:border-[#A51F38] focus:outline-none"
              placeholder="123456"
            />
          </div>
          <div>
            <label htmlFor="reset-new-password" className="block text-sm font-medium text-[#651D32] mb-1.5">
              New Password
            </label>
            <input
              id="reset-new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-[#D99AA8]/60 bg-white py-2.5 px-4 text-sm text-[#2D141C] focus:border-[#A51F38] focus:outline-none"
              placeholder="8+ chars, uppercase, lowercase & number"
            />
          </div>
          <Button type="submit" fullWidth size="lg" disabled={submitting}>
            {submitting ? 'Updating Password…' : 'Set New Password'}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleRequest} className="space-y-4" noValidate>
          {error && (
            <motion.div
              key={error}
              initial={{ x: -5, opacity: 0 }}
              animate={{ x: [0, -5, 5, -3, 0], opacity: 1 }}
              role="alert"
              className="rounded-xl border border-[#A51F38]/40 bg-[#A51F38]/10 px-4 py-3 text-sm text-[#A51F38]"
            >
              {error}
            </motion.div>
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
              className="w-full rounded-xl border border-[#D99AA8]/60 bg-white py-2.5 px-4 text-sm text-[#2D141C] focus:border-[#A51F38] focus:outline-none"
              placeholder="you@example.com"
            />
          </div>

          <Button type="submit" fullWidth size="lg" disabled={submitting}>
            {submitting ? 'Sending Code…' : 'Continue'}
          </Button>
        </form>
      )}
    </AuthShell>
  );
};
