'use client';

import { useEffect, useRef, useState } from 'react';
import { inter } from '@/app/fonts';
import { Button } from '@/components/ui/base/button';
import { Card } from '@/components/ui/base/card';
import { mountSpectrogramLesson } from './lesson-diagrams';
import exercises from './practice-data.json';
import './lesson-diagrams.css';

export default function LessonLab({ id, last }: { id: string; last: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let dispose: (() => void) | undefined;
    try {
      dispose = mountSpectrogramLesson(element, id, exercises);
    } catch {
      setError(true);
    }

    // Restore direct lesson links after all of the diagram containers have taken their full size.
    const anchor = last && attempt === 0 ? document.getElementById(location.hash.slice(1)) : null;
    const frame = anchor?.querySelector('[data-spectrogram-stage]')
      ? requestAnimationFrame(() => anchor.scrollIntoView({ behavior: 'instant' }))
      : undefined;
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      dispose?.();
    };
  }, [id, attempt, last]);

  return (
    <Card
      ref={root}
      className={`spectrogram-lab mt-6 rounded-3xl border-neutral-200 bg-white p-2 max-sm:-mx-2 max-sm:p-1.5 ${inter.className}`}
    >
      <div className="spectrogram-panel">
        <div data-spectrogram-stage className="spectrogram-stage min-h-24">
          {error && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setError(false);
                setAttempt(value => value + 1);
              }}
            >
              Reload diagram
            </Button>
          )}
        </div>
        <p data-lesson-status role="status" />
        <audio data-spectrogram-audio preload="none" />
        <noscript>
          <p className="p-4">Enable JavaScript to use this diagram.</p>
        </noscript>
      </div>
    </Card>
  );
}
