import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createVoiceSessionController,
  SILENCE_TIMEOUT_MS,
} from '../../client/src/services/voiceSessionController.js';

function createMockRecognitionFactory(instances) {
  return () => {
    const rec = {
      lang: '',
      interimResults: false,
      continuous: false,
      maxAlternatives: 1,
      started: false,
      stopped: false,
      start() {
        this.started = true;
        this.onstart?.();
      },
      stop() {
        this.stopped = true;
        this.onend?.();
      },
      abort() {
        this.stopped = true;
      },
      emitResult(parts) {
        const results = parts.map(([transcript, isFinal]) => {
          const item = [{ transcript }];
          item.isFinal = isFinal;
          return item;
        });
        this.onresult?.({ results });
      },
      emitError(error) {
        this.onerror?.({ error });
      },
      emitEnd() {
        this.onend?.();
      },
    };
    instances.push(rec);
    return rec;
  };
}

test('default silence timeout is 6000ms (6 seconds)', () => {
  assert.equal(SILENCE_TIMEOUT_MS, 6000);
});

test('keeps mic open across premature onend mid-sentence and waits silence timeout before completing', async () => {
  const instances = [];
  const listeningStates = [];
  const countdowns = [];
  let completedText = null;
  let completedReason = null;

  const controller = createVoiceSessionController({
    createRecognition: createMockRecognitionFactory(instances),
    lang: 'mr-IN',
    silenceTimeoutMs: 140,
    initialNoSpeechMs: 500,
    restartDelayMs: 25,
    onListeningChange: (v) => listeningStates.push(v),
    onCountdownChange: (v) => countdowns.push(v),
    onComplete: (text, reason) => {
      completedText = text;
      completedReason = reason;
    },
  });

  controller.start();
  assert.equal(instances.length, 1);

  // First phrase spoken (interim, then premature onend from browser mid-pause)
  instances[0].emitResult([['आज रमेशला ५००', false]]);
  instances[0].emitEnd();

  // Must NOT have completed yet; should restart second instance after ~25ms
  assert.equal(completedText, null);
  await new Promise((r) => setTimeout(r, 45));
  assert.equal(instances.length, 2);

  // Second phrase spoken on restarted instance (interim, testing interim capture)
  instances[1].emitResult([['रुपयांचा माल उधारीवर दिला.', false]]);
  assert.equal(completedText, null);

  // Wait past 140ms post-speech silence timeout
  await new Promise((r) => setTimeout(r, 180));
  assert.equal(completedReason, 'silence');
  assert.equal(completedText, 'आज रमेशला ५०० रुपयांचा माल उधारीवर दिला.');
  assert.equal(listeningStates[listeningStates.length - 1], false);
  assert.ok(countdowns.some((c) => typeof c === 'number' && c >= 1));
});

test('reports actionable network error when speech service is blocked', () => {
  const instances = [];
  let reportedError = null;

  const controller = createVoiceSessionController({
    createRecognition: createMockRecognitionFactory(instances),
    lang: 'mr-IN',
    silenceTimeoutMs: 140,
    initialNoSpeechMs: 500,
    restartDelayMs: 25,
    onError: (err) => {
      reportedError = err;
    },
  });

  controller.start();
  instances[0].emitError('network');

  assert.ok(reportedError);
  assert.equal(reportedError.code, 'network');
  assert.match(reportedError.title, /network error/i);
});
