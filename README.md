# JanSathi AI

**An accessible, multilingual welfare scheme discovery, PDF document readiness, and AI assistant platform built for rural citizens (Odisha & Central Government Schemes).**

---

## Important Links

| Resource | Link |
| :--- | :--- |
| **Live App (Vercel)** | https://hackodisha-jansathi.vercel.app |
| **Live App (Firebase Hosting)** | https://jansaathiai.web.app |
| **GitHub Repository** | https://github.com/shivamm-codes/Jansathi |

---

## The Problem

Millions of eligible rural citizens miss out on government welfare schemes—or make repeated, costly trips to Jan Seva Kendras—because of three barriers:
1. **Complex, scattered eligibility & exclusion rules** across state and central schemes.
2. **Missing or unverified documents** discovered only at the time of application.
3. **Language & literacy barriers** on traditional government portals.

---

## Our Solution & Idea

**JanSathi AI** acts as a friendly digital companion that guides citizens from account setup to scheme readiness in plain language:

1. **Flexible Onboarding (Sign In / Sign Up)**:
   - Supports **Firebase Authentication** (Email & Password, plus Passwordless Email Link) and a frictionless **Demo OTP (`123456`)** flow for any 10-digit mobile number.
   - Returning users (**Sign In**) land directly on the working dashboard; new users (**Sign Up**) complete their citizen profile (Name, Aadhaar, State, City, Age, Role) and get a guided tour of the platform.
2. **PDF Document Vault (Inside Citizen Account)**:
   - Citizens manage essential documents (**Aadhaar**, **Land Record / RoR**, **Income Certificate**, **Ration Card**) inside their Account page.
   - Documents remain **Pending** until a valid `.pdf` file is uploaded, verified, and saved locally—preventing false readiness.
3. **Smart Scheme Finder & Missing-Document Alerts**:
   - Browse and filter **10 Odisha & Central welfare schemes** (including *Subhadra Yojana*, *CM-KISAN*, *PM-KISAN*, *Krishi Vidya Nidhi*, *BSKY / PM-JAY*, *Antyodaya Gruha*, *Madhu Babu Pension*, *PMMVY*, *PM Vishwakarma*, and *PM SVANidhi*).
   - Clicking a scheme opens its required-document checklist, highlights **missing documents** with an alert, and links any **Pending** item straight to the Account Document Vault.
4. **Hybrid AI Search & Deterministic Tri-State Eligibility Engine**:
   - Uses multilingual embeddings (`intfloat/multilingual-e5-small` with an offline character 3-gram fallback for **English, Hindi, and Odia**) paired with a **tri-state (`True` / `False` / `None`)** eligibility engine that handles carve-outs, conflict rules, and stackable schemes without unfairly rejecting citizens for unprovided fields.
5. **AI Farmer Helper & Voice Read-Aloud**:
   - Conversational assistant backed by `JanSathiSearchEngine` and optional Gemini/Prune summaries, with built-in browser `speechSynthesis` read-aloud and a **22-language Indian selector**.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion (`motion/react`), Lucide Icons, Web Speech API (`speechSynthesis`) |
| **Authentication & Analytics** | Firebase Authentication (Email/Password + Passwordless Email Link), Firebase Analytics |
| **Backend API & Storage** | Python 3.12, FastAPI, Uvicorn, Pydantic, SQLite (`citizen_profiles`, `document_vault`, `document_files`, `chat_history`, `otp_challenges`), Local PDF Storage |
| **AI / ML Engine** | `sentence-transformers` (`intfloat/multilingual-e5-small`), NumPy, Prune SDK (`prune-sdk`) / Gemini, Deterministic Tri-State Eligibility & Carve-Out Engine |
| **Hosting & CI/CD** | Vercel, Firebase Hosting (`jansaathiai`), GitHub |

---

## System Architecture

```text
Jansathi AI/
├── Frontend/          # React + TypeScript + Vite citizen web app & production dist/
│   ├── src/
│   │   ├── components/  # LandingPage, AccountPage, DocumentVault, SchemeFinder, SchemeDocsModal, FarmerChatWidget
│   │   ├── services/    # api.ts (FastAPI client + offline fallback), firebase.ts (Firebase Auth & Analytics)
│   │   └── data/        # Multilingual UI copy & 22 Indian language definitions
│   └── public/          # favicon.ico & static assets
├── Backend/           # FastAPI + SQLite unified backend
│   ├── main.py          # /api/auth/*, /api/profile, /api/documents/* (PDF upload/download), /api/search, /api/chat
│   └── database.py      # SQLite persistence & document-code mapping
├── AI-ML/             # Hybrid AI Scheme Search & Eligibility Engine
│   ├── search_engine.py
│   ├── eligibility_engine.py
│   ├── query_parser.py
│   ├── prune_client.py
│   ├── schemes.json & scheme.schema.json
│   └── test_jansathi_search.py
├── vercel.json        # Vercel build & SPA rewrite configuration
└── firebase.json      # Firebase Hosting configuration
```

---

## Running Locally (For Judges / Reviewers)

1. **Start the Backend (FastAPI + AI-ML)**:
   ```bash
   cd Backend
   pip install -r requirements.txt
   python -m uvicorn main:app --reload --port 8000
   ```

2. **Start the Frontend (Vite)**:
   ```bash
   cd Frontend
   npm install --legacy-peer-deps
   npm run dev
   ```
   Open `http://localhost:3000` (Vite proxies `/api/*` to `http://127.0.0.1:8000`).
