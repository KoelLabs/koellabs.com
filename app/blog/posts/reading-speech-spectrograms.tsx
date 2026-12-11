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
import { ArrowUp } from 'lucide-react';

export const metadata: Metadata = {
  title: 'How to Read Speech in a Spectrogram',
  slug: 'reading-speech-spectrograms',
  date: '2026-12-01T00:00:00-08:00',
  published: true,
  image: '/blog/spectrograms/cover.webp',
  imagePosition: 'center',
  socialImage: '/blog/spectrograms/og.jpg',
  summary:
    'Guess a five-letter word from its log-mel spectrogram. Twelve interactive lessons explain how a recording becomes a plot and how to read its vowels and consonants. Later lessons connect those sounds to English spellings and find words in sentences. Play each recording to check your reading.',
  category: 'Tutorial',
  tags: [],
};

const linkClass = 'text-sky-600 hover:underline';
// Breaks a figure out of the text column to the full width of the puzzle card.
const wideFigure = 'lg:mx-[calc((48rem_-_min(100vw_-_4rem,68rem))/2)]';

export default function PostBody() {
  return (
    <BlogBody>
      <BlogHeading
        category={metadata.category}
        title={metadata.title}
        dateISO={metadata.date}
        maxWidth="4xl"
      />
      <SpectrogramGame />
      <p className="relative z-10 mt-3 px-2 font-sans text-sm/6 text-neutral-500">
        Inspired by{' '}
        <a href="https://nascl.rc.nau.edu/gramle/" className={linkClass}>
          Gramle
        </a>{' '}
        from Northern Arizona University.
      </p>
      <div className="relative mx-auto mt-12 max-w-3xl">
        <BlogDecorations />
        <div
          className={`relative text-lg tracking-[-0.010em] text-neutral-900 ${sourceSerif.className}`}
        >
          <section id="spectrogram-lessons" className="scroll-mt-28 space-y-4">
            <p>
              A spectrogram shows how sound changes during a recording. Read it from left to right
              to follow the word in time. Height shows frequency, or how fast a vibration repeats,
              with low frequencies at the bottom. Darker blue means more energy at that time and
              frequency, so a dark band running across the plot is a sound that lasts and a thin
              vertical mark is a brief one.
            </p>
            <p>
              The plot holds still the details that pass too quickly to catch by ear. A linguist can
              compare how two speakers pronounce a vowel. Someone labeling recordings for a speech
              model can check where a consonant begins. A speech-language pathologist can measure
              timing or look at voice quality alongside other assessment findings.
            </p>
            <p>
              The sections below start with how a recording becomes a spectrogram, then use the plot
              to identify vowels and consonants, propose spellings, and find words in sentences.
              Each one comes with a diagram you can play with.
            </p>
          </section>

          {lessons.map((lesson, index) => (
            <section
              key={lesson.id}
              id={lesson.id}
              aria-labelledby={`${lesson.id}-heading`}
              className="mt-12 scroll-mt-28"
            >
              <h2
                id={`${lesson.id}-heading`}
                className="mb-4 font-sans text-2xl font-semibold tracking-tight"
              >
                {lesson.title}
              </h2>
              <div className="space-y-4">{lesson.body}</div>
              <figure className={`my-8 ${lesson.id === 'ipa' ? wideFigure : ''}`}>
                {lesson.id === 'sound-to-spelling' ? (
                  <SpellingExplorer />
                ) : lesson.id === 'ipa' ? (
                  <div className="grid gap-4">
                    <LessonLab id="ipa-consonants" last={false} />
                    <LessonLab id="ipa-vowels" last={false} />
                  </div>
                ) : (
                  <LessonLab id={lesson.id} last={index === lessons.length - 1} />
                )}
                <figcaption className="mt-3 font-sans text-sm/6 text-neutral-500">
                  {lesson.caption}
                </figcaption>
              </figure>
              <div className="space-y-4">{lesson.detail}</div>
            </section>
          ))}

          <section aria-labelledby="routine-heading" className="mt-12 space-y-4">
            <h2
              id="routine-heading"
              className="mb-4 font-sans text-2xl font-semibold tracking-tight"
            >
              Back to the puzzle
            </h2>
            <p>
              When you go back to the puzzle, start with the vowels. They are the bands that last,
              so check how high they sit and whether they move. Then look on either side of each
              vowel for a gap, a burst or a hiss, and watch how the bands bend into those
              consonants.
            </p>
            <p>
              Once you have a guess at the sounds, find a five-letter word that has them in the same
              order and say it out loud. After the answer is revealed, play the recording and follow
              the cursor across the plot to see whether the regions you picked line up with what you
              hear.
            </p>
            <p>
              For more listening and pronunciation examples, explore the{' '}
              <a href="https://slayspeech.com/sounds" className={linkClass}>
                Slay Speech sound library
              </a>
              .
            </p>
            <Button asChild variant="outline" className="mt-2 font-sans">
              <a href="#puzzle">
                Back to the puzzle <ArrowUp aria-hidden="true" className="ml-1.5 size-4" />
              </a>
            </Button>
          </section>
        </div>
      </div>
    </BlogBody>
  );
}
