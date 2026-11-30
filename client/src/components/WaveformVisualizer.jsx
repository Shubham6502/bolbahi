import { useEffect, useRef, useState } from 'react';

const BAR_COUNT = 20;

export default function WaveformVisualizer({ isActive, speechPulseAt = 0 }) {
  const [levels, setLevels] = useState(() => new Array(BAR_COUNT).fill(14));
  const rafRef = useRef(null);
  const lastPulseRef = useRef(speechPulseAt);

  useEffect(() => {
    lastPulseRef.current = speechPulseAt;
  }, [speechPulseAt]);

  useEffect(() => {
    if (!isActive) {
      setLevels(new Array(BAR_COUNT).fill(12));
      return undefined;
    }

    // Do not open a competing getUserMedia stream while Web Speech API owns the mic;
    // animate responsive bars strictly while recognition is active and boost on speech events.
    let phase = 0;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      phase += 0.16;
      const msSinceSpeech = Date.now() - (lastPulseRef.current || 0);
      const speechBoost = msSinceSpeech < 900 ? 1 : 0.35;

      const next = Array.from({ length: BAR_COUNT }, (_, i) => {
        const wave = Math.sin(phase + i * 0.55) * 0.5 + 0.5;
        const centerWeight = 1 - Math.abs(i - (BAR_COUNT - 1) / 2) / BAR_COUNT;
        return Math.round(16 + wave * (34 + centerWeight * 48) * speechBoost);
      });
      setLevels(next);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isActive]);

  return (
    <div
      className="flex h-14 items-center justify-center gap-1.5 px-4"
      aria-label={isActive ? 'Microphone audio waveform active' : 'Microphone idle'}
    >
      {levels.map((height, idx) => (
        <span
          key={idx}
          className={`w-1.5 rounded-full transition-all duration-100 ${
            isActive ? 'bg-[#1E7A56]' : 'bg-[#D8DCD6]'
          }`}
          style={{ height: `${height}%` }}
        />
      ))}
    </div>
  );
}
