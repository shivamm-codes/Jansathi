import { FormEvent, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Compass,
  CreditCard,
  FileCheck2,
  FolderCheck,
  KeyRound,
  Languages,
  Landmark,
  LockKeyhole,
  Mail,
  MapPin,
  MessageSquareHeart,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sprout,
  User,
  UserPlus,
} from 'lucide-react';
import { Language, UI_COPY } from '../data/jansathiData';
import { IndianLanguageOption, LOGO_EMBLEM_URL } from '../data/indianLanguages';
import { requestOtp, verifyOtp } from '../services/api';
import {
  checkIsFirebaseEmailLink,
  completeFirebaseEmailLinkSignIn,
  getSavedEmailForLink,
  isFirebaseConfigured,
  sendFirebasePasswordlessLink,
  signInWithFirebaseEmailPassword,
} from '../services/firebase';

export interface CitizenSession {
  citizenId: string;
  name: string;
  phone: string;
  aadhaarNumber?: string;
  state?: string;
  city?: string;
  age?: number;
  occupation?: string;
}

interface LandingPageProps {
  language: Language;
  selectedLanguageMeta: IndianLanguageOption;
  onOpenLanguageChart: () => void;
  onLogin: (session: CitizenSession) => void;
}

const INDIAN_STATES = [
  'Odisha',
  'Andhra Pradesh',
  'Bihar',
  'Chhattisgarh',
  'Gujarat',
  'Jharkhand',
  'Karnataka',
  'Madhya Pradesh',
  'Maharashtra',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'West Bengal',
];

const OCCUPATION_OPTIONS = [
  { value: 'farmer', label: 'Farmer / Cultivator' },
  { value: 'artisan', label: 'Artisan / Vishwakarma' },
  { value: 'street_vendor', label: 'Street Vendor' },
  { value: 'homemaker', label: 'Woman / SHG Member' },
  { value: 'student', label: 'Student' },
  { value: 'senior', label: 'Senior Citizen / Pensioner' },
];

export function LandingPage({
  language,
  selectedLanguageMeta,
  onOpenLanguageChart,
  onLogin,
}: LandingPageProps) {
  const copy = UI_COPY[language];
  const [logoError, setLogoError] = useState(false);

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authMethod, setAuthMethod] = useState<'phone' | 'email' | 'emailLink'>('phone');
  const [step, setStep] = useState<'input' | 'otp' | 'linkSent' | 'details' | 'guide'>('input');

  // Phone + Demo OTP
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  // Email + Password / Passwordless
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [verifiedCitizenId, setVerifiedCitizenId] = useState<string>('');

  // Sign-up details (asked after auth when authMode === 'signup')
  const [name, setName] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [state, setState] = useState('Odisha');
  const [city, setCity] = useState('');
  const [age, setAge] = useState('');
  const [occupation, setOccupation] = useState('farmer');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendTimer]);

  // Complete Firebase Passwordless Email Link sign-in automatically if user clicked link
  useEffect(() => {
    if (!checkIsFirebaseEmailLink()) return;
    const savedEmail = getSavedEmailForLink() || window.prompt('Confirm your email to complete sign-in:') || '';
    if (!savedEmail) return;

    setIsSubmitting(true);
    completeFirebaseEmailLinkSignIn(savedEmail)
      .then((user) => {
        setIsSubmitting(false);
        const citizenId = `firebase_${user.uid}`;
        window.history.replaceState({}, document.title, window.location.pathname);
        onLogin({
          citizenId,
          name: (user.email || 'Citizen').split('@')[0],
          phone: '9000000000',
          state: 'Odisha',
          occupation: 'farmer',
        });
      })
      .catch((err) => {
        setIsSubmitting(false);
        setError(err instanceof Error ? err.message : 'Could not verify email sign-in link.');
      });
  }, [onLogin]);

  const handleSwitchMode = (mode: 'signin' | 'signup') => {
    setAuthMode(mode);
    setStep('input');
    setOtp('');
    setDemoOtp(null);
    setError(null);
  };

  const handleSwitchMethod = (method: 'phone' | 'email' | 'emailLink') => {
    setAuthMethod(method);
    setStep('input');
    setError(null);
  };

  const handlePrimarySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (authMethod === 'phone') {
      const cleanPhone = phone.replace(/\D/g, '');
      if (cleanPhone.length !== 10) {
        setError('Please enter any 10-digit mobile number.');
        return;
      }

      setIsSubmitting(true);
      const res = await requestOtp(cleanPhone);
      setIsSubmitting(false);

      setDemoOtp(res.demo_otp ?? '123456');
      setOtp('');
      setResendTimer(30);
      setStep('otp');
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isFirebaseConfigured()) {
      setError('Firebase is not configured in .env.local.');
      return;
    }

    if (authMethod === 'emailLink') {
      setIsSubmitting(true);
      try {
        await sendFirebasePasswordlessLink(cleanEmail);
        setIsSubmitting(false);
        setStep('linkSent');
      } catch (err) {
        setIsSubmitting(false);
        setError(
          err instanceof Error
            ? err.message
            : 'Could not send passwordless sign-in link.'
        );
      }
      return;
    }

    // Email + Password
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await signInWithFirebaseEmailPassword(
        cleanEmail,
        password,
        authMode === 'signup'
      );
      setIsSubmitting(false);
      const citizenId = `firebase_${user.uid}`;
      if (authMode === 'signin') {
        onLogin({
          citizenId,
          name: cleanEmail.split('@')[0],
          phone: phone.replace(/\D/g, '') || '9000000000',
          state: 'Odisha',
          occupation: 'farmer',
        });
      } else {
        setVerifiedCitizenId(citizenId);
        setStep('details');
      }
    } catch (err) {
      setIsSubmitting(false);
      setError(
        err instanceof Error ? err.message : 'Firebase email authentication failed.'
      );
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || isSubmitting) return;
    setError(null);
    setIsSubmitting(true);
    const res = await requestOtp(phone.replace(/\D/g, ''));
    setIsSubmitting(false);
    setDemoOtp(res.demo_otp ?? '123456');
    setResendTimer(30);
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, '');
    const cleanOtp = otp.replace(/\D/g, '');

    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit Demo OTP (123456).');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    const res = await verifyOtp(cleanPhone, cleanOtp);
    setIsSubmitting(false);

    if (!res.ok || !res.citizen_id) {
      setError(res.error || 'Invalid OTP code. Enter Demo OTP 123456.');
      return;
    }

    if (authMode === 'signin') {
      onLogin({
        citizenId: res.citizen_id,
        name: res.name || `Citizen ${cleanPhone.slice(-4)}`,
        phone: res.phone || cleanPhone,
        aadhaarNumber: res.aadhaar_number,
        state: res.state || 'Odisha',
        city: res.city,
        age: res.age,
        occupation: res.occupation || 'farmer',
      });
      return;
    }

    setVerifiedCitizenId(res.citizen_id);
    if (res.name && !res.name.startsWith('Citizen ')) setName(res.name);
    if (res.aadhaar_number) setAadhaarNumber(res.aadhaar_number);
    if (res.state) setState(res.state);
    if (res.city) setCity(res.city);
    if (res.age) setAge(String(res.age));
    if (res.occupation) setOccupation(res.occupation);
    setStep('details');
  };

  const handleSubmitDetails = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');

    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (cleanAadhaar && cleanAadhaar.length !== 12) {
      setError('Aadhaar number must be 12 digits (or leave blank).');
      return;
    }
    if (!city.trim()) {
      setError('Please enter your city, village, or district.');
      return;
    }

    setError(null);
    setStep('guide');
  };

  const handleFinishGuide = () => {
    const cleanPhone = phone.replace(/\D/g, '') || '9000000000';
    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
    const parsedAge = age.trim() ? Number.parseInt(age.trim(), 10) : undefined;

    onLogin({
      citizenId: verifiedCitizenId || `citizen_${cleanPhone}`,
      name: name.trim(),
      phone: cleanPhone,
      aadhaarNumber: cleanAadhaar || undefined,
      state,
      city: city.trim(),
      age: Number.isFinite(parsedAge) ? parsedAge : undefined,
      occupation,
    });
  };

  const handleDemoLogin = () => {
    onLogin({
      citizenId: 'default',
      name: 'Ramesh Pradhan',
      phone: '9876543210',
      aadhaarNumber: '456789012345',
      state: 'Odisha',
      city: 'Cuttack',
      age: 42,
      occupation: 'farmer',
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#1E241E] flex flex-col paper-grain">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF6EE]/95 backdrop-blur-sm border-b border-[#2E5A36]/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-[#2E5A36] whitespace-nowrap shrink-0">
            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden border border-[#2E5A36]/25 bg-[#FAF6EE] flex items-center justify-center shrink-0">
              {!logoError ? (
                <img
                  src={LOGO_EMBLEM_URL}
                  alt="Jansathi AI emblem"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-cover scale-[2.48] translate-y-[6%]"
                />
              ) : (
                <Sprout className="w-5 h-5 text-[#2E5A36]" aria-hidden="true" />
              )}
            </span>
            <div>
              <span className="font-display text-xl sm:text-2xl font-bold tracking-tight block leading-none">
                {copy.brandName}
              </span>
              <span className="text-[11px] font-semibold text-[#2E5A36]/80 tracking-wide">
                Rural Citizen Welfare Portal
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenLanguageChart}
            aria-haspopup="dialog"
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#EBF1E8] hover:bg-[#e1eadc] active:scale-[0.985] border border-[#2E5A36]/22 text-[#1E241E] text-sm font-bold inline-flex items-center gap-2 transition-all cursor-pointer"
          >
            <Languages className="w-4 h-4 text-[#2E5A36]" aria-hidden="true" />
            <span>{selectedLanguageMeta.nativeName}</span>
            <ChevronDown className="w-4 h-4 text-[#2E5A36]" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Front Page Content */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Site Info & Value Proposition */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EBF1E8] border border-[#2E5A36]/20 text-[#2E5A36] text-xs sm:text-sm font-bold">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Odisha &amp; Central Government Schemes • Free Citizen Guide</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1E241E] leading-[1.15] text-balance">
                Every government scheme, document check &amp;{' '}
                <span className="text-[#2E5A36]">AI helper</span> in one simple place.
              </h1>

              <p className="text-base sm:text-lg text-[#1E241E]/80 leading-relaxed max-w-2xl">
                {copy.heroSubtitle}
              </p>

              {/* Feature Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-[#F3EDE0] border border-[#2E5A36]/15">
                  <Landmark className="w-6 h-6 text-[#2E5A36] mb-2.5" aria-hidden="true" />
                  <h2 className="font-bold text-sm text-[#1E241E]">Smart Scheme Finder</h2>
                  <p className="text-xs text-[#1E241E]/75 mt-1 leading-relaxed">
                    Check eligibility for CM-KISAN, PM-KISAN, Subhadra, BSKY/PM-JAY &amp; more.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F3EDE0] border border-[#2E5A36]/15">
                  <FileCheck2 className="w-6 h-6 text-[#B85D3B] mb-2.5" aria-hidden="true" />
                  <h2 className="font-bold text-sm text-[#1E241E]">PDF Document Vault</h2>
                  <p className="text-xs text-[#1E241E]/75 mt-1 leading-relaxed">
                    Attach Aadhaar, Land RoR, Income &amp; Ration Card PDFs inside your Account.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F3EDE0] border border-[#2E5A36]/15">
                  <MessageSquareHeart className="w-6 h-6 text-[#2E5A36] mb-2.5" aria-hidden="true" />
                  <h2 className="font-bold text-sm text-[#1E241E]">AI Farmer Helper</h2>
                  <p className="text-xs text-[#1E241E]/75 mt-1 leading-relaxed">
                    Ask in English, Hindi, or Odia and listen to answers read aloud.
                  </p>
                </div>
              </div>

              {/* Trust Strip */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs sm:text-sm font-semibold text-[#2E5A36]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  10+ Verified Welfare Schemes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  22 Indian Languages Supported
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  Firebase &amp; Demo OTP Auth
                </span>
              </div>
            </motion.div>

            {/* Right: Sign In / Sign Up Card */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <div className="bg-[#FFFFFF] rounded-3xl border border-[#2E5A36]/20 shadow-lg p-6 sm:p-8">
                {/* Sign In / Sign Up Mode Switcher */}
                {(step === 'input' || step === 'otp' || step === 'linkSent') && (
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#FAF6EE] border border-[#2E5A36]/15 mb-4">
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('signin')}
                      className={`min-h-[42px] rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        authMode === 'signin'
                          ? 'bg-[#2E5A36] text-[#FAF6EE] shadow-sm'
                          : 'text-[#1E241E]/75 hover:text-[#1E241E]'
                      }`}
                    >
                      <LockKeyhole className="w-4 h-4" aria-hidden="true" />
                      <span>Sign In</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('signup')}
                      className={`min-h-[42px] rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        authMode === 'signup'
                          ? 'bg-[#2E5A36] text-[#FAF6EE] shadow-sm'
                          : 'text-[#1E241E]/75 hover:text-[#1E241E]'
                      }`}
                    >
                      <UserPlus className="w-4 h-4" aria-hidden="true" />
                      <span>Sign Up</span>
                    </button>
                  </div>
                )}

                {/* Auth Method Tabs */}
                {step === 'input' && (
                  <div className="grid grid-cols-3 gap-1.5 mb-5 text-xs">
                    <button
                      type="button"
                      onClick={() => handleSwitchMethod('phone')}
                      className={`py-2 px-2 rounded-xl font-bold border transition-colors cursor-pointer ${
                        authMethod === 'phone'
                          ? 'bg-[#EBF1E8] border-[#2E5A36] text-[#2E5A36]'
                          : 'bg-[#FAF6EE] border-[#2E5A36]/15 text-[#1E241E]/75'
                      }`}
                    >
                      Demo OTP
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchMethod('email')}
                      className={`py-2 px-2 rounded-xl font-bold border transition-colors cursor-pointer ${
                        authMethod === 'email'
                          ? 'bg-[#EBF1E8] border-[#2E5A36] text-[#2E5A36]'
                          : 'bg-[#FAF6EE] border-[#2E5A36]/15 text-[#1E241E]/75'
                      }`}
                    >
                      Email + Pass
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchMethod('emailLink')}
                      className={`py-2 px-2 rounded-xl font-bold border transition-colors cursor-pointer ${
                        authMethod === 'emailLink'
                          ? 'bg-[#EBF1E8] border-[#2E5A36] text-[#2E5A36]'
                          : 'bg-[#FAF6EE] border-[#2E5A36]/15 text-[#1E241E]/75'
                      }`}
                    >
                      Email Link
                    </button>
                  </div>
                )}

                {/* Card Header */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-11 h-11 rounded-2xl bg-[#EBF1E8] border border-[#2E5A36]/20 flex items-center justify-center text-[#2E5A36] shrink-0">
                    {step === 'input' &&
                      (authMethod === 'phone' ? (
                        <Phone className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Mail className="w-5 h-5" aria-hidden="true" />
                      ))}
                    {step === 'otp' && <KeyRound className="w-5 h-5" aria-hidden="true" />}
                    {step === 'linkSent' && <Mail className="w-5 h-5" aria-hidden="true" />}
                    {step === 'details' && <User className="w-5 h-5" aria-hidden="true" />}
                    {step === 'guide' && <Compass className="w-5 h-5" aria-hidden="true" />}
                  </div>
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1E241E]">
                      {step === 'input' &&
                        (authMode === 'signin' ? 'Sign In to JanSathi' : 'Create Citizen Account')}
                      {step === 'otp' && 'Verify Demo OTP'}
                      {step === 'linkSent' && 'Check Your Email'}
                      {step === 'details' && 'Complete Your Profile'}
                      {step === 'guide' && 'Quick Website Guide'}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#1E241E]/70">
                      {step === 'input' &&
                        authMethod === 'phone' &&
                        'Enter any 10-digit mobile number for a Demo OTP.'}
                      {step === 'input' &&
                        authMethod === 'email' &&
                        'Use Firebase Email & Password authentication.'}
                      {step === 'input' &&
                        authMethod === 'emailLink' &&
                        'Receive a passwordless sign-in link in your email.'}
                      {step === 'otp' && `Demo OTP ready for +91 ${phone}`}
                      {step === 'linkSent' && `Sign-in link sent to ${email}`}
                      {step === 'details' &&
                        'Tell us a few details so we can personalize schemes for you.'}
                      {step === 'guide' &&
                        'Here is how to get the most out of JanSathi AI.'}
                    </p>
                  </div>
                </div>

                {/* STEP 1: Input (Demo OTP / Email+Pass / Passwordless Link) */}
                {step === 'input' && (
                  <form onSubmit={handlePrimarySubmit} className="space-y-4">
                    {authMethod === 'phone' ? (
                      <div>
                        <label
                          htmlFor="login-phone"
                          className="block text-sm font-bold text-[#1E241E] mb-1.5"
                        >
                          Mobile Number (Any 10 digits)
                        </label>
                        <div className="relative">
                          <Phone
                            className="w-4 h-4 text-[#2E5A36] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="login-phone"
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                            placeholder="Enter any 10-digit number"
                            className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-base text-[#1E241E] placeholder:text-[#1E241E]/45 focus:outline-none focus:border-[#2E5A36]"
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <label
                            htmlFor="login-email"
                            className="block text-sm font-bold text-[#1E241E] mb-1.5"
                          >
                            Email Address
                          </label>
                          <div className="relative">
                            <Mail
                              className="w-4 h-4 text-[#2E5A36] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                              aria-hidden="true"
                            />
                            <input
                              id="login-email"
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="you@example.com"
                              className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] placeholder:text-[#1E241E]/45 focus:outline-none focus:border-[#2E5A36]"
                            />
                          </div>
                        </div>

                        {authMethod === 'email' && (
                          <div>
                            <label
                              htmlFor="login-password"
                              className="block text-sm font-bold text-[#1E241E] mb-1.5"
                            >
                              Password
                            </label>
                            <input
                              id="login-password"
                              type="password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Minimum 6 characters"
                              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] placeholder:text-[#1E241E]/45 focus:outline-none focus:border-[#2E5A36]"
                            />
                          </div>
                        )}
                      </>
                    )}

                    {error && (
                      <p
                        role="alert"
                        className="text-xs font-semibold text-[#B85D3B] bg-[#B85D3B]/10 border border-[#B85D3B]/25 rounded-xl px-3 py-2"
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#2E5A36] hover:bg-[#24482b] disabled:opacity-60 active:scale-[0.99] text-[#FAF6EE] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                    >
                      <span>
                        {isSubmitting
                          ? 'Please wait...'
                          : authMethod === 'phone'
                            ? 'Get Demo OTP'
                            : authMethod === 'emailLink'
                              ? 'Send Sign-In Link'
                              : authMode === 'signin'
                                ? 'Sign In with Email'
                                : 'Create Account'}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </form>
                )}

                {/* STEP 2A: Demo OTP Verification */}
                {step === 'otp' && (
                  <form onSubmit={handleVerifyOtp} className="space-y-4">
                    <div className="rounded-xl bg-[#EBF1E8] border border-[#2E5A36]/25 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#1E241E]/80 font-medium">
                        Demo OTP:{' '}
                        <strong className="text-[#2E5A36] tracking-widest text-sm">
                          {demoOtp || '123456'}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setOtp(demoOtp || '123456')}
                        className="font-bold text-[#2E5A36] hover:underline cursor-pointer"
                      >
                        Auto-fill
                      </button>
                    </div>

                    <div>
                      <label
                        htmlFor="login-otp"
                        className="block text-sm font-bold text-[#1E241E] mb-1.5"
                      >
                        Enter 6-Digit OTP
                      </label>
                      <input
                        id="login-otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="• • • • • •"
                        className="w-full min-h-[50px] px-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-center text-lg font-bold tracking-[0.4em] text-[#1E241E] placeholder:text-[#1E241E]/35 focus:outline-none focus:border-[#2E5A36]"
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setStep('input');
                          setError(null);
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-[#1E241E]/75 hover:text-[#2E5A36] cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        Change number
                      </button>

                      <button
                        type="button"
                        disabled={resendTimer > 0 || isSubmitting}
                        onClick={handleResendOtp}
                        className="inline-flex items-center gap-1 font-bold text-[#2E5A36] disabled:text-[#1E241E]/40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                      </button>
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="text-xs font-semibold text-[#B85D3B] bg-[#B85D3B]/10 border border-[#B85D3B]/25 rounded-xl px-3 py-2"
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#2E5A36] hover:bg-[#24482b] disabled:opacity-60 active:scale-[0.99] text-[#FAF6EE] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                    >
                      <span>
                        {isSubmitting
                          ? 'Verifying...'
                          : authMode === 'signin'
                            ? 'Verify & Sign In'
                            : 'Verify & Continue'}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </form>
                )}

                {/* STEP 2B: Passwordless Email Link Sent */}
                {step === 'linkSent' && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-[#EBF1E8] border border-[#2E5A36]/20 text-sm text-[#1E241E]">
                      We sent a passwordless sign-in link to <strong>{email}</strong>. Click the link in your inbox to sign in automatically.
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep('input')}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2E5A36] hover:underline cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      Back to sign-in options
                    </button>
                  </div>
                )}

                {/* STEP 3: Profile Details (Sign Up only) */}
                {step === 'details' && (
                  <form onSubmit={handleSubmitDetails} className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="signup-name"
                        className="block text-xs font-bold text-[#1E241E] mb-1"
                      >
                        Full Name *
                      </label>
                      <div className="relative">
                        <User
                          className="w-4 h-4 text-[#2E5A36] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="signup-name"
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Ramesh Pradhan"
                          className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="signup-aadhaar"
                          className="block text-xs font-bold text-[#1E241E] mb-1"
                        >
                          Aadhaar Number (12 digits)
                        </label>
                        <div className="relative">
                          <CreditCard
                            className="w-4 h-4 text-[#2E5A36] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="signup-aadhaar"
                            type="text"
                            inputMode="numeric"
                            maxLength={12}
                            value={aadhaarNumber}
                            onChange={(e) => setAadhaarNumber(e.target.value.replace(/\D/g, ''))}
                            placeholder="Optional 12-digit"
                            className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="signup-age"
                          className="block text-xs font-bold text-[#1E241E] mb-1"
                        >
                          Age
                        </label>
                        <input
                          id="signup-age"
                          type="number"
                          min={1}
                          max={120}
                          value={age}
                          onChange={(e) => setAge(e.target.value)}
                          placeholder="e.g. 38"
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="signup-state"
                          className="block text-xs font-bold text-[#1E241E] mb-1"
                        >
                          State *
                        </label>
                        <select
                          id="signup-state"
                          value={state}
                          onChange={(e) => setState(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
                        >
                          {INDIAN_STATES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="signup-city"
                          className="block text-xs font-bold text-[#1E241E] mb-1"
                        >
                          City / Village / District *
                        </label>
                        <div className="relative">
                          <MapPin
                            className="w-4 h-4 text-[#2E5A36] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="signup-city"
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="e.g. Cuttack"
                            className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="signup-role"
                        className="block text-xs font-bold text-[#1E241E] mb-1"
                      >
                        Primary Role
                      </label>
                      <select
                        id="signup-role"
                        value={occupation}
                        onChange={(e) => setOccupation(e.target.value)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
                      >
                        {OCCUPATION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="text-xs font-semibold text-[#B85D3B] bg-[#B85D3B]/10 border border-[#B85D3B]/25 rounded-xl px-3 py-2"
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#2E5A36] hover:bg-[#24482b] text-[#FAF6EE] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                    >
                      <span>Save Details &amp; View Guide</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </form>
                )}

                {/* STEP 4: Guided Tour (Sign Up only) */}
                {step === 'guide' && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <div className="p-3.5 rounded-2xl bg-[#EBF1E8] border border-[#2E5A36]/20 flex items-start gap-3">
                        <FolderCheck className="w-5 h-5 text-[#2E5A36] shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <h3 className="font-bold text-sm text-[#1E241E]">
                            1. Account &amp; PDF Document Vault
                          </h3>
                          <p className="text-xs text-[#1E241E]/75 mt-0.5 leading-relaxed">
                            Open your Account from the top bar anytime to edit your profile and upload PDF copies of Aadhaar, Land RoR, Income &amp; Ration Card.
                          </p>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-[#EBF1E8] border border-[#2E5A36]/20 flex items-start gap-3">
                        <Landmark className="w-5 h-5 text-[#2E5A36] shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <h3 className="font-bold text-sm text-[#1E241E]">
                            2. Smart Scheme Finder
                          </h3>
                          <p className="text-xs text-[#1E241E]/75 mt-0.5 leading-relaxed">
                            Filter schemes by Farming, Housing, Healthcare, or Women &amp; Seniors and see which documents are ready.
                          </p>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-[#EBF1E8] border border-[#2E5A36]/20 flex items-start gap-3">
                        <MessageSquareHeart className="w-5 h-5 text-[#B85D3B] shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <h3 className="font-bold text-sm text-[#1E241E]">
                            3. AI Farmer Helper (Bottom Right)
                          </h3>
                          <p className="text-xs text-[#1E241E]/75 mt-0.5 leading-relaxed">
                            Click the farmer chat button anytime to ask questions in your language and hear answers read aloud.
                          </p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleFinishGuide}
                      className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#2E5A36] hover:bg-[#24482b] text-[#FAF6EE] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                    >
                      <span>Enter JanSathi Dashboard</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {(step === 'input' || step === 'otp') && (
                  <>
                    <div className="relative my-5">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-[#2E5A36]/15" />
                      </div>
                      <div className="relative flex justify-center text-xs">
                        <span className="bg-[#FFFFFF] px-3 text-[#1E241E]/60 font-semibold">
                          or try instantly
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleDemoLogin}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EBF1E8] hover:bg-[#dfe9da] border border-[#2E5A36]/20 text-[#2E5A36] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                      <span>Continue as Demo Citizen (Ramesh)</span>
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </section>

        {/* How JanSathi Works Strip */}
        <section className="border-t border-[#2E5A36]/15 bg-[#F3EDE0] py-10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1E241E] mb-6">
              How JanSathi AI Works
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl bg-[#FAF6EE] border border-[#2E5A36]/15">
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#B85D3B] mb-2">
                  Step 1
                </span>
                <h3 className="font-bold text-base text-[#1E241E]">Sign In or Sign Up</h3>
                <p className="text-sm text-[#1E241E]/75 mt-1.5 leading-relaxed">
                  Use Demo OTP, Email &amp; Password, or a Passwordless Email Link. Returning users go straight to the dashboard.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-[#FAF6EE] border border-[#2E5A36]/15">
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#B85D3B] mb-2">
                  Step 2
                </span>
                <h3 className="font-bold text-base text-[#1E241E]">Attach PDFs in Account</h3>
                <p className="text-sm text-[#1E241E]/75 mt-1.5 leading-relaxed">
                  Upload PDF copies inside your Account Document Vault so JanSathi marks them Ready.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-[#FAF6EE] border border-[#2E5A36]/15">
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#B85D3B] mb-2">
                  Step 3
                </span>
                <h3 className="font-bold text-base text-[#1E241E]">Discover &amp; Chat</h3>
                <p className="text-sm text-[#1E241E]/75 mt-1.5 leading-relaxed">
                  Browse eligible Odisha &amp; Central schemes or ask the AI Farmer Helper for step-by-step guidance.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#2E5A36]/15 bg-[#FAF6EE] py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#1E241E]/75">
          <span>{copy.footerNote}</span>
          <span>{copy.footerSecondary}</span>
        </div>
      </footer>
    </div>
  );
}
