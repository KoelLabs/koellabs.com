'use client';

import { useEffect, useRef, useState } from 'react';

// Bars stay a fixed width and spacing; how many fit depends on the player's width.
const barWidth = 2;
const barGap = 2;

// Round to whole device pixels so every bar and gap renders at the same width.
const snap = (size: number) => {
  const ratio = typeof window === 'undefined' ? 2 : window.devicePixelRatio || 1;
  return Math.max(1, Math.round(size * ratio)) / ratio;
};
const resolution = 240;

// Peak level across the clip at a fixed resolution, read from the decoded audio and scaled so the loudest bar is full height.
async function readPeaks(src: string) {
  const response = await fetch(src);
  const context = new AudioContext();
  try {
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    const samples = buffer.getChannelData(0);
    const size = Math.floor(samples.length / resolution);
    // Loudness (RMS) per slice reads smoother than raw peaks, like the Slay Speech waveform.
    const peaks = Array.from({ length: resolution }, (_, bar) => {
      let sum = 0;
      for (let i = bar * size; i < (bar + 1) * size; i++) sum += samples[i] * samples[i];
      return Math.sqrt(sum / size);
    });
    const loudest = Math.max(...peaks) || 1;
    // Near-silence stays at the resting height.
    return peaks.map(peak => Math.max(0, (peak / loudest - 0.08) / 0.92));
  } finally {
    void context.close();
  }
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-[19px]">
      <path
        d="M5.5 3.8v12.4L15.6 10Z"
        className="fill-current stroke-current"
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-[19px] fill-current">
      <rect x="4" y="2.5" width="4.4" height="15" rx="2" />
      <rect x="11.6" y="2.5" width="4.4" height="15" rx="2" />
    </svg>
  );
}

export default function AudioPlayer({ src, label }: { src: string; label: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const wave = useRef<HTMLSpanElement>(null);
  const [bars, setBars] = useState(56);
  const [size, setSize] = useState({ bar: barWidth, gap: barGap, inset: 0 });

  useEffect(() => {
    const element = wave.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const bar = snap(barWidth);
      const gap = snap(barGap);
      const count = Math.max(8, Math.floor((entry.contentRect.width + gap) / (bar + gap)));
      // Centre the bars, then nudge the first one onto a whole device pixel.
      const ratio = window.devicePixelRatio || 1;
      const start =
        element.getBoundingClientRect().left +
        (entry.contentRect.width - count * bar - (count - 1) * gap) / 2;
      const inset = Math.ceil(start * ratio) / ratio - element.getBoundingClientRect().left;
      setSize({ bar, gap, inset });
      setBars(count);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // The loudest point in each bar's share of the clip.
  const level = (bar: number) => {
    if (!peaks) return 0;
    const start = Math.floor((bar / bars) * resolution);
    const end = Math.max(start + 1, Math.floor(((bar + 1) / bars) * resolution));
    return Math.max(...peaks.slice(start, end));
  };

  useEffect(() => {
    let live = true;
    readPeaks(src)
      .then(next => live && setPeaks(next))
      .catch(() => live && setPeaks(null));
    return () => {
      live = false;
    };
  }, [src]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const element = audio.current;
      if (element?.duration) setProgress(element.currentTime / element.duration);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const toggle = () => {
    const element = audio.current;
    if (!element) return;
    if (element.paused) {
      // Pause any other player on the page so clips never overlap.
      document.querySelectorAll<HTMLAudioElement>('audio[data-blog-audio]').forEach(other => {
        if (other !== element) other.pause();
      });
      void element.play();
    } else element.pause();
  };

  return (
    // The whole pill is the button, with a light press like the buttons on slayspeech.com.
    <button
      type="button"
      onClick={toggle}
      aria-label={`${playing ? 'Pause' : 'Play'} ${label}`}
      aria-pressed={playing}
      className="group flex h-14 w-full cursor-pointer items-center gap-[12px] rounded-[14px] bg-neutral-100 pr-[23px] pl-[21px] transition-transform outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 active:scale-[0.98]"
    >
      <span className="relative grid size-[13px] shrink-0 place-items-center text-neutral-600 transition-colors group-hover:text-black">
        {[
          { shown: !playing, icon: <PlayIcon /> },
          { shown: playing, icon: <PauseIcon /> },
        ].map(({ shown, icon }, index) => (
          <span
            key={index}
            className={`absolute top-1/2 left-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center transition-[opacity,scale,filter] duration-[180ms] ease-[cubic-bezier(0.3,0.75,0.1,1)] ${
              shown ? 'scale-100 opacity-100 blur-0' : 'scale-50 opacity-0 blur-[2px]'
            }`}
          >
            {icon}
          </span>
        ))}
      </span>
      <span
        ref={wave}
        aria-hidden="true"
        className="flex h-[17px] min-w-0 flex-1 items-center justify-start"
      >
        {Array.from({ length: bars }, (_, bar) => (
          <span
            key={bar}
            className={`shrink-0 rounded-full transition-colors ${
              (bar + 0.5) / bars <= progress ? 'bg-neutral-700' : 'bg-neutral-400'
            }`}
            style={{
              width: size.bar,
              marginLeft: bar ? size.gap : size.inset,
              height: `${50 + level(bar) * 50}%`,
            }}
          />
        ))}
      </span>
      <audio
        ref={audio}
        data-blog-audio
        preload="none"
        src={src}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
      />
    </button>
  );
}

/** A player with its small caption above, such as "Start with /b/". */
export function AudioClip({
  caption,
  src,
  label,
}: {
  caption: string;
  src: string;
  label: string;
}) {
  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-sm tracking-[0.01em] text-neutral-600">{caption}</p>
      <AudioPlayer src={src} label={label} />
    </div>
  );
}
