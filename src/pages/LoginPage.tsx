import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Check, Eye, EyeOff, Mail, Lock } from 'lucide-react';
import logo from '../assets/images/elevata.png';
import { apiRequest } from '../lib/api';
import { fetchCategories, invalidateCategoryCache, isKnownCategory, type BusinessCategory } from '../lib/categoryTemplate';
import CategoryPicker from '../assets/components/CategoryPicker';

export default function LoginPage() {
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
  const [chosenSubType, setChosenSubType] = useState<string | null>(null);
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
        setChosenSubType(null);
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
      await apiRequest('/business/profile', { method: 'PUT', body: JSON.stringify({ businessType: chosenType, businessSubType: chosenSubType }) });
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

  return (
    <div className="login-shell bg-white relative flex min-h-dvh w-screen items-center justify-center overflow-hidden p-3 font-sans sm:p-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(2,132,199,0.06),transparent_40%)]" />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="login-glass relative z-10 w-full max-w-[340px] px-5 py-6 sm:px-6 sm:py-7"
      >
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="mb-2.5 flex h-14 w-14 items-center justify-center rounded-full border border-sky-100 bg-sky-50 shadow-sm">
            <img src={logo} alt="Elevata" className="h-8 w-8 object-contain" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.38em] text-info">Elevata</p>
          <h1 className="mt-1.5 text-[1.15rem] font-semibold tracking-[0.2em] text-slate-900">{categoryStep ? 'YOUR BUSINESS' : 'USER LOGIN'}</h1>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mb-4 flex items-start gap-2 rounded-lg border border-danger-line bg-danger-soft px-2.5 py-2 text-xs text-danger-ink"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
              <div>
                <span className="font-semibold text-danger-ink">{categoryStep ? 'Something went wrong' : 'Sign in failed'}</span>
                <p className="mt-0.5 text-xs text-danger">{error}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {categoryStep ? (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-slate-600">
              {categoryStep.current
                ? `Your business is registered as “${categoryStep.current}”, which is no longer in the category list. `
                : 'Your business has no category yet. '}
              Choose the one that fits best so Elevata can set up your sales, expenses and reports for it.
            </p>
            <CategoryPicker
              categories={categoryStep.categories}
              value={chosenType}
              subType={chosenSubType}
              onChange={(type, subType) => {
                setChosenType(type);
                setChosenSubType(subType);
              }}
            />
            <motion.button
              whileTap={{ scale: 0.99 }}
              type="button"
              onClick={handleSaveCategory}
              disabled={savingCategory || !chosenType}
              className="flex h-10 w-full items-center justify-center rounded-sm bg-header-deep text-xs font-bold tracking-[0.24em] text-white shadow-sm transition hover:bg-header-deep disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingCategory ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'CONTINUE'}
            </motion.button>
            <button type="button" onClick={() => goHome('BUSINESS')} className="w-full text-center text-xs text-slate-500 hover:text-slate-800">
              Decide later
            </button>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="login-field">
            <Mail className="login-field-icon" />
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email ID"
              autoComplete="email"
            />
          </div>

          <div className="login-field">
            <Lock className="login-field-icon" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-0 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:text-slate-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="flex items-center justify-between pt-0.5 text-xs">
            <label
              className="flex cursor-pointer select-none items-center gap-2 text-slate-600 hover:text-slate-800"
              onClick={() => setRememberMe(!rememberMe)}
            >
              <div
                className={`flex h-3.5 w-3.5 items-center justify-center rounded-sm border transition ${
                  rememberMe ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white'
                }`}
              >
                {rememberMe && <Check className="h-2.5 w-2.5 stroke-[3]" />}
              </div>
              Remember me
            </label>

            <Link to="/forgot-password" className="font-medium text-info transition hover:text-info-hover">
              Forgot Password?
            </Link>
          </div>

          <motion.button
            whileTap={{ scale: 0.99 }}
            type="submit"
            disabled={loading}
            className="mt-1 flex h-10 w-full items-center justify-center rounded-sm bg-header-deep text-xs font-bold tracking-[0.24em] text-white shadow-sm transition hover:bg-header-deep disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              'LOGIN'
            )}
          </motion.button>

          <p className="pt-1 text-center text-xs text-slate-500">
            Don&apos;t have account?{' '}
            <Link to="/register" className="font-semibold text-info hover:underline">
              Register
            </Link>
          </p>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-center gap-3 text-xs text-slate-400">
            <Link to="/terms" className="hover:text-slate-600 transition-colors">
              Terms & Conditions
            </Link>
            <span>•</span>
            <Link to="/privacy" className="hover:text-slate-600 transition-colors">
              Privacy Policy
            </Link>
          </div>
        </form>
        )}
      </motion.div>
    </div>
  );
}
