'use client';

import { useEffect, useRef } from 'react';

type AudioSession = { type: string };

export default function useSpeechAudio() {
  const context = useRef<AudioContext>();
  const session = useRef<AudioSession>();

  useEffect(
    () => () => {
      void context.current?.close();
      context.current = undefined;
      if (session.current?.type === 'playback') session.current.type = 'auto';
      session.current = undefined;
    },
    [],
  );

  // Call directly from the tap, before waiting for synthesis. On iOS the default
  // Web Audio session follows the ringer, unlike the replay button's media audio.
  function resume() {
    const audioSession = (navigator as Navigator & { audioSession?: AudioSession }).audioSession;
    if (audioSession?.type === 'auto') {
      audioSession.type = 'playback';
      session.current = audioSession;
    }
    const ctx = (context.current ??= new AudioContext());
    const ready = ctx.resume();
    // Start a single silent frame within the gesture, even on a cold model load.
    const source = ctx.createBufferSource();
    source.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    source.connect(ctx.destination);
    source.start();
    return ready;
  }

  return { context, resume };
}
