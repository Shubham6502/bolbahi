# BolBahi (बोलबही) — Technical Submission Audit

**Audit Date:** 2026-11-30  
**Event:** Wispr Flow × Scaler Hackathon 2026  
**Project:** BolBahi – Your Business. Your Voice. Your Digital Ledger  
**Node.js Runtime Tested:** `v24.11.0`

---

## 1. Project Overview

BolBahi is a voice-first digital ledger (*khata*) built for Indian kirana store owners and small merchants. It uses a React 19 + Vite + Tailwind CSS v4 frontend (`client/`), an Express.js REST API (`server/`), and SQLite persistence via Node.js built-in `node:sqlite` (`DatabaseSync` with WAL mode and foreign keys).

Users can record transactions in **Marathi (`mr-IN`)**, **Hindi (`hi-IN`)**, **English (`en-IN`)**, or mixed Hinglish/Marathi-English via the browser's Web Speech API (with a full manual text input fallback), review and edit extracted details in a confirmation card, and save them to SQLite with `requestId`-based duplicate protection.

---

## 2. Features Successfully Tested

| Feature | Result | Evidence |
| --- | --- | --- |
| Application startup (API + Vite frontend) | **PASS** | `npm run dev` started Express API on `:5000` and Vite on `:5173` with zero startup errors. |
| Production build | **PASS** | `npm run build` (`vite build`) completed with exit code `0` (`dist/index.html`, `dist/assets/*.css`, `dist/assets/*.js`). |
| Automated server & parser test suite | **PASS** | `npm test` ran 12/12 tests (`node --test tests/*.test.js`), all passing (`pass 12, fail 0`). |
| Marathi, Hindi, English language options | **PASS** | Verified language selector on `/voice` (`mr-IN`, `hi-IN`, `en-IN`) and default language persistence via `/settings` (`localStorage`). |
| Speech/text extraction (customer, amount, type, description) | **PASS** | Tested in `server/tests/parser.test.js` and live browser UI on `/voice` (including Marathi Devanagari digits, Hindi, English, and expenses). |
| Identification of `credit_sale`, `payment_received`, `sale`, `expense` | **PASS** | Verified across all 4 types in `parser.test.js` and live `/voice` extraction tests. |
| Mandatory confirmation step & inline editing before saving | **PASS** | Verified in live browser on `/voice`: confirmation card appeared, **Edit Details** allowed modifying amount/description, and **Confirm Transaction** persisted the record. |
| SQLite persistence & page reload durability | **PASS** | Saved ₹500 credit sale for Ramesh (ID #49) and ₹300 payment received for Amit (ID #50) on an isolated DB copy; reloaded `/customers/16` and `/customers/17` and confirmed balances and history persisted. |
| Customer balance & dashboard KPI calculations | **PASS** | Verified Ramesh balance updated `₹500 -> ₹1,000` (in `api.test.js`) and `₹5,500 -> ₹6,000` (in live test copy); Amit updated `₹700 -> ₹400`; Dashboard Today's Sales, Outstanding Credit, and Total Transactions updated immediately. |
| Search, filters, and navigation | **PASS** | Verified `/transactions` type filters (`All Types`, `Credit Sales`, `Payments Received`, `Cash Sales`, `Expenses`), `/customers` name & phone search + clear button, and all sidebar/mobile bottom nav links. |
| Duplicate submission prevention (`requestId`) | **PASS** | Verified in `server/tests/api.test.js`: resending the same `requestId` returns HTTP `409` (`DUPLICATE_TRANSACTION`) without inserting a second row. |
| Error & empty state handling | **PASS** | Verified invalid amounts, invalid dates, missing customers, invalid filter query, malformed JSON, unauthorized `x-account-id`, and Web Speech `network` error banner + manual focus fallback. |

---

## 3. Features That Failed (or Could Not Be Tested Live)

| Feature | Result | Details & Evidence |
| --- | --- | --- |
| Live microphone speech-to-text over hardware mic | **NOT FULLY VERIFIED (ENVIRONMENT LIMITATION)** | Clicking the mic button in the headless/embedded QA browser triggered Web Speech API `onerror: 'network'` because embedded/non-Chrome preview browsers cannot reach the cloud speech service (and no live audio stream was spoken). The UI handled the failure gracefully by showing an actionable banner and focusing the manual fallback textarea. `voiceSessionController.js` logic (continuous restart on premature `onend`, 6-second silence timeout, `network` error handling) passed 3 mocked unit tests in `server/tests/voiceSession.test.js`. **Manual live mic check in desktop Chrome/Edge is still recommended before live demo.** |

---

## 4. Bugs Identified and Fixes Applied

### Bug 1: Parser failed on `"Received 300 rupees from Amit."` and common Cash Sale / Expense phrasings
- **Root Cause:**
  - `hasPaymentKeyword` in `transactionParser.js` only matched adjacent `"received from"`, failing when the amount appeared between `"Received"` and `"from"`.
  - `hasCashSaleKeyword` missed `"Sold goods worth 400 rupees."`, `"Today sale 1200 rupees"`, and Hindi `"बिक्री"` / `"बेचा"` / Marathi `"विकला"`.
  - `hasExpenseKeyword` missed Hindi/Marathi expense terms (`बिजली`, `भाड़ा`, `किराया`) and allowed `"bill"` to override customer payment sentences like `"Ramesh paid 500 rupees for old bill."`.
  - `extractCustomer` regexes lacked the `/g` flag, causing `"Gave goods to Anil worth 300 on credit."` to stop after matching stopword `"goods"` and miss `"to Anil"`; Devanagari patterns also missed `से` / `ने` postpositions (`"अनिल से 300 रुपये मिले।"`), and expense nouns like `"electricity"` were extracted as customer names.
  - `extractAmount` only stripped 3-digit comma groups, leaving Indian comma formatting like `1,00,000` unparsed.
- **Fix:** Updated [server/src/services/transactionParser.js](file:///c:/Users/shubh/Desktop/scaler/server/src/services/transactionParser.js) and synced [client/src/services/transactionParser.js](file:///c:/Users/shubh/Desktop/scaler/client/src/services/transactionParser.js), and added regression tests in [server/tests/parser.test.js](file:///c:/Users/shubh/Desktop/scaler/server/tests/parser.test.js).

### Bug 2: CORS middleware allowed all origins even when `CORS_ORIGIN` was restricted
- **Root Cause:** In `server/src/app.js`, the `cors({ origin(...) })` callback returned `callback(null, true)` in the fallback branch instead of rejecting disallowed origins.
- **Fix:** Updated [server/src/app.js](file:///c:/Users/shubh/Desktop/scaler/server/src/app.js) to return `callback(null, false)` for disallowed origins while allowing local Vite dev/preview origins by default.

### Bug 3: Backend validation accepted boolean `amount` (`true` -> `1`) and rolled over invalid calendar dates (`2026-02-30` -> `2026-03-02`), plus UTC vs. local date mismatch
- **Root Cause:** `Number(true)` evaluates to `1` in JavaScript; `new Date('2026-02-30T12:00:00.000Z')` silently rolls into March; and `createTransaction` / `ConfirmationCard` compared against UTC `.toISOString().slice(0, 10)` while `transactionParser` and `getTodayStartIso` used local dates (causing a date mismatch between `00:00` and `05:30` IST).
- **Fix:** Added strict type/calendar-date/phone/requestId validation and local date helpers in [server/src/services/ledgerService.js](file:///c:/Users/shubh/Desktop/scaler/server/src/services/ledgerService.js), [client/src/utils/format.js](file:///c:/Users/shubh/Desktop/scaler/client/src/utils/format.js), and [client/src/components/ConfirmationCard.jsx](file:///c:/Users/shubh/Desktop/scaler/client/src/components/ConfirmationCard.jsx), plus HTTP status fallback `err.statusCode || err.status || 500` in [server/src/middleware/errorHandler.js](file:///c:/Users/shubh/Desktop/scaler/server/src/middleware/errorHandler.js).

### Bug 4: Mobile `/transactions` filter pills clipped & stale confirmation card on transcript edit
- **Root Cause:**
  - On `390x844` mobile, `/transactions` used `overflow-x-auto` on the filter bar, clipping *"Payments Received"* and hiding *"Cash Sales"* / *"Expenses"* behind a horizontal scrollbar.
  - On `/voice`, editing the transcript or picking a quick example after extracting left the previous `ConfirmationCard` visible below, and `ConfirmationCard` didn't have a `key` tied to `requestId`.
  - On `/customers`, search only checked customer names (not phone numbers) and lacked a clear button.
  - On `/customers/:id`, cash sales linked to a customer were labelled `"Ledger Debit"`.
- **Fix:** Updated [TransactionsPage.jsx](file:///c:/Users/shubh/Desktop/scaler/client/src/pages/TransactionsPage.jsx), [VoiceAssistantPage.jsx](file:///c:/Users/shubh/Desktop/scaler/client/src/pages/VoiceAssistantPage.jsx), [CustomersPage.jsx](file:///c:/Users/shubh/Desktop/scaler/client/src/pages/CustomersPage.jsx), [CustomerLedgerPage.jsx](file:///c:/Users/shubh/Desktop/scaler/client/src/pages/CustomerLedgerPage.jsx), and [SettingsPage.jsx](file:///c:/Users/shubh/Desktop/scaler/client/src/pages/SettingsPage.jsx).

---

## 5. Frontend Testing Results

Tested live in browser at `http://localhost:5173` on both **Desktop (`1280x800`)** and **Mobile (`390x844`)** (against an isolated scratch copy of the SQLite database so existing user data in `server/data/bolbahi.db` remained untouched):

- **Console & Network Errors:** **PASS** — `0` browser console errors and `0` failed HTTP requests across `/`, `/voice`, `/transactions`, `/customers`, `/customers/:id`, and `/settings`.
- **Dashboard (`/`):** **PASS** — KPI cards (Today's Sales, Total Outstanding Credit, Total Transactions) and Recent Activity loaded and updated dynamically after saving new transactions.
- **Voice Assistant (`/voice`):** **PASS** — Language selector (`Marathi`, `Hindi`, `English`) works; editing transcript clears stale confirmation card; extracted `"आज रमेशला ५०० रुपयांचा माल उधारीवर दिला."`, `"Received 300 rupees from Amit."`, and `"आज दुकान का खर्च 150 रुपये हुआ।"` accurately; Edit Details and Confirm Transaction saved to SQLite.
- **Transactions (`/transactions`):** **PASS** — Type filter pills accurately filtered rows (`17` All, `10` Credit Sales, `5` Payments Received, `1` Cash Sale, `1` Expense on the test copy); on `390x844` mobile, pills wrap cleanly onto 2 rows with zero clipping (`max right = 355.1px <= 375.2px`) and zero horizontal overflow.
- **Customers (`/customers`) & Ledger (`/customers/:id`):** **PASS** — Search filtered by name (`"Ramesh"`) and phone (`"11202"` -> Amit); clear button restored all 7 customers; ledger totals and history persisted across page reload.
- **Settings (`/settings`):** **PASS** — Health indicator showed `API connected (bolbahi-api) · SQLite database connected`; default language selector persisted to `/voice` and clarified online/permission requirements for Web Speech API.

---

## 6. Backend Testing Results

- **Unit & Integration Test Suite (`npm test`):** **PASS** (`12/12` passed, `0` failed, duration ~553ms).
  - `server/tests/api.test.js`: Health check, customer list & balance calculation, transaction creation, duplicate `requestId` prevention (`409`), negative/boolean amount rejection (`400`), invalid calendar date rejection (`400`), unknown customer rejection (`404`), `x-account-id` isolation (`403`), dashboard summary, and reopen-after-close SQLite persistence.
  - `server/tests/parser.test.js`: 8 test suites covering Marathi, Hindi, English, Hinglish, Devanagari digits, spoken number words, ambiguous input rejection, unknown customer flagging, and all audit test utterances.
  - `server/tests/voiceSession.test.js`: 3 test suites covering 6s silence timeout, premature `onend` restart mid-sentence, and `network` error handling.
- **Additional In-Memory HTTP Edge-Case Probes:** **PASS**
  - Malformed JSON body -> `400`
  - `amount: true` -> `400` (`Amount must be a positive number up to 1,00,00,000.`)
  - `transactionDate: '2026-02-30'` -> `400` (`Invalid calendar date in transactionDate.`)
  - Disallowed `Origin: https://evil.example.com` -> `Access-Control-Allow-Origin: null` (blocked)
  - Allowed `Origin: http://localhost:5173` -> `Access-Control-Allow-Origin: http://localhost:5173`

---

## 7. Database Testing Results

- **Schema & Constraints:** **PASS** — `accounts`, `customers`, and `transactions` tables created with foreign keys (`ON DELETE CASCADE` / `ON DELETE RESTRICT`), `CHECK (type IN (...))`, `CHECK (amount > 0)`, and `UNIQUE` index on `transactions(request_id)` and `customers(account_id, lower(name))`.
- **Persistence Across Restarts:** **PASS** — Verified in `server/tests/api.test.js` (closing `DatabaseSync`, reopening file, confirming Ramesh's `₹1,000` balance) and in live dev server testing (restarting dev server and verifying saved entries remained in SQLite).
- **Existing User Data Integrity:** **PASS** — Local `server/data/bolbahi.db` (7 customers, 16 transactions) was inspected read-only and preserved untouched.

---

## 8. Voice Recognition Testing Results

- **Session Controller (`voiceSessionController.js`):** **PASS (mocked unit tests)** — Verified continuous listening across premature browser `onend`, interim+final accumulation, 6000ms post-speech silence auto-close, and actionable `network` error reporting.
- **Realistic Multilingual Utterance Parsing (`parseTransactionSpeech`):** **PASS (100% of required audit utterances)**
  - `"आज रमेशला ५०० रुपयांचा माल उधारीवर दिला."` -> `customer: Ramesh`, `amount: 500`, `type: credit_sale`, `description: Goods sold on credit`
  - `"Received 300 rupees from Amit."` -> `customer: Amit`, `amount: 300`, `type: payment_received`, `description: Payment received from customer`
  - `"राहुल से 200 रुपये मिले।"` -> `customer: Rahul`, `amount: 200`, `type: payment_received`, `description: Payment received from customer`
  - `"आज दुकान का खर्च 150 रुपये हुआ।"` -> `customer: null`, `amount: 150`, `type: expense`, `description: Shop expense recorded`
  - `"Sold goods worth 750 rupees to Suresh on credit."` -> `customer: Suresh`, `amount: 750`, `type: credit_sale`, `description: Goods sold on credit`
- **Live Microphone Capture:** **NOT TESTED WITH REAL AUDIO** in the automated headless browser (`Web Speech API` requires Chrome/Edge + microphone permission + online browser speech service). Manual fallback works end-to-end.

---

## 9. Security and GitHub Readiness

- **Secrets Scan:** **PASS** — Zero API keys, passwords, or tokens found in `server/src/` or `client/src/`.
- **`.gitignore` Verification:** **PASS** — Verified via `git check-ignore`: `node_modules/`, `client/dist/`, `.env`, and `server/data/` (`bolbahi.db*`) are properly excluded, while `server/.env.example` and `client/.env.example` are included.
- **Environment Variable Examples:** **PASS** — Added [server/.env.example](file:///c:/Users/shubh/Desktop/scaler/server/.env.example) and [client/.env.example](file:///c:/Users/shubh/Desktop/scaler/client/.env.example) (and local dev runs with zero `.env` setup).
- **Documentation:** **PASS** — [README.md](file:///c:/Users/shubh/Desktop/scaler/README.md) documents problem, features, stack, schema, API endpoints, setup, demo flow, deployment, and honest limitations (including Web Speech API online dependency).
- **Git Repository Status (Action Needed by User):** **PENDING COMMIT/PUSH** — `git status` shows `No commits yet` on branch `main`; files are currently untracked locally and must be committed and pushed to GitHub before submitting the repository URL.

---

## 10. Remaining Limitations

1. **Online Browser Speech Dependency:** Live speech-to-text uses the browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), which requires Chromium-based browsers (Chrome/Edge), microphone access, and internet access to the browser vendor's speech service (it does not perform offline speech recognition).
2. **Deterministic Parser Scope:** The parser is rule-based rather than an LLM; it handles common Marathi, Hindi, English, and Hinglish kirana phrasings accurately, while unusual sentence structures trigger clarification/editing in the Confirmation Card rather than guessing.
3. **Single Demo Account:** Authentication is scoped to a single labelled demo account (`demo-kirana-1`) for hackathon demonstration purposes.
4. **Live Mic Test Pending Manual Verification:** Perform one quick spoken voice test in desktop Google Chrome or Microsoft Edge before your final demo recording.

---

## 11. Final Submission Checklist

- [x] `npm install` / dependencies intact across root, `client/`, and `server/`
- [x] `npm test` passes (`12/12` passing after final edit)
- [x] `npm run build` succeeds (`vite build` clean after final edit)
- [x] End-to-end transaction flow tested in live browser (desktop + mobile)
- [x] Zero browser console errors and zero backend terminal errors
- [x] Database persistence verified across reload and restart
- [x] `.gitignore` excludes `node_modules/`, `client/dist/`, `.env`, and `server/data/`
- [x] `server/.env.example` and `client/.env.example` included
- [x] `README.md` accurate and up to date with limitations documented
- [ ] Perform 1 live spoken microphone check in Chrome/Edge before recording demo
- [ ] Run `git add . && git commit -m "Prepare BolBahi for hackathon submission"` and push to GitHub

---

## 12. Overall Verdict

**READY WITH LIMITATIONS**

BolBahi's end-to-end voice-to-ledger architecture, multilingual parser, confirmation & editing flow, SQLite persistence, API validation, and responsive UI are tested and working cleanly after the fixes applied in this audit. Once you verify one live spoken microphone test in desktop Chrome/Edge and commit + push the repository to GitHub, it is ready to submit to the **Wispr Flow × Scaler Hackathon 2026**.
