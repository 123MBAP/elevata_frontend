import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { fetchCategories, invalidateCategoryCache, isKnownCategory, type BusinessCategory } from '../lib/categoryTemplate';
import CategoryPicker from '../assets/components/CategoryPicker';
import { Button, Field } from '../assets/components/ui';
import { AuthAlert, AuthCheckbox, AuthInput, AuthLayout, PasswordToggle } from '../assets/components/Layout/AuthLayout';
import { usePageMeta } from '../lib/seo';

export default function LoginPage() {
  usePageMeta({ title: 'Sign in', description: 'Sign in to Elevata to manage your business records, loan applications and repayments.', path: '/login' });
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState(() => localStorage.getItem('elevata_remember_email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => !!localStorage.getItem('elevata_remember_email'));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Shown after login when the business has no category, or one that is no longer offered.
  const [categoryStep, setCategoryStep] = useState<{ categories: BusinessCategory[]; current: string } | null>(null);
  const [chosenType, setChosenType] = useState('');
  const [chosenSubTypes, setChosenSubTypes] = useState<string[]>([]);
  const [savingCategory, setSavingCategory] = useState(false);

  const goHome = (role?: string) => {
    if (role === 'ADMIN') navigate('/admin/users');
    else if (role === 'FINANCIAL_INSTITUTION') navigate('/banker');
    else navigate('/');
  };

  /** Returns true when the business must pick a category before continuing. */
  const needsCategory = async () => {
    try {
      const [me, categories] = await Promise.all([apiRequest('/business/me'), fetchCategories()]);
      const current = String(me?.data?.business?.businessType || '');
      if (categories.length && !isKnownCategory(current, categories)) {
        setCategoryStep({ categories, current });
        setChosenType('');
        setChosenSubTypes([]);
        return true;
      }
    } catch {
      // Never block sign-in because this check failed.
    }
    return false;
  };

  const handleSaveCategory = async () => {
    if (!chosenType) {
      setError('Please choose what kind of business you run.');
      return;
    }
    setError(null);
    setSavingCategory(true);
    try {
      await apiRequest('/business/profile', { method: 'PUT', body: JSON.stringify({ businessType: chosenType, businessSubTypes: chosenSubTypes }) });
      invalidateCategoryCache();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your business category.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (rememberMe) {
      localStorage.setItem('elevata_remember_email', email);
    } else {
      localStorage.removeItem('elevata_remember_email');
    }

    try {
      const loggedUser = await login(email, password);
      if (loggedUser?.role === 'BUSINESS' && (await needsCategory())) return;
      goHome(loggedUser?.role);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  if (categoryStep) {
    return (
      <AuthLayout
        size="md"
        title="Tell us about your business"
        description={
          categoryStep.current
            ? `Your business is registered as “${categoryStep.current}”, which is no longer in the category list.`
            : 'Your business has no category yet.'
        }
      >
        <AnimatePresence>{error && <AuthAlert title="Something went wrong">{error}</AuthAlert>}</AnimatePresence>
        <div className="space-y-5">
          <p className="text-sm text-body">
            Choose the one that fits best so Elevata can set up your sales, expenses and reports for it.
          </p>
          <CategoryPicker
            categories={categoryStep.categories}
            value={chosenType}
            subTypes={chosenSubTypes}
            onChange={(type, subTypes) => {
              setChosenType(type);
              setChosenSubTypes(subTypes);
            }}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => goHome('BUSINESS')}>
              Decide later
            </Button>
            <Button onClick={handleSaveCategory} loading={savingCategory} disabled={!chosenType} rightIcon={<ArrowRight />}>
              Continue
            </Button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to your Elevata account to continue."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-brand hover:text-brand-hover">
            Create one
          </Link>
        </>
      }
    >
      <AnimatePresence>{error && <AuthAlert title="Sign in failed">{error}</AuthAlert>}</AnimatePresence>

      <form onSubmit={handleSubmit} className="space-y-4">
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

        <Field label="Password" htmlFor="password" required>
          <div className="relative">
            <AuthInput
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              className="pr-11"
            />
            <PasswordToggle shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />
          </div>
        </Field>

        <div className="flex items-center justify-between gap-3">
          <AuthCheckbox checked={rememberMe} onChange={setRememberMe}>
            Remember me
          </AuthCheckbox>
          <Link to="/forgot-password" className="text-sm font-medium text-brand hover:text-brand-hover">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" fullWidth loading={loading} className="!mt-6">
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
