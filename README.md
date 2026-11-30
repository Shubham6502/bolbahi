# BolBahi (बोलबही)

**Your Business. Your Voice. Your Digital Ledger.**

Built for the **Wispr Flow × Scaler Hackathon 2026** under the theme **Livelihoods and Small Business**.

---

## Problem Statement

Millions of Indian kirana shopkeepers, small retailers, and local merchants still track daily sales, customer credit (*udhari*), and repayments in paper notebooks. During busy shop hours, typing entries into complex accounting software is slow and impractical, leading to missed entries, calculation errors, and lost revenue.

## Solution Overview

**BolBahi (बोलबही)** is a voice-first digital ledger designed for Indian small businesses. A shopkeeper simply taps the microphone, speaks naturally in **Marathi (`mr-IN`)**, **Hindi (`hi-IN`)**, or **English (`en-IN`)**, reviews the extracted transaction card, and confirms to record it permanently in SQLite.

No external paid AI API key is required—speech recognition runs via the browser's Web Speech API (with a full manual text fallback for unsupported browsers), and transaction extraction uses deterministic local JavaScript parsing and validation.

---

## Main Features

- **Voice-First Recording Flow**: Supports Marathi, Hindi, and English (`mr-IN`, `hi-IN`, `en-IN`), live interim transcripts, real-time audio waveform visualizer while recording, editable transcripts, and manual text fallback.
- **Deterministic Multilingual Parser**: Extracts customer name, amount (including Devanagari digits `०-९`), transaction type (`credit_sale`, `payment_received`, `sale`, `expense`), description, and date. Flags ambiguous or incomplete inputs instead of guessing.
- **Mandatory Human Confirmation**: Displays a structured **Transaction Details** card with **Confirm Transaction**, **Edit Details**, and **Cancel** actions before any write occurs.
- **Duplicate Submission Prevention**: Uses unique `requestId` idempotency keys enforced in both the UI and SQLite (`UNIQUE` constraint).
- **Customer Credit Ledgers**: Automatically computes `Outstanding Balance = Total Credit Sales - Total Payments Received` from persisted SQLite records.
- **Demo Mode & Persistence**: Preloaded with 5 realistic customers (`Ramesh`, `Amit`, `Suresh`, `Rahul`, `Priya`) and clearly tagged historical seeded transactions (`Demo Seed` vs `Live Entry`).

---

## Technology Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router, Lucide React
- **Backend**: Node.js (`>=22.5.0`), Express.js, REST API
- **Database**: SQLite (via Node's built-in `node:sqlite` `DatabaseSync` with WAL mode & foreign keys)
- **Voice & Parsing**: Browser Web Speech API + deterministic JavaScript parser
- **Deployment**: Frontend on Vercel (`client/`), Backend on Render (`server/`)

---

## Architecture

```
bolbahi/
├── client/                  # React + Vite + Tailwind frontend (Vercel-ready)
│   ├── src/
│   │   ├── api/             # Fetch wrapper & error handling
│   │   ├── components/      # Layout, Logo, WaveformVisualizer, ConfirmationCard
│   │   ├── pages/           # Dashboard, VoiceAssistant, Transactions, Customers, Ledger, Settings
│   │   └── services/        # Client-side deterministic parser fallback
│   └── vercel.json          # SPA routing configuration
├── server/                  # Express + SQLite REST API (Render-ready)
│   ├── src/
│   │   ├── db/              # Schema initialization & seed script
│   │   ├── middleware/      # Demo account context & centralized error handler
│   │   ├── routes/          # /health, /customers, /transactions, /dashboard
│   │   └── services/        # Ledger business logic & deterministic parser
│   └── tests/               # Parser & API integration tests
└── package.json             # Root scripts: dev, seed, test, build
```

---

## Database Schema

### `accounts`
- `id` (TEXT PRIMARY KEY, e.g. `demo-kirana-1`)
- `shop_name` (TEXT NOT NULL)
- `owner_name` (TEXT NOT NULL)
- `is_demo` (INTEGER NOT NULL DEFAULT 1)
- `created_at` (TEXT NOT NULL)

### `customers`
- `id` (INTEGER PRIMARY KEY AUTOINCREMENT)
- `account_id` (TEXT NOT NULL REFERENCES `accounts(id)`)
- `name` (TEXT NOT NULL)
- `phone` (TEXT)
- `created_at` (TEXT NOT NULL)

### `transactions`
- `id` (INTEGER PRIMARY KEY AUTOINCREMENT)
- `account_id` (TEXT NOT NULL REFERENCES `accounts(id)`)
- `customer_id` (INTEGER REFERENCES `customers(id)`)
- `type` (TEXT CHECK IN `credit_sale`, `payment_received`, `expense`, `sale`)
- `amount` (REAL CHECK `amount > 0`)
- `description` (TEXT NOT NULL)
- `is_seeded` (INTEGER NOT NULL DEFAULT 0)
- `request_id` (TEXT NOT NULL UNIQUE)
- `created_at` (TEXT NOT NULL)

---

## API Documentation

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service and SQLite connection check |
| `GET` | `/api/dashboard/summary` | Today's sales, total outstanding credit, total transactions, recent activity |
| `GET` | `/api/customers` | All customers with calculated balances and transaction counts |
| `POST` | `/api/customers` | Create a new customer (`name`, optional `phone`) |
| `GET` | `/api/customers/:id/ledger` | Customer profile, totals, outstanding balance, and transaction history |
| `GET` | `/api/transactions` | List transactions (optional `?type=credit_sale\|payment_received\|sale\|expense`) |
| `POST` | `/api/transactions/parse` | Parse speech transcript into structured draft transaction |
| `POST` | `/api/transactions` | Validate, enforce idempotency (`requestId`), and save transaction to SQLite |

---

## Installation & Local Development

### Prerequisites
- Node.js `>=22.5.0` (includes built-in `node:sqlite`)
- npm

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Initialize & Seed Demo Database

```bash
npm run seed
```

### 3. Start Application (Frontend + Backend)

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

No `.env` file or paid API keys are required to run locally.

### 4. Run Tests

```bash
npm test
```

---

## Demo Flow

1. Open `http://localhost:5173` to view **My Kirana Store** dashboard metrics and seeded activity.
2. Open **Voice Assistant**, choose **Marathi** (`mr-IN`), click the microphone, and speak:
   `"आज रमेशला ५०० रुपयांचा माल उधारीवर दिला."`
   *(Or type/edit in the manual text box if testing on a browser without Web Speech API.)*
3. Verify the extracted confirmation card shows **Ramesh**, **₹500**, **Credit Sale**, and **Goods sold on credit**.
4. Click **Confirm Transaction**.
5. View the confirmation message (`"₹500 credit transaction successfully recorded for Ramesh."`) and click **View Ramesh's Ledger** to verify Ramesh's updated balance (`₹500` seeded + `₹500` new = `₹1,000` outstanding).

### Other Supported Mixed Test Utterances
- `"Ramesh la 500 rupayanchi udhari dili."`
- `"Amit la 300 rupay dile."`
- `"Suresh gave 700 rupees on credit."`
- `"Rahul paid me 1000 rupees."`

---

## Deployment Notes

- **Backend (Render)**: Root directory `server`, Build command `npm install`, Start command `npm start`, Node version `>=22.5.0`. See `server/.env.example` for optional `PORT`, `DB_PATH`, `CORS_ORIGIN`, and `SKIP_AUTO_SEED` variables.
- **Frontend (Vercel)**: Root directory `client`, Build command `npm run build`, Output directory `dist`. See `client/.env.example` for optional `VITE_API_BASE_URL` pointing to your deployed API URL.

---

## Current Limitations

- Browser live speech recognition relies on the Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), which works best in Chromium browsers (Chrome, Edge) and requires microphone permission plus internet access to the browser's speech recognition service (it is not offline speech-to-text). When unavailable, BolBahi provides a full manual text input fallback.
- The local parser is deterministic and covers common Marathi, Hindi, English, and Hinglish kirana patterns; uncommon phrasing can be edited in the transcript or confirmation card before saving.
- Authentication uses a single clearly labelled demo account (`demo-kirana-1`) for the hackathon prototype.

## Future Improvements

- Multi-shopkeeper OTP authentication and cloud backup sync
- WhatsApp payment reminder links directly from customer ledgers
- Voice-triggered item-wise inventory and GST invoice generation
- Offline-first IndexedDB queue for areas with intermittent mobile data
