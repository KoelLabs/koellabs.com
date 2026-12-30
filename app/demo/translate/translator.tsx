'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  Loader2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/base/button';

import packages from './packages.json';

const languages = {
  de: 'German',
  en: 'English',
  es: 'Spanish',
  fr: 'French',
  it: 'Italian',
  nl: 'Dutch',
  pl: 'Polish',
  hi: 'Hindi',
} as const;
type Language = keyof typeof languages;
const examples: Partial<Record<Language, string>> = {
  en: 'The train arrives at noon.',
  de: 'Wo kann ich eine Fahrkarte kaufen?',
  es: '¿A qué hora sale el próximo tren?',
  fr: 'Est-ce que cette place est libre ?',
  it: 'Ci vediamo domani mattina alla stazione.',
  nl: 'Ik wil graag twee kaartjes kopen.',
  pl: 'Z tych ośmiu krzeseł odstaw na razie dwa. Resztę możemy już złożyć.',
};
const sources = Object.keys(examples) as Language[];
const targets: Language[] = ['en', 'es', 'fr', 'hi'];
const base =
  process.env.NEXT_PUBLIC_KOEL_TRANSLATE_BASE ||
  'https://huggingface.co/KoelLabs/on-device-translate/resolve/4ed83875c234b004d66f456b92ef1d51e6fb4313';
type Pack = keyof typeof packages;

async function download(
  name: string,
  expected: string,
  size: number,
  signal: AbortSignal,
  progress: (count: number) => void,
) {
  const response = await fetch(base + '/' + name, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok || !response.body)
    throw Error('The model is unavailable. Check your connection or repository access.');
  const bytes = new Uint8Array(size);
  const reader = response.body.getReader();
  let at = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (at + value.length > size) {
      await reader.cancel();
      throw Error('Unexpected file size. Reload to try again.');
    }
    bytes.set(value, at);
    at += value.length;
    progress(value.length);
  }
  if (at !== size) throw Error('The download was incomplete. Reload to try again.');
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), x =>
    x.toString(16).padStart(2, '0'),
  ).join('');
  if (digest !== expected)
    throw Error('The download was incomplete or has changed. Reload to try again.');
  return bytes.buffer;
}

// Only unpack worker bytes after download() checks their length and SHA-256.
async function startWorker(buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  const start = 8 + view.getUint32(4, true);
  if (view.getUint32(0) !== 0x4b4f5731 || start >= buffer.byteLength)
    throw Error('Invalid worker package');
  const compressed = new Blob([new Uint8Array(buffer, 8, start - 8)]);
  const parts = compressed.stream().pipeThrough(new DecompressionStream('gzip'));
  const unpacked = await new Response(parts).arrayBuffer();
  const size = new DataView(unpacked).getUint32(0, true);
  const script = new Uint8Array(unpacked, 4, size);
  const decoder = new Uint8Array(unpacked, 4 + size);
  const url = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }));
  try {
    const worker = new Worker(url);
    worker.postMessage([decoder, buffer, start], [unpacked, buffer]);
    return worker;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function LanguageSelect({
  value,
  options,
  change,
  label,
  disabled,
}: {
  value: Language;
  options: Language[];
  change: (v: Language) => void;
  label: string;
  disabled: boolean;
}) {
  return (
    <label className="relative inline-flex max-w-full items-center">
      <select
        aria-label={label}
        disabled={disabled}
        value={value}
        onChange={e => change(e.target.value as Language)}
        className="max-w-full cursor-pointer appearance-none rounded-xl border border-neutral-200 bg-white py-2 pr-9 pl-3 text-base font-medium tracking-[-0.02em] outline-offset-2 disabled:opacity-60 sm:text-sm"
      >
        {options.map(l => (
          <option key={l} value={l}>
            {languages[l]}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4" aria-hidden />
    </label>
  );
}

export default function Translator() {
  const [source, setSource] = useState<Language>('en');
  const [target, setTarget] = useState<Language>('fr');
  const [text, setText] = useState(examples.en!);
  const [output, setOutput] = useState<{ input: string; text: string; status: string } | null>(
    null,
  );
  const result = output?.text ?? '';
  const stale = output !== null && output.input !== text.trim();
  const [loaded, setLoaded] = useState<Pack | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const worker = useRef<Worker | null>(null);
  const serial = useRef(0);
  const required = (source + '-' + target) as Pack;
  const pack = packages[required];
  const canSwap = targets.includes(source) && sources.includes(target);
  const ready = loaded === required;
  const busy = progress !== null;
  const bytesNeeded = pack.modelBytes + pack.workerBytes;
  const size = bytesNeeded / 1e6;

  useEffect(
    () => () => {
      abort.current?.abort();
      worker.current?.terminate();
    },
    [],
  );
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(t);
  }, [copied]);
  function invalidate() {
    serial.current++;
    setError('');
    setCopied(false);
  }
  function clear() {
    invalidate();
    setOutput(null);
  }
  function edit(value: string) {
    invalidate();
    if (!value.trim()) setOutput(null);
    setText(value);
  }
  function changeSource(next: Language) {
    clear();
    if (text === examples[source]) setText(examples[next]!);
    if (next === target) setTarget(next === 'en' ? 'fr' : 'en');
    setSource(next);
  }
  function swap() {
    if (!canSwap) return;
    const translation = result;
    clear();
    setSource(target);
    setTarget(source);
    setText(translation || (text === examples[source] ? examples[target]! : text));
  }
  async function load() {
    clear();
    const controller = new AbortController();
    abort.current = controller;
    setProgress(0);
    let pending: Worker | undefined;
    let n = 0;
    const progress = (bytes: number) => {
      n += bytes;
      setProgress(Math.min(99, Math.floor((n / bytesNeeded) * 100)));
    };
    try {
      if (!window.isSecureContext || !window.crypto?.subtle)
        throw Error('Open this demo on HTTPS or localhost.');
      const [script, buffer] = await Promise.all([
        download(pack.worker, pack.workerSha256, pack.workerBytes, controller.signal, progress),
        download(pack.model, pack.modelSha256, pack.modelBytes, controller.signal, progress),
      ]);
      if (controller.signal.aborted) return;
      const engine = await startWorker(script);
      pending = engine;
      if (controller.signal.aborted) return;
      await new Promise<void>((resolve, reject) => {
        const fail = () =>
          reject(
            Error('Could not start translation. Try a browser with WebAssembly SIMD support.'),
          );
        controller.signal.addEventListener('abort', fail, { once: true });
        engine.onerror = fail;
        engine.onmessage = ({ data }) => {
          controller.signal.removeEventListener('abort', fail);
          if (data.error) fail();
          else resolve();
        };
        engine.postMessage({ model: buffer, source, target }, [buffer]);
      });
      if (controller.signal.aborted) return;
      worker.current?.terminate();
      worker.current = engine;
      pending = undefined;
      setLoaded(required);
    } catch (e) {
      if (controller.signal.aborted) return;
      controller.abort();
      setError(e instanceof Error ? e.message : 'Download failed.');
    } finally {
      pending?.terminate();
      if (abort.current === controller) setProgress(null);
    }
  }
  useEffect(() => {
    const engine = worker.current;
    if (!ready || !text.trim() || !engine || busy) return;
    const id = ++serial.current;
    let finalSent = false;
    let started = 0;
    engine.onerror = () => {
      engine.terminate();
      worker.current = null;
      setLoaded(null);
      setOutput(null);
      setError('Translation stopped. Reload the model to continue.');
    };
    engine.onmessage = ({ data }) => {
      if (data.id !== serial.current || (!data.final && finalSent && !data.error)) return;
      if (data.error) {
        setOutput(null);
        setError('Try a shorter sentence.');
        return;
      }
      if (!data.final && !data.text) return;
      setError('');
      setOutput({
        input: text.trim(),
        text: data.text,
        status: data.final ? Math.round(performance.now() - started) + ' ms' : 'Preview',
      });
    };
    function send(final: boolean) {
      if (id !== serial.current) return;
      finalSent = final;
      started = performance.now();
      engine?.postMessage({ source, target, id, text: text.trim(), final });
    }
    const preview = setTimeout(() => send(false), 110);
    const complete = setTimeout(() => send(true), 550);
    return () => {
      clearTimeout(preview);
      clearTimeout(complete);
      serial.current++;
    };
  }, [source, target, text, ready, busy]);
  return (
    <section
      aria-label="Translation"
      className="mt-8 mb-4 rounded-3xl border border-neutral-200 bg-neutral-50 p-2 sm:mt-10"
    >
      <div className="flex items-center justify-between gap-1 px-1 pt-1 pb-3 sm:px-2">
        <LanguageSelect
          value={source}
          options={sources}
          change={changeSource}
          label="From"
          disabled={busy}
        />
        {canSwap ? (
          <Button
            disabled={busy}
            size="icon"
            variant="ghost"
            className="shrink-0 rounded-xl transition-transform active:scale-95"
            onClick={swap}
            aria-label="Swap languages"
          >
            <ArrowLeftRight className="size-4" />
          </Button>
        ) : (
          <ArrowRight className="size-4 shrink-0 text-neutral-500" aria-hidden />
        )}
        <LanguageSelect
          value={target}
          options={targets.filter(x => x !== source)}
          change={v => {
            clear();
            setTarget(v);
          }}
          label="To"
          disabled={busy}
        />
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <div className="flex min-w-0 flex-col rounded-2xl border border-neutral-200 bg-white p-4 transition-colors focus-within:border-neutral-500 sm:p-5">
          <textarea
            aria-label="Original text"
            lang={source}
            placeholder="Type a sentence"
            spellCheck={false}
            maxLength={500}
            rows={4}
            value={text}
            className="min-h-28 w-full grow resize-none text-xl/7 tracking-[-0.02em] outline-hidden placeholder:text-neutral-400 md:min-h-44 md:text-2xl/8"
            onChange={e => edit(e.target.value)}
          />
          <div className="mt-2 flex items-center justify-between text-sm text-neutral-500 tabular-nums">
            <span>{text.length} / 500</span>
            {text ? (
              <Button size="icon" variant="ghost" onClick={() => edit('')} aria-label="Clear text">
                <X className="size-4" />
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setText(examples[source]!)}>
                Try an example
              </Button>
            )}
          </div>
        </div>
        <div className="flex min-w-0 flex-col rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
          <div
            className="min-h-24 grow text-xl/7 tracking-[-0.02em] break-words whitespace-pre-wrap transition-opacity duration-150 aria-busy:opacity-60 aria-busy:delay-500 motion-reduce:duration-0 md:min-h-44 md:text-2xl/8"
            aria-live="polite"
            aria-busy={stale}
            lang={target}
          >
            {result || <span className="text-neutral-400">Translation</span>}
          </div>
          <div className="mt-2 flex min-h-10 items-center justify-between text-sm text-neutral-500 tabular-nums">
            <span>{ready && output?.status}</span>
            <Button
              size="icon"
              variant="ghost"
              aria-label={copied ? 'Copied' : 'Copy translation'}
              disabled={!result}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(result);
                  setCopied(true);
                } catch {
                  setError('Select the translation to copy it.');
                }
              }}
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            </Button>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-4 pb-2 sm:px-3">
        <div
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600"
          role="status"
        >
          <span
            className={
              ready && !busy
                ? 'size-2 rounded-full bg-[#3779B5]'
                : 'size-2 rounded-full bg-neutral-300'
            }
          />
          {busy
            ? progress === 99
              ? 'Starting model…'
              : 'Loading ' + progress + '%'
            : ready
              ? 'Running on this device'
              : languages[source] + ' to ' + languages[target]}
        </div>
        {!ready && !busy && (
          <Button
            size="lg"
            className="w-full gap-2 transition-transform active:scale-[0.98] sm:w-auto"
            onClick={load}
          >
            <Download className="size-4" />
            Load model · {size.toFixed(1)} MB
          </Button>
        )}
        {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {ready && !busy && <span className="text-sm text-neutral-600">Translates as you type</span>}
        {error && (
          <p role="alert" className="w-full text-sm">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
