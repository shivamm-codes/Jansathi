import type { DocStatus, DocumentId, Language } from '../data/jansathiData';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export interface ChatApiResponse {
  bullets: string[];
  matched_schemes: Array<{
    scheme_id: string;
    name: string;
    status: string;
    benefit_summary: string;
    official_url: string;
  }>;
  ai_summary?: string | null;
}

export async function fetchDocuments(
  citizenId = 'default'
): Promise<Partial<Record<DocumentId, DocStatus>> | null> {
  try {
    const res = await fetch(
      `${API_BASE}/api/documents?citizen_id=${encodeURIComponent(citizenId)}`
    );
    if (!res.ok) return null;
    return (await res.json()) as Partial<Record<DocumentId, DocStatus>>;
  } catch {
    return null;
  }
}

export async function updateDocumentStatus(
  docId: DocumentId,
  status: DocStatus,
  citizenId = 'default'
): Promise<Partial<Record<DocumentId, DocStatus>> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/documents/${encodeURIComponent(docId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, citizen_id: citizenId }),
    });
    if (!res.ok) return null;
    return (await res.json()) as Partial<Record<DocumentId, DocStatus>>;
  } catch {
    return null;
  }
}

export interface UploadedDocFile {
  doc_id: DocumentId;
  filename: string;
  size_bytes: number;
  uploaded_at: string;
  localDataUrl?: string;
}

export async function fetchDocumentFiles(
  citizenId = 'default'
): Promise<Partial<Record<DocumentId, UploadedDocFile>> | null> {
  try {
    const res = await fetch(
      `${API_BASE}/api/documents/files?citizen_id=${encodeURIComponent(citizenId)}`
    );
    if (!res.ok) return null;
    return (await res.json()) as Partial<Record<DocumentId, UploadedDocFile>>;
  } catch {
    return null;
  }
}

function readFileAsDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    if (file.size > 3 * 1024 * 1024) {
      resolve(URL.createObjectURL(file));
      return;
    }
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === 'string' ? reader.result : undefined);
    reader.onerror = () => resolve(URL.createObjectURL(file));
    reader.readAsDataURL(file);
  });
}

export async function uploadDocumentPdf(
  docId: DocumentId,
  file: File,
  citizenId = 'default'
): Promise<{ ok: boolean; file?: UploadedDocFile; error?: string }> {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('citizen_id', citizenId);

    const res = await fetch(`${API_BASE}/api/documents/${encodeURIComponent(docId)}/upload`, {
      method: 'POST',
      body: formData,
    });
    if (res.ok) {
      const data = (await res.json()) as UploadedDocFile & { ok: boolean };
      return {
        ok: true,
        file: {
          doc_id: data.doc_id,
          filename: data.filename,
          size_bytes: data.size_bytes,
          uploaded_at: data.uploaded_at,
        },
      };
    }
    // Only surface validation errors (400/413); fall back to browser local storage for 404/405/5xx
    if (res.status === 400 || res.status === 413) {
      const err = (await res.json().catch(() => ({}))) as { detail?: string };
      return { ok: false, error: err.detail || 'Invalid PDF file.' };
    }
  } catch {
    // Backend offline: fall through to browser local memory fallback
  }

  const localDataUrl = await readFileAsDataUrl(file);
  return {
    ok: true,
    file: {
      doc_id: docId,
      filename: file.name,
      size_bytes: file.size,
      uploaded_at: new Date().toISOString(),
      localDataUrl,
    },
  };
}

export function getDocumentDownloadUrl(docId: DocumentId, citizenId = 'default'): string {
  return `${API_BASE}/api/documents/${encodeURIComponent(docId)}/download?citizen_id=${encodeURIComponent(citizenId)}`;
}

export interface CitizenProfileData {
  citizen_id?: string;
  name?: string | null;
  phone?: string | null;
  aadhaar_number?: string | null;
  state?: string | null;
  city?: string | null;
  age?: number | null;
  occupation?: string | null;
  preferred_language?: string;
}

export async function fetchCitizenProfile(
  citizenId = 'default'
): Promise<CitizenProfileData | null> {
  try {
    const res = await fetch(
      `${API_BASE}/api/profile?citizen_id=${encodeURIComponent(citizenId)}`
    );
    if (!res.ok) return null;
    return (await res.json()) as CitizenProfileData;
  } catch {
    return null;
  }
}

export async function updateCitizenProfile(
  updates: {
    name?: string;
    phone?: string;
    aadhaar_number?: string;
    state?: string;
    city?: string;
    age?: number;
    occupation?: string;
    preferred_language?: string;
  },
  citizenId = 'default'
): Promise<boolean> {
  try {
    const res = await fetch(
      `${API_BASE}/api/profile?citizen_id=${encodeURIComponent(citizenId)}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export interface OtpRequestResponse {
  ok: boolean;
  phone: string;
  expires_in_seconds: number;
  demo_otp?: string;
}

export interface OtpVerifyResponse {
  ok: boolean;
  citizen_id?: string;
  name?: string;
  phone?: string;
  aadhaar_number?: string;
  state?: string;
  city?: string;
  age?: number;
  occupation?: string;
  error?: string;
}

export async function requestOtp(phone: string): Promise<OtpRequestResponse> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone }),
    });
    if (!res.ok) {
      return { ok: false, phone, expires_in_seconds: 0 };
    }
    return (await res.json()) as OtpRequestResponse;
  } catch {
    // Offline fallback demo OTP when backend is not running
    return {
      ok: true,
      phone,
      expires_in_seconds: 300,
      demo_otp: '123456',
    };
  }
}

export async function verifyOtp(
  phone: string,
  otp: string
): Promise<OtpVerifyResponse> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, otp }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { detail?: string };
      return { ok: false, error: err.detail || 'Invalid OTP code.' };
    }
    return (await res.json()) as OtpVerifyResponse;
  } catch {
    // Offline fallback verification when backend is not running
    if (otp === '123456') {
      return {
        ok: true,
        citizen_id: `citizen_${phone}`,
        name: `Citizen ${phone.slice(-4)}`,
        phone,
        state: 'Odisha',
        occupation: 'farmer',
      };
    }
    return {
      ok: false,
      error: 'Offline mode: enter demo OTP 123456 or start the Backend server.',
    };
  }
}

export async function sendFarmerChat(
  message: string,
  language: Language,
  citizenId = 'default'
): Promise<ChatApiResponse | null> {
  try {
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        language,
        citizen_id: citizenId,
      }),
    });
    if (!res.ok) return null;
    return (await res.json()) as ChatApiResponse;
  } catch {
    return null;
  }
}
