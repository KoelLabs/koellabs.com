'use client';

import { useState, type PointerEvent } from 'react';
import { Pencil, Play, Square, ChevronDown } from 'lucide-react';
import styles from './stamp.module.css';
import SiteImage from '@/components/site-image';
import { Button } from '@/components/ui/base/button';
import { useStamp } from './use-stamp';

const examples = [
  {
    word: 'Berlin',
    text: 'One for Berlin.',
    readings: [
      ['ber·LIN', 'Germany', 'B ER0 L IH1 N'],
      ['BER·lin', 'Ohio', 'B ER1 L IH0 N'],
    ],
  },
  {
    word: 'Milan',
    text: 'One for Milan.',
    readings: [
      ['mih·LAHN', 'Italy', 'M IH0 L AA1 N'],
      ['MY·lən', 'Ohio', 'M AY1 L AX0 N'],
    ],
  },
  {
    word: 'Lima',
    text: 'One for Lima.',
    readings: [
      ['LEE·muh', 'Peru', 'L IY1 M AX0'],
      ['LYE·muh', 'Ohio', 'L AY1 M AX0'],
    ],
  },
  {
    word: 'Address',
    text: 'Please say address again.',
    readings: [
      ['AD·dress', 'First syllable', 'AH1 D R EH0 S'],
      ['ad·DRESS', 'Second syllable', 'AX0 D R EH1 S'],
    ],
  },
];

const voices = ['Yamato', 'Mio', 'Heart', 'Michael'];
const tabs = [...examples.map(example => example.word), 'Write'];
const press = 'transition-transform active:scale-[97%]';

function wordPattern(word: string) {
  return new RegExp(`\\b${word}\\b(?!['’]s)`, 'gi');
}

function Stamp({ engine }: { engine: ReturnType<typeof useStamp> }) {
  const [pixel, setPixel] = useState<{ x: number; y: number; color: string; bits: string }>();
  function inspect(event: PointerEvent<SVGSVGElement>) {
    const rgba = engine.pixels.current;
    const screen = event.currentTarget.getScreenCTM();
    if (!rgba || !screen) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(screen.inverse());
    const x = Math.floor(point.x),
      y = Math.floor(point.y);
    if (x < 0 || y < 0 || x >= 750 || y >= 750) return;
    const offset = 4 * (750 * y + x);
    const [r, g, b] = rgba.slice(offset, offset + 3);
    const bits = (value: number, size: number) => value.toString(2).padStart(8, '0').slice(-size);
    setPixel({
      x,
      y,
      color: `rgb(${r}, ${g}, ${b})`,
      bits: `${bits(r, 3)} ${bits(g, 3)} ${bits(b, 2)}`,
    });
  }
  return (
    <div className="flex flex-col items-center justify-center gap-5 rounded-2xl bg-neutral-100 px-2 pt-6 pb-3 sm:gap-7 sm:pt-9 sm:pb-5">
      <div
        ref={engine.stamp}
        className={`${styles.perforated} relative w-40 -rotate-[4deg] select-none sm:w-64 lg:w-[300px]`}
      >
        <SiteImage
          src="/demos/koel-post/stamp.png"
          alt="Koel Post stamp with a blue koel, a red sun and Mount Fuji"
          width={750}
          height={750}
          priority
          draggable={false}
        />
        <svg
          className="absolute inset-0 size-full cursor-crosshair"
          aria-hidden
          viewBox="0 0 750 750"
          onPointerMove={inspect}
          onPointerDown={inspect}
          onPointerLeave={event => {
            if (event.pointerType === 'mouse') setPixel(undefined);
          }}
        >
          <g
            ref={engine.waves}
            opacity={0}
            stroke="#fff9e6"
            fill="none"
            strokeWidth={8}
            strokeLinecap="round"
          >
            <path d="M607 183q10 17 0 34M626 167q20 33 0 66M645 151q30 49 0 98" />
          </g>
          {pixel && (
            <circle cx={pixel.x} cy={pixel.y} r={12} stroke="white" strokeWidth={4} fill="none" />
          )}
        </svg>
      </div>
      <div className="flex h-5 items-center gap-2 text-xs tracking-[0.01em] text-neutral-600">
        {pixel ? (
          <>
            <span
              className="size-3 rounded-sm border border-black/10"
              style={{ background: pixel.color }}
            />
            <span className="font-mono">
              ({pixel.x}, {pixel.y})
            </span>
            <span>→</span> <span className="font-mono text-black">{pixel.bits}</span>
          </>
        ) : (
          <>Tap the stamp to inspect a pixel</>
        )}
      </div>
    </div>
  );
}

export default function TalkingStamp() {
  const engine = useStamp();
  const [tab, setTab] = useState(0);
  const [voice, setVoice] = useState(2);
  const [text, setText] = useState('This stamp can talk.');
  const writing = tab === examples.length;
  // Match whole words just as the model does. Keep possessives and mixed-language input native.
  const example = writing
    ? voice >= 2 && !/[ぁ-ヿ々\p{Script=Han}]/u.test(text)
      ? examples.find(({ word }) => wordPattern(word).test(text))
      : undefined
    : examples[tab];
  const ready = engine.state === 'ready';

  function changeVoice(next: number) {
    engine.stop();
    if (next < 2 && text === 'This stamp can talk.') setText('この切手は話せます。');
    if (next >= 2 && text === 'この切手は話せます。') setText('This stamp can talk.');
    setVoice(next);
  }

  return (
    <section
      aria-label="Talking stamp"
      className="mt-6 mb-4 grid gap-2 rounded-3xl border border-neutral-200 bg-white p-2 md:grid-cols-[0.95fr_1.05fr] sm:mt-9"
    >
      <Stamp engine={engine} />
      <div className="flex min-w-0 flex-col justify-center gap-5 px-2 py-3 sm:gap-7 sm:px-6 sm:py-6">
        <div
          role="group"
          aria-label="Example"
          className="flex items-center justify-between gap-0.5 rounded-[14px] bg-neutral-100 p-1"
        >
          {tabs.map((word, i) => (
            <Button
              key={word}
              aria-pressed={tab === i}
              size="sm"
              variant={tab === i ? 'default' : 'ghost'}
              className={`h-9 grow px-0.5 text-xs min-[380px]:px-1 sm:px-2 sm:text-sm ${press}`}
              onClick={() => {
                engine.stop();
                setTab(i);
                if (examples[i] && voice < 2) changeVoice(2);
              }}
            >
              {i === examples.length && <Pencil aria-hidden className="mr-1 size-3" />}
              {word}
            </Button>
          ))}
        </div>
        {writing && (
          <div>
            <label className="text-sm font-medium" htmlFor="stamp-text">
              Write your own sentence
            </label>
            <textarea
              id="stamp-text"
              maxLength={135}
              rows={2}
              lang={voice < 2 ? 'ja' : 'en'}
              spellCheck={false}
              value={text}
              className="mt-1.5 block w-full resize-none rounded-xl border border-neutral-200 p-3 text-base"
              onChange={e => {
                engine.stop();
                setText(e.target.value);
              }}
            />
          </div>
        )}
        {example && (
          <div>
            {!writing && (
              <h2 className="mb-4 text-center text-xl font-semibold tracking-tight sm:mb-6 sm:text-2xl">
                “{example.text}”
              </h2>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              {example.readings.map(([label, place, phones], i) => {
                const playing = engine.active === i;
                const Icon = playing ? Square : Play;
                return (
                  <Button
                    key={label}
                    disabled={!ready}
                    variant="outline"
                    aria-label={`${playing ? 'Stop' : 'Play'} ${label}, ${place}`}
                    className={`h-auto max-[360px]:flex-col justify-start gap-1.5 px-2 py-3 min-[380px]:gap-2 min-[380px]:px-3 sm:py-4 lg:gap-3 lg:px-5 ${press} ${playing ? 'border-[#3779B5] bg-neutral-50' : ''}`}
                    onClick={() =>
                      engine.play(i, {
                        voice,
                        // Mixed capitals cause the English reader to split a word.
                        text: writing
                          ? text.trim().replace(wordPattern(example.word), example.word)
                          : example.text,
                        target: example.word.toLowerCase(),
                        phones,
                      })
                    }
                  >
                    <span className="flex size-7 min-[380px]:size-8 shrink-0 items-center justify-center rounded-full bg-[#154063] text-white sm:size-9">
                      <Icon aria-hidden className="size-3.5 fill-current" />
                    </span>
                    <span className="flex flex-col items-start max-[360px]:items-center">
                      <span className="text-base font-semibold tracking-tight sm:text-lg">
                        {label}
                      </span>
                      <span className="text-xs font-normal text-neutral-600 lg:text-sm">
                        {place}
                      </span>
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <label className="relative flex items-center gap-2 text-sm text-neutral-600">
            <span className="max-[360px]:sr-only">Voice</span>
            <select
              value={voice}
              onChange={e => changeVoice(Number(e.target.value))}
              className="cursor-pointer appearance-none rounded-xl border border-neutral-200 bg-white py-2 pr-8 pl-3 text-sm font-medium text-black"
            >
              {voices.map(
                (name, i) =>
                  (writing || i >= 2) && (
                    <option key={name} value={i}>
                      {name} · {i >= 2 ? 'EN' : 'JA'}
                    </option>
                  ),
              )}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 size-4" />
          </label>
          {!example ? (
            <Button
              className={press}
              disabled={!ready || !text.trim()}
              onClick={() => engine.play(0, { voice, text: text.trim() })}
            >
              {engine.active === 0 ? (
                <Square className="mr-2 size-3 fill-current" aria-hidden />
              ) : (
                <Play className="mr-2 size-3 fill-current" aria-hidden />
              )}
              {engine.active === 0 ? 'Stop' : 'Speak'}
            </Button>
          ) : (
            <span className="flex items-center gap-1.5 text-xs text-neutral-600" role="status">
              <span
                className={`size-1.5 rounded-full ${ready ? 'bg-[#3779B5]' : 'bg-neutral-300'}`}
              />
              {ready
                ? 'Model verified'
                : engine.state === 'failed'
                  ? 'Unavailable'
                  : 'Reading pixels…'}
            </span>
          )}
        </div>
        {engine.state === 'failed' ? (
          <p role="alert" className="text-sm text-neutral-600">
            Couldn’t read the original stamp.{' '}
            <button
              className="text-sky-600 hover:underline"
              onClick={() => window.location.reload()}
            >
              Reload the demo
            </button>
          </p>
        ) : (
          engine.error && (
            <p role="alert" className="text-sm text-neutral-600">
              {engine.error}
            </p>
          )
        )}
      </div>
    </section>
  );
}
