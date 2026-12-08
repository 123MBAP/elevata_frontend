import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Compass, ArrowLeft, ArrowRight, Briefcase, ShieldCheck, CheckCircle, Check, MapPin,
  NotebookPen, Target, FileCheck2, GraduationCap, Megaphone, Inbox, BadgeCheck, BarChart3, Clock,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useCategories } from '../lib/categoryTemplate';
import CategoryPicker from '../assets/components/CategoryPicker';
import RwandaLocationSelector from '../assets/components/RwandaLocationSelector';
import { Button, Field } from '../assets/components/ui';
import { AuthAlert, AuthCheckbox, AuthInput, AuthLayout, AuthSelect, PasswordToggle } from '../assets/components/Layout/AuthLayout';
import type { AuthPanelContent } from '../assets/components/Layout/AuthLayout';
import { usePageMeta } from '../lib/seo';

/** Left-panel message for each role the user can register as. */
const ROLE_PANELS: Record<'SME' | 'FINANCIAL_INSTITUTION', AuthPanelContent> = {
  SME: {
    key: 'SME',
    eyebrow: 'For SME owners',
    heading: 'Grow your business with financing that fits.',
    text: 'Record your daily business activity and Elevata suggests the loan opportunities you are most likely to qualify for.',
    highlights: [
      { icon: NotebookPen, text: 'Record sales, expenses and stock in one place' },
      { icon: Target, text: 'Get loan opportunities suggested for your business' },
      { icon: FileCheck2, text: 'Apply online and track every repayment' },
      { icon: GraduationCap, text: 'Attend virtual financial training sessions' },
    ],
  },
  FINANCIAL_INSTITUTION: {
    key: 'FINANCIAL_INSTITUTION',
    eyebrow: 'For financial institutions',
    heading: 'Reach SMEs that are ready to borrow.',
    text: 'Publish your loan products and receive applications backed by real business records, not guesswork.',
    highlights: [
      { icon: Megaphone, text: 'Publish loan opportunities with your own terms' },
      { icon: Inbox, text: 'Receive applications with activity records attached' },
      { icon: BadgeCheck, text: 'Review, approve and confirm repayments' },
      { icon: BarChart3, text: 'Follow your portfolio in one repayment ledger' },
    ],
    note: { icon: Clock, text: 'Institution accounts are verified by the Elevata team before they can publish opportunities.' },
  },
};

const FI_CATEGORIES = [
  'Commercial Bank',
  'Microfinance Institution',
  'Development Bank',
  'SACCO',
  'Fintech / Mobile Money Provider',
  'Insurance Company',
  'Investment Fund',
  'Other'
];

const FI_SCOPES = [
  'Rwanda',
  'Africa',
  'Worldwide'
];

export default function RegisterPage() {
  usePageMeta({ title: 'Create your account', description: 'Register your SME or financial institution on Elevata. SMEs get matched with loans that fit; institutions publish opportunities and receive applications.', path: '/register' });
  const { register } = useAuth();
  const navigate = useNavigate();

  // Business categories (with templates) managed by admins
  const { categories, loading: categoriesLoading, error: categoriesError } = useCategories();

  // Wizard Step State
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Password visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form Fields State
  const [formData, setFormData] = useState({
    registrationType: 'SME', // 'SME' | 'FINANCIAL_INSTITUTION'

    // Step 1: Owner / Representative Credentials
    ownerName: '', // acts as representativeName for FI
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',

    // Step 2: SME specific
    businessName: '',
    businessType: '',
    businessSubTypes: [] as string[],

    // Step 2: Financial Institution specific
    institutionName: '',
    category: '',
    operatingScope: '',
    licenseNumber: '',
    website: '',

    // Step 3: Rwanda Addresses
    province: '',
    district: '',
    sector: '',
    cell: '',
    village: '',
    knownPlace: '',

    // Step 4: Geolocation (Default Kigali Center coordinates)
    latitude: '-1.944100',
    longitude: '30.061900'
  });

  const totalSteps = formData.registrationType === 'SME' ? 4 : 2;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      if (name === 'email') {
        setEmailVerified(false);
        setVerificationSent(false);
        setVerificationCode('');
      }

      return updated;
    });
  };

  const handleSendVerificationCode = async () => {
    setError(null);
    setVerificationLoading(true);

    try {
      await apiRequest('/auth/send-verification-code', {
        method: 'POST',
        body: JSON.stringify({ email: formData.email })
      });
      setVerificationSent(true);
    } catch (err: any) {
      setError(err.message || 'Unable to send the verification code.');
    } finally {
      setVerificationLoading(false);
    }
  };

  const handleVerifyEmail = async () => {
    setError(null);
    setVerificationLoading(true);

    try {
      await apiRequest('/auth/verify-code', {
        method: 'POST',
        body: JSON.stringify({ email: formData.email, code: verificationCode })
      });
      setEmailVerified(true);
    } catch (err: any) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setVerificationLoading(false);
    }
  };

  // Browser Geolocation query handler - silently falls back to defaults without showing errors
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setFormData((prev) => ({
        ...prev,
        latitude: '-1.944100',
        longitude: '30.061900'
      }));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData((prev) => ({
          ...prev,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6)
        }));
        setError(null);
      },
      () => {
        // Silently use default coordinates
        setFormData((prev) => ({
          ...prev,
          latitude: '-1.944100',
          longitude: '30.061900'
        }));
      },
      { enableHighAccuracy: true, timeout: 4000, maximumAge: 0 }
    );
  };

  const handleNextStep = () => {
    setError(null);
    if (step === 1) {
      if (!formData.ownerName || !formData.email || !formData.phone || !formData.password) {
        setError('Please fill in all credential fields.');
        return;
      }
      if (!emailVerified) {
        setError('Please verify your email address before continuing.');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
      if (!strongPasswordRegex.test(formData.password)) {
        setError('Password must be at least 8 characters and contain 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.');
        return;
      }
    } else if (step === 2) {
      if (formData.registrationType === 'SME') {
        if (!formData.businessName || !formData.businessType) {
          setError(!formData.businessName ? 'Please enter your business name.' : 'Please choose what kind of business it is.');
          return;
        }
      } else {
        if (!formData.institutionName || !formData.category || !formData.operatingScope || !formData.licenseNumber) {
          setError('Please complete the institution details and license number.');
          return;
        }
      }
    } else if (step === 3) {
      if (!formData.province || !formData.district || !formData.sector || !formData.cell || !formData.village) {
        setError('Please complete the administrative address fields.');
        return;
      }
    }
    setStep((prev) => prev + 1);
  };

  const handlePrevStep = () => {
    setError(null);
    setStep((prev) => prev - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Enter in a field on an earlier step moves on instead of submitting.
    if (step < totalSteps) {
      handleNextStep();
      return;
    }
    setError(null);

    if (!agreedToTerms) {
      setError('You must read and agree to the Terms & Conditions and Privacy Policy to register.');
      return;
    }

    let lat = 0;
    let lon = 0;

    // Assign coordinates with default fallback for SMEs
    if (formData.registrationType === 'SME') {
      lat = parseFloat(formData.latitude);
      lon = parseFloat(formData.longitude);

      if (isNaN(lat) || lat < -90 || lat > 90) {
        lat = -1.9441;
      }
      if (isNaN(lon) || lon < -180 || lon > 180) {
        lon = 30.0619;
      }
    }

    setLoading(true);

    try {
      // Exclude confirmPassword and unused type fields before submitting
      const { confirmPassword, ...rawSubmitData } = formData;
      let submitData: any;

      if (formData.registrationType === 'SME') {
        submitData = {
          registrationType: 'SME',
          ownerName: rawSubmitData.ownerName,
          email: rawSubmitData.email,
          phone: rawSubmitData.phone,
          password: rawSubmitData.password,
          businessName: rawSubmitData.businessName,
          businessType: rawSubmitData.businessType,
          businessSubTypes: rawSubmitData.businessSubTypes,
          province: rawSubmitData.province,
          district: rawSubmitData.district,
          sector: rawSubmitData.sector,
          cell: rawSubmitData.cell,
          village: rawSubmitData.village,
          knownPlace: rawSubmitData.knownPlace,
          latitude: lat,
          longitude: lon
        };
      } else {
        submitData = {
          registrationType: 'FINANCIAL_INSTITUTION',
          representativeName: rawSubmitData.ownerName, // map representative to the owner field
          email: rawSubmitData.email,
          phone: rawSubmitData.phone,
          password: rawSubmitData.password,
          institutionName: rawSubmitData.institutionName,
          category: rawSubmitData.category,
          operatingScope: rawSubmitData.operatingScope,
          licenseNumber: rawSubmitData.licenseNumber,
          website: rawSubmitData.website || undefined
        };
      }

      const registeredUser = await register(submitData);
      if (registeredUser?.role === 'ADMIN') {
        navigate('/admin/users');
      } else if (registeredUser?.role === 'FINANCIAL_INSTITUTION') {
        navigate('/banker');
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please check your data.');
    } finally {
      setLoading(false);
    }
  };

  const stepLabels = formData.registrationType === 'SME'
    ? ['Account', 'Business', 'Address', 'Location']
    : ['Account', 'Institution'];

  const stepTitle = [
    'Create your account',
    formData.registrationType === 'SME' ? 'Business profile' : 'Institution details',
    'Business address',
    'Business location'
  ][step - 1];

  const stepDescription = [
    'Choose your profile type and set up your sign-in details.',
    formData.registrationType === 'SME' ? 'Tell us about your registered business.' : 'Add your institution category and regulatory license.',
    'Where in Rwanda does your business operate from?',
    'Share your GPS coordinates so institutions can verify your location.'
  ][step - 1];

  const roleOptions = [
    { value: 'SME', icon: Briefcase, title: 'SME Owner', text: 'Personalised offers & eligibility' },
    { value: 'FINANCIAL_INSTITUTION', icon: ShieldCheck, title: 'Financial Institution', text: 'Publish financial products' }
  ];

  const renderSelect = (name: keyof typeof formData, label: string, options: string[], disabled = false) => (
    <Field label={label} htmlFor={`reg-${name}`} required>
      <AuthSelect id={`reg-${name}`} name={name} required disabled={disabled} value={formData[name]} onChange={handleChange}>
        <option value="" disabled>Select…</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </AuthSelect>
    </Field>
  );

  const passwordMismatch = !!formData.confirmPassword && formData.confirmPassword !== formData.password;

  return (
    <AuthLayout
      size="md"
      panel={ROLE_PANELS[formData.registrationType === 'FINANCIAL_INSTITUTION' ? 'FINANCIAL_INSTITUTION' : 'SME']}
      title="Create your Elevata account"
      description="Set up your profile in a few quick steps."
      footer={
        <>
          Already on Elevata?{' '}
          <Link to="/login" className="font-semibold text-brand hover:text-brand-hover">
            Sign in
          </Link>
        </>
      }
    >
      {/* Stepper */}
      <ol className="mb-6 flex items-center gap-2" aria-label={`Step ${step} of ${totalSteps}`}>
        {stepLabels.map((label, index) => {
          const n = index + 1;
          const done = n < step;
          const active = n === step;
          return (
            <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                  done ? 'bg-brand text-white' : active ? 'bg-brand-soft text-brand ring-2 ring-brand' : 'bg-surface text-muted ring-1 ring-line'
                }`}
                aria-current={active ? 'step' : undefined}
              >
                {done ? <Check className="size-3.5 stroke-[3]" /> : n}
              </span>
              <span className={`hidden text-xs font-medium sm:inline ${active ? 'text-ink' : 'text-muted'}`}>{label}</span>
              {n < stepLabels.length && <span className={`h-px flex-1 ${done ? 'bg-brand' : 'bg-line'}`} />}
            </li>
          );
        })}
      </ol>

      <div className="mb-5 border-b border-line pb-4">
        <p className="text-xs font-medium text-brand">Step {step} of {totalSteps}</p>
        <h2 className="mt-0.5 text-base font-semibold text-ink">{stepTitle}</h2>
        <p className="mt-0.5 text-sm text-body">{stepDescription}</p>
      </div>

      <AnimatePresence>{error && <AuthAlert title="Please check your details">{error}</AuthAlert>}</AnimatePresence>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* STEP 1: Account Security & Role */}
        {step === 1 && (
          <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            <div>
              <p className="mb-1.5 text-sm font-medium text-ink">Register as</p>
              <div role="radiogroup" aria-label="Register as" className="grid grid-cols-2 gap-3">
                {roleOptions.map(({ value, icon: Icon, title, text }) => {
                  const selected = formData.registrationType === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setFormData((prev) => ({ ...prev, registrationType: value }))}
                      className={`relative flex flex-col items-start gap-2 border p-3.5 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 ${
                        selected ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:border-slate-300 hover:bg-surface'
                      }`}
                    >
                      <span className={`flex size-9 items-center justify-center ${selected ? 'bg-brand text-white' : 'bg-surface text-body'}`}>
                        <Icon className="size-5" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-ink">{title}</span>
                        <span className="mt-0.5 block text-xs text-body">{text}</span>
                      </span>
                      {selected && <CheckCircle className="absolute right-3 top-3 size-4 text-brand" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <Field label={formData.registrationType === 'SME' ? 'Owner full name' : 'Representative full name'} htmlFor="reg-ownerName" required>
              <AuthInput id="reg-ownerName" type="text" name="ownerName" required value={formData.ownerName} onChange={handleChange} placeholder="Jean Claude" autoComplete="name" />
            </Field>

            <Field
              label="Email address"
              htmlFor="reg-email"
              required
              hint={verificationSent && !emailVerified ? 'Check your inbox for the 6-digit code.' : undefined}
            >
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <AuthInput
                    id="reg-email"
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                    autoComplete="email"
                    className={emailVerified ? 'border-success-line pr-10' : undefined}
                  />
                  {emailVerified && <CheckCircle className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-success" aria-label="Email verified" />}
                </div>
                {!emailVerified && (
                  <Button
                    type="button"
                    variant="secondary"
                    className="h-11 shrink-0"
                    onClick={handleSendVerificationCode}
                    disabled={!formData.email}
                    loading={verificationLoading && !verificationSent}
                  >
                    {verificationSent ? 'Resend code' : 'Send code'}
                  </Button>
                )}
              </div>
              {verificationSent && !emailVerified && (
                <div className="flex gap-2 pt-1">
                  <AuthInput
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="6-digit code"
                    aria-label="Email verification code"
                    autoComplete="one-time-code"
                    className="font-mono tracking-widest"
                  />
                  <Button type="button" className="h-11 shrink-0" onClick={handleVerifyEmail} disabled={verificationCode.length !== 6} loading={verificationLoading}>
                    Verify
                  </Button>
                </div>
              )}
              {emailVerified && <p className="text-xs font-medium text-success">Email verified</p>}
            </Field>

            <Field label="Phone number" htmlFor="reg-phone" required>
              <AuthInput id="reg-phone" type="tel" name="phone" required value={formData.phone} onChange={handleChange} placeholder="+250781234567" autoComplete="tel" />
            </Field>

            <div className="space-y-4">
              <Field label="Password" htmlFor="reg-password" required hint="8+ characters with upper, lower, number & symbol.">
                <div className="relative">
                  <AuthInput
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    className="pr-11"
                  />
                  <PasswordToggle shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />
                </div>
              </Field>

              <Field label="Confirm password" htmlFor="reg-confirmPassword" required error={passwordMismatch ? 'Passwords do not match.' : undefined}>
                <div className="relative">
                  <AuthInput
                    id="reg-confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    aria-invalid={passwordMismatch}
                    className="pr-11"
                  />
                  <PasswordToggle shown={showConfirmPassword} onToggle={() => setShowConfirmPassword(!showConfirmPassword)} label="confirm password" />
                </div>
              </Field>
            </div>
          </motion.div>
        )}

        {/* STEP 2: Conditional Profile details (SME vs FI) */}
        {step === 2 && (
          <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            {formData.registrationType === 'SME' ? (
              <>
                <Field label="Business name" htmlFor="reg-businessName" required>
                  <AuthInput id="reg-businessName" type="text" name="businessName" required value={formData.businessName} onChange={handleChange} placeholder="Kigali Retail Shop" />
                </Field>

                <div className="space-y-1.5">
                  <p className="text-sm font-medium text-ink">
                    What kind of business is it?<span className="ml-0.5 text-danger">*</span>
                  </p>
                  <CategoryPicker
                    categories={categories}
                    value={formData.businessType}
                    subTypes={formData.businessSubTypes}
                    onChange={(businessType, businessSubTypes) =>
                      setFormData((prev) => ({ ...prev, businessType, businessSubTypes }))
                    }
                    loading={categoriesLoading}
                    error={categoriesError}
                  />
                </div>
              </>
            ) : (
              <>
                <Field label="Institution name" htmlFor="reg-institutionName" required>
                  <AuthInput id="reg-institutionName" type="text" name="institutionName" required value={formData.institutionName} onChange={handleChange} placeholder="Kigali Development Bank" />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  {renderSelect('category', 'Category', FI_CATEGORIES)}
                  {renderSelect('operatingScope', 'Operating scope', FI_SCOPES)}
                </div>

                <Field label="Regulatory license number" htmlFor="reg-licenseNumber" required>
                  <AuthInput id="reg-licenseNumber" type="text" name="licenseNumber" required value={formData.licenseNumber} onChange={handleChange} placeholder="BNR-MFI-902348" />
                </Field>

                <Field label="Official website" htmlFor="reg-website" hint="Optional">
                  <AuthInput id="reg-website" type="text" name="website" value={formData.website} onChange={handleChange} placeholder="https://www.institution.com" />
                </Field>
              </>
            )}
          </motion.div>
        )}

        {/* STEP 3: Rwanda Addresses */}
        {step === 3 && (
          <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="grid gap-4 sm:grid-cols-2">
            <RwandaLocationSelector
              idPrefix="reg"
              required
              selectComponent={AuthSelect}
              value={{
                province: formData.province,
                district: formData.district,
                sector: formData.sector,
                cell: formData.cell,
                village: formData.village
              }}
              onChange={(address) => setFormData((prev) => ({ ...prev, ...address }))}
            />
            <Field label="Known place" htmlFor="reg-knownPlace" hint="Optional landmark">
              <AuthInput id="reg-knownPlace" type="text" name="knownPlace" value={formData.knownPlace} onChange={handleChange} placeholder="e.g. Head Office Suite" />
            </Field>
          </motion.div>
        )}

        {/* STEP 4: Geolocation Mapping */}
        {step === 4 && (
          <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            <div className="flex flex-col items-center gap-3 border border-line bg-surface p-5 text-center">
              <span className="flex size-10 items-center justify-center bg-brand-soft text-brand">
                <Compass className="size-5" />
              </span>
              <p className="max-w-sm text-sm text-body">
                Your location helps credit institutions verify your business and its operating area.
              </p>
              <Button type="button" variant="secondary" size="sm" onClick={handleLocateMe} leftIcon={<MapPin />}>
                Use my current location
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Latitude" htmlFor="reg-latitude" required>
                <AuthInput id="reg-latitude" type="text" name="latitude" required value={formData.latitude} onChange={handleChange} placeholder="-1.944100" className="font-mono" />
              </Field>
              <Field label="Longitude" htmlFor="reg-longitude" required>
                <AuthInput id="reg-longitude" type="text" name="longitude" required value={formData.longitude} onChange={handleChange} placeholder="30.061900" className="font-mono" />
              </Field>
            </div>
          </motion.div>
        )}

        {/* Terms & Conditions Agreement */}
        {step === totalSteps && (
          <AuthCheckbox checked={agreedToTerms} onChange={setAgreedToTerms} className="border border-line bg-surface p-3.5">
            I agree to the{' '}
            <Link to="/terms" target="_blank" rel="noopener noreferrer" className="font-medium text-brand underline-offset-2 hover:underline">
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="font-medium text-brand underline-offset-2 hover:underline">
              Privacy Policy
            </Link>
            .
          </AuthCheckbox>
        )}

        {/* Actions */}
        <div className="flex gap-3 border-t border-line pt-5">
          {step > 1 && (
            <Button type="button" variant="secondary" size="lg" onClick={handlePrevStep} disabled={loading} leftIcon={<ArrowLeft />}>
              Back
            </Button>
          )}
          {step < totalSteps ? (
            <Button type="button" size="lg" className="flex-1" onClick={handleNextStep} rightIcon={<ArrowRight />}>
              Continue
            </Button>
          ) : (
            <Button type="submit" size="lg" className="flex-1" loading={loading}>
              Create account
            </Button>
          )}
        </div>
      </form>
    </AuthLayout>
  );
}
