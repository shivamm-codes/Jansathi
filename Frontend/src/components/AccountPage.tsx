import { FormEvent, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  FileCheck2,
  LogOut,
  MapPin,
  Phone,
  Save,
  User,
} from 'lucide-react';
import type { CitizenSession } from './LandingPage';
import { DocumentVault } from './DocumentVault';
import type { DocStatus, DocumentId, Language } from '../data/jansathiData';
import type { UploadedDocFile } from '../services/api';

interface AccountPageProps {
  language: Language;
  session: CitizenSession;
  docStatuses: Record<DocumentId, DocStatus>;
  docFiles: Partial<Record<DocumentId, UploadedDocFile>>;
  readyDocsCount: number;
  totalDocsCount: number;
  onToggleDocStatus: (id: DocumentId) => void;
  onUploadDocPdf: (id: DocumentId, file: File) => Promise<{ ok: boolean; error?: string }>;
  onSaveProfile: (updated: CitizenSession) => Promise<boolean>;
  onBack: () => void;
  onLogout: () => void;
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

function maskAadhaar(num?: string): string {
  const digits = (num || '').replace(/\D/g, '');
  if (digits.length !== 12) return num || 'Not added';
  return `XXXX-XXXX-${digits.slice(8)}`;
}

export function AccountPage({
  language,
  session,
  docStatuses,
  docFiles,
  readyDocsCount,
  totalDocsCount,
  onToggleDocStatus,
  onUploadDocPdf,
  onSaveProfile,
  onBack,
  onLogout,
}: AccountPageProps) {
  const [name, setName] = useState(session.name);
  const [phone, setPhone] = useState(session.phone);
  const [aadhaar, setAadhaar] = useState(session.aadhaarNumber || '');
  const [state, setState] = useState(session.state || 'Odisha');
  const [city, setCity] = useState(session.city || '');
  const [age, setAge] = useState(session.age ? String(session.age) : '');
  const [occupation, setOccupation] = useState(session.occupation || 'farmer');
  const [showAadhaar, setShowAadhaar] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = phone.replace(/\D/g, '');
    const cleanAadhaar = aadhaar.replace(/\D/g, '');

    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanAadhaar && cleanAadhaar.length !== 12) {
      setError('Aadhaar number must be 12 digits (or leave blank).');
      return;
    }

    setError(null);
    setStatusMessage(null);
    setIsSaving(true);

    const parsedAge = age.trim() ? Number.parseInt(age.trim(), 10) : undefined;
    const ok = await onSaveProfile({
      citizenId: session.citizenId,
      name: cleanName,
      phone: cleanPhone,
      aadhaarNumber: cleanAadhaar || undefined,
      state,
      city: city.trim() || undefined,
      age: Number.isFinite(parsedAge) ? parsedAge : undefined,
      occupation,
    });

    setIsSaving(false);
    setStatusMessage(
      ok
        ? 'Account details saved to your profile.'
        : 'Saved locally (backend offline).'
    );
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EBF1E8] hover:bg-[#dfe9da] border border-[#2E5A36]/20 text-[#2E5A36] font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF6EE] hover:bg-[#F3EDE0] border border-[#B85D3B]/30 text-[#B85D3B] font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>

      {/* Citizen Header Card */}
      <div className="bg-[#EBF1E8] rounded-3xl border border-[#2E5A36]/20 p-6 sm:p-7 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#2E5A36] text-[#FAF6EE] flex items-center justify-center shrink-0">
              <User className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1E241E]">
                {session.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#1E241E]/75 mt-1">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#2E5A36]" aria-hidden="true" />
                  +91 {session.phone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#2E5A36]" aria-hidden="true" />
                  {[session.city, session.state || 'Odisha'].filter(Boolean).join(', ')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#2E5A36]" aria-hidden="true" />
                  Aadhaar: {showAadhaar ? session.aadhaarNumber || 'Not added' : maskAadhaar(session.aadhaarNumber)}
                </span>
              </div>
            </div>
          </div>

          <div className="px-4 py-2.5 rounded-2xl bg-[#FAF6EE] border border-[#2E5A36]/18 text-sm font-bold text-[#2E5A36] inline-flex items-center gap-2 self-start sm:self-center shrink-0">
            <FileCheck2 className="w-4 h-4" aria-hidden="true" />
            <span>
              {readyDocsCount} / {totalDocsCount} Docs Ready
            </span>
          </div>
        </div>
      </div>

      {/* Editable Account Details Form */}
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#2E5A36]/20 shadow-sm p-6 sm:p-8">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1E241E] mb-1">
          Citizen Account Details
        </h2>
        <p className="text-sm text-[#1E241E]/70 mb-6">
          Keep your personal details up to date for accurate scheme eligibility matching.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="acc-name" className="block text-sm font-bold text-[#1E241E] mb-1.5">
                Full Name
              </label>
              <input
                id="acc-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
              />
            </div>

            <div>
              <label htmlFor="acc-phone" className="block text-sm font-bold text-[#1E241E] mb-1.5">
                Mobile Number
              </label>
              <input
                id="acc-phone"
                type="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
              />
            </div>

            <div>
              <label htmlFor="acc-aadhaar" className="block text-sm font-bold text-[#1E241E] mb-1.5">
                Aadhaar Number (12 digits)
              </label>
              <div className="relative">
                <input
                  id="acc-aadhaar"
                  type={showAadhaar ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={12}
                  value={aadhaar}
                  onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, ''))}
                  placeholder="12-digit Aadhaar number"
                  className="w-full min-h-[46px] pl-3.5 pr-11 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
                />
                <button
                  type="button"
                  onClick={() => setShowAadhaar((v) => !v)}
                  aria-label={showAadhaar ? 'Hide Aadhaar number' : 'Show Aadhaar number'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#2E5A36] cursor-pointer"
                >
                  {showAadhaar ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="acc-age" className="block text-sm font-bold text-[#1E241E] mb-1.5">
                Age
              </label>
              <input
                id="acc-age"
                type="number"
                min={1}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 38"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
              />
            </div>

            <div>
              <label htmlFor="acc-state" className="block text-sm font-bold text-[#1E241E] mb-1.5">
                State
              </label>
              <select
                id="acc-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="acc-city" className="block text-sm font-bold text-[#1E241E] mb-1.5">
                City / Village / District
              </label>
              <input
                id="acc-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Cuttack"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="acc-role" className="block text-sm font-bold text-[#1E241E] mb-1.5">
                Primary Role / Occupation
              </label>
              <select
                id="acc-role"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/25 text-sm text-[#1E241E] focus:outline-none focus:border-[#2E5A36]"
              >
                {OCCUPATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-semibold text-[#B85D3B] bg-[#B85D3B]/10 border border-[#B85D3B]/25 rounded-xl px-3 py-2"
            >
              {error}
            </p>
          )}

          {statusMessage && (
            <p className="text-xs sm:text-sm font-semibold text-[#2E5A36] bg-[#EBF1E8] border border-[#2E5A36]/25 rounded-xl px-3.5 py-2.5 inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </p>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#2E5A36] hover:bg-[#24482b] disabled:opacity-60 text-[#FAF6EE] font-bold text-sm sm:text-base inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{isSaving ? 'Saving...' : 'Save Account Details'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Document Vault moved inside Account Details */}
      <div className="mt-8">
        <DocumentVault
          language={language}
          citizenId={session.citizenId}
          docStatuses={docStatuses}
          docFiles={docFiles}
          onToggleStatus={onToggleDocStatus}
          onUploadPdf={onUploadDocPdf}
        />
      </div>
    </section>
  );
}
