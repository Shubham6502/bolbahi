export const SILENCE_TIMEOUT_MS = 6000;
export const INITIAL_NO_SPEECH_MS = 10000;
export const RESTART_DELAY_MS = 180;

/**
 * Pure controller managing Web Speech API continuous listening,
 * premature-onend recovery, interim/final transcript accumulation,
 * and post-speech silence auto-close timing.
 */
export function createVoiceSessionController({
  createRecognition,
  lang,
  silenceTimeoutMs = SILENCE_TIMEOUT_MS,
  initialNoSpeechMs = INITIAL_NO_SPEECH_MS,
  restartDelayMs = RESTART_DELAY_MS,
  onListeningChange,
  onTranscriptUpdate,
  onCountdownChange,
  onComplete,
  onError,
}) {
  let active = false;
  let manualStop = false;
  let currentRecognition = null;
  let accumulatedPrefix = '';
  let finalChunk = '';
  let interimChunk = '';
  let silenceTimer = null;
  let countdownInterval = null;
  let initialNoSpeechTimer = null;
  let restartTimer = null;

  function clearTimers() {
    if (restartTimer) {
      clearTimeout(restartTimer);
      restartTimer = null;
    }
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    if (initialNoSpeechTimer) {
      clearTimeout(initialNoSpeechTimer);
      initialNoSpeechTimer = null;
    }
    onCountdownChange?.(null);
  }

  function getCapturedSpeech() {
    return [accumulatedPrefix, finalChunk, interimChunk]
      .map((s) => String(s || '').trim())
      .filter(Boolean)
      .join(' ')
      .trim();
  }

  function emitTranscript() {
    const confirmed = [accumulatedPrefix, finalChunk]
      .map((s) => String(s || '').trim())
      .filter(Boolean)
      .join(' ')
      .trim();
    onTranscriptUpdate?.({
      confirmed,
      interim: interimChunk,
      combined: [confirmed, interimChunk].filter(Boolean).join(' ').trim(),
    });
  }

  function finalize(reason = 'manual') {
    active = false;
    manualStop = true;
    clearTimers();

    const rec = currentRecognition;
    currentRecognition = null;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // Ignore stop errors
      }
    }

    const captured = getCapturedSpeech();
    interimChunk = '';
    onListeningChange?.(false);

    if (captured) {
      onComplete?.(captured, reason);
    } else if (reason === 'timeout') {
      onError?.({
        code: 'no-speech',
        title: 'No speech detected',
        message:
          'Microphone waited without picking up clear speech. Speak close to the mic or type the transaction below.',
      });
    } else {
      onComplete?.('', reason);
    }
  }

  function scheduleSilenceAutoClose() {
    if (silenceTimer) clearTimeout(silenceTimer);
    if (countdownInterval) clearInterval(countdownInterval);
    if (initialNoSpeechTimer) {
      clearTimeout(initialNoSpeechTimer);
      initialNoSpeechTimer = null;
    }

    let remaining = Math.ceil(silenceTimeoutMs / 1000);
    onCountdownChange?.(remaining);

    countdownInterval = setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        onCountdownChange?.(remaining);
      }
    }, 1000);

    silenceTimer = setTimeout(() => {
      if (active) {
        finalize('silence');
      }
    }, silenceTimeoutMs);
  }

  function launchInstance() {
    if (!active || manualStop) return;

    const recognition = createRecognition();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;
    currentRecognition = recognition;

    recognition.onstart = () => {
      if (currentRecognition !== recognition) return;
      onListeningChange?.(true);
    };

    recognition.onresult = (event) => {
      if (currentRecognition !== recognition) return;
      let nextFinal = '';
      let nextInterim = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const piece = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          nextFinal += `${piece} `;
        } else {
          nextInterim += piece;
        }
      }

      finalChunk = nextFinal.trim();
      interimChunk = nextInterim.trim();
      emitTranscript();

      if (finalChunk || interimChunk) {
        scheduleSilenceAutoClose();
      }
    };

    recognition.onerror = (event) => {
      if (currentRecognition !== recognition) return;
      const code = event?.error || 'unknown';

      if (code === 'not-allowed' || code === 'service-not-allowed') {
        active = false;
        manualStop = true;
        clearTimers();
        currentRecognition = null;
        onListeningChange?.(false);
        onError?.({
          code,
          title: 'Microphone permission denied',
          message:
            'Please allow microphone access in your browser address bar settings and try again, or enter the transaction text below.',
        });
        return;
      }

      if ((code === 'no-speech' || code === 'aborted') && active && !manualStop) {
        return;
      }

      if (code === 'aborted') {
        return;
      }

      const captured = getCapturedSpeech();
      active = false;
      manualStop = true;
      clearTimers();
      currentRecognition = null;
      onListeningChange?.(false);

      if (captured) {
        onComplete?.(captured, code);
        return;
      }

      if (code === 'network') {
        onError?.({
          code,
          title: 'Browser speech service unavailable (network error)',
          message:
            'This browser or preview window cannot reach the cloud speech recognition service, so live voice recognition stopped immediately. Open http://localhost:5173/voice in Google Chrome or Microsoft Edge for live mic recognition, or type/select an example below.',
        });
        return;
      }

      if (code === 'audio-capture') {
        onError?.({
          code,
          title: 'No microphone input detected',
          message:
            'No working microphone device was found. Check your Windows microphone permissions/input device, or type the transaction below.',
        });
        return;
      }

      onError?.({
        code,
        title: 'Voice recognition interrupted',
        message: `Speech recognition error (${code}). You can try again or type the transaction below.`,
      });
    };

    recognition.onend = () => {
      if (currentRecognition !== recognition) return;
      currentRecognition = null;

      if (active && !manualStop) {
        const chunk = [finalChunk, interimChunk].filter(Boolean).join(' ').trim();
        if (chunk) {
          accumulatedPrefix = [accumulatedPrefix, chunk].filter(Boolean).join(' ').trim();
          finalChunk = '';
          interimChunk = '';
          emitTranscript();
        }

        if (restartTimer) clearTimeout(restartTimer);
        restartTimer = setTimeout(() => {
          restartTimer = null;
          if (!active || manualStop) return;
          try {
            launchInstance();
          } catch {
            finalize('ended');
          }
        }, restartDelayMs);
        return;
      }

      if (active) {
        finalize('ended');
      }
    };

    recognition.start();
  }

  return {
    start() {
      clearTimers();
      accumulatedPrefix = '';
      finalChunk = '';
      interimChunk = '';
      manualStop = false;
      active = true;
      onListeningChange?.(true);

      initialNoSpeechTimer = setTimeout(() => {
        if (active && !getCapturedSpeech()) {
          finalize('timeout');
        }
      }, initialNoSpeechMs);

      try {
        launchInstance();
      } catch (err) {
        active = false;
        manualStop = true;
        clearTimers();
        onListeningChange?.(false);
        onError?.({
          code: 'start-failed',
          title: 'Unable to start microphone',
          message:
            err?.message ||
            'Could not start speech recognition. Please type the transaction below.',
        });
      }
    },

    stop() {
      finalize('manual');
    },

    abort() {
      active = false;
      manualStop = true;
      clearTimers();
      const rec = currentRecognition;
      currentRecognition = null;
      if (rec) {
        try {
          rec.abort();
        } catch {
          // Ignore abort errors
        }
      }
      onListeningChange?.(false);
    },
  };
}
