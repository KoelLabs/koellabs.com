'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  Check,
  Delete,
  Lightbulb,
  Shapes,
  Volume2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/base/button';
import puzzles from './puzzles.json';
import durations from './durations.json';
import PhonemeRegions, { confirmedPhonemes, describePhoneme } from './phoneme-regions';
import { scoreGuess, type LetterMark } from './word-feedback';

const media = '/blog/spectrograms/game';
const limit = 6;
const storageKey = 'koel-spectrogram-puzzle-v1';
const symbolsKey = 'koel-spectrogram-puzzle-symbols';
// Wordle's own tile colors.
const marks: Record<LetterMark, { color: string; label: string; Icon: typeof Check }> = {
  exact: { color: 'border-[#6aaa64] bg-[#6aaa64] text-white', label: 'In place', Icon: Check },
  present: {
    color: 'border-[#c9b458] bg-[#c9b458] text-white',
    label: 'Elsewhere',
    Icon: ArrowLeftRight,
  },
  absent: { color: 'border-[#787c7e] bg-[#787c7e] text-white', label: 'Absent', Icon: X },
};
const keyRows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const rank: Record<LetterMark, number> = { absent: 0, present: 1, exact: 2 };

type Round = { guesses: string[]; clues: number; revealed: boolean };
type Progress = { index: number; rounds: Record<string, Round> };
type Feedback = { message: string; screenReaderOnly?: boolean };
const emptyRound: Round = { guesses: [], clues: 0, revealed: false };
const initialProgress: Progress = { index: 0, rounds: {} };
const mel = (hz: number) => Math.log10(1 + hz / 700);

function isComplete(round: Round, answer: string) {
  return round.revealed || round.guesses.length >= limit || round.guesses.includes(answer);
}

export default function SpectrogramGame() {
  const [progress, setProgress] = useState<Progress>(initialProgress);
  const [ready, setReady] = useState(false);
  const [value, setValue] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  // Accessibility mode: marks each scored letter with a symbol as well as a color.
  const [symbols, setSymbols] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const submitting = useRef(false);
  const activePuzzle = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const section = useRef<HTMLElement>(null);
  const currentRow = useRef<HTMLLIElement>(null);
  const onScreen = useRef(false);
  const handleKey = useRef<(key: string) => void>(() => {});
  const puzzle = puzzles[progress.index];
  const duration = durations[puzzle.id as keyof typeof durations];
  const round = progress.rounds[puzzle.id] ?? emptyRound;
  const won = round.guesses.includes(puzzle.word);
  const solved = isComplete(round, puzzle.word);
  const labeledPhonemes = solved
    ? puzzle.phonemes
    : confirmedPhonemes(puzzle.phonemes, puzzle.word, round.guesses);

  useEffect(() => {
    let next: Progress = { index: Math.floor(Math.random() * puzzles.length), rounds: {} };
    try {
      const stored = JSON.parse(
        localStorage.getItem(storageKey) ?? 'null',
      ) as Partial<Progress> | null;
      if (
        stored &&
        typeof stored.index === 'number' &&
        Number.isInteger(stored.index) &&
        puzzles[stored.index]
      ) {
        const rounds: Progress['rounds'] = {};
        for (const { id } of puzzles) {
          const prior = stored.rounds?.[id];
          if (!prior || !Array.isArray(prior.guesses)) continue;
          rounds[id] = {
            guesses: prior.guesses
              .filter(guess => typeof guess === 'string' && /^[a-z]{5}$/.test(guess))
              .slice(0, limit),
            clues: prior.clues === 2 ? 2 : prior.clues === 1 ? 1 : 0,
            revealed: prior.revealed === true,
          };
        }
        next = { index: stored.index, rounds };
      }
    } catch {
      // The game works in memory when storage is unavailable.
    }
    try {
      setSymbols(localStorage.getItem(symbolsKey) === 'on');
    } catch {
      // Defaults to colors only.
    }
    activePuzzle.current = next.index;
    setProgress(next);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress));
    } catch {
      // Local persistence is optional.
    }
  }, [progress, ready]);

  // Letters typed anywhere on the page go to the board while the puzzle is on screen, as in Wordle.
  useEffect(() => {
    const element = section.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      onScreen.current = entry.isIntersecting;
    });
    observer.observe(element);
    const onKeyDown = (event: KeyboardEvent) => {
      if (!onScreen.current || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (event.key === 'Enter' && target.closest('button, a')) return;
      const key =
        event.key === 'Backspace' || event.key === 'Enter' ? event.key : event.key.toLowerCase();
      if (key !== 'Backspace' && key !== 'Enter' && !/^[a-z]$/.test(key)) return;
      event.preventDefault();
      handleKey.current(key);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      observer.disconnect();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!feedback || feedback.screenReaderOnly) return;
    const timer = setTimeout(() => setFeedback(null), 1800);
    return () => clearTimeout(timer);
  }, [feedback]);

  function reject(message: string) {
    setFeedback({ message });
    currentRow.current?.animate(
      [0, -6, 6, -6, 6, -4, 4, 0].map(x => ({ transform: `translateX(${x}px)` })),
      { duration: 400 },
    );
  }

  handleKey.current = key => {
    if (solved || !ready) return;
    if (key === 'Enter') return void submit();
    if (key === 'Backspace') return setValue(previous => previous.slice(0, -1));
    if (value.length >= 5) return;
    setValue(previous => (previous.length < 5 ? previous + key : previous));
    currentRow.current?.children[value.length]?.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }],
      { duration: 100 },
    );
  };

  const keyMarks: Record<string, LetterMark> = {};
  for (const guess of round.guesses) {
    scoreGuess(guess, puzzle.word).forEach((mark, index) => {
      const known = keyMarks[guess[index]];
      if (!known || rank[mark] > rank[known]) keyMarks[guess[index]] = mark;
    });
  }

  function updateRound(next: Round) {
    setProgress(previous => ({ ...previous, rounds: { ...previous.rounds, [puzzle.id]: next } }));
  }

  async function submit() {
    if (solved || !ready || submitting.current) return;
    const guess = value.toLowerCase();
    if (!/^[a-z]{5}$/.test(guess)) return reject('Not enough letters');
    if (round.guesses.includes(guess)) return reject('Already guessed');
    submitting.current = true;
    try {
      const { default: words } = await import('./guess-words.json');
      if (!words.includes(guess)) return reject('Not in word list');
    } catch {
      return reject('Word list didn’t load. Try again.');
    } finally {
      submitting.current = false;
    }
    if (activePuzzle.current !== progress.index) return;
    const result = scoreGuess(guess, puzzle.word);
    const newlyLabeled = confirmedPhonemes(puzzle.phonemes, puzzle.word, [...round.guesses, guess])
      .filter(region => !labeledPhonemes.includes(region))
      .map(region => describePhoneme(region, puzzle.word));
    setProgress(previous => {
      if (puzzles[previous.index].id !== puzzle.id) return previous;
      const active = previous.rounds[puzzle.id] ?? emptyRound;
      if (isComplete(active, puzzle.word) || active.guesses.includes(guess)) return previous;
      return {
        ...previous,
        rounds: {
          ...previous.rounds,
          [puzzle.id]: { ...active, guesses: [...active.guesses, guess] },
        },
      };
    });
    setValue('');
    setFeedback(
      guess === puzzle.word
        ? {
            message: 'Correct! The recording and explanation are unlocked.',
            screenReaderOnly: true,
          }
        : round.guesses.length + 1 === limit
          ? {
              message: 'Out of guesses. The recording and explanation are unlocked.',
              screenReaderOnly: true,
            }
          : {
              message:
                `${guess.toUpperCase()}. ${result.map((mark, index) => `${guess[index]}: ${marks[mark].label.toLowerCase()}`).join(', ')}.` +
                (newlyLabeled.length ? ` Labeled sounds: ${newlyLabeled.join('; ')}.` : ''),
              screenReaderOnly: true,
            },
    );
  }

  function nextPuzzle() {
    if (!solved || activePuzzle.current !== progress.index) return;
    const otherPuzzles = puzzles.map((_, index) => index).filter(index => index !== progress.index);
    const unfinished = otherPuzzles.filter(index => {
      const { id, word } = puzzles[index];
      return !isComplete(progress.rounds[id] ?? emptyRound, word);
    });
    const candidates = unfinished.length ? unfinished : otherPuzzles;
    const index = candidates[Math.floor(Math.random() * candidates.length)];

    activePuzzle.current = index;
    audio.current?.pause();
    setPlaying(false);
    setCursor(null);
    setValue('');
    setFeedback(null);
    setProgress(previous => ({
      index,
      rounds: unfinished.length ? previous.rounds : { [puzzle.id]: round },
    }));
    heading.current?.focus({ preventScroll: true });
  }

  function playWord() {
    if (!audio.current) return;
    if (playing) {
      audio.current.pause();
      return;
    }
    audio.current.currentTime = 0;
    void audio.current
      .play()
      .catch(() => setFeedback({ message: 'Audio could not play. Try again.' }));
  }

  const status = won
    ? `Solved in ${round.guesses.length}`
    : solved
      ? 'Revealed'
      : `${limit - round.guesses.length} ${limit - round.guesses.length === 1 ? 'guess' : 'guesses'} left`;
  const card = 'rounded-2xl border border-neutral-200 bg-white';

  return (
    <section
      ref={section}
      id="puzzle"
      aria-labelledby="spectrogram-game-heading"
      className="relative z-10 mt-16 flex scroll-mt-24 flex-col gap-2 rounded-3xl border border-neutral-200 bg-white p-2 font-sans"
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,0.7fr)] lg:grid-rows-[auto_1fr_auto]">
        <div
          className={`${card} flex flex-wrap items-center justify-between gap-x-3 gap-y-2 p-4 lg:col-start-2`}
        >
          <h2
            ref={heading}
            tabIndex={-1}
            id="spectrogram-game-heading"
            className="text-base font-medium tracking-[-0.03em] text-nowrap text-black outline-none sm:text-lg"
          >
            Spectrogram Puzzle
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-2 py-1.5 text-sm leading-4 font-medium tracking-tight text-nowrap text-black">
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{ backgroundColor: won ? '#154063' : solved ? 'black' : '#3779B5' }}
            />
            {ready ? status : `${limit} guesses left`}
          </span>
        </div>

        <figure
          className={`${card} flex min-w-0 flex-col justify-center p-4 sm:p-5 lg:col-start-1 lg:row-span-2 lg:row-start-1`}
        >
          <div className="relative pl-9">
            {[8000, 4000, 2000, 1000, 500, 0].map(frequency => (
              <span
                key={frequency}
                className="absolute left-0 -translate-y-1/2 text-[10px] text-neutral-500 tabular-nums"
                style={{ top: `${100 * (1 - mel(frequency) / mel(8000))}%` }}
              >
                {frequency.toLocaleString('en-US')}
              </span>
            ))}
            <div className="relative overflow-hidden rounded-xl ring-1 ring-neutral-200">
              {ready ? (
                <Image
                  unoptimized
                  priority
                  src={`${media}/${puzzle.id}.webp`}
                  width={768}
                  height={288}
                  alt="Mystery word spectrogram. Darker patches show stronger sound energy. Time runs left to right, with lower frequencies at the bottom."
                  className="block h-auto min-h-32 w-full"
                />
              ) : (
                <div className="aspect-[8/3] min-h-32 bg-white" aria-hidden="true" />
              )}
              {labeledPhonemes.length > 0 && (
                <PhonemeRegions regions={labeledPhonemes} word={puzzle.word} duration={duration} />
              )}
              {cursor !== null && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-[#154063] shadow-[0_0_0_1px_white]"
                  style={{ left: `${cursor * 100}%` }}
                />
              )}
            </div>
          </div>
          <figcaption className="mt-2 flex justify-between gap-2 pl-9 text-[10px] text-neutral-500 tabular-nums">
            <span>0.00 s</span>
            <span className="sr-only">
              Log-mel spectrogram. Frequency in hertz rises from bottom to top; time runs left to
              right.
            </span>
            <span>{ready && `${duration.toFixed(2)} s`}</span>
          </figcaption>
        </figure>

        <div
          className={`${card} relative flex min-w-0 flex-col justify-center p-4 sm:p-5 lg:col-start-2 lg:row-span-2`}
        >
          {feedback && !feedback.screenReaderOnly && (
            <p
              aria-hidden="true"
              className="absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-md bg-black px-3 py-2 text-sm font-semibold text-nowrap text-white"
            >
              {feedback.message}
            </p>
          )}
          <p role="status" className="sr-only">
            {feedback?.message}
          </p>
          <ol
            aria-label="Guess history"
            className="mx-auto grid w-full max-w-52 gap-1.5 sm:max-w-64"
          >
            {Array.from({ length: limit }, (_, row) => {
              const guess = round.guesses[row];
              const scores = guess ? scoreGuess(guess, puzzle.word) : null;
              const active = !solved && row === round.guesses.length;
              const letters = guess || (active ? value : '');
              return (
                <li
                  key={row}
                  ref={active ? currentRow : undefined}
                  className="grid grid-cols-5 gap-1.5"
                  aria-hidden={!guess}
                  aria-label={guess ? `Guess ${row + 1}` : undefined}
                >
                  {Array.from({ length: 5 }, (_, col) => {
                    const mark = scores?.[col];
                    return (
                      <span
                        key={col}
                        aria-label={mark ? `${letters[col]}: ${marks[mark].label}` : undefined}
                        className={`relative grid aspect-square place-items-center rounded-md border-2 text-xl font-bold uppercase sm:text-2xl ${
                          mark
                            ? marks[mark].color
                            : letters[col]
                              ? 'border-neutral-400 bg-white text-black'
                              : 'border-neutral-200 bg-white'
                        }`}
                      >
                        {letters[col]}
                        {symbols && mark && (
                          <MarkSymbol mark={mark} className="size-2 sm:size-3.5" />
                        )}
                      </span>
                    );
                  })}
                </li>
              );
            })}
          </ol>
          {!solved ? (
            <div
              aria-label="Keyboard"
              role="group"
              className="mx-auto mt-4 grid w-full max-w-md gap-1.5"
            >
              {keyRows.map((row, index) => (
                <div key={row} className="flex justify-center gap-1">
                  {index === 2 && (
                    <button
                      type="button"
                      onClick={() => handleKey.current('Enter')}
                      disabled={!ready}
                      className="h-10 flex-[1.5] sm:h-11 rounded-md bg-neutral-200 text-[10px] font-bold text-black uppercase hover:bg-neutral-300 sm:text-xs"
                    >
                      Enter
                    </button>
                  )}
                  {Array.from(row, letter => {
                    const mark = keyMarks[letter];
                    return (
                      <button
                        key={letter}
                        type="button"
                        onClick={() => handleKey.current(letter)}
                        disabled={!ready}
                        aria-label={mark ? `${letter}, ${marks[mark].label.toLowerCase()}` : letter}
                        className={`relative h-10 min-w-0 flex-1 rounded-md sm:h-11 text-sm font-bold uppercase ${
                          mark
                            ? marks[mark].color
                            : 'bg-neutral-200 text-black hover:bg-neutral-300'
                        }`}
                      >
                        {letter}
                        {symbols && mark && <MarkSymbol mark={mark} className="size-2.5" />}
                      </button>
                    );
                  })}
                  {index === 2 && (
                    <button
                      type="button"
                      onClick={() => handleKey.current('Backspace')}
                      disabled={!ready}
                      aria-label="Delete letter"
                      className="grid h-10 flex-[1.5] sm:h-11 place-items-center rounded-md bg-neutral-200 text-black hover:bg-neutral-300"
                    >
                      <Delete aria-hidden="true" className="size-5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <Button onClick={nextPuzzle} size="lg" className="mx-auto mt-4 w-full max-w-64">
              Next puzzle <ArrowRight aria-hidden="true" className="ml-1.5 size-4" />
            </Button>
          )}
        </div>
        <div
          className={`${card} p-4 text-[0.87rem] text-neutral-600 sm:p-5 lg:col-start-1 lg:row-start-3`}
        >
          {!solved ? (
            <>
              <p role="status">
                {round.clues === 0 ? (
                  <>
                    You have six tries to guess the word. Green letters are in the right spot, and
                    yellow letters belong somewhere else in the word. When all the letters for a
                    sound turn green, the spectrogram marks where that sound is.{' '}
                    {symbols
                      ? 'With symbols on, ✓ is the right spot, ↔ is somewhere else, and × is not in the word.'
                      : 'Show symbols marks each letter with a shape as well as a color.'}
                  </>
                ) : (
                  <>
                    {puzzle.clue}
                    {round.clues > 1 && <span className="text-black"> {puzzle.meaning}</span>}
                  </>
                )}
              </p>
              <div className="mt-3 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
                {round.clues < 2 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="max-sm:w-full max-sm:px-2"
                    disabled={!ready}
                    onClick={() => updateRound({ ...round, clues: round.clues + 1 })}
                  >
                    <Lightbulb aria-hidden="true" className="mr-1.5 size-3.5" />
                    {round.clues ? 'Meaning clue' : 'Visual clue'}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="max-sm:w-full max-sm:px-2"
                  disabled={!ready}
                  onClick={() => {
                    updateRound({ ...round, revealed: true });
                    setFeedback({
                      message: 'The recording and explanation are unlocked.',
                      screenReaderOnly: true,
                    });
                  }}
                >
                  Reveal answer
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className={
                    symbols
                      ? 'border-black bg-black text-white hover:bg-neutral-800 hover:text-white max-sm:w-full max-sm:px-2'
                      : 'max-sm:w-full max-sm:px-2'
                  }
                  size="sm"
                  onClick={() => {
                    const next = !symbols;
                    setSymbols(next);
                    try {
                      localStorage.setItem(symbolsKey, next ? 'on' : 'off');
                    } catch {
                      // The setting lasts for this visit only.
                    }
                  }}
                >
                  <Shapes aria-hidden="true" className="mr-1.5 size-3.5" />
                  {symbols ? 'Hide symbols' : 'Show symbols'}
                </Button>
                <a
                  href="#spectrogram-lessons"
                  className="inline-flex items-center gap-1 justify-self-end text-sm font-medium text-sky-600 hover:underline max-sm:col-span-2 sm:ml-auto"
                >
                  Learn to read it <ArrowDown aria-hidden="true" className="size-3.5" />
                </a>
              </div>
            </>
          ) : (
            <>
              <p className="text-lg font-medium tracking-[-0.015em] text-black">
                {puzzle.word} <span className="font-normal text-neutral-500">/{puzzle.ipa}/</span>
              </p>
              <p className="mt-1">{puzzle.reading}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={playWord}>
                <Volume2 aria-hidden="true" className="mr-1.5 size-3.5" />
                {playing ? 'Pause recording' : 'Play recording'}
              </Button>
              <audio
                key={puzzle.id}
                ref={audio}
                preload="none"
                src={`${media}/${puzzle.id}.mp3`}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => {
                  setPlaying(false);
                  setCursor(null);
                }}
                onTimeUpdate={event => {
                  if (!event.currentTarget.ended)
                    setCursor(Math.min(1, event.currentTarget.currentTime / duration));
                }}
              />
            </>
          )}
        </div>
      </div>
    </section>
  );
}

// A small corner symbol so a letter's result does not depend on color alone.
function MarkSymbol({ mark, className }: { mark: LetterMark; className: string }) {
  const { Icon } = marks[mark];
  return (
    <Icon
      aria-hidden="true"
      strokeWidth={3}
      className={`pointer-events-none absolute top-[3px] right-[3px] ${className}`}
    />
  );
}
