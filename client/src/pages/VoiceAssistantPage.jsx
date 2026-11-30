import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Mic,
  Square,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RotateCcw,
  Languages,
  Keyboard,
  Copy,
  Check,
} from 'lucide-react';
import { api } from '../api/client.js';
import { parseTransactionSpeech } from '../services/transactionParser.js';
import { createVoiceSessionController } from '../services/voiceSessionController.js';
import WaveformVisualizer from '../components/WaveformVisualizer.jsx';
import ConfirmationCard from '../components/ConfirmationCard.jsx';
import { formatCurrency } from '../utils/format.js';

const LANGUAGES = [
  { code: 'mr-IN', label: 'मराठी (Marathi)', short: 'Marathi' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)', short: 'Hindi' },
  { code: 'en-IN', label: 'English (India)', short: 'English' },
];

const SAMPLE_PROMPTS = [
  {
    lang: 'mr-IN',
    label: 'Marathi',
    text: 'आज रमेशला ५०० रुपयांचा माल उधारीवर दिला.',
  },
  {
    lang: 'hi-IN',
    label: 'Hindi',
    text: 'आज मैंने रमेश को 500 रुपये का सामान उधार दिया।',
  },
  {
    lang: 'en-IN',
    label: 'English',
    text: 'I gave Ramesh goods worth 500 rupees on credit today.',
  },
  {
    lang: 'en-IN',
    label: 'Payment',
    text: 'Rahul paid me 1000 rupees.',
  },
];

function createUuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function VoiceAssistantPage() {
  const [searchParams] = useSearchParams();
  const SpeechRecognitionApi = useMemo(
    () =>
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition || null
        : null,
    []
  );

  const [language, setLanguage] = useState(
    () => localStorage.getItem('bolbahi_lang') || 'mr-IN'
  );
  const [customers, setCustomers] = useState([]);
  const [customersError, setCustomersError] = useState(null);

  // Explicit states: idle | listening | processing | detected | confirmation | success | error
  const [stage, setStage] = useState('idle');
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [silenceCountdown, setSilenceCountdown] = useState(null);
  const [speechPulseAt, setSpeechPulseAt] = useState(0);
  const [draft, setDraft] = useState(null);
  const [requestId, setRequestId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorInfo, setErrorInfo] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [savedResult, setSavedResult] = useState(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const controllerRef = useRef(null);
  const prefilledCustomerRef = useRef(null);
  const confirmationSectionRef = useRef(null);
  const textareaRef = useRef(null);

  const loadCustomers = useCallback(async () => {
    try {
      setCustomersError(null);
      const data = await api.getCustomers();
      setCustomers(data.customers || []);
    } catch (err) {
      setCustomersError(err.message);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  useEffect(() => {
    const prefillCustomer = searchParams.get('customer');
    if (prefillCustomer && prefilledCustomerRef.current !== prefillCustomer) {
      prefilledCustomerRef.current = prefillCustomer;
      setTranscript(`${prefillCustomer} la `);
    }
  }, [searchParams]);

  useEffect(() => {
    localStorage.setItem('bolbahi_lang', language);
  }, [language]);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (stage === 'confirmation' || stage === 'detected') {
      confirmationSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [stage]);

  const processTranscript = useCallback(
    async (textToParse) => {
      const cleanText = String(textToParse || '').trim();
      if (!cleanText) {
        setStage('error');
        setErrorInfo({
          title: 'No speech or text detected',
          message:
            'We did not receive any words to process. Please try speaking again or type the transaction below.',
        });
        return;
      }

      setStage('processing');
      setSubmitError(null);

      try {
        let currentCustomers = customers;
        if (currentCustomers.length === 0) {
          try {
            const customerRes = await api.getCustomers();
            currentCustomers = customerRes.customers || [];
            setCustomers(currentCustomers);
            setCustomersError(null);
          } catch {
            // Keep local fallback parsing if backend is unreachable
          }
        }

        let parsed;
        try {
          const res = await api.parseTransaction(cleanText);
          parsed = res.parsed;
        } catch {
          parsed = parseTransactionSpeech(cleanText, currentCustomers);
        }

        setDraft(parsed);
        setRequestId(createUuid());
        setStage(parsed.needsClarification ? 'detected' : 'confirmation');
      } catch (err) {
        setStage('error');
        setErrorInfo({
          title: 'Could not process transaction',
          message: err.message || 'Please check the text and try again.',
        });
      }
    },
    [customers]
  );

  function startListening() {
    if (!SpeechRecognitionApi) {
      setStage('error');
      setErrorInfo({
        code: 'unsupported',
        title: 'Speech recognition is unavailable in this browser',
        message:
          'Your browser does not support the Web Speech API (try Chrome or Edge). You can type or edit the transaction manually below.',
      });
      return;
    }

    controllerRef.current?.abort();
    setErrorInfo(null);
    setSubmitError(null);
    setInterimTranscript('');

    const controller = createVoiceSessionController({
      createRecognition: () => new SpeechRecognitionApi(),
      lang: language,
      onListeningChange: (isListening) => {
        if (isListening) {
          setStage('listening');
        }
      },
      onTranscriptUpdate: ({ confirmed, interim }) => {
        setTranscript(confirmed);
        setInterimTranscript(interim);
        setSpeechPulseAt(Date.now());
      },
      onCountdownChange: (seconds) => {
        setSilenceCountdown(seconds);
      },
      onComplete: (capturedText) => {
        setInterimTranscript('');
        if (capturedText) {
          setTranscript(capturedText);
          processTranscript(capturedText);
        } else {
          setStage('idle');
        }
      },
      onError: (errInfo) => {
        setInterimTranscript('');
        setStage('error');
        setErrorInfo(errInfo);
        if (errInfo?.code === 'network') {
          setTimeout(() => textareaRef.current?.focus(), 50);
        }
      },
    });

    controllerRef.current = controller;
    controller.start();
  }

  function stopListening() {
    controllerRef.current?.stop();
  }

  async function handleConfirmTransaction(confirmedDraft) {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await api.createTransaction({
        customerId: confirmedDraft.customerId,
        customerName: confirmedDraft.customerName,
        type: confirmedDraft.type,
        amount: confirmedDraft.amount,
        description: confirmedDraft.description,
        transactionDate: confirmedDraft.transactionDate,
        requestId: requestId || createUuid(),
      });

      setSavedResult(response);
      setStage('success');
      await loadCustomers();
    } catch (err) {
      setSubmitError(err.message || 'Failed to save transaction.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAddCustomer(name) {
    const res = await api.createCustomer({ name });
    await loadCustomers();
    return res.customer;
  }

  function resetAssistant() {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setStage('idle');
    setTranscript('');
    setInterimTranscript('');
    setSilenceCountdown(null);
    setDraft(null);
    setRequestId(null);
    setErrorInfo(null);
    setSubmitError(null);
    setSavedResult(null);
  }

  async function handleCopyVoiceUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  const displayedSpeech =
    stage === 'listening'
      ? [transcript, interimTranscript].filter(Boolean).join(' ')
      : transcript;

  function buildSuccessMessage(res) {
    const tx = res?.transaction;
    if (!tx) return 'Transaction successfully recorded.';
    const amt = formatCurrency(tx.amount);
    if (tx.type === 'credit_sale' && tx.customerName) {
      return `${amt} credit transaction successfully recorded for ${tx.customerName}.`;
    }
    if (tx.type === 'payment_received' && tx.customerName) {
      return `${amt} payment received from ${tx.customerName} successfully recorded.`;
    }
    if (tx.type === 'expense') {
      return `${amt} shop expense successfully recorded.`;
    }
    return `${amt} sale transaction successfully recorded.`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1D1A]">
            Voice Assistant
          </h1>
          <p className="mt-1 text-sm text-[#5C635D]">
            Speak naturally in Marathi, Hindi, or English to record your ledger entry.
          </p>
        </div>

        {/* Language Selector */}
        <div className="flex items-center gap-1.5 rounded-xl border border-[#E7E5DF] bg-white p-1 shadow-xs">
          <Languages className="ml-2 h-4 w-4 text-[#5C635D]" />
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              disabled={stage === 'listening'}
              onClick={() => setLanguage(lang.code)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                language === lang.code
                  ? 'bg-[#134E3A] text-white'
                  : 'text-[#4B524C] hover:bg-[#F3F2EC]'
              } disabled:opacity-60`}
            >
              {lang.short}
            </button>
          ))}
        </div>
      </div>

      {customersError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{customersError}</span>
          </div>
          <button
            type="button"
            onClick={loadCustomers}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {!SpeechRecognitionApi && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
          <Keyboard className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">
              Web Speech recognition is not supported in this browser
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              Use Google Chrome or Microsoft Edge for live voice recognition, or type your Marathi, Hindi, or English transaction sentence in the manual fallback box below.
            </p>
          </div>
        </div>
      )}

      {/* Error State Card */}
      {stage === 'error' && errorInfo && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900 sm:p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div className="flex-1">
              <h3 className="text-sm font-bold">{errorInfo.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-rose-800">
                {errorInfo.message}
              </p>
              {errorInfo.code === 'network' && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyVoiceUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#134E3A]" />
                        Copied URL
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy App URL for Chrome/Edge
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Central Voice Recording Stage */}
      {stage !== 'success' && (
        <section className="rounded-3xl border border-[#E7E5DF] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-center text-center">
            {/* Status Pill */}
            <div className="mb-5">
              {stage === 'listening' ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1 text-xs font-semibold text-rose-700">
                  <span className="h-2 w-2 rounded-full bg-rose-600 animate-ping" />
                  Recording ({LANGUAGES.find((l) => l.code === language)?.short})
                </span>
              ) : stage === 'processing' ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-[#CBEAD9] bg-[#E6F4EE] px-3.5 py-1 text-xs font-semibold text-[#134E3A]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Extracting transaction details...
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full border border-[#E7E5DF] bg-[#FBFBF8] px-3.5 py-1 text-xs font-medium text-[#5C635D]">
                  {SpeechRecognitionApi
                    ? `Ready · ${LANGUAGES.find((l) => l.code === language)?.label}`
                    : 'Manual text mode ready'}
                </span>
              )}
            </div>

            {/* Central Mic Button */}
            <div className="relative flex items-center justify-center">
              {stage === 'listening' && (
                <span className="animate-pulse-ring absolute h-28 w-28 rounded-full bg-[#1E7A56]/25" />
              )}
              {stage === 'listening' ? (
                <button
                  type="button"
                  onClick={stopListening}
                  aria-label="Stop recording"
                  className="relative z-10 flex h-24 w-24 items-center justify-center rounded-full bg-rose-600 text-white shadow-lg transition hover:bg-rose-700 active:scale-95"
                >
                  <Square className="h-8 w-8 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startListening}
                  disabled={!SpeechRecognitionApi || stage === 'processing'}
                  aria-label="Start voice recording"
                  className="relative z-10 flex h-24 w-24 items-center justify-center rounded-full bg-[#134E3A] text-white shadow-lg transition hover:bg-[#0F3D2E] active:scale-95 disabled:cursor-not-allowed disabled:bg-[#8FA69C]"
                >
                  <Mic className="h-9 w-9" />
                </button>
              )}
            </div>

            <p className="mt-4 text-sm font-semibold text-[#1A1D1A]">
              {stage === 'listening'
                ? silenceCountdown
                  ? `Paused — closing mic & extracting in ${silenceCountdown}s...`
                  : 'Listening... Keep speaking (auto-closes 6s after you finish)'
                : SpeechRecognitionApi
                ? 'Tap microphone and speak a transaction'
                : 'Type your transaction below to extract & save'}
            </p>

            {/* Waveform strictly rendered & animated only while listening */}
            {stage === 'listening' && (
              <div className="mt-3 w-full max-w-sm">
                <WaveformVisualizer isActive={true} speechPulseAt={speechPulseAt} />
              </div>
            )}

            {/* High-contrast live speech readout while recording */}
            {stage === 'listening' && (
              <div className="mt-3 w-full max-w-xl rounded-2xl border border-[#CBEAD9] bg-[#E6F4EE]/55 px-4 py-3.5 text-left">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#134E3A]">
                  <span>Live Speech Readout</span>
                  {silenceCountdown ? (
                    <span className="rounded-full bg-[#134E3A] px-2.5 py-0.5 text-[11px] text-white">
                      Auto-extract in {silenceCountdown}s
                    </span>
                  ) : (
                    <span>Speak clearly...</span>
                  )}
                </div>
                <p className="mt-1.5 min-h-[1.75rem] text-base font-medium leading-relaxed text-[#1A1D1A]">
                  {transcript && <span>{transcript} </span>}
                  {interimTranscript && (
                    <span className="text-[#1E7A56]">{interimTranscript}</span>
                  )}
                  {!transcript && !interimTranscript && (
                    <span className="text-sm font-normal text-[#5C635D]">
                      Waiting for your voice...
                    </span>
                  )}
                </p>
              </div>
            )}

            {/* Live / Editable Transcript */}
            <div className="mt-4 w-full max-w-xl text-left">
              <label
                htmlFor="bolbahi-transcript"
                className="flex items-center justify-between gap-2 text-xs font-semibold text-[#4B524C]"
              >
                <span>Recognized Transcript</span>
                <span className="text-[11px] font-normal text-[#6B726C]">
                  Tap to edit
                </span>
              </label>
              <textarea
                ref={textareaRef}
                id="bolbahi-transcript"
                rows={2}
                value={displayedSpeech}
                onChange={(e) => {
                  setTranscript(e.target.value);
                  if (draft || stage === 'detected' || stage === 'confirmation' || stage === 'error') {
                    setDraft(null);
                    setSubmitError(null);
                    setErrorInfo(null);
                    setStage('idle');
                  }
                }}
                disabled={stage === 'listening'}
                placeholder='e.g. "आज रमेशला ५०० रुपयांचा माल उधारीवर दिला."'
                className="mt-1.5 w-full rounded-xl border border-[#D8DCD6] bg-[#FBFBF8] px-4 py-3 text-base font-medium leading-relaxed text-[#1A1D1A] placeholder:text-sm placeholder:font-normal placeholder:text-[#8E948E] focus:border-[#134E3A] focus:bg-white focus:outline-none disabled:opacity-80"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={resetAssistant}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E5DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#5C635D] hover:bg-[#F3F2EC]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear
                </button>

                <button
                  type="button"
                  disabled={!displayedSpeech.trim() || stage === 'processing'}
                  onClick={() => {
                    if (stage === 'listening') {
                      stopListening();
                    } else {
                      processTranscript(transcript);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#134E3A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0F3D2E] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {stage === 'listening' ? 'Stop & Extract Now' : 'Extract Transaction'}
                </button>
              </div>
            </div>

            {/* Quick Text Fill Chips (for unsupported browsers / typing convenience) */}
            <div className="mt-5 w-full max-w-xl border-t border-[#EFECE4] pt-4 text-left">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-[#4B524C]">
                  Quick examples
                </p>
                <span className="text-[11px] text-[#6B726C]">
                  Fills text input (optional fallback)
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {SAMPLE_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    disabled={stage === 'listening'}
                    onClick={() => {
                      setLanguage(item.lang);
                      setTranscript(item.text);
                      setDraft(null);
                      setSubmitError(null);
                      setErrorInfo(null);
                      setStage('idle');
                    }}
                    className="rounded-lg border border-[#E7E5DF] bg-[#FBFBF8] px-2.5 py-1.5 text-xs font-medium text-[#3E453F] transition hover:border-[#CBEAD9] hover:bg-[#E6F4EE]/50"
                  >
                    <span className="font-semibold text-[#134E3A]">{item.label}:</span>{' '}
                    {item.text}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Confirmation / Review Card (also shown in 'detected' state when clarification needed) */}
      {(stage === 'confirmation' || stage === 'detected') && draft && (
        <div ref={confirmationSectionRef}>
          <ConfirmationCard
            key={requestId || 'draft'}
            draft={draft}
            customers={customers}
            onChangeDraft={setDraft}
            onConfirm={handleConfirmTransaction}
            onCancel={resetAssistant}
            onAddCustomer={handleAddCustomer}
            isSubmitting={isSubmitting}
            submitError={submitError}
          />
        </div>
      )}

      {/* Success Card */}
      {stage === 'success' && savedResult && (
        <section className="rounded-3xl border border-[#CBEAD9] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E6F4EE] text-[#134E3A]">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-[#1A1D1A]">
              {buildSuccessMessage(savedResult)}
            </h2>
            <p className="mt-1 text-sm text-[#5C635D]">
              Saved permanently to SQLite digital ledger (ID #{savedResult.transaction?.id}).
            </p>

            {savedResult.ledger && (
              <div className="mt-6 grid w-full max-w-lg grid-cols-3 gap-3 rounded-2xl border border-[#E7E5DF] bg-[#FBFBF8] p-4">
                <div>
                  <p className="text-[11px] font-medium text-[#5C635D]">
                    Total Credit
                  </p>
                  <p className="mt-1 text-base font-bold text-[#1A1D1A]">
                    {formatCurrency(savedResult.ledger.totalCreditSales)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#5C635D]">
                    Total Paid
                  </p>
                  <p className="mt-1 text-base font-bold text-[#157347]">
                    {formatCurrency(savedResult.ledger.totalPaymentsReceived)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#5C635D]">
                    Outstanding
                  </p>
                  <p className="mt-1 text-base font-bold text-[#134E3A]">
                    {formatCurrency(savedResult.ledger.outstandingBalance)}
                  </p>
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {savedResult.transaction?.customerId && (
                <Link
                  to={`/customers/${savedResult.transaction.customerId}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#134E3A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#0F3D2E]"
                >
                  <span>
                    View {savedResult.transaction.customerName}&apos;s Ledger
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <button
                type="button"
                onClick={resetAssistant}
                className="inline-flex items-center gap-2 rounded-xl border border-[#D8DCD6] bg-white px-5 py-2.5 text-sm font-semibold text-[#1A1D1A] hover:bg-[#F3F2EC]"
              >
                <Mic className="h-4 w-4 text-[#134E3A]" />
                Record Another
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
