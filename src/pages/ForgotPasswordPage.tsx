import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { cn } from '../lib/utils';
import { Button, Field } from '../assets/components/ui';
import { AuthAlert, AuthInput, AuthLayout, PasswordToggle } from '../assets/components/Layout/AuthLayout';
import { usePageMeta } from '../lib/seo';

const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;

/** Two-step indicator: 1 = request code, 2 = set new password. */
function Steps({ step }: { step: 1 | 2 }) {
  const items = ['Request code', 'New password'];
  return (
    <ol className="mb-6 grid grid-cols-2 gap-2">
      {items.map((label, i) => {
        const n = i + 1;
        const active = step === n;
        const done = step > n;
        return (
          <li key={label} className="space-y-1.5">
            <span className={cn('block h-1', active || done ? 'bg-brand' : 'bg-line')} />
            <span className={cn('flex items-center gap-1.5 text-xs font-medium', active ? 'text-ink' : 'text-muted')}>
              <span className="font-mono">{n}.</span> {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function ForgotPasswordPage() {
  usePageMeta({ title: 'Reset your password', path: '/forgot-password', noindex: true });
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      setSuccess('A 6-digit reset code has been sent to your email address.');
      setStep(2);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Failed to send reset code. Please check the email address.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (code.length !== 6) {
      setError('Please enter a valid 6-digit reset code.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!STRONG_PASSWORD.test(newPassword)) {
      setError('Password must be at least 8 characters and contain 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.');
      return;
    }

    setLoading(true);
    try {
      await apiRequest('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email, code, newPassword }) });
      setSuccess('Your password has been reset. Redirecting you to sign in…');
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Reset failed. Please check your code and try again.');
    } finally {
      setLoading(false);
    }
  };

  const backToStepOne = () => {
    setError(null);
    setSuccess(null);
    setCode('');
    setStep(1);
  };

  return (
    <AuthLayout
      title="Reset your password"
      description={
        step === 1 ? (
          'Enter the email address linked to your account and we’ll send you a 6-digit code.'
        ) : (
          <>
            Enter the code sent to <span className="font-medium text-ink">{email}</span> and choose a new password.
          </>
        )
      }
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-brand hover:text-brand-hover">
          <ArrowLeft className="size-4" /> Back to sign in
        </Link>
      }
    >
      <Steps step={step} />

      <AnimatePresence mode="wait">
        {error && (
          <AuthAlert key="error" title={step === 1 ? 'Couldn’t send code' : 'Couldn’t reset password'}>
            {error}
          </AuthAlert>
        )}
        {!error && success && (
          <AuthAlert key="success" tone="success" title={step === 1 ? 'Code sent' : 'Check your email'}>
            {success}
          </AuthAlert>
        )}
      </AnimatePresence>

      {step === 1 ? (
        <form onSubmit={handleRequestCode} className="space-y-4">
          <Field label="Email address" htmlFor="email" required>
            <AuthInput
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
            />
          </Field>

          <Button type="submit" size="lg" fullWidth loading={loading} disabled={!email} rightIcon={<ArrowRight />} className="!mt-6">
            Send reset code
          </Button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="space-y-4">
          <Field label="6-digit reset code" htmlFor="code" required>
            <AuthInput
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="font-mono tracking-[0.4em]"
            />
          </Field>

          <Field
            label="New password"
            htmlFor="newPassword"
            required
            hint="At least 8 characters, with an uppercase letter, a lowercase letter, a number and a special character."
          >
            <div className="relative">
              <AuthInput
                id="newPassword"
                type={showPassword ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Create a new password"
                autoComplete="new-password"
                className="pr-11"
              />
              <PasswordToggle shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />
            </div>
          </Field>

          <Field label="Confirm new password" htmlFor="confirmPassword" required>
            <div className="relative">
              <AuthInput
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat the new password"
                autoComplete="new-password"
                className="pr-11"
              />
              <PasswordToggle shown={showConfirmPassword} onToggle={() => setShowConfirmPassword(!showConfirmPassword)} label="confirm password" />
            </div>
          </Field>

          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={loading}
            disabled={!code || !newPassword || !confirmPassword}
            className="!mt-6"
          >
            Reset password
          </Button>

          <div className="flex items-center justify-between gap-3 text-sm">
            <button type="button" onClick={backToStepOne} className="font-medium text-body hover:text-ink">
              Change email
            </button>
            <button
              type="button"
              onClick={handleRequestCode}
              disabled={loading}
              className="font-medium text-brand hover:text-brand-hover disabled:opacity-60"
            >
              Resend code
            </button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
