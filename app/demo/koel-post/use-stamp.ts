'use client';

import { useEffect, useRef, useState } from 'react';

type Utterance = { text: string; voice: number; target?: string; phones?: string };
type Response = {
  ready?: boolean;
  error?: boolean;
  id?: number;
  audio?: Float32Array<ArrayBuffer>;
};

function readPixels(image: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 750;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, 750, 750).data;
  const bytes = new Uint8Array(750 * 750);
  for (let i = 0; i < bytes.length; i++) {
    const j = 4 * i;
    bytes[i] = ((pixels[j] & 7) << 5) | ((pixels[j + 1] & 7) << 2) | (pixels[j + 2] & 3);
  }
  return { pixels, bytes };
}

export function useStamp() {
  const stamp = useRef<HTMLDivElement>(null);
  const waves = useRef<SVGGElement>(null);
  const pixels = useRef<Uint8ClampedArray>();
  const worker = useRef<Worker>();
  const context = useRef<AudioContext>();
  const source = useRef<AudioBufferSourceNode>();
  const request = useRef(0);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [active, setActive] = useState<number | null>(null);
  const [error, setError] = useState('');

  function stop() {
    request.current++;
    source.current?.stop();
    source.current = undefined;
    setActive(null);
    setError('');
  }

  useEffect(() => {
    let disposed = false;
    const image = stamp.current!.querySelector('img')!;
    async function load() {
      await image.decode();
      if (disposed) return;
      const data = readPixels(image);
      pixels.current = data.pixels;
      const engine = new Worker('/demos/koel-post/worker.js', { type: 'module' });
      worker.current = engine;
      engine.onerror = () => setState('failed');
      engine.onmessage = ({ data }: MessageEvent<Response>) => {
        if (disposed) return;
        if (data.ready) return setState('ready');
        if (data.id === undefined) return setState('failed');
        if (data.id !== request.current) return;
        const ctx = context.current!;
        if (!data.audio) {
          setActive(null);
          setError('Try a shorter sentence with English or Japanese words.');
          return;
        }
        const buffer = ctx.createBuffer(1, data.audio.length, 24000);
        buffer.copyToChannel(data.audio, 0);
        const sound = ctx.createBufferSource();
        source.current = sound;
        sound.buffer = buffer;
        sound.connect(ctx.destination);
        sound.onended = () => {
          if (sound !== source.current) return;
          source.current = undefined;
          setActive(null);
        };
        const start = ctx.currentTime;
        sound.start();
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        // The bird's call follows the energy of the actual synthesized samples.
        const samples = buffer.getChannelData(0);
        function animate() {
          if (!waves.current) return;
          if (sound !== source.current) {
            if (!source.current) waves.current.style.opacity = '0';
            return;
          }
          const at = Math.floor((ctx.currentTime - start) * buffer.sampleRate);
          let power = 0;
          for (let i = at; i < Math.min(at + 720, samples.length); i++) power += samples[i] ** 2;
          waves.current.style.opacity = String(Math.min(1, Math.sqrt(power / 720) * 9));
          requestAnimationFrame(animate);
        }
        animate();
      };
      engine.postMessage({ bytes: data.bytes }, [data.bytes.buffer]);
    }
    load().catch(() => {
      if (!disposed) setState('failed');
    });
    return () => {
      disposed = true;
      worker.current?.terminate();
      source.current?.stop();
      source.current = undefined;
      void context.current?.close();
      context.current = undefined;
    };
  }, []);

  function play(index: number, utterance: Utterance) {
    stop();
    if (index === active || state !== 'ready') return;
    const id = request.current;
    // Unlock audio in the user's click handler, before the worker returns on mobile.
    function failed() {
      if (id !== request.current) return;
      stop();
      setError('Audio could not start. Check your browser’s sound settings and try again.');
    }
    try {
      context.current ??= new AudioContext();
      void context.current.resume().catch(failed);
      setActive(index);
      worker.current!.postMessage({ id, ...utterance });
    } catch {
      failed();
    }
  }

  return { stamp, pixels, waves, state, error, active, play, stop };
}
