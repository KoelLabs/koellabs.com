'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Square, Download, RotateCcw, ChevronDown, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/base/button';
import AudioPlayer from '@/app/blog/blog-components/audio-player';
import Blind from './blind';
import listening from './listening.json';
const { size } = listening;

const voices = {
  af_heart: 'Heart · English (US)',
  am_puck: 'Puck · English (US)',
  bf_isabella: 'Isabella · English (UK)',
  bm_fable: 'Fable · English (UK)',
  em_alex: 'Alex · Español',
  ff_siwis: 'Siwis · Français',
  hf_alpha: 'Alpha · हिन्दी',
  hm_omega: 'Omega · हिन्दी',
};
type Voice = keyof typeof voices;
const samples: Record<string, string> = {
  a: 'Do you remember that little bookstore we used to visit after school? I walked past it on Saturday, and the lights were on again. For a second, I thought I was imagining things. Then someone tapped on the window. It was Rosa! She opened the door, handed me a cup of tea, and said, “Well, what took you so long?”',
  b: 'The last train is almost here. Do you think we have time to get some coffee before we leave?',
  e: 'Ayer volví a la librería de la esquina. ¿Te acuerdas de la señora que nos recomendaba libros cuando éramos pequeños?',
  f: 'Tu te souviens de la petite librairie près de la gare ? Je suis passée devant samedi. La lumière était allumée.',
  h: 'क्या तुम्हें स्टेशन के पास वाली किताबों की दुकान याद है? कल मैंने वहाँ रोशनी देखी। दुकान फिर से खुल गई है।',
};
const line = 'You read the whole book already?';
const surpriseText: Record<string, string> = {
  a: 'You came all this way?',
  b: 'You came all this way?',
  e: '¿Has venido desde tan lejos?',
  f: 'Tu es venu de si loin ?',
  h: 'तुम इतनी दूर से आए हो?',
};
function examples(voice: Voice): Record<string, object> {
  const text = surpriseText[voice[0]];
  return {
    'Three levels of surprise': {
      voice,
      effort: 0.18,
      warmth: 0.24,
      variance: 0,
      segments: [
        { text, surprise: 0 },
        { pauseMs: 410 },
        { text, surprise: 0.5 },
        { pauseMs: 410 },
        { text, surprise: 1 },
      ],
    },
    'Two readings': {
      text: 'I read the books you read.',
      words: [
        { index: 1, ipa: 'ɹid' },
        { index: 5, ipa: 'ɹɛd' },
      ],
    },
    'Pause and inhale': {
      voice: 'af_heart',
      segments: [
        { text: line, surprise: 0.32, warmth: 0.2, effort: -0.12 },
        { pauseMs: 420, inhaleMs: 250, breath: 0.65 },
        { text: 'I thought you were saving it for the flight.', warmth: 0.35 },
      ],
    },
    'Pitch and timing': {
      text: 'I know exactly.',
      words: [
        {
          index: 1,
          phonemes: [
            { index: 1, pitchHz: [180, 235, 170], durationMs: 300, loudnessDb: [0, 2, -2] },
          ],
        },
      ],
    },
    'Spanish stress': {
      language: 'es',
      segments: [
        { ipa: 'di papa.', words: [{ index: 1, stress: [{ vowel: 0, mark: 'strong' }] }] },
        { pauseMs: 340 },
        { ipa: 'di papa.', words: [{ index: 1, stress: [{ vowel: 1, mark: 'strong' }] }] },
      ],
    },
  };
}
type Word = {
  index: number;
  ipa?: string;
  stress?: { vowel: number; mark: string }[];
  durationMs?: number;
  pitchSt?: number;
  phonemes?: { index: number; durationMs?: number; pitchHz?: number; loudnessDb?: number }[];
};
type Plan = {
  words: { phones: string; vowels: string[]; phonemes: string[] }[];
  clauses: { from: number; to: number }[];
};
const controls: [string, string, number, number, number, string, string][] = [
  ['speed', 'Speed', 0.45, 2, 1, '×', 'Speaking rate'],
  ['pitchSt', 'Pitch', -8, 8, 0, ' st', 'Semitones above or below the natural melody'],
  ['loudnessDb', 'Loudness', -18, 6, 0, ' dB', 'Output gain'],
  ['conversation', 'Conversation', 0, 1, 0.45, '', 'Reading aloud to casual conversation'],
  ['intensity', 'Intensity', 0, 2, 1, '×', 'Scale all three emotions together'],
  ['surprise', 'Surprise', 0, 1, 0, '', 'Expected to astonished'],
  ['warmth', 'Warmth', -1, 1, 0, '', 'Cool to affectionate'],
  ['effort', 'Effort', -1, 1, 0, '', 'Restrained to forceful'],
];
const field =
  'min-w-0 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-base sm:text-sm';
const quiet = 'text-sm leading-5 text-neutral-600';
function wave(chunks: Float32Array[]) {
  const n = chunks.reduce((t, c) => t + c.length, 0),
    buf = new ArrayBuffer(44 + 2 * n),
    v = new DataView(buf);
  const str = (k: number, s: string) => {
    for (const c of s) v.setUint8(k++, c.charCodeAt(0));
  };
  const u = (k: number, x: number) => v.setUint32(k, x, true);
  str(0, 'RIFF');
  u(4, n * 2 + 36);
  str(8, 'WAVEfmt ');
  u(16, 16);
  u(20, 65537);
  u(24, 24000);
  u(28, 48000);
  u(32, 1048578);
  str(36, 'data');
  u(40, n * 2);
  let j = 44;
  for (const a of chunks)
    for (const x of a) {
      v.setInt16(j, Math.round(Math.min(1, Math.max(-1, x)) * 32767), true);
      j += 2;
    }
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
const tabs = ['Listen', 'Direct', 'Blind test'];
export default function Demo() {
  const [tab, setTab] = useState(0),
    [visited, setVisited] = useState(false);
  const [voice, setVoice] = useState<Voice>('af_heart'),
    [text, setText] = useState(samples.a),
    [script, setScript] = useState(line);
  const [on, setOn] = useState<Record<string, number>>({}),
    [words, setWords] = useState<Word[]>([]),
    [plan, setPlan] = useState<Plan>(),
    [index, select] = useState(0);
  const saved = useRef<Record<string, [string, string]>>({});
  const [pause, setPause] = useState(320),
    [breath, setBreath] = useState(0);
  const [code, setCode] = useState<string | null>(null),
    [ipa, asIPA] = useState(false);
  const [ready, loaded] = useState(false),
    [busy, pending] = useState(false),
    [error, fail] = useState(''),
    [url, setUrl] = useState(''),
    [stats, report] = useState('');
  const ctx = useRef<AudioContext | null>(null),
    worker = useRef<Worker | null>(null),
    current = useRef(0),
    sources = useRef<AudioBufferSourceNode[]>([]);
  const direct = tab === 1,
    demos = examples(voice),
    advanced = direct && code !== null;
  const lines = script
    .split('\n')
    .map(x => x.trim())
    .filter(Boolean);
  function request() {
    if (!direct) return { text, voice };
    if (code !== null) return JSON.parse(code);
    const speech = lines.map(t => ({ [ipa ? 'ipa' : 'text']: t }));
    if (lines.length < 2) return { ...speech[0], voice, ...on, words };
    return {
      voice,
      ...on,
      segments: speech.flatMap((v, i) => (i ? [{ pauseMs: pause, inhaleMs: breath }, v] : [v])),
    };
  }
  const cancel = useCallback(() => {
    current.current++;
    worker.current?.postMessage({ action: 'stop' });
    sources.current.forEach(src => {
      src.onended = null;
      src.stop();
    });
    sources.current = [];
    document.querySelectorAll<HTMLAudioElement>('audio[data-blog-audio]').forEach(a => a.pause());
    pending(false);
  }, []);
  // A rendered file belongs to one request. Editing the words, voice or
  // controls stops playback and clears the old recording and its timing.
  useEffect(() => {
    cancel();
    setUrl('');
    report('');
    fail('');
  }, [cancel, text, script, voice, words, ipa, on, pause, breath, code]);
  useEffect(
    () => () => {
      worker.current?.terminate();
      void ctx.current?.close();
    },
    [],
  );
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  function reset() {
    setWords([]);
    setPlan(undefined);
    select(0);
    fail('');
  }
  function update(w: Partial<Word>) {
    setWords(old => [
      ...old.filter(x => x.index !== index),
      { ...old.find(x => x.index === index), index, ...w },
    ]);
  }
  const w = words.find(x => x.index === index);
  async function run(inspect = false, compare = false) {
    cancel();
    const id = current.current;
    pending(true);
    fail('');
    report('');
    setUrl('');
    try {
      // Read the same line three times, keeping its voice, pronunciations
      // and timing controls. Hold variance and intensity fixed for comparison.
      const spec = compare
        ? {
            voice,
            ...on,
            variance: 0,
            intensity: 1,
            segments: [0, 0.5, 1].flatMap((surprise, i) => [
              ...(i ? [{ pauseMs: 410 }] : []),
              { [ipa ? 'ipa' : 'text']: lines[0], words, surprise },
            ]),
          }
        : request();
      if (!inspect) {
        ctx.current ??= new AudioContext();
        await ctx.current.resume();
      }
      if (id !== current.current) return;
      const thread = (worker.current ??= new Worker('/speak/web/worker.js', { type: 'module' }));
      const chunks: Float32Array[] = [];
      let cursor = 0,
        done = false;
      thread.onerror = () => {
        if (current.current === id) {
          fail(
            'Could not start the speech worker. Reload this page in a browser with WebAssembly SIMD.',
          );
          cancel();
          thread.terminate();
          worker.current = null;
        }
      };
      thread.onmessage = ({ data: d }) => {
        if (d.id !== id || current.current !== id) return;
        if (d.error) {
          fail(d.error);
          cancel();
          return;
        }
        loaded(true);
        if (d.plan) {
          setPlan(d.plan[0]);
          select(Math.min(index, d.plan[0].words.length - 1));
          pending(false);
          return;
        }
        if (d.pcm) {
          const c = ctx.current!;
          const buf = c.createBuffer(1, d.pcm.length, 24000);
          buf.copyToChannel(d.pcm, 0);
          chunks.push(d.pcm);
          const src = c.createBufferSource();
          src.buffer = buf;
          src.connect(c.destination);
          cursor = Math.max(c.currentTime + 0.025, cursor);
          src.start(cursor);
          cursor += buf.duration;
          sources.current.push(src);
          src.onended = () => {
            sources.current = sources.current.filter(x => x !== src);
            if (done && !sources.current.length) pending(false);
          };
        } else if (d.done) {
          done = true;
          setUrl(wave(chunks));
          report(
            (compare ? 'Surprise 0 → 0.5 → 1 · ' : '') +
              (d.samples / 24000).toFixed(1) +
              ' s of speech · ' +
              (d.first == null ? '' : Math.round(d.first) + ' ms to first audio · ') +
              (d.samples / 24 / d.elapsed).toFixed(1) +
              '× real time',
          );
          if (!sources.current.length) pending(false);
        }
      };
      thread.postMessage({
        id,
        action: inspect ? 'inspect' : direct ? 'score' : 'text',
        request: spec,
        compressed: true,
      });
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Could not speak this line.');
      pending(false);
    }
  }
  return (
    <div className="mx-auto my-7 max-w-3xl sm:my-10">
      <div className="mx-auto mb-5 flex w-fit gap-1 rounded-2xl bg-neutral-100 p-1">
        {tabs.map((name, i) => (
          <Button
            key={name}
            variant="ghost"
            aria-pressed={tab === i}
            className={
              'px-3 transition-transform active:scale-[97%] sm:px-6 ' +
              (tab === i ? 'bg-white text-black hover:bg-white' : 'text-neutral-600')
            }
            onClick={() => {
              if (tab === i) return;
              cancel();
              setTab(i);
              setUrl('');
              report('');
              fail('');
              if (i === 2) setVisited(true);
            }}
          >
            {name}
          </Button>
        ))}
      </div>
      <section className="rounded-3xl border border-neutral-200 bg-white">
        {visited && (
          <div hidden={tab !== 2}>
            <Blind />
          </div>
        )}
        {tab !== 2 && (
          <div className="space-y-5 p-4 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {advanced ? (
                <b className="font-medium">Speech request</b>
              ) : (
                <span className="relative inline-flex max-w-full items-center">
                  <select
                    aria-label="Voice and language"
                    className={
                      field +
                      ' max-w-full cursor-pointer appearance-none !pr-9 outline-offset-2 disabled:opacity-60'
                    }
                    value={voice}
                    onChange={e => {
                      const v = e.target.value as Voice;
                      if (v[0] !== voice[0]) {
                        saved.current[voice[0]] = [text, ipa ? samples[voice[0]] : script];
                        setText(saved.current[v[0]]?.[0] ?? samples[v[0]]);
                        setScript(
                          saved.current[v[0]]?.[1] ?? (v[0] === 'a' ? line : samples[v[0]]),
                        );
                        asIPA(false);
                      }
                      setVoice(v);
                      setOn({});
                      reset();
                    }}
                  >
                    {Object.entries(voices).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden
                    className="pointer-events-none absolute right-3 size-4"
                  />
                </span>
              )}
              {direct ? (
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setCode(advanced ? null : JSON.stringify(request(), null, 2));
                    fail('');
                  }}
                >
                  {advanced ? 'Back to controls' : 'Edit JSON'}
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  className="gap-2"
                  disabled={busy}
                  onClick={() => setText(samples[voice[0]])}
                >
                  <RotateCcw className="size-4" />
                  Reset
                </Button>
              )}
            </div>
            {advanced && (
              <div className="flex flex-wrap gap-2">
                {Object.keys(demos).map(k => (
                  <Button
                    key={k}
                    variant="outline"
                    size="sm"
                    onClick={() => setCode(JSON.stringify(demos[k], null, 2))}
                  >
                    {k}
                  </Button>
                ))}
              </div>
            )}
            <textarea
              aria-label={advanced ? 'Speech request' : ipa && direct ? 'IPA' : 'Text'}
              maxLength={advanced ? 32000 : 4000}
              value={advanced ? code! : direct ? script : text}
              onChange={e => {
                if (advanced) setCode(e.target.value);
                else if (direct) {
                  setScript(e.target.value);
                  reset();
                } else setText(e.target.value);
              }}
              className={
                'block w-full resize-y rounded-2xl border border-neutral-200 bg-neutral-50 p-4 outline-offset-2 focus:outline-sky-600 sm:p-5 ' +
                (advanced
                  ? 'min-h-72 font-mono text-sm/6'
                  : direct
                    ? 'min-h-28 text-lg/7'
                    : 'min-h-72 text-base/7 tracking-[-0.01em] sm:min-h-56 sm:text-xl/8')
              }
            />
            {direct && !advanced && (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <label>
                  <input
                    type="checkbox"
                    checked={ipa}
                    onChange={() => {
                      asIPA(!ipa);
                      reset();
                      setScript(
                        !ipa
                          ? (
                              {
                                a: 'həlˈoʊ',
                                b: 'həlˈəʊ',
                                h: 'nəməsteː',
                                f: 'bɔ̃ʒuʁ',
                                e: 'ˈola',
                              } as Record<string, string>
                            )[voice[0]]
                          : voice[0] === 'a'
                            ? line
                            : samples[voice[0]],
                      );
                    }}
                  />{' '}
                  IPA input
                </label>
                {lines.length === 1 ? (
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => run(true)}>
                    Direct a word <ArrowRight className="size-4" />
                  </Button>
                ) : null}
                <span className={quiet}>Start a new line to insert a pause.</span>
              </div>
            )}
            {direct && !advanced && lines.length > 1 && (
              <div className="flex flex-wrap gap-5 text-sm">
                <label>
                  Pause · {pause} ms
                  <input
                    aria-label="Pause"
                    className="block accent-[#3779B5]"
                    type="range"
                    min="100"
                    max="1500"
                    step="20"
                    value={pause}
                    onChange={e => {
                      setPause(+e.target.value);
                      setBreath(Math.min(breath, +e.target.value));
                    }}
                  />
                </label>
                <label>
                  Inhale · {breath ? breath + ' ms' : 'Off'}
                  <input
                    aria-label="Inhale"
                    type="range"
                    min="0"
                    step="10"
                    max={pause}
                    className="block accent-[#3779B5]"
                    value={breath}
                    onChange={e => setBreath(+e.target.value < 50 ? 0 : +e.target.value)}
                  />
                </label>
              </div>
            )}
            {direct && !advanced && plan && (
              <div className="space-y-3 rounded-2xl border p-4">
                <div className="flex flex-wrap gap-2">
                  {plan.words.map((word, i) => (
                    <Button
                      key={i}
                      size="sm"
                      variant={i === index ? 'default' : 'outline'}
                      onClick={() => select(i)}
                    >
                      {ipa
                        ? word.phones
                        : script.trim().split(/\s+/).length === plan.words.length
                          ? script.trim().split(/\s+/)[i]
                          : word.phones}
                      {words.some(x => x.index === i) ? ' •' : ''}
                    </Button>
                  ))}
                </div>
                <p className={quiet}>
                  Default pronunciation · {plan.words[index]?.phones} · Vowels{' '}
                  {plan.words[index]?.vowels.join(', ')}
                </p>
                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <label>
                    IPA override
                    <input
                      className={field + ' block w-full'}
                      placeholder="Automatic"
                      value={w?.ipa ?? ''}
                      onChange={e =>
                        update({
                          ipa: e.target.value || undefined,
                          phonemes: undefined,
                          stress: undefined,
                        })
                      }
                    />
                  </label>
                  <label>
                    Word length (ms)
                    <input
                      className={field + ' block w-full'}
                      type="number"
                      min="25"
                      step="25"
                      value={w?.durationMs ?? ''}
                      placeholder="Automatic"
                      onChange={e => update({ durationMs: +e.target.value || undefined })}
                    />
                  </label>
                  <label>
                    Stress
                    <span className="relative inline-flex w-full items-center">
                      <select
                        className={
                          field +
                          ' block w-full cursor-pointer appearance-none !pr-9 outline-offset-2'
                        }
                        value={w?.stress?.[0].mark ?? ''}
                        onChange={e =>
                          update({
                            stress: e.target.value
                              ? [{ mark: e.target.value, vowel: w?.stress?.[0].vowel ?? 0 }]
                              : undefined,
                          })
                        }
                      >
                        <option value="">Automatic</option>
                        <option value="dictionary">ˈ Dictionary</option>
                        <option value="mild">↟ Mild</option>
                        <option value="strong">↑ Strong</option>
                        <option value="preserve">⇧ Preserve vowel</option>
                      </select>
                      <ChevronDown
                        aria-hidden
                        className="pointer-events-none absolute right-3 size-4"
                      />
                    </span>
                  </label>
                  <label>
                    Vowel number
                    <input
                      className={field + ' block w-full'}
                      type="number"
                      min="1"
                      disabled={!w?.stress}
                      value={(w?.stress?.[0].vowel ?? 0) + 1}
                      onChange={e =>
                        update({
                          stress: [
                            { mark: w!.stress![0].mark, vowel: Math.max(0, +e.target.value - 1) },
                          ],
                        })
                      }
                    />
                  </label>
                </div>
                <details className="rounded-xl bg-neutral-50 px-3 py-2 text-sm">
                  <summary className="cursor-pointer font-medium">Individual sounds</summary>
                  {w?.ipa ? (
                    <p className="mt-2 text-neutral-600">
                      Choose “Direct a word” again to see the sounds in your IPA override.
                    </p>
                  ) : null}
                  <div className="mt-3 grid grid-cols-[1.35rem_repeat(3,minmax(0,1fr))] gap-2 text-xs text-neutral-600">
                    <span />
                    <span>Length (ms)</span>
                    <span>Pitch (Hz)</span>
                    <span>Gain (dB)</span>
                  </div>
                  {plan.words[index]?.phonemes.map((phone, k) => {
                    const ph = w?.phonemes?.find(x => x.index === k);
                    return (
                      <div
                        key={k}
                        className="mt-1 grid grid-cols-[1.35rem_repeat(3,minmax(0,1fr))] items-center gap-2"
                      >
                        <b>{phone}</b>
                        {(['durationMs', 'pitchHz', 'loudnessDb'] as const).map((key, col) => (
                          <input
                            key={key}
                            type="number"
                            className="w-full rounded-lg border bg-white px-1.5 py-2 text-sm"
                            aria-label={phone + ' ' + (k + 1) + ' ' + key}
                            min={[25, 45, -60][col]}
                            max={[60000, 800, 18][col]}
                            step={[25, 1, 0.5][col]}
                            placeholder="Auto"
                            value={ph?.[key] ?? ''}
                            onChange={e =>
                              update({
                                phonemes: [
                                  ...(w?.phonemes || []).filter(x => x.index !== k),
                                  {
                                    index: k,
                                    ...ph,
                                    [key]: e.target.value === '' ? undefined : +e.target.value,
                                  },
                                ],
                              })
                            }
                          />
                        ))}
                      </div>
                    );
                  })}
                </details>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setWords(words.filter(x => x.index !== index))}
                >
                  Reset word
                </Button>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <Button
                className="h-11 gap-2 px-6 transition-transform active:scale-[97%]"
                disabled={!busy && !(advanced ? code! : direct ? script : text).trim()}
                onClick={() => (busy ? cancel() : run())}
              >
                {busy ? (
                  <>
                    <Square className="size-4" fill="currentColor" />
                    Stop
                  </>
                ) : (
                  <>
                    <Play className="size-4" fill="currentColor" />
                    Speak
                  </>
                )}
              </Button>
              <div className="min-w-0 flex-1">
                {busy && !ready ? (
                  <span className="flex items-center gap-2 text-sm">
                    <Loader2 className="size-4 animate-spin" />
                    Loading…
                  </span>
                ) : url && !busy ? (
                  <AudioPlayer key={url} src={url} label="generated speech" />
                ) : (
                  <p className={quiet}>
                    {busy
                      ? 'Speaking…'
                      : ready
                        ? 'Ready on this device'
                        : (size / 1e6).toFixed(2) + ' MB on first use'}
                  </p>
                )}
              </div>
              {url && (
                <Button variant="outline" asChild>
                  <a aria-label="Download WAV" href={url} download="koel-speak.wav">
                    <Download className="size-4" />
                  </a>
                </Button>
              )}
            </div>
            <div aria-live="polite" className={quiet}>
              {error ? (
                <span role="alert" className="text-red-700">
                  {error}
                </span>
              ) : (
                stats || 'Your text stays in this browser.'
              )}
            </div>
            {advanced && (
              <p className={quiet}>
                Edit a complete request here. Indices start at zero. Use arrays for pitch and volume
                curves. Returning to the controls restores the form settings.
              </p>
            )}
            {direct && !advanced && (
              <div className="border-t pt-4">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-1">
                  <h2 className="mr-auto font-semibold">Delivery</h2>
                  {lines.length === 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1 px-2 text-sky-700"
                      disabled={busy}
                      onClick={() => run(false, true)}
                      title="Play this line with surprise at 0, 0.5 and 1"
                    >
                      <Play aria-hidden className="size-3.5" /> Compare surprise
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => setOn({})}>
                    Reset
                  </Button>
                </div>
                <div className="grid gap-x-7 gap-y-4 sm:grid-cols-2">
                  {controls.map(([k, name, min, max, start, unit, hint], i) => {
                    const auto = i >= 5 && on[k] === undefined;
                    return (
                      <div key={k}>
                        <div className="flex justify-between text-sm font-medium">
                          <label htmlFor={k}>{name}</label>
                          {i < 5 ? (
                            <span className="tabular-nums">
                              {(on[k] ?? start).toFixed(2)}
                              {unit}
                            </span>
                          ) : (
                            <button
                              type="button"
                              aria-label={
                                auto ? `Set ${name} to zero` : `Use automatic ${name.toLowerCase()}`
                              }
                              className="cursor-pointer text-sky-600"
                              onClick={() => {
                                const next = { ...on };
                                if (auto) next[k] = 0;
                                else delete next[k];
                                setOn(next);
                              }}
                            >
                              {auto ? 'Auto · Set to zero' : on[k].toFixed(2) + ' · Use Auto'}
                            </button>
                          )}
                        </div>
                        <input
                          className={
                            'mt-1 w-full cursor-pointer accent-[#3779B5] ' +
                            (auto ? 'opacity-50' : '')
                          }
                          id={k}
                          type="range"
                          value={on[k] ?? start}
                          min={min}
                          max={max}
                          step={i === 1 || i === 2 ? 0.25 : 0.05}
                          onChange={e => setOn({ ...on, [k]: +e.target.value })}
                        />
                        <p className="text-xs/5 text-neutral-600">{hint}</p>
                      </div>
                    );
                  })}
                </div>
                <details className="group mt-4 text-sm text-neutral-600">
                  <summary className="flex cursor-pointer items-center gap-2 font-medium text-black">
                    Fine control
                    <ChevronDown className="size-4 group-open:rotate-180" />
                  </summary>
                  <p className="mt-2">
                    Auto follows the text. Set a dimension to zero for a neutral reading on that
                    dimension, or move its slider to direct the voice. In Edit JSON you can compare
                    three levels of surprise, shape individual sounds, set a pitch curve in hertz or
                    semitones, and time each inhale.
                  </p>
                </details>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
