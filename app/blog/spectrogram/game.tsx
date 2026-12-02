'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowRight, AudioLines, Lightbulb, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/base/button';
import puzzles from './puzzles.json';
import durations from './durations.json';
import palette from './palette.json';
import PhonemeRegions, { confirmedPhonemes, describePhoneme } from './phoneme-regions';
import { scoreGuess, type LetterMark } from './word-feedback';

const media = '/blog/spectrograms/game';
const energyGradient = `linear-gradient(to right, ${palette.map(color => `rgb(${color.join(', ')})`).join(', ')})`;
const limit = 6;
const storageKey = 'koel-spectrogram-puzzle-v1';
const marks: Record<LetterMark, { color: string; label: string; icon: string }> = {
  exact: {
    color: 'border-emerald-200 bg-emerald-100 text-emerald-950',
    label: 'In place',
    icon: '✓',
  },
  present: { color: 'border-amber-200 bg-amber-100 text-amber-950', label: 'Elsewhere', icon: '↔' },
  absent: { color: 'border-slate-200 bg-slate-100 text-slate-700', label: 'Absent', icon: '·' },
};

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
  const audio = useRef<HTMLAudioElement>(null);
  const submitting = useRef(false);
  const activePuzzle = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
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

  function updateRound(next: Round) {
    setProgress(previous => ({ ...previous, rounds: { ...previous.rounds, [puzzle.id]: next } }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (solved || !ready || submitting.current) return;
    const guess = value.toLowerCase();
    if (!/^[a-z]{5}$/.test(guess)) return setFeedback({ message: 'Enter five letters.' });
    if (round.guesses.includes(guess))
      return setFeedback({ message: 'You already tried that word.' });
    submitting.current = true;
    try {
      const { default: words } = await import('./guess-words.json');
      if (!words.includes(guess))
        return setFeedback({
          message: 'That word is outside this puzzle’s word list. Try another.',
        });
    } catch {
      return setFeedback({ message: 'The word list could not load. Try submitting again.' });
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
        ? { message: 'Correct! The recording and explanation are unlocked.' }
        : round.guesses.length + 1 === limit
          ? { message: 'Out of guesses. The recording and explanation are unlocked.' }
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

  return (
    <section
      id="puzzle"
      aria-labelledby="spectrogram-game-heading"
      className="scroll-mt-24 rounded-3xl border border-neutral-200 bg-white p-2 shadow-xs"
    >
      <div className="rounded-2xl border border-neutral-200 bg-white">
        <div className="flex items-center gap-3 border-b border-neutral-200 px-4 py-4 sm:px-7">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf5fc] text-[#154063]">
            <AudioLines aria-hidden="true" size={21} />
          </span>
          <div>
            <h2
              ref={heading}
              tabIndex={-1}
              id="spectrogram-game-heading"
              className="text-xl font-semibold tracking-tight text-slate-950"
            >
              The spectrogram puzzle
            </h2>
            <p className="text-sm text-slate-600">
              Use the spectrogram to guess a five-letter word.
            </p>
          </div>
        </div>
        <div className="grid gap-6 p-4 sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(17rem,.63fr)] lg:gap-8">
          <div className="min-w-0">
            <figure>
              <figcaption className="mb-3 flex flex-wrap justify-between gap-1 text-xs font-medium text-slate-700">
                <span>Log-mel spectrogram</span>
                <span>Frequency (Hz) ↑</span>
              </figcaption>
              <div className="relative pl-9">
                {[8000, 4000, 2000, 1000, 500, 0].map(frequency => (
                  <span
                    key={frequency}
                    className="absolute left-0 -translate-y-1/2 text-[10px] tabular-nums text-slate-600"
                    style={{ top: `${100 * (1 - mel(frequency) / mel(8000))}%` }}
                  >
                    {frequency.toLocaleString('en-US')}
                  </span>
                ))}
                <div className="relative overflow-hidden rounded-lg ring-1 ring-neutral-200">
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
                    <PhonemeRegions
                      regions={labeledPhonemes}
                      word={puzzle.word}
                      duration={duration}
                    />
                  )}
                  {cursor !== null && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-amber-500 shadow-[0_0_0_1px_white]"
                      style={{ left: `${cursor * 100}%` }}
                    />
                  )}
                </div>
              </div>
              <div className="mt-2 flex justify-between gap-2 pl-9 text-[11px] tabular-nums text-slate-600">
                <span>0.00 s</span>
                <span>Time →</span>
                <span>{ready && `${duration.toFixed(2)} s`}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-end gap-2 text-[11px] text-slate-600">
                <span>−65 dB</span>
                <span
                  aria-hidden="true"
                  className="h-2 w-20 rounded-full border border-slate-200"
                  style={{ backgroundImage: energyGradient }}
                />
                <span>0 dB · peak</span>
              </div>
            </figure>
            {!solved ? (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {round.clues < 2 && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!ready}
                      onClick={() => updateRound({ ...round, clues: round.clues + 1 })}
                    >
                      <Lightbulb aria-hidden="true" className="mr-1.5 size-4" />
                      {round.clues ? 'Get a meaning clue' : 'Get a visual clue'}
                    </Button>
                  )}
                  <a
                    href="#spectrogram-lessons"
                    className="inline-flex items-center gap-1 rounded-xl px-2 py-2 text-sm font-medium text-sky-800 hover:underline"
                  >
                    Learn to read it <ArrowDown aria-hidden="true" size={14} />
                  </a>
                </div>
                {round.clues > 0 && (
                  <div
                    className="space-y-1 border-l-2 border-sky-200 pl-3 text-sm leading-relaxed text-slate-800"
                    role="status"
                  >
                    <p>{puzzle.clue}</p>
                    {round.clues > 1 && (
                      <p>
                        <strong>Meaning:</strong> {puzzle.meaning}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 border-l-2 border-sky-200 pl-3 text-sm leading-relaxed text-slate-800">
                <p className="text-base font-semibold text-slate-950">
                  {puzzle.word}{' '}
                  <span className="ml-1 font-normal text-sky-800">/{puzzle.ipa}/</span>
                </p>
                <p className="my-2">{puzzle.reading}</p>
                <Button variant="outline" onClick={playWord}>
                  <Volume2 aria-hidden="true" className="mr-1.5 size-4" />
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
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="mx-auto max-w-72">
              <p className="mb-3 text-center text-xs font-medium text-slate-600">
                {won
                  ? `Solved in ${round.guesses.length} of ${limit}`
                  : solved
                    ? 'Answer revealed'
                    : `${limit - round.guesses.length} guesses left`}
              </p>
              <ol aria-label="Guess history" className="grid gap-1.5">
                {Array.from({ length: limit }, (_, row) => {
                  const guess = round.guesses[row];
                  const scores = guess ? scoreGuess(guess, puzzle.word) : null;
                  const letters = guess || (!solved && row === round.guesses.length ? value : '');
                  return (
                    <li
                      key={row}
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
                            className={`relative grid h-9 place-items-center rounded-lg border text-base font-semibold uppercase sm:h-10 ${mark ? marks[mark].color : 'border-neutral-200 bg-neutral-50 text-neutral-950'}`}
                          >
                            {letters[col]}
                            {mark && (
                              <span
                                aria-hidden="true"
                                className="absolute bottom-0.5 right-1 text-[9px] leading-none"
                              >
                                {marks[mark].icon}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </li>
                  );
                })}
              </ol>
              {!solved ? (
                <form onSubmit={submit} className="mt-3 flex gap-2">
                  <input
                    value={value}
                    onChange={event =>
                      setValue(event.target.value.replace(/[^a-z]/gi, '').slice(0, 5))
                    }
                    placeholder="Five letters"
                    aria-label="Your five-letter guess"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="go"
                    className="h-10 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-950 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-sky-600"
                  />
                  <Button type="submit" className="h-10" disabled={!ready}>
                    Guess
                  </Button>
                </form>
              ) : (
                <Button onClick={nextPuzzle} className="mt-3 h-10 w-full">
                  Next puzzle <ArrowRight aria-hidden="true" className="ml-1.5 size-4" />
                </Button>
              )}
              <p
                role="status"
                className={
                  feedback && !feedback.screenReaderOnly
                    ? 'mt-2 text-xs leading-normal text-slate-700'
                    : 'sr-only'
                }
              >
                {feedback?.message}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-1 text-[10px] font-medium">
                {Object.values(marks).map(mark => (
                  <span
                    key={mark.label}
                    className={`rounded-md border px-1.5 py-0.5 ${mark.color}`}
                  >
                    <span aria-hidden="true">{mark.icon} </span>
                    {mark.label}
                  </span>
                ))}
              </div>
              {!solved && (
                <button
                  type="button"
                  disabled={!ready}
                  className="mx-auto mt-3 block rounded px-2 py-1 text-xs text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-slate-950"
                  onClick={() => {
                    updateRound({ ...round, revealed: true });
                    setFeedback({ message: 'The recording and explanation are unlocked.' });
                  }}
                >
                  Reveal answer
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
