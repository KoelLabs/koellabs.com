import type { Metadata } from '../posts';
import { sourceSerif } from '@/app/fonts';
import { Button } from '@/components/ui/base/button';
import BlogBody from '../blog-components/body';
import BlogHeading from '../blog-components/heading';
import BlogDecorations from '../blog-components/decorations';
import SpectrogramGame from '../spectrogram/game';
import LessonLab from '../spectrogram/lesson-lab';
import SpellingExplorer from '../spectrogram/spelling-explorer';
import { lessons } from '../spectrogram/lessons';
import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react';

export const metadata: Metadata = {
  title: 'How to Read Speech in a Spectrogram',
  slug: 'reading-speech-spectrograms',
  date: '2026-12-01T00:00:00-08:00',
  published: true,
  image: '/blog/spectrograms/cover.webp',
  summary:
    'Guess the word from its log-mel spectrogram. Twelve interactive lessons show how to identify speech sounds, connect them to English spellings, and find words in sentences.',
  category: 'Tutorial',
  tags: [],
};

export default function PostBody() {
  return (
    <BlogBody compactTop>
      <BlogHeading category={metadata.category} title={metadata.title} dateISO={metadata.date} />
      <div className="relative z-10 mt-8 sm:mt-10">
        <SpectrogramGame />
        <p className="mt-3 px-2 text-sm text-neutral-600">
          Inspired by{' '}
          <a
            href="https://nascl.rc.nau.edu/gramle/"
            className="font-medium text-sky-800 underline-offset-2 hover:underline"
          >
            Gramle
          </a>{' '}
          from Northern Arizona University.
        </p>
      </div>
      <div className="relative mx-auto mt-12 max-w-3xl">
        <BlogDecorations />
        <div
          className={`relative text-lg leading-relaxed tracking-[-0.01em] text-neutral-900 ${sourceSerif.className}`}
        >
          <section
            id="spectrogram-lessons"
            aria-labelledby="guide-heading"
            className="scroll-mt-28"
          >
            <h2
              id="guide-heading"
              className="mb-4 font-sans text-3xl font-semibold leading-tight tracking-tight"
            >
              Learn to read the puzzle
            </h2>
            <div className="space-y-4">
              <p>
                A spectrogram shows how sound changes during a recording. Read from left to right to
                follow the word in time. Height shows frequency, or how fast a vibration repeats.
                Low frequencies sit at the bottom and high frequencies sit at the top. Darker blue
                means more energy at that time and frequency. A dark band that runs across the plot
                shows energy that lasts. A thin vertical mark can show a brief sound.
              </p>
              <p>
                The plot lets you compare details that pass quickly when you listen. A linguist can
                compare how two speakers pronounce a vowel. Someone labeling recordings for a speech
                model can check where a consonant begins. A speech-language pathologist can use the
                plot to measure timing or examine voice quality alongside other assessment findings.
              </p>
              <p>
                First, learn how a recording becomes a spectrogram. Then use the plot to identify
                vowels and consonants, propose spellings, and locate words in sentences.
              </p>
            </div>
            <nav
              aria-label="Jump to a lesson"
              className="my-8 rounded-2xl border border-neutral-200 bg-white p-4 font-sans shadow-sm sm:p-5"
            >
              <h3 className="mb-2 text-base font-semibold">Jump to a lesson</h3>
              <ol className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
                {lessons.map((lesson, index) => (
                  <li key={lesson.id}>
                    <a
                      href={`#${lesson.id}`}
                      className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm text-slate-800 hover:bg-sky-50 hover:text-sky-900 focus-visible:outline-2 focus-visible:outline-sky-600"
                    >
                      <span
                        aria-hidden="true"
                        className="w-6 shrink-0 text-xs tabular-nums text-slate-500"
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span>{lesson.title}</span>
                      <ChevronRight aria-hidden="true" className="ml-auto size-3.5 text-sky-700" />
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </section>

          {lessons.map((lesson, index) => (
            <section
              key={lesson.id}
              id={lesson.id}
              aria-labelledby={`${lesson.id}-heading`}
              className="mt-12 scroll-mt-28 border-t border-neutral-200 pt-8"
            >
              <h2
                id={`${lesson.id}-heading`}
                className="mb-4 flex items-baseline gap-3 font-sans text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                <span className="shrink-0 text-sm font-medium tabular-nums text-sky-800">
                  {String(index + 1).padStart(2, '0')}
                </span>
                {lesson.title}
              </h2>
              <div className="space-y-4">{lesson.body}</div>
              <p className="mt-5 flex items-start gap-2 text-sm leading-relaxed text-sky-950">
                <ArrowDown className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span className="font-sans">
                  <strong>Try it.</strong> {lesson.tryIt}
                </span>
              </p>
              {lesson.id === 'sound-to-spelling' ? (
                <SpellingExplorer />
              ) : (
                <LessonLab id={lesson.id} last={index === lessons.length - 1} />
              )}
              <details className="mt-4 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm leading-relaxed text-neutral-700 transition-colors hover:bg-neutral-50">
                <summary className="cursor-pointer rounded-sm font-sans font-medium text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3779b5]">
                  A closer look
                </summary>
                <div className="mt-2">{lesson.detail}</div>
              </details>
            </section>
          ))}

          <section
            aria-labelledby="routine-heading"
            className="mt-12 rounded-3xl border border-sky-100 bg-sky-50/80 p-5 sm:p-7"
          >
            <h2
              id="routine-heading"
              className="mb-3 font-sans text-2xl font-semibold tracking-tight"
            >
              A reading routine for your next puzzle
            </h2>
            <ol className="list-decimal space-y-2 pl-6">
              <li>
                <strong>Find the vowels.</strong> Look for bands that last. Check their height and
                whether they move during the vowel.
              </li>
              <li>
                <strong>Check the consonants.</strong> Look for gaps, bursts, or hisses on either
                side of each vowel. Check how the vowel bands move into and out of those sounds.
              </li>
              <li>
                <strong>Test a spelling.</strong> Choose a five-letter word with the sounds you
                found. Say it and check that the sounds occur in the order you see in the plot.
              </li>
              <li>
                <strong>Check the answer.</strong> Play the revealed recording and follow the
                cursor. Compare the sounds you hear with the regions you identified.
              </li>
            </ol>
            <Button asChild variant="outline" className="mt-5 font-sans">
              <a href="#puzzle">
                Back to the puzzle <ArrowUp aria-hidden="true" className="ml-1.5 size-4" />
              </a>
            </Button>
          </section>
          <p className="mt-8 text-sm leading-relaxed text-neutral-600">
            For more listening and pronunciation examples, explore the{' '}
            <a
              href="https://slayspeech.com/sounds"
              className="text-sky-800 underline-offset-2 hover:underline"
            >
              Slay Speech sound library
            </a>
            .
          </p>
        </div>
      </div>
    </BlogBody>
  );
}
